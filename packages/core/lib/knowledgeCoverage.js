"use strict";

const fs = require("fs");
const path = require("path");
const { createHash } = require("crypto");
const { promisify } = require("util");
const execFile = promisify(require("child_process").execFile);
const { scanTaskKnowledgeDeltas, summarizeKnowledgeState } = require("./knowledgeEngine");

async function git(cwd, ...args) {
  const { stdout } = await execFile("git", ["--no-optional-locks", ...args], {
    cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}

function digest(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function mapDigest(entries) {
  return digest([...entries.keys()].sort().map((key) => [key, entries.get(key)]));
}

// Match Git blob IDs so staging unchanged bytes preserves coverage. Clean filters
// may transform the bytes on staging, in which case the index needs a new check.
function worktreeEntry(cwd, file, mode, algorithm) {
  if (mode === "000000") return null;
  const full = path.join(cwd, file);
  const stat = fs.lstatSync(full);
  if (!stat.isFile() && !stat.isSymbolicLink()) throw new Error(`Unsupported Git entry: ${file}`);
  const link = stat.isSymbolicLink();
  const fileMode = stat.mode & 0o111 ? "100755" : "100644";
  const type = mode || (link ? "120000" : fileMode);
  const hash = createHash(algorithm);
  if (link) {
    const target = fs.readlinkSync(full, { encoding: "buffer" });
    hash.update(`blob ${target.length}\0`).update(target);
  } else {
    hash.update(`blob ${stat.size}\0`);
    const fd = fs.openSync(full, "r");
    try {
      const buffer = Buffer.allocUnsafe(65536);
      let size;
      while ((size = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
        hash.update(buffer.subarray(0, size));
      }
    } finally {
      fs.closeSync(fd);
    }
  }
  return `${type} ${hash.digest("hex")}`;
}

const knowledgeFile = /^\.Knowledge\/(?:topics\/|matchers\/|stock-docs\/|manifest-routing\.json$|index\.md$)/;
const excluded = /^(?:\.Knowledge\/|\.task\/|\.(?:claude|codex|cursor|dsh)\/|docs\/|presentations\/|assets\/|README[^/]*\.md$|LICENSE$|CHANGELOG[^/]*$)/;

function repository(info) {
  const [dir, prefix, algorithm] = info.split("\n");
  if (!path.isAbsolute(dir) || !["sha1", "sha256"].includes(algorithm)) {
    throw new Error("Cannot identify Git worktree or object format");
  }
  const key = createHash("sha256").update(prefix).digest("hex");
  return { prefix, algorithm, cache: path.join(dir, `flow2spec-coverage-${key}.json`) };
}

function fileScope(cwd, files) {
  if (files === undefined) return null;
  if (!Array.isArray(files)) throw new Error("Expected a list of file paths");
  const scope = new Set();
  for (const file of files) {
    const relative = path.relative(cwd, path.resolve(cwd, file));
    if (!relative || relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) {
      throw new Error(`Expected a file inside the project: ${file}`);
    }
    scope.add(relative.split(path.sep).join("/"));
  }
  return scope;
}

async function snapshot(cwd, { staged = false, files } = {}) {
  const scope = fileScope(cwd, files);
  const changes = new Map();
  const knowledge = new Map();
  // Include the KB itself as a guard against discarded or switched knowledge.
  // ls-files paths are project-relative, status v2 paths are repo-relative.
  const [info, index, status] = await Promise.all([
    git(cwd, "rev-parse", "--absolute-git-dir", "--show-prefix", "--show-object-format"),
    git(cwd, "ls-files", "--stage", "-z", "--", ".Knowledge"),
    git(cwd, "status", "--porcelain=v2", "--no-renames", "-z", "--untracked-files=all", "--", "."),
  ]);
  const { prefix, algorithm, cache } = repository(info);
  let unstagedKnowledge = false;
  for (const entry of index.split("\0")) {
    if (!entry) continue;
    const tab = entry.indexOf("\t");
    const file = entry.slice(tab + 1);
    if (knowledgeFile.test(file)) {
      const [mode, id] = entry.slice(0, tab).split(" ");
      knowledge.set(file, `${mode} ${id}`);
    }
  }
  for (const line of status.split("\0")) {
    if (!line) continue;
    const untracked = line.startsWith("? ");
    const fields = line.match(/^1 (..) (\S+) (\d+) (\d+) (\d+) (\w+) (\w+) /);
    if (!fields && !untracked) throw new Error("Resolve Git conflicts before checking coverage");
    const name = line.slice(untracked ? 2 : fields[0].length);
    if (!name.startsWith(prefix) || name.includes("\uFFFD")) throw new Error("Unsupported Git path");
    const file = name.slice(prefix.length);
    const isKnowledge = knowledgeFile.test(file);
    if (!isKnowledge && (excluded.test(file) || (scope && !scope.has(file)))) continue;

    const [, xy, sub, oldMode, indexMode, workMode, oldId, indexId] = fields || [];
    if (isKnowledge && (untracked || xy[1] !== ".")) unstagedKnowledge = true;
    if (staged && (untracked || xy[0] === ".")) continue;
    if (!staged && sub?.startsWith("S") && xy[1] !== ".") {
      throw new Error(`Review changed submodule separately: ${file}`);
    }
    const base = untracked || oldMode === "000000" ? null : `${oldMode} ${oldId}`;
    let target = null;
    if (!staged && (untracked || xy[1] !== ".")) {
      target = worktreeEntry(cwd, file, workMode, algorithm);
    } else if (indexMode !== "000000") {
      target = `${indexMode} ${indexId}`;
    }
    if (isKnowledge) {
      if (target) knowledge.set(file, target);
      else knowledge.delete(file);
    } else if (changes.has(file)) {
      throw new Error(`Both deleted from index and untracked: ${file}. Check the staged view.`);
    } else if (base !== target) {
      changes.set(file, digest([file, base, target]));
    }
  }
  if (!knowledge.has(".Knowledge/manifest-routing.json")) throw new Error("Missing KB manifest");
  return { changes, knowledge: mapDigest(knowledge), cache, unstagedKnowledge };
}

function readCache(file) {
  try {
    const cache = JSON.parse(fs.readFileSync(file, "utf8"));
    if (cache?.version === 1 && Array.isArray(cache.entries)) {
      return { knowledge: cache.knowledge, entries: new Map(cache.entries) };
    }
  } catch (error) {
    if (error.code && error.code !== "ENOENT") throw error;
  }
  return { entries: new Map() };
}

async function pending(cwd, options) {
  const [state, hasDeltas] = await Promise.all([
    snapshot(cwd, options),
    Promise.resolve().then(() => fs.existsSync(path.join(cwd, ".task")) && scanTaskKnowledgeDeltas(cwd).length > 0),
  ]);
  const { changes, knowledge } = state;
  const cache = readCache(state.cache);
  const covered = [];
  if (cache.knowledge === knowledge) {
    for (const [file, hash] of changes) {
      if (cache.entries.get(file) === hash) {
        changes.delete(file);
        covered.push(file);
      }
    }
  }
  return {
    pending: [...changes.keys()],
    covered,
    token: changes.size ? `${knowledge}.${mapDigest(changes)}` : null,
    hasDeltas,
  };
}

async function record(cwd, { token, files, staged = false } = {}) {
  if (!Array.isArray(files) || !files.length || !/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token)) {
    throw new Error("Expected a pending token and explicit covered paths");
  }
  const [before, expected] = token.split(".");
  const { changes, knowledge, cache: cacheFile, unstagedKnowledge } = await snapshot(cwd, { files, staged });
  if (changes.size !== new Set(files).size || mapDigest(changes) !== expected) {
    throw new Error("Changed files or scope since kb pending. Recheck before recording.");
  }
  if (staged && unstagedKnowledge) {
    throw new Error("Staged KB differs from the verified working tree");
  }
  const lock = cacheFile + ".lock";
  let fd = fs.openSync(lock, "wx", 0o600);
  try {
    const state = summarizeKnowledgeState(cwd);
    if (!state.validation.ok || state.routingDrift) throw new Error("KB validation failed");
    const cache = readCache(cacheFile);
    // Carry earlier batches forward only through a verified KB transition.
    const entries = cache.knowledge === before || cache.knowledge === knowledge
      ? cache.entries : new Map();
    for (const [file, hash] of changes) entries.set(file, hash);
    fs.writeFileSync(fd, JSON.stringify({ version: 1, knowledge, entries: [...entries] }));
    fs.closeSync(fd);
    fd = null;
    fs.renameSync(lock, cacheFile);
    return { recorded: [...changes.keys()] };
  } catch (error) {
    if (fd !== null) fs.closeSync(fd);
    fs.rmSync(lock, { force: true });
    throw error;
  }
}

module.exports = { pending, record };
