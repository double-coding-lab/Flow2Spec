[中文](../命令说明.md) | [English](./commands-reference.md)

# Command reference

## Command Quick Reference

| Command | Purpose | Category |
| --- | --- | --- |
| `/f2s-doc-polish <task or path>` | Write or edit public materials, user documentation and their page layouts. | User docs |
| `/f2s-doc-milestone [scope]` | Trace delivered milestones for a project or feature | Doc Curation |
| `/f2s-kb-addRules <rule>` | Record a stated business rule in an existing or new topic | KB Maintenance |
| `/f2s-doc-arch` | Scan project, generate architecture draft | Doc Curation |
| `/f2s-doc-final` | Convert PDF / draft to standardized final-draft format | Doc Curation |
| `/f2s-kb-build` | Sync final drafts into knowledge base routing (topics / matchers / manifest) | Doc Curation |
| `/f2s-kb-add <path>` | Aggregate multi-file implemented capabilities into knowledge base | Doc Curation |
| `/f2s-kb-rm` | Remove knowledge topic and index mapping for a stock-docs document | Doc Curation |
| `/f2s-doc-pdf` | Convert PDF technical proposal to Markdown, save to req-docs | Doc Curation |
| `/f2s-req-clarify` | Clarify requirements via multi-round Q&A | Requirements |
| `/f2s-req-tech` | Generate technical proposal from clarified requirements | Requirements |
| `/f2s-req-plan` | Break a technical proposal into a task checklist and implement (always creates tasks, regardless of `changeTracking.*` config) | Requirements |
| `/f2s-git-commit` | Commit code; checks knowledge base coverage by default, skips that check in "quick commit" mode | Commit |
| `/f2s-kb-feat` | Add new capability + sync knowledge base | KB Maintenance |
| `/f2s-kb-fix` | Fix a bug + auto-sync knowledge base | KB Maintenance |
| `/f2s-kb-distill` | Save verified facts from a conversation on explicit request | KB Maintenance |
| `/f2s-kb-sync` | Record existing behavior from a specified scope or the current conversation | KB Maintenance |
| `/f2s-kb-merge` | Resolve knowledge base conflicts after a Git merge | KB Maintenance |
| `/f2s-kb-upgrade` | Upgrade knowledge base template, align manifest + matchers shards | KB Maintenance |

The table above lists conversation-triggered `/f2s-*` skills. The repository also provides shell commands: `flow2spec kb status / pending / record / check / plan / apply / build` handles collaborative knowledge merges (see [§ 7](#7-flow2spec-kb-cli-for-collaborative-merges)), while `flow2spec doctor` performs a read-only project health check (see [§ 8](#8-flow2spec-doctor-project-health-check)).

Throughout this guide, `TASK_ROOT` is the current developer’s task directory. It defaults to a per-developer path such as `.task/alice/`. When collaboration is off or identity resolution fails, it falls back to `.task/`. Run `flow2spec doctor` to see the resolved path.

## User documentation and public materials

```text
/f2s-doc-polish Write a customer upgrade guide from release notes. Keep compatibility requirements and rollback steps.
/f2s-doc-polish Edit the public README and landing page. Keep examples and limitations.
/f2s-doc-polish Improve the mobile help center layout. Keep tables, code and notices.
```

With intent recognition enabled, ask directly for these tasks. The skill removes only filler and fully redundant wording, preserving facts, context, steps, examples and exceptions. Add “preview only” for a draft. Internal reports and application screens are excluded. Knowledge bases remain read-only.

## 1) Document Curation (stock-docs Pipeline)

### `f2s-doc-arch`

Start with a project description or existing documents. If needed, the agent scans selected modules read-only and drafts the architecture, dependencies and key decisions in any format.

- **Next Step**: `f2s-doc-final` (normalized final draft) → `f2s-kb-build` (**final draft input only**; do not run build on `_draft` / `_初稿` files)
- **Output**: `.Knowledge/stock-docs/project-architecture_draft.md`

- `subAgent: false`: The main agent scans the code and generates the output
- `subAgent: true`: Defaults to **B Mode** (main agent produces inventory + scan contract, sub-agents do parallel read-only table scans, main agent merges and persists); upgraded to **C Mode** (multi-round correction) when any of the following conditions are met: multi-workspace / monorepo, more than 20 source paths, first-round sub-tables have conflicts or gaps, or multi-source narratives have severe contradictions

| Role | Responsibilities |
| --- | --- |
| Main Agent | Produces inventory (entry points + core module names) and scan contract, aggregates sub-agent deliverables, persists stock-docs draft |
| Sub-Agent (B/C Mode) | Performs parallel read-only scans per the main agent's written inventory, delivers in a unified YAML schema (`source / scope / cross_refs / pending`), must not self-crop the scope |

### `f2s-doc-final`

Format a PDF or draft using the final template. Extract terms, rules, flows, configuration and error handling. Flag missing sections.

- **Prerequisite**: PDF document or draft document
- **Next Step**: `f2s-kb-build` (final draft imported into the knowledge base)
- **Output**: `.Knowledge/stock-docs/project-architecture_final.md` for project architecture, or `<Document>_final.md` for other documents

- `subAgent: false`: The main agent completes the full workflow
- `subAgent: true`: When the PDF exceeds 50 pages or 5MB, sub-agents may be used for template application and layout drafting; sub-agents must not ask the user questions, write process descriptions, or claim final-draft compliance; the main agent identifies format gaps and accepts the finalized draft

| Role | Responsibilities |
| --- | --- |
| Main Agent | Identifies format gaps, accepts the finalized draft against the template and clarification document |
| Sub-Agent | Applies templates and produces layout drafts; does not ask users questions or write process descriptions |

### `f2s-kb-build`

`topics/<topic>.md` · `matchers/<id>.json` · `manifest-routing.json` · `index.md`

Generate topics and matchers from finalized documents, register task routes and update the index. Matcher fields include `includeAny`, `includeAll`, `excludeAny` and `excludeAll`.

- **Prerequisite**: A final document prepared with `f2s-doc-final` or written to the same template. Convert the draft from `f2s-doc-arch` first.
- **Next Step**: None (ready for use once imported into the knowledge base)
- **Input**: `.Knowledge/stock-docs/*.md`
- **Output**:
  - `.Knowledge/topics/<topic>.md`
  - `.Knowledge/index.md`
  - `.Knowledge/manifest-routing.json`
  - `.Knowledge/matchers/*.json`

- `subAgent: false`: The main agent processes each document sequentially
- `subAgent: true`: Enabled when changes exceed thresholds (more than 2 topics added/modified OR more than 1 matcher added OR cross-topic bulk reference adjustments); sub-agent A writes only to `topics/`, sub-agent B writes only to `matchers/`; the main agent handles single-point edits to `manifest-routing.json` and `index.md`; sub-agents must not cross boundaries

| Role | Responsibilities |
| --- | --- |
| Main Agent | Single-point persist of `manifest-routing.json` and `index.md`, overall acceptance |
| Sub-Agent (topics) | Writes only topic files under `topics/`, does not touch manifest or index |
| Sub-Agent (matchers) | Writes only shard files under `matchers/`, does not touch manifest or index |

### `f2s-kb-add`

Import an existing feature from source, configuration and documents at the specified paths. For a finalized document, use `f2s-kb-build`.

- **Prerequisite**: None (can be triggered directly)
- **Next Step**: None (ends once imported into the knowledge base)
- **Flow**: Draft -> Final Draft -> topics/index/manifest

- `subAgent: false`: The main agent processes sequentially
- `subAgent: true`: Enabled when any of the following thresholds are met; defaults to **B Mode** (main agent produces inventory, sub-agents do parallel read-only schema-based table fills, main agent merges and persists); upgraded to **C Mode** (multi-round correction) for multi-workspace / monorepo, first-round sub-table conflicts or gaps, or severe multi-source contradictions
  - Thresholds: 5 or more input paths OR single source exceeds 3000 lines OR total across multiple paths exceeds 10000 lines

| Role | Responsibilities |
| --- | --- |
| Main Agent | Produces inventory and scan contract, aggregates sub-tables, persists topics/index/manifest |
| Sub-Agent (B/C Mode) | Performs read-only scans per the main agent's written inventory, delivers tables in schema format (`source / scope / capabilities / cross_refs / pending`); must not self-crop the scope, write manifest or index, or claim "already in the knowledge base" |

**Cross-Verification (when `switchAgentVerification: true`)**:
- Topic files persisted by sub-agents -> Main agent verifies routing mapping completeness and keyword coverage
- Only effective when `subAgent: true` and sub-tasks are actually dispatched; otherwise all verification happens within the main agent

### `f2s-kb-rm`

Remove the routes, matchers and index entries for a document. Delete a topic only when no tasks reference it. Keep the source document.

- **Prerequisite**: A stock-docs document that has already been imported
- **Next Step**: None
- **Note**: Only deletes routing mappings, not source documents

- `subAgent: false`: The main agent handles the full workflow (single-point deletion has low sub-agent ROI)
- `subAgent: true`: Sub-agents are used only for **batch deletion of 5 or more topics**; the main agent must control scope confirmation and `fallbackTopic` re-pointing; `manifest-routing.json` and `index.md` are always persisted by the main agent

### `f2s-doc-milestone`

```text
/f2s-doc-milestone
/f2s-doc-milestone Payment callback redesign
```

Omit the scope to cover the whole project. The English template writes `.Knowledge/stock-docs/project-milestones.md` by default, or `<scope>-milestones.md` for a feature. If a similar document exists, the agent asks whether to replace it or save a separate copy.

A sub-agent drafts the timeline from requirements and designs, Git commits and tags, the current developer’s task records and knowledge topics. The main agent verifies it. This division of work is independent of both agent settings. A scheduled release or pending acceptance alone cannot establish delivery.

### `f2s-doc-pdf`

Convert API definitions, data models and flows in a PDF to Markdown. Clarify requirements and confirm the design before coding. For reference material, use `f2s-doc-final`.

- **Prerequisite**: PDF document
- **Output**: `.Knowledge/req-docs/<Proposal>.md`
- **Next Step** (recommended): `f2s-req-clarify` → `f2s-req-tech` → implement from the technical proposal MD via `implement-tech-design`; for knowledge base archival use `f2s-doc-final` → `f2s-kb-build`

- `subAgent: false`: The main agent completes the full workflow
- `subAgent: true`: When the PDF exceeds 50 pages or 5MB, sub-agents may be used for the PDF -> MD first draft and persist to `req-docs`; sub-agents must not ask the user questions or supplement process description sections; the main agent handles follow-up questions and process description supplementation

| Role | Responsibilities |
| --- | --- |
| Main Agent | Asks the user for process description supplements, completes `req-docs` deposition acceptance |
| Sub-Agent | Only performs PDF -> MD first draft and persists to `req-docs`, does not ask the user questions |

## 2) Requirements and Proposals

### `f2s-req-clarify`

Check roles, scenarios, flows, boundaries, exceptions and non-goals. Resolve gaps or contradictions and record the answers.

- **Prerequisite**: None (can be triggered directly)
- **Next Step**: After key decisions are settled and the clarification document is saved, `f2s-req-tech` starts in the same turn. The agent pauses if decisions are missing, you request clarification only or you specify a different next step. Implementation requires a separate request.
- **Output**: Requirement clarification record (optionally saved to `.Knowledge/req-docs/`)

The main agent handles this step without delegation.

### `f2s-req-tech`

Write a technical design using clarified requirements and project constraints. Include APIs, database changes, error codes and queues only when relevant.

- **Prerequisite**: `f2s-req-clarify` (recommended) or a clear requirement document
- **Output**: `.Knowledge/req-docs/<Technical Proposal>.md`
- **Next Step**: Provide the technical proposal path with instructions "implement according to the technical proposal", driven by the `implement-tech-design` rule

- `subAgent: false`: The main agent completes the proposal within the session
- `subAgent: true`: The main agent must first extract a project convention summary (under 80 lines) from topics/stock-docs (covering architecture conventions, API style, data model standards, etc. across 6 categories) as the mandatory sub-agent context, then dispatch sub-agents to write the `req-docs` draft in parallel; the main agent handles contract finalization and acceptance

| Role | Responsibilities |
| --- | --- |
| Main Agent | Extracts project convention summary, assigns writing tasks, finalizes the draft against the template, and writes to `req-docs` |
| Sub-Agent | Read-only access to multiple sources (topics / stock-docs / clarified req-docs / templates), writes `req-docs` draft per template; must not expand the read scope on its own |

**Cross-Verification (when `switchAgentVerification: true`)**:
- Draft proposals persisted by sub-agents -> Main agent verifies consistency across deliverables, data structures, processing flows, error handling, and project conventions
- Only effective when `subAgent: true` and sub-tasks are actually dispatched; otherwise all verification happens within the main agent

### `f2s-req-plan`

Create and execute a task list from requirements or a design. Maintain `.task/` regardless of `changeTracking`.

> `/f2s-kb-feat`, `/f2s-kb-fix` and `implement-tech-design` use their own `changeTracking.*` settings.

The agent parses the request, breaks down work, checks the plan and saves it in one turn. It checks off completed tasks, verifies the implementation, syncs the KB automatically and archives the task. Tracking is always on for `f2s-req-plan`.

- **Prerequisite**: Technical proposal document path (`.Knowledge/req-docs/*.md` or PDF) or requirement/change description
- **Output**: `TASK_ROOT/active/<task-name>/task.md` + `context.md`; implementation code
- Implementation automatically syncs to the KB.

- `subAgent: false`: The main agent completes parsing, verification, and implementation in full
- `subAgent: true`: Step 1 (document parsing) can dispatch sub-agents for parallel read-only; Step 2 (draft verification) must be done by the main agent; Step 4 (code implementation) can dispatch sub-agents per module; `todo.json` is always written by the main agent

| Role | Responsibilities |
| --- | --- |
| Main Agent | Verifies and saves the checklist, writes `todo.json`, aggregates implementation summary |
| Sub-Agent (parsing) | Read-only document parsing, outputs parsing result summary, does not persist |
| Sub-Agent (implementation) | Implements code per module, does not touch `.task/` or `.Knowledge/` |

## 3) Git Commit

### `f2s-git-commit`

The main agent creates a local commit after tasks such as `implement-tech-design`, `f2s-kb-fix` or `f2s-kb-feat`.

1. Use `git status --short` and `git diff HEAD` to review staged, unstaged and untracked files. Stop on conflict markers.
2. Run `kb pending`. Skip to step 4 if all fingerprints match and no deltas are pending. Quick commits, docs-only changes and uninitialized projects also skip the knowledge check.
3. Update missing or stale facts and refresh the diff. Stop on unresolved conflicts or failed validation.
4. Show the commit subject. No additional confirmation is required.
5. Stage only the intended files with `git add <specific files>` and run `git commit`. Never use `git add -A` or `git add .`. Fix hook failures and retry without `--no-verify`.
6. Return the commit hash and sync result. Do not push automatically.

## 4) Knowledge Base Maintenance

### `f2s-kb-addRules`

```text
/f2s-kb-addRules For order exports only, retry network timeouts. Stop immediately on permission errors.
```

Use this for an agreed rule. Include the scope, trigger, action and exceptions. The agent checks for an equivalent rule, updates a related topic or creates a new one, and maintains the index and routing as needed.

Recording a rule leaves application code and task tracking untouched. If the implementation still retries permission errors, use `/f2s-kb-fix` to fix and verify it. Use `/f2s-kb-add` to derive existing behavior from multiple source files.

### Choosing a skill for a missing rule

For an order export, choose the skill based on the evidence and the change you need.

| Situation | Skill |
| --- | --- |
| A conversation just verified in code that permission errors stop the job | `/f2s-kb-distill` saves the verified finding |
| The team agreed on an exception and wants its scope recorded | `/f2s-kb-addRules` records the rule |
| A new module has rules spread across source, tests and configuration | `/f2s-kb-add <path>` gathers them by module |
| Several shipped changes are missing from the knowledge base | `/f2s-kb-sync <scope>` records the implemented changes |
| The implementation still retries permission errors against the agreed rule | `/f2s-kb-fix` corrects and tests the behavior |

### `f2s-kb-fix`

Fix an implementation or rule and update affected topics, source documents and matchers in place.

**Change Tracking**: If `changeTracking.fix: true`, automatically checks `TASK_ROOT/todo.json` before execution, creates a task checklist, and automatically archives upon completion; cross-session continuation via keywords is supported (see `f2s-task` rules).

- **Prerequisite**: Problem discovered (code implementation error or rule deviation)
- **Next Step**: None (ends when fixes and sync are complete)
- **Feature**: No need for the user to explicitly request "please sync the knowledge base"; it is done automatically

- `subAgent: false`: The main agent completes fixes and knowledge base sync
- `subAgent: true`: Code sub-packages (bug fixes) can be outsourced to sub-agents; documentation sub-packages (rules/skills/topics style-related) default to the main agent writing directly; if sub-agents are used, they only output before/after diff snippets, not full-file rewrites; manifest and index are always persisted by the main agent

| Role | Responsibilities |
| --- | --- |
| Main Agent | Locates root cause, devises fix plan, persists style-compliant content, verifies knowledge base consistency |
| Sub-Agent (code) | Responsible for bug fixes in designated modules, outputs changes and reports impact scope |
| Sub-Agent (documentation, optional) | Only outputs before/after diff snippets, no full-file rewrites, does not touch manifest or index |

**Verification** Each writer checks its own changes. The main agent reviews the evidence against the implementation and knowledge base. This skill has no mandatory cross-verification step.

### `f2s-kb-feat`

Implement missing behavior and update the feature documentation, topics and routes. If the feature already exists, sync knowledge only.

**Change Tracking**: If `changeTracking.feat: true`, automatically checks `TASK_ROOT/todo.json` before execution, creates a task checklist, and automatically archives upon completion; cross-session continuation via keywords is supported (see `f2s-task` rules).

- **Prerequisite**: None (can be triggered directly)
- **Next Step**: None (ends when implementation + sync are complete)
- **Feature**: Knowledge base sync is automatic; no additional user request needed

- `subAgent: false`: The main agent completes everything
- `subAgent: true`: Code sub-packages (new implementation) can be outsourced to sub-agents; documentation sub-packages (rules/skills/topics style-related) default to the main agent writing directly; if sub-agents are used, they only output before/after diff snippets; manifest and index are always persisted by the main agent

| Role | Responsibilities |
| --- | --- |
| Main Agent | Defines capability boundaries and implementation scope, persists style-compliant content, performs final verification of knowledge base consistency |
| Sub-Agent (code) | Responsible for code implementation (APIs, logic, data layer), outputs implementation checklist |
| Sub-Agent (documentation, optional) | Only outputs before/after diff snippets, no full-file rewrites, does not touch manifest or index |

**Verification** Each writer checks its own changes. The main agent reviews the evidence against the implementation and knowledge base. This skill has no mandatory cross-verification step.

### `f2s-kb-distill`

On explicit request, verify facts from the conversation and add or extend topics as needed. Ordinary questions are read-only.

**Execution Tiers (agent auto-judges, no command parameter)**:

| Tier | Skips | Applies when |
| --- | --- | --- |
| **Light tier** | Step 2.1 (quantitative drill-down scoring) / 2.4 (existing topic description-depth eval) / 3 (decision matrix) / 4.1 (reading neighboring topics for style alignment) | Upstream already gave a definite ingestion conclusion + this turn's knowledge is light + user did not reject the upstream conclusion |
| **Strict tier** | Nothing — runs the full 6 steps | Any of the three conditions above is not met |

**Tier judgment (all 4 dimensions must be satisfied for light tier)**:

| Dimension | Condition |
| --- | --- |
| Upstream `f2s-kb-feedback-closing` case | **case 2 or case 3** (case 1 / no closing block → strict tier) |
| Business source files Read this turn | **≤ 3 files** |
| Function / class names cited in this turn's reply | **≤ 5** |
| Did the user reject the upstream conclusion in a follow-up? | **No** |

**Business source defined**: a Read whose path is **not** under `.claude/` / `.cursor/` / `.codex/` / `.Knowledge/` / `.task/` counts.

**Why this design**:

- "Upstream already gave a definite conclusion" → the decision matrix can be skipped; we just adopt the "this round will ingest" summary
- "This turn's knowledge is light" → no risk of the "description-depth mismatch ≥ 2 levels" incident (light supplements are naturally at the same level as the existing topic)
- "User did not reject" → the upstream conclusion itself is not invalidated

**Steps 5 / 6 never skipped**: regardless of tier, **routing / matcher / index sync** and **write + self-check** always run in full — these are hard correctness constraints.

- **Prerequisite**: A Q&A session that included source code drill-down (context auto-extracted from conversation history)
- **Next Step**: None (ends when ingestion is complete)
- **Feature**: Only maintains `.Knowledge/`; does not touch `rules/skills` config root

The main agent handles this step without delegation.

### `f2s-kb-sync`

After verifying code changes, the agent syncs once before archiving or replying. Use `f2s-kb-sync` for existing implementations, specifying capabilities or letting the agent infer them from the session and relevant diff. Ordinary Q&A stays read-only.

The main agent compares topic content and routing, prepares the delta, runs `plan → apply → build → check` and reports the result. Covered facts require no writes. With `subAgent: true`, delegates can gather evidence read-only. The main agent merges and verifies.

### `f2s-kb-merge`

Merge unambiguous index, route and matcher changes. For code conflicts or incompatible rules, show both versions and wait for a decision.

- **Prerequisite**: Conflicts generated by a Git merge
- **Next Step**: None (ends when conflicts are resolved)
- **Feature**: Implementation-side conflicts are only listed for the user to confirm

- `subAgent: false`: The main agent analyzes and resolves conflicts
- `subAgent: true`: Sub-agents can be dispatched for conflict scanning and classification into a comparison table (`file / category / ours_summary / theirs_summary / recommendation`); sub-agents must not merge files on their own; the main agent persists per strategy, handles implementation-side decisions, and completes acceptance

| Role | Responsibilities |
| --- | --- |
| Main Agent | Persists merge results per strategy, handles implementation-side conflict decisions, acceptance |
| Sub-Agent | Only performs conflict scanning and classification, delivers comparison table in the five-field schema, does not merge files on its own |

### `f2s-kb-upgrade`

- Use `flow2spec.config.json.locale`, defaulting to `zh-CN`.
- Skip this skill for Core-only releases. A template update sets `templateUpdateAvailable=true`.
- Cursor checks on `sessionStart` in `.cursor/hooks.json`. Codex checks on `SessionStart` in `.codex/hooks.json`. Trust new or changed Codex scripts in `/hooks`.

Use `flow2spec version` and `flow2spec update --check` to distinguish Core and template updates. Select the upgrade path by layout, `projectRev` and `pkgRev`.

- **Prerequisite**: an existing `.Knowledge/` (legacy V1 structures no longer have automatic migration support)
- **Includes**: Internally invokes `flow2spec init` for structural alignment
- **Note**: A standalone `flow2spec init` is **not** an upgrade command

**Flow Differences (in-skill routing codes, **not** equivalent to npm major versions)**:
- **V1**: Built-in migration is no longer available; the skill stops and tells the user how to proceed (one-time migration with a historical package version / manual move into `.Knowledge`)
- **Current Knowledge Base (V2+)**: When `.Knowledge` + `manifest-routing` are already stable, runs `flow2spec init` to align manifest-routing + matchers shards (**includes Flow2Spec npm v3.x, etc.**; see `skills/f2s-kb-upgrade/SKILL.md` Step 0 for details)

- `subAgent: false`: The main agent completes the upgrade
- `subAgent: true`: Sub-agents only handle shell command execution (running `flow2spec init`), not knowledge base content persistence; the following steps must not be delegated by the main agent: version routing (V1 / Current V2+), re-reading SKILL.md after init and determining a full skill re-run, Step 3b index.md consolidation, verification summary output

| Role | Responsibilities |
| --- | --- |
| Main Agent | Version routing, re-reading and determining re-run after init, Step 3b index.md consolidation, verification summary; persists `manifest-routing.json` and `index.md` |
| Sub-Agent | Only runs shell commands like `flow2spec init`, does not persist knowledge base content |

**Cross-Verification**: This skill is not bound to cross-verification; self-verification by the persisting side.

## 5) Rule Descriptions

Trigger words activate these rules.

### `f2s-task`

This `alwaysApply` rule records progress with `[ ]` and `[x]` in `TASK_ROOT/active/<name>/task.md`.

**Trigger Words**: changeTracking, change tracking, task tracking, continuation, continue last task

Track tasks according to `changeTracking`. Match the first message against `keywords` in `todo.json` and load unfinished steps in `task.md` and the `linkedSkill`. Archive completed tasks in `completed/`.

**Scope**:

| Config Item | Corresponding Skill |
| --- | --- |
| `changeTracking.feat` | `f2s-kb-feat` |
| `changeTracking.fix` | `f2s-kb-fix` |
| `changeTracking.implement` | `f2s-implement-tech-design` |

**Cross-Session Continuation**: When a new session starts and `TASK_ROOT/todo.json` exists, automatically matches the user's first message against each task's `keywords`; on a match, loads the corresponding `task.md` and `linkedSkill` skill file, displays the remaining checklist, and asks whether to continue; if there is no match, proceeds without interruption.

**Rule Location**: `Config Root/rules/f2s-task.*`

### `implement-tech-design`

**Trigger Words**: implement according to technical proposal, implement-tech-design, implement per proposal

Implement the design in `req-docs/`. List tasks and resolve open questions before editing code. Use `f2s-req-plan` for separate task planning.

**Change Tracking**: If `changeTracking.implement: true`, after outputting the task list in Step 2.5, synchronously writes to `TASK_ROOT/active/<task-name>/task.md`; archives the task in Step 5 during wrap-up.

- **Prerequisite**: `.Knowledge/req-docs/<Technical Proposal>.md` (via `f2s-req-tech` or manual placement)
- **Rule Location**:
  - Cursor: `.cursor/rules/f2s-implement-tech-design.mdc`
  - Claude: `.claude/rules/f2s-implement-tech-design.md`
  - Codex: root `AGENTS.md` + `.codex/topics/f2s-implement-tech-design.md`

**Execution Flow (mandatory by rules)**:
1. Input normalization
2. Understand the proposal and context
3. **Output the implementation task list** (required, cannot be skipped)
4. **Ask questions before implementing** (required, cannot be skipped)
5. Implement per task list
6. **Output the remaining checklist and post-implementation reminders** (required)

The main agent handles this step without delegation.

## 6) Sub-Agent Configuration

The tables show defaults for new projects. Existing projects use the settings in `flow2spec.config.json`.

### How Different Products "See" the Configuration (use with the field table below)

Run `Read("flow2spec.config.json")` before each skill. Cursor rules, Claude’s `SessionStart` and `PreToolUse`, Codex’s `SessionStart` and `AGENTS.md`, and the `config-precheck` topic provide reminders.

[design-principles.md — Agent Orchestration § 5.1](./design-principles.md) · [intro deck HTML](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/index.html) · [usage-guide.md Sec. 1, `f2s-*` and `flow2spec.config.json`](./usage-guide.md)

The next two tables cover skills that follow the project settings. For `f2s-doc-milestone` a sub-agent always drafts and the main agent verifies.

### `subAgent` Field

| Value | Behavior |
| --- | --- |
| `false` | The main agent runs the steps governed by this setting. |
| `true` (default) | Skills may delegate tasks when their own criteria are met. |

### `switchAgentVerification` Field

| Value | Behavior |
| --- | --- |
| `false` | The writer verifies its own changes. |
| `true` (default) | The other agent verifies changes only when a skill requires it, `subAgent: true` and work has been delegated. |

### `changeTracking` Field

Each setting applies independently. Defaults are shown below.

```json
{
  "changeTracking": {
    "feat": true,
    "fix": false,
    "implement": true
  }
}
```

| Sub-field | Corresponding Skill | Effect |
| --- | --- | --- |
| `feat` | `f2s-kb-feat` | Creates a task checklist before execution, archives on completion, supports cross-session continuation |
| `fix` | `f2s-kb-fix` | Same as above |
| `implement` | `f2s-implement-tech-design` | Same as above |

> `f2s-req-plan` is not constrained by this configuration; it always creates a task checklist. Legacy boolean values (`"changeTracking": true/false`) are backward-compatible and automatically expand to all three sub-fields on/off.

For full principles and design intent, see [architecture.md Sec. 7. Agent Execution Model](./architecture.md).

## 7) `flow2spec kb` CLI for Collaborative Merges

Agents use `flow2spec kb` to compare fingerprints, plan and apply deltas and validate the shared KB.

| Command | Purpose | Writes files |
| --- | --- | --- |
| `flow2spec kb status` | Report routing drift, topic health, and deltas under the current `TASK_ROOT` | No |
| `flow2spec kb pending [--staged] [-- <paths...>]` | List pending and covered files, batch token and active delta indicator | No |
| `flow2spec kb record <token> [--staged] -- <paths...>` | Validate the batch and the KB, then record local fingerprints | Local only |
| `flow2spec kb check [--strict]` | Validate manifest, topics, frontmatter, and revisions; exit 1 on issues | No |
| `flow2spec kb plan <delta.json>` | Dry-run a delta and report revision conflicts | No |
| `flow2spec kb apply <delta.json>` | Re-plan, then write topics and routing when mergeable | Yes |
| `flow2spec kb build [--fix-topics]` | Normalize routing metadata from topic frontmatter; optionally add revisions to legacy topics | Yes |

All commands support `--json`. `status` and `check` use exit codes `0` for healthy and `1` for issues.

### File fingerprints and incremental sync

```bash
flow2spec kb pending --json -- src/a.js src/b.js
```

`covered` lists verified files. Check only the files in `pending`. If the only pending file is `src/b.js`, review it, update and validate the knowledge base as needed, then run `flow2spec kb record <token> -- src/b.js`. Core exposes these operations as `knowledge.pending` and `knowledge.record`.

- The default view is the working tree. For index-only commits use `--staged` on both commands and stage the required KB edits. List project-relative paths after `--`. Renames use deletion and addition.
- The token binds the pending paths, baseline, contents and modes. Changes during sync invalidate the batch. A restored or switched KB and missing or corrupt caches trigger a fresh comparison.
- Fingerprints stay in the current worktree’s Git metadata directory. Timestamps serve as history only. When all paths match and the current developer has no active delta, the agent skips KB content analysis.

### `kb-delta.json`

```json
{
  "taskId": "add-payment-rule",
  "developerId": "alice",
  "baseRevisions": { "topic-a": 3 },
  "changes": [
    { "targetTopic": "topic-a", "type": "appendBody", "content": "..." },
    { "targetTopic": "topic-c", "type": "createTopic", "content": "...", "frontmatter": { "title": "Topic C" } }
  ]
}
```

`baseRevisions` records the topic versions read when the delta was written. A mismatch at plan/apply time blocks disk writes. Accepted change types are `appendBody`, `replaceBody`, `updateFrontmatter`, and `createTopic`; append/replace content must be non-blank. `apply` owns revision increments.

Knowledge skills produce the delta; the CLI owns the merge boundary. `f2s-git-commit` can run the full sequence automatically when it finds one unambiguous, mergeable delta. A revision mismatch is resolved by pulling and rewriting the delta against the latest topic. `f2s-kb-merge` is for Git conflict markers such as `<<<<<<<`, not stale `baseRevisions`.

See [Team Collaboration](./team-collaboration.md) for the operating model and [Architecture § 6](./architecture.md) for the design rationale.

## 8) `flow2spec doctor` (Project Health Check)

`flow2spec doctor` provides one command for diagnosing why Flow2Spec is not behaving as expected. It is read-only, does not access the network, and never modifies project configuration or knowledge files.

```bash
flow2spec doctor
flow2spec doctor --json
```

It checks:

- whether Node.js satisfies the package's `engines.node` requirement
- whether `flow2spec.config.json`, root `AGENTS.md`, and `.Knowledge/manifest-routing.json` exist and are usable
- whether detected `.codex`, `.claude`, and `.cursor` roots contain their required entry and hook files
- the resolved `developerId`, source, and `TASK_ROOT`; falling back to the legacy `.task/` root produces a warning
- whether the root `.gitignore` matches `collaboration.syncActiveTasks`: `true` ignores only `.task/completed/` and `.task/*/completed/` while allowing active tasks to be committed; `false` ignores the whole `.task/`
- strict knowledge graph health, topic revisions, and routing metadata drift

Human-readable output marks each check with `[PASS]`, `[WARN]`, or `[FAIL]` and includes a repair suggestion when applicable. `--json` returns a stable `ok / package / cwd / summary / checks` structure for CI and scripts.

Warnings alone return exit code `0`; any error returns `1`. Unknown flags such as `--fix` fail immediately. To repair legacy topics without a `revision`, follow the reported commands:

```bash
flow2spec kb build --fix-topics
flow2spec kb check --strict
```

## 9) Quick Reference

For typical work scenarios and full workflows, see [Usage Guide § 3. Typical Workflows](./usage-guide.md).

For a complete directory description, see [Directory Conventions](./directory-conventions.md).

Related Documents:
- [Flow2Spec Introduction](./Flow2Spec-Introduction.md)
- [Usage Guide](./usage-guide.md)
- [Directory Conventions](./directory-conventions.md)
- [Architecture](./architecture.md)
- [Usage Scenarios](./usage-scenarios.md)
- [Team Collaboration](./team-collaboration.md)
- [Project Milestones](./milestones.md)
