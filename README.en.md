# Flow2Spec

<p align="center">
  <strong>Automatic knowledge sync for AI coding agents.</strong>
</p>

Flow2Spec stores project rules in `.Knowledge/`. After verifying a code change, your agent summarizes the new behavior and updates the index.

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

## Quick start

```bash
npm install -g @double-coding/flow2spec
flow2spec init

# Without a global install
# npx @double-coding/flow2spec@latest init

# DeepSeek Harness · https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness
# Project-level adapter without the plugin:
flow2spec init dsh
```

> Limit order export retries to three and test the boundary cases.

## Features

| Task | Behavior |
| --- | --- |
| Development | Load the relevant topics and dependencies. Update affected topics after verification. |
| Questions | Read the latest summary without writing to the repository. |
| Commits | `/f2s-git-commit` uses file fingerprints to check only unsynced changes. |
| Collaboration | Share topics. Enable `collaboration.syncActiveTasks` to resume active tasks across devices. |

## Common skills

| Command | Purpose |
| --- | --- |
| `/f2s-req-clarify` | Clarify missing requirements until the change is unambiguous. |
| `/f2s-req-tech` | Turn confirmed requirements into an implementation-ready technical proposal. |
| `/f2s-kb-feat` | Add a capability and update project knowledge. |
| `/f2s-kb-fix` | Fix behavior and correct the matching knowledge. |
| `/f2s-kb-sync` | Backfill existing functionality in `.Knowledge/`. |
| `/f2s-kb-add <path>` | Import an existing module or document set. |

Run `/f2s-doc-arch` to map the repository, or import specific modules.

```text
/f2s-kb-add src/services/product-review src/functions/batch-rescore
```

## Knowledge routing

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Flow2Spec routes a natural language coding request into compact project facts before code edits">
</p>

## Documentation

[Directory conventions](./docs/en/directory-conventions.md) · [Architecture and principles](./docs/en/architecture.md) · [Team collaboration](./docs/en/team-collaboration.md) · [Design principles](./docs/en/design-principles.md) · [Project milestones](./docs/en/milestones.md) · [Flow2Spec 基础介绍](./docs/Flow2Spec基础介绍.md) · [Product website](https://double-coding-lab.github.io/Flow2Spec/en/)

## License

[MIT](./LICENSE)
