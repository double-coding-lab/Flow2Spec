const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const engine = require("../packages/core/lib/knowledgeEngine");
const { buildCodexAgentsMd } = require("../packages/core/lib/codexAgentsAdapter");

const repoRoot = path.resolve(__dirname, "..");
const locales = ["zh-CN", "en-US"];

for (const locale of locales) {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), `flow2spec-template-${locale}-`));
  try {
    const templates = path.join(repoRoot, "packages", "core", "templates", locale);
    const source = path.join(templates, "knowledge");
    const readTemplate = (file) => fs.readFileSync(path.join(templates, file), "utf8");
    const syncHeading = locale === "zh-CN"
      ? "代码完成后的知识库自动同步"
      : "Automatic KB sync after implementation";
    const entry = readTemplate("rules/f2s-flow2spec-unified-entry.md");
    assert.ok(entry.includes(`## ${syncHeading}`));
    for (const command of ["pending", "record", "plan", "apply", "build", "check"]) {
      assert.ok(entry.includes(`flow2spec kb ${command}`), `${locale}: missing kb ${command}`);
    }
    const agents = buildCodexAgentsMd(templates);
    assert.ok(agents.includes(syncHeading));
    const polish = readTemplate("skills/f2s-doc-polish/SKILL.md");
    assert.match(agents, /`f2s-doc-polish`.*(知识库只读|knowledge base read-only)/i);
    assert.match(agents, /`f2s-doc-polish`.*(用户阅读的文档|user documentation)/i);
    assert.match(entry, /`f2s-doc-polish`.*(跳过以下自动同步|skips the sync)/i);
    assert.match(polish, /遗漏就恢复|Restore omissions/i);
    assert.match(polish, /\.Knowledge\/stock-docs\/README\.md/);
    assert.match(polish, /禁止.*触发知识库同步|Never .*trigger KB sync/i);
    const polishRoute = readTemplate("rules/f2s-intent-routing.md")
      .split("\n").find((line) => line.endsWith("| `f2s-doc-polish` |"));
    assert.match(polishRoute, /文档页布局|documentation layouts/i);
    assert.match(polishRoute, /排除知识库|exclude knowledge bases/i);
    assert.doesNotMatch(polishRoute, /写周报|weekly updates|优化 UI 布局|frontend UI layouts/i);
    assert.doesNotMatch(agents, /确认后写入|after confirmation|30 分钟|30 min/i);
    for (const file of [
      "rules/f2s-implement-tech-design.md",
      ...["kb-feat", "kb-fix", "kb-sync", "req-plan", "git-commit"].map(
        (skill) => `skills/f2s-${skill}/SKILL.md`,
      ),
    ]) {
      assert.ok(readTemplate(file).includes(syncHeading), `${locale}: ${file} must reference the sync rule`);
    }
    const closing = readTemplate("rules/f2s-kb-feedback-closing.md");
    assert.match(closing, /只读|read-only/i);
    assert.doesNotMatch(closing, /已回填路由|Routing backfilled/);
    const commit = readTemplate("skills/f2s-git-commit/SKILL.md");
    assert.doesNotMatch(commit, /30 分钟|30 min/i);
    assert.ok(commit.includes("kb pending --json") && commit.includes("hasDeltas=false"));
    assert.ok(commit.includes("kb record") && commit.includes("--staged"));
    assert.doesNotMatch(readTemplate("skills/f2s-doc-final/SKILL.md"), /用户确认后再次执行|Second Execution After User Confirmation/i);
    assert.doesNotMatch(readTemplate("skills/f2s-kb-addRules/SKILL.md"), /用户未确认前|Before the user confirms/i);

    const target = path.join(tmpRoot, ".Knowledge");
    fs.cpSync(source, target, { recursive: true });

    const graph = engine.loadKnowledgeGraph(tmpRoot);
    const validation = engine.validateKnowledgeGraph(graph, {
      strictRevision: true,
    });
    assert.deepStrictEqual(validation.issues, []);
    assert.deepStrictEqual(validation.warnings, []);

    for (const topic of graph.topics) {
      assert.strictEqual(topic.exists, true, `${locale}: ${topic.topicId} should exist`);
      assert.strictEqual(
        topic.frontmatter.id,
        topic.topicId,
        `${locale}: ${topic.topicId} should declare matching id`,
      );
      assert.strictEqual(
        Number.isInteger(Number(topic.frontmatter.revision)),
        true,
        `${locale}: ${topic.topicId} should declare numeric revision`,
      );
    }

    const normalized = engine.normalizeRoutingWithGraph(graph);
    assert.deepStrictEqual(
      normalized.routing.topicMetadata,
      graph.routing.topicMetadata,
      `${locale}: topicMetadata should be derivable from topic frontmatter`,
    );
    assert.deepStrictEqual(
      normalized.routing.topicDependencies || {},
      graph.routing.topicDependencies || {},
      `${locale}: topicDependencies should be derivable from topic frontmatter`,
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

console.log("template knowledge tests passed");
