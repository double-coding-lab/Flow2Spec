[中文](../使用说明.md) | [English](./usage-guide.md)

# Flow2Spec Usage Guide

## 1. Initialize the project

```bash
flow2spec init [cursor|claude|codex|dsh ...]
flow2spec init [cursor|claude|codex|dsh ...] --locale en-US
# Reset template-managed files:
flow2spec init [cursor|claude|codex|dsh ...] --reset-knowledge
```

`init` creates missing directories and templates, installs `rules/` and `skills/` for each client and updates the structure of `manifest-routing` and `matchers/`. Use `f2s-*` skills to maintain project documents and `includeAny` terms.

> **Reset warning**　`--reset-knowledge` overwrites template-managed knowledge files. Omit it to keep existing content.

### Template language

`flow2spec init` defaults to `zh-CN`. Use `--locale en-US` for English. `locale` applies to rules, skills, knowledge templates, hooks and AGENTS files. Existing project documents stay in their original language. `f2s-kb-upgrade` uses `flow2spec.config.json.locale` and falls back to `zh-CN`.

### Client configuration

Run `Read(flow2spec.config.json)` at the project root before each skill.

| Client | Files and entry points | Behavior |
| --- | --- | --- |
| **Cursor** | `.cursor/rules/f2s-config-check.mdc` (`alwaysApply`) | The rule requires a config read. The hook only checks for updates. |
| **Claude Code** | `.claude/hooks/f2s-config-session.js` + `.claude/hooks/f2s-config-inject.js` + `.claude/settings.json` | `SessionStart` supplies one summary. `PreToolUse` prompts for a config read only on `f2s-*` skill calls. |
| **Codex** | root `AGENTS.md` mandatory step + `.codex/topics/f2s-config-check.md` + `{{FLOW2SPEC_PROJECT_CONFIG}}` field-semantics table + `.codex/hooks/f2s-config-session.js` | `SessionStart` supplies a summary. The table defines the fields. Codex has no `PreToolUse` reminder. With `subAgent=true`, the agent must state whether it will delegate and why at the start of the skill. |
| **DeepSeek Harness** | `@double-coding/flow2spec-deepseek-harness` or `flow2spec init dsh` | Prefer the [native Cordis plugin](https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness). Without it, `init` creates the root `AGENTS.md` if missing, installs skills under `.dsh/skills/` (`.dsh/skills/<name>/SKILL.md`) and mirrors rules in `.dsh/topics/`. |
| **Knowledge base (optional)** | `.Knowledge/manifest-routing` matches `config-precheck` | `.Knowledge/topics/f2s-config-precheck.md` summarizes the rule and links to the Codex version. |

[Commands Reference § 6) Sub-Agent Configuration](./commands-reference.md) · [Design Principles § 4.5.1](./design-principles.md)

## 2. Directory Conventions

`stock-docs/` stores reference material. Implement designs in `req-docs/` only.

[Directory conventions](./directory-conventions.md)

## 3. Typical Workflows

### Resume a task

```json
{
  "changeTracking": {
    "feat": true,
    "fix": true,
    "implement": true
  }
}
```

When tracking is enabled, `f2s-kb-feat`, `f2s-kb-fix` and `f2s-implement-tech-design` write active task lists. The `f2s-task` rule matches keywords in a new session and loads unfinished steps.

`f2s-req-plan` always creates a task list, even when tracking is off. [Commands Reference § f2s-req-plan](./commands-reference.md)

### Team collaboration

With `collaboration.enabled=true`, tasks are isolated by `developerId`. In shared repositories, leave `collaboration.developerId` empty and use the same Git email on both machines. Check `TASK_ROOT` with `flow2spec doctor`.

When `collaboration.syncActiveTasks=true`, active tasks and `todo.json` can be committed. Archives under `completed/` stay local. Disable the option to keep all of `.task/` local. Check for credentials, keys and internal addresses before committing.

### Check a delta manually

`kb plan` makes no changes. If `baseRevisions` is stale, run `git pull`, reread the topic and rewrite the conflicting change before retrying. Direct edits bypass the check.

```bash
flow2spec kb status
flow2spec kb check --strict
flow2spec kb plan  .task/<id>/active/<task>/kb-delta.json
flow2spec kb apply .task/<id>/active/<task>/kb-delta.json
flow2spec kb build
```

Existing topics without revisions require a one-time migration with `flow2spec kb build --fix-topics`, followed by review and `flow2spec kb check --strict`. The full model, same-topic conflict handling, and manager visibility are covered in [Team Collaboration](./team-collaboration.md).

### Development and commits

1. Resolve open questions with `f2s-req-clarify`. Use `f2s-req-tech` to write the design to `req-docs/`.
2. Use `implement-tech-design` for a written design, `f2s-kb-feat` for a feature, or `f2s-kb-fix` for a fix.
3. The agent updates topic summaries after verification. Ordinary questions are read-only.
4. Commit with `f2s-git-commit`. File fingerprints identify unsynced changes.

### Document Ingestion

```
New architecture document ingestion: f2s-doc-arch → f2s-doc-final → f2s-kb-build
PDF/draft ingestion:               f2s-doc-final → f2s-kb-build
```

`f2s-doc-pdf` converts a PDF to Markdown in `req-docs/`. Verify the design before implementation.

### Import existing features

```
f2s-kb-add      # Aggregate multiple files, extract from source code / documents
f2s-kb-sync      # Infer already-implemented capabilities from current session
```

### Routine Maintenance

```
f2s-kb-fix       # Fix implementation or rule errors, auto-sync knowledge base
f2s-kb-feat      # Add new capabilities, auto-sync knowledge base
f2s-kb-sync      # Periodic sync or backfill
f2s-kb-merge     # Resolve context conflicts after Git merges
```

### Upgrades

```
Core-only update (Template Version unchanged): update Core and run one idempotent init to refresh the Hook; do not enter f2s-kb-upgrade
Template update: after init, projectRev == pkgRev takes the fast path; a difference enters the full f2s-kb-upgrade flow
Legacy layout (V1): built-in migration removed; use a historical package version (@3.4.x or earlier) for a one-time migration, or move into .Knowledge manually
```

`flow2spec version` lists CLI, Core, Core Range, Template and Protocol. Use `flow2spec update --check` to check versions, `flow2spec update --cli` to update both packages or `flow2spec update --core` to refresh only the compatible Core. Lockfiles pin resolved versions.

`updateCheck.enabled=false` disables version checks only. Configuration summaries still load.

**Codex** `flow2spec init codex` registers `SessionStart` (`startup|resume`) in `.codex/hooks.json`. Trust new or changed scripts in `/hooks`. `f2s-config-session.js` supplies the configuration summary and `f2s-update-check.js` checks versions.

**DeepSeek Harness** Install the [native plugin](https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness) `@double-coding/flow2spec-deepseek-harness`. Without the plugin, `flow2spec init dsh` writes `.dsh/skills/`, `.dsh/topics/` and `.dsh/AGENTS.md`. It preserves an existing root `AGENTS.md`.

**Cursor** `flow2spec init cursor` registers `sessionStart` in `.cursor/hooks.json`. `.cursor/hooks/f2s-update-check.js` reports updates via `additional_context`.

**Claude** `flow2spec init claude` registers `SessionStart` and `PreToolUse Skill` in `.claude/settings.json`. The former supplies configuration and checks Core and template versions. The latter only prompts for `f2s-*` skills. Updates clear `.Knowledge/update-check.json`.

## 4. Agent Execution Configuration

[Commands Reference § 6) Sub-Agent Configuration](./commands-reference.md)

- `subAgent` lets a skill delegate work according to its size thresholds.
- `switchAgentVerification` applies only to steps that support cross-checks and actually use a sub-agent.
- `changeTracking.feat`, `changeTracking.fix` and `changeTracking.implement` control tracking independently.

## 5. Customization Suggestions

- When customizing the "implement from technical design" logic for your project, prioritize adjusting **`f2s-implement-tech-design`**: Cursor `.cursor/rules/f2s-implement-tech-design.mdc`, Claude `.claude/rules/f2s-implement-tech-design.md`; Codex uses `.codex/AGENTS.md` and associated `skills/` as the source of truth.
- Running `init` again by default only fills in missing templates and performs package-level structural alignment — it does **not** replace `f2s-*` skills for maintaining business content. To reset `.Knowledge` from the template, add `--reset-knowledge`.

## 6. Skill Identification

Skills are triggered by matching `name` and `description`. Files are located under `config-root/skills/*/SKILL.md`.

## 7. Related Documents

- [Flow2Spec Introduction](./Flow2Spec-Introduction.md)
- [Commands Reference](./commands-reference.md)
- [Directory Conventions](./directory-conventions.md)
- [Architecture](./architecture.md)
- [Usage Scenarios](./usage-scenarios.md)
- [Team Collaboration](./team-collaboration.md)
- [Project Milestones](./milestones.md)
