[中文](../体系与原理.md) | [English](./architecture.md)

# Architecture & Principles

## 1. Memory Coding layers

| Ring | Location | Stores |
| --- | --- | --- |
| **Knowledge** | `.Knowledge/` | Routing, topics, stock/req docs (§2 layers) |
| **Task** | `.task/` | `todo.json`, checklists, user todos |
| **Rules** | `.cursor/.claude/.codex/.dsh` rules/topics, `AGENTS.md` | Read order, gap gates, execution constraints |
| **Skills** | config root `skills/*/SKILL.md` | `f2s-kb-feat/fix/sync`, etc. |

## 2. Knowledge layers

| Layer | Path / mechanism | Stores | Typical read |
| --- | --- | --- | --- |
| **L0 routing** | `manifest-routing.json` | task→topic, `topicDependencies`, `topicPaths`, `topicMetadata` | First read (machine source of truth) |
| **L1 matcher shard** | `matchers/<id>.json` | `includeAny`/`includeAll` qualifiers, `excludeAny`/`excludeAll` vetoes | **match**: one shard only |
| **L2 topic summary** | `topics/<topic>.md` | Hard constraints, boundaries, pointers | **expand**: pull dependency topics |
| **L3 long docs** | `stock-docs/`, `req-docs/` | Architecture finals, tech specs | Drill down on demand |
| **Vertical chain** | `topicDependencies` | Common → subdomain → whitelist → domain rules | **expand** stacks layers |

**L1 shard semantics**: a task rule qualifies when any `includeAny` phrase hits or all `includeAll` phrases hit (an exact task match exempts phrase requirements); the rule is vetoed when any `excludeAny` phrase hits or all `excludeAll` phrases hit, and **the veto takes precedence over an exact task match**.

Tasks that use the same topic share its dependencies.

Use `index.md` to check topic boundaries. Agents route tasks using the manifest.

## 3. Knowledge and execution

| Layer | Location | Role |
| --- | --- | --- |
| Knowledge layer (knowledge ring) | `.Knowledge/` | Business docs, index, routing (§2 layers) |
| Execution layer (rules + skills rings) | `.cursor/.claude/.codex/.dsh` | Rules and skill entry points |

## 4. Progressive Reading

1. Read `.Knowledge/manifest-routing.json`.
2. Follow `manifest-routing.taskToTopicRules[].matcherPath` to the relevant `.Knowledge/matchers/<matcher>.json`.
3. Expand `topicDependencies` and read the prerequisites before the matched topic.
4. If context is missing, check `.Knowledge/index.md` and the relevant `stock-docs` or `req-docs` files.
5. Check the source for any remaining gaps. Ask for clarification if the scope is unclear.

The rules for `match → expand → verify → act` are in `f2s-flow2spec-unified-entry.mdc` or `f2s-flow2spec-unified-entry.md`. Older projects may use `main.md(c)`.

Codex starts with `AGENTS.md` at the repository root. `.codex/AGENTS.md` points to that file. Codex loads rules from `.codex/topics/` and skills from `.codex/skills/`, skipping `rules/`.

### Why prerequisites come first

Suppose a user asks to enable retries for export jobs alone. The export topic says that jobs read `retryEnabled`. The shared configuration topic defines the default and the order of overrides. Changing a global default could affect every job.

1. **Match** the export topic and identify the caller the user means.
2. **Expand** `topicDependencies`. Read the shared configuration contract before the export override.
3. **Verify** the behavior when the flag is absent, explicitly disabled or enabled locally. If precedence is unclear, follow the references to the loader and its tests.
4. **Act** within the requested scope. Test a second job to confirm that its default behavior remains intact.

Declare a dependency when missing a prerequisite could change the answer. Use links for further reading. `flow2spec kb check` checks structure and references. The implementation and tests establish how the flag actually behaves.

## 5. Workflows

- Import documents with `f2s-doc-arch` → `f2s-doc-final` → `f2s-kb-build`.
- Implement a spec in `.Knowledge/req-docs/*.md` with `implement-tech-design`.
- Maintain topics with `f2s-kb-fix`, `f2s-kb-feat`, `f2s-kb-sync` or `f2s-kb-merge`.
- `f2s-req-plan` always creates a checklist for planning and implementation.
- `changeTracking.*` controls when `f2s-task` saves progress in `.task/` for later sessions.
- Use `f2s-kb-upgrade` for template upgrades. If the update leaves topics unchanged, `flow2spec init` alone refreshes templates and routing.

| | Draft (初稿) | Final (终稿) |
|--|---|---|
| Purpose | Extracts from source files | Structured input for the knowledge base |
| Structure | Source list, per-module summary, pending items | Core concepts, business rules, key flows, interfaces |
| Unverified details | Marked as pending | Omitted until confirmed |

## 6. Collaboration

The team shares `.Knowledge/` through Git. Each topic has an integer `revision` to detect concurrent edits.

### 6.1 Task loop: a local TASK_ROOT per developer

Agents only read and write tasks in the current `TASK_ROOT`.

- With `collaboration.syncActiveTasks=true` (default), `.gitignore` excludes only `.task/completed/` and `.task/*/completed/`. You can commit `active/`, `todo.json` and `kb-delta.json` with the code.
- With `collaboration.syncActiveTasks=false`, all of `.task/` stays local.
- With `collaboration.enabled: true` (default), tasks live in `.task/<developerId>/`. Flow2Spec checks `collaboration.developerId`, Git email and Git username in order. If none is available or collaboration is disabled, tasks use the legacy `.task/` root.

To resume on another machine, use the same `developerId` on both machines, preferably via `git config user.email`. Run `flow2spec doctor` to check the source of the ID and `TASK_ROOT`.

Task files may be local or uncommitted. Check commits, PRs, `.Knowledge/` diffs and milestones for team progress.

### 6.2 Knowledge loop: structured deltas and optimistic locking

Each topic carries `revision: N` in its frontmatter. A knowledge-producing skill writes a `kb-delta.json` that records the revisions it read and one of four allowed change types: `appendBody`, `replaceBody`, `updateFrontmatter`, or `createTopic`.

```text
flow2spec kb check -> status -> plan -> apply -> build -> check
```

`plan` compares `baseRevisions` with the current topic revisions. If they match, `apply` writes the changes, increments the revisions and updates routing. Otherwise, `plan` returns `mergeable: false` with the conflicting topics and revisions. Run `git pull`, reread the topics, revise the delta and rerun `plan`.

This is a topic-level lock. Two unrelated edits to different sections of the same topic still conflict. Direct topic edits also bypass the revision preflight, so the `f2s-kb-*` workflows use deltas.

[Team Collaboration](./team-collaboration.md)

## 7. Agent Execution Model

Execution settings come from `flow2spec.config.json` at the repository root.

[Usage guide §1](./usage-guide.md) · [Design principles §§4, 5.1](./design-principles.md)

### 7.1 Primary/Sub Agent Responsibility Division Principle

For skills governed by `subAgent`, setting it to `false` keeps work in the main session. See [Design principles](./design-principles.md) for the fixed roles in `f2s-doc-milestone`.

With `subAgent: true` (default), the primary agent can delegate work when the skill’s criteria are met.

| Role | Responsibility Boundary |
|---|---|
| Primary agent | Plans and assigns work, combines results and checks consistency |
| Sub-agent | Handles one module, document or topic and returns results in the requested format |

### 7.2 Verification Ownership Principle

The table applies when `switchAgentVerification: true` (default) and the current `f2s-*` step explicitly uses this setting. Otherwise, the agent that made the change verifies it.

| Writer | Verifier | Prerequisite |
|---|---|---|
| Sub-agent writes | Primary agent verifies | No additional conditions |
| Primary agent | Sub-agent | Requires `subAgent: true` and an assigned subtask. Otherwise the primary agent verifies its own work. |

### 7.3 Change Tracking (changeTracking)

`changeTracking` controls which skills save a checklist for later sessions. Each flag works independently.

```json
{
  "changeTracking": {
    "feat": true,
    "fix": false,
    "implement": true
  }
}
```

- When enabled, the skill checks `todo.json` in the current task root (`.task/todo.json` in single-root mode), creates or resumes a task, then archives it in `completed/` on completion.
- In a new session, a keyword match triggers `f2s-task` (`alwaysApply`) to load the remaining checklist and skill context.
- `f2s-req-plan` always creates a checklist.

## 8. Related documents

- [Flow2Spec Introduction](./Flow2Spec-Introduction.md)
- [Usage Guide](./usage-guide.md)
- [Commands Reference](./commands-reference.md)
- [Directory Conventions](./directory-conventions.md)
- [Usage Scenarios](./usage-scenarios.md)
- [Team Collaboration](./team-collaboration.md)
- [Project Milestones](./milestones.md)
