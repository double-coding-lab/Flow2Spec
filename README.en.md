# Flow2Spec

<p align="center">
  <strong>Your knowledge base keeps up with your code.</strong>
</p>

<p align="center">
  <a href="./README.md">中文</a> ·
  <a href="https://double-coding-lab.github.io/Flow2Spec">Live demo</a> ·
  <a href="https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/">Product deck</a> ·
  <a href="./docs/en/Flow2Spec-Introduction.md">Introduction</a> ·
  <a href="./docs/en/usage-guide.md">Usage guide</a> ·
  <a href="./docs/en/commands-reference.md">Commands</a> ·
  <a href="https://github.com/orgs/double-coding-lab/projects/2/views/1">Roadmap</a>
</p>

<p align="center">
  <img alt="npm latest" src="https://img.shields.io/npm/v/@double-coding/flow2spec?label=latest">
  <img alt="node version" src="https://img.shields.io/node/v/@double-coding/flow2spec">
  <img alt="license" src="https://img.shields.io/npm/l/@double-coding/flow2spec">
</p>

Once your coding agent verifies a change, Flow2Spec helps it **summarize the new behavior and update the project knowledge base in the same session**. The next session can read the new rule immediately. No separate sync request or draft approval is needed.

### What happens when the retry limit changes?

| When | What the agent does |
| --- | --- |
| You change the limit from 5 to 3 | After verification, the agent updates the relevant topic in `.Knowledge/` and its index. |
| You start a new session | The agent reads the updated summary, “Retry a failed job up to 3 times.” Ordinary questions leave the knowledge base unchanged. |
| You commit with Flow2Spec | File fingerprints identify changes that still need a review. If only one file changed again, the agent checks that file for missing knowledge. |

```bash
# Recommended: install globally, then initialize
# (keeps the `flow2spec` command available for kb maintenance and upgrades)
npm install -g @double-coding/flow2spec
flow2spec init

# One-off trial without installing (always resolves the latest version):
# npx @double-coding/flow2spec@latest init

# Native DeepSeek Harness plugin:
# https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness
# Project-level adapter without the plugin:
flow2spec init dsh
```

## How a new session finds the right rule

Flow2Spec matches your request to a small set of topics, then reads the relevant rules and their dependencies before editing code.

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Flow2Spec routes a natural language coding request into compact project facts before code edits">
</p>

## What you get

| Layer | What it does | Files |
| --- | --- | --- |
| Knowledge routing | Maps a request to the few topics the agent needs to read. | `.Knowledge/manifest-routing.json`, `.Knowledge/matchers/*.json` |
| Topic shards | Stores project facts such as APIs, limits, locks, data rules, and workflows. | `.Knowledge/topics/*.md` |
| Agent entrypoints | Installs rules and skills for the selected AI coding clients. | client configuration roots, `.dsh/`, `AGENTS.md` |
| Skill workflows | Clarifies requirements, writes specs, implements, fixes, syncs knowledge, and commits. | `f2s-*` skills |
| Team collaboration | In-progress tasks can travel with the code for continuation on another computer, while completed archives stay local; reviewed knowledge is merged through structured deltas and topic revisions. | `.task/<developerId>/`, `.Knowledge/` |

## Built for shared repositories

Flow2Spec separates collaboration state by ownership. Checklists, session context, and user todos live under each developer's `TASK_ROOT`; with `collaboration.syncActiveTasks=true` (the default), in-progress tasks can be committed with the code while `completed/` archives stay local. Confirmed project knowledge remains shared in `.Knowledge/`.

Knowledge-producing skills write a structured `kb-delta.json` instead of editing topic files directly. Before apply, the CLI compares the delta's `baseRevisions` with the topic revisions on disk. Different topics can merge independently; concurrent changes to the same topic stop for a semantic review after the latest branch state is pulled.

Read the full model in [Team Collaboration](./docs/en/team-collaboration.md).

## First use

After initialization, you do not need to document the whole project upfront. Start with the change you actually need. The agent reads the relevant code and existing docs while it works, then saves confirmed project facts back into the knowledge base.

For an existing project, you can ask the agent to draft the project structure first:

```text
/f2s-doc-arch
```

This helps the agent understand the main directories, module boundaries, and existing conventions. It is optional. For a small change, you can start directly from the request.

After `/f2s-doc-arch`, if you already know **which modules the upcoming request will touch**, take one more step and pre-ingest those modules' existing notes, for example:

```text
/f2s-kb-add src/services/product-review src/functions/batch-rescore
```

That way, before you even start the real change, `.Knowledge` already contains: the whole-repo view (from `f2s-doc-arch`) plus the internal constraints of the modules you're about to touch (topic + matcher generated by `f2s-kb-add`). What the agent reads in later turns is focused project facts, not scattered source code.

## Daily development

Most of the time, describe the task in natural language:

```text
Add batch recalculation. It should retry failed items and avoid running the same batch twice.
```

The agent should look for relevant project knowledge first. If something is missing, it should explain the gap, then read the necessary code or ask you a follow-up question. Confirmed facts such as APIs, limits, locks, data rules, and workflows are automatically synced after verification to `.Knowledge`.

A larger change usually follows this path:

```text
describe the requirement
  → agent fills in missing details
  → generate or review the technical spec
  → implement / fix
  → sync verified project facts
  → check only unsynced changes before commit
```

If you already know which workflow you want, use one of the explicit entrypoints below.

## How the knowledge base grows

Flow2Spec's knowledge base is not meant to be finished in one pass. It grows with development:

1. `init` creates the base skeleton.
2. The first time a module matters, the agent reads the relevant code and docs.
3. Confirmed facts from the development process become routable topics.
4. Later similar requests can hit those topics directly instead of searching the whole repository again.

The directories can be read this way:

- `req-docs/`: technical specs and implementation plans for concrete changes.
- `stock-docs/`: stable project background, architecture notes, and imported source material.
- `topics/`: compact facts the agent should actually load.
- `matchers/`: rules that route a user request to the right topics.

## Explicit skill entrypoints

Natural-language requests can select these workflows automatically when intent recognition is enabled. Use the entrypoints below when you want to choose one directly.

| Command | Purpose |
| --- | --- |
| `/f2s-req-clarify` | Clarify missing requirements until the change is unambiguous. |
| `/f2s-req-tech` | Turn confirmed requirements into an implementation-ready technical proposal. |
| `/f2s-kb-feat` | Add a capability and update project knowledge. |
| `/f2s-kb-fix` | Fix behavior and correct the matching knowledge. |
| `/f2s-kb-sync` | Backfill existing functionality in `.Knowledge/`. |
| `/f2s-kb-add <path>` | Import an existing module or document set. |
| `/f2s-git-commit` | Check changed files and knowledge coverage before committing. |

Full references:

- [Usage guide](./docs/en/usage-guide.md)
- [Commands reference](./docs/en/commands-reference.md)
- [Directory conventions](./docs/en/directory-conventions.md)
- [Architecture and principles](./docs/en/architecture.md)
- [Team collaboration](./docs/en/team-collaboration.md)
- [Design principles](./docs/en/design-principles.md)
- [Project milestones](./docs/en/milestones.md)

## When not to use it

Flow2Spec is useful when context drift is expensive. It may be unnecessary for:

- throwaway one-off scripts;
- tiny solo projects where one `CLAUDE.md` is enough;
- teams that will not keep `.Knowledge/` aligned with the code.

## Learn more

- [Flow2Spec Introduction](./docs/en/Flow2Spec-Introduction.md) — product narrative, diagrams, and comparison with ordinary project memory.
- [Flow2Spec 基础介绍](./docs/Flow2Spec基础介绍.md) — Chinese long-form introduction.
- [Product website](https://double-coding-lab.github.io/Flow2Spec/en/) — a website-style guide to Flow2Spec's core capabilities and workflow.

## License

[MIT](./LICENSE)
