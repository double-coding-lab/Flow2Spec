"use strict";

const assert = require("assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createFlow2Spec } = require("../packages/core");

const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "flow2spec-coverage-"));
const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" });
const write = (file, data) => fs.writeFileSync(path.join(cwd, file), data);
const { pending, record } = createFlow2Spec({ cwd }).knowledge;
const cli = (...args) => JSON.parse(execFileSync(process.execPath, [
  path.resolve(__dirname, "../cli.js"), "kb", ...args,
], { cwd, encoding: "utf8" }));

async function testCoverage() {
  git("init", "-q");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  git("config", "core.autocrlf", "false");
  fs.cpSync(path.resolve(__dirname, "../packages/core/templates/zh-CN/knowledge"),
    path.join(cwd, ".Knowledge"), { recursive: true });
  write("a.js", "original");
  write("b.js", "original");
  git("add", ".");
  git("commit", "-qm", "base");
  write(".Knowledge/.last-sync.json", JSON.stringify({ syncedAt: new Date() }));
  write("a.js", "one");
  write("b.js", "two");
  write("README.md", "docs");
  await assert.rejects(pending({ files: ["../a.js"] }), /inside the project/);
  const first = cli("pending", "--json", "--", "./a.js");
  assert.deepStrictEqual(first.pending, ["a.js"]);
  await assert.rejects(record({ token: first.token, files: ["b.js"] }), /scope/);
  fs.appendFileSync(path.join(cwd, ".Knowledge/index.md"), "\nnew fact\n");
  const saved = cli("record", first.token, "--json", "--", "a.js");
  assert.deepStrictEqual(saved.recorded, ["a.js"]);
  assert.deepStrictEqual((await pending()).pending, ["b.js"]);

  const second = await pending();
  write("b.js", "changed during sync");
  await assert.rejects(record({ token: second.token, files: second.pending }), /scope/);
  const fresh = await pending();
  fs.appendFileSync(path.join(cwd, ".Knowledge/index.md"), "\nsecond fact\n");
  await record({ token: fresh.token, files: fresh.pending });
  assert.deepStrictEqual((await pending()).pending, []);
  git("add", "a.js", ".Knowledge/index.md");
  write("a.js", "unstaged");
  assert.deepStrictEqual((await pending({ staged: true })).covered, ["a.js"]);
  assert.deepStrictEqual((await pending()).pending, ["a.js"]);
  git("commit", "-qm", "partial");
  assert.deepStrictEqual((await pending()).covered, ["b.js"]);

  const special = "--中文 name.js";
  write(special, Buffer.from([0, 1, 2, 255]));
  fs.unlinkSync(path.join(cwd, "a.js"));
  const batch = cli("pending", "--json");
  assert.deepStrictEqual(batch.pending.sort(), [special, "a.js"]);
  cli("record", batch.token, "--json", "--", ...batch.pending);
  git("add", "-A", "--", special, "a.js");
  assert.deepStrictEqual((await pending({ staged: true })).pending, []);
  git("mv", "--", special, "renamed.js");
  assert.deepStrictEqual((await pending()).pending, ["renamed.js"]);
  write(".Knowledge/index.md", "discarded knowledge");
  assert.ok((await pending()).pending.includes("b.js"));
  const changed = await pending({ staged: true });
  await assert.rejects(record({ staged: true, token: changed.token, files: changed.pending }), /Staged KB/);
  git("restore", ".Knowledge/index.md");
  const cache = fs.readdirSync(path.join(cwd, ".git")).find((name) => name.startsWith("flow2spec-coverage-"));
  write(path.join(".git", cache), "{");
  assert.ok((await pending()).pending.includes("b.js"));
  fs.mkdirSync(path.join(cwd, ".task/test/active/example"), { recursive: true });
  write(".task/test/active/example/kb-delta.json", "{}");
  assert.strictEqual((await pending()).hasDeltas, true);
  console.log("knowledge coverage tests passed");
}

testCoverage().finally(() => {
  fs.rmSync(cwd, { recursive: true, force: true });
});
