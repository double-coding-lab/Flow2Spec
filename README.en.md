# Flow2Spec

<p align="center">
  <strong>Automatic knowledge sync for AI coding agents.</strong>
</p>

Flow2Spec gives coding agents a shared knowledge base in `.Knowledge/`. Once a change passes verification, the agent updates the affected topics and index.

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

Run these commands in the project root.

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

For a one-off setup, run `npx @double-coding/flow2spec@latest init`.

DeepSeek Harness supports a [native plugin](https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness). Without it, run `flow2spec init dsh`.

Select your coding assistant during setup. Look for `flow2spec.config.json` and `.Knowledge/manifest-routing.json` in the project root. Run `flow2spec doctor` to check the configuration and knowledge base.

If your project already exports orders, try this request in your coding assistant.

> Reduce the retry limit for order export timeouts from five to three. Fail immediately on permission errors. Add tests for both cases.

After verification, use `git diff -- .Knowledge/` and `git status --short` to review updated topics and new files. In a new session, ask “How many times can an order export run if every attempt times out?” Expect **four attempts** including the first run and up to three retries. A permission error should end the job after one attempt.

## Features

| Task | Behavior |
| --- | --- |
| Development | Load the relevant topics and their dependencies. |
| Questions | Read the latest summary without writing to the repository. |
| Commits | `/f2s-git-commit` uses file fingerprints to check only unsynced changes. |
| Collaboration | Resume committed tasks on another device. `collaboration.syncActiveTasks` is on by default. |

## Common skills

| Command | Purpose |
| --- | --- |
| `/f2s-req-clarify` | Resolve open requirements. |
| `/f2s-req-tech` | Draft a technical design. |
| `/f2s-kb-feat` | Add a capability and update project knowledge. |
| `/f2s-kb-fix` | Fix behavior and correct the matching knowledge. |
| `/f2s-kb-sync` | Document existing behavior in `.Knowledge/`. |
| `/f2s-kb-add <path>` | Import an existing module or document set. |

Use `/f2s-doc-arch` for an architecture overview or import selected modules directly.

```text
/f2s-kb-add src/services/product-review src/functions/batch-rescore
```

## Knowledge routing

The assistant matches a request to a topic and loads its prerequisites. For example, the export topic specifies which errors qualify for retries. The scheduler topic explains whether the limit includes the initial attempt. If the summaries leave a question open, the assistant checks the source documents or code.

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Flow2Spec routes a natural language coding request into compact project facts before code edits">
</p>

## Documentation

[Upgrade guide](./docs/en/upgrade-guide.md) · [Example conversations](./docs/en/usage-scenarios.md) · [Directory conventions](./docs/en/directory-conventions.md) · [Architecture and principles](./docs/en/architecture.md) · [Team collaboration](./docs/en/team-collaboration.md) · [Design principles](./docs/en/design-principles.md) · [Project milestones](./docs/en/milestones.md) · [Flow2Spec 基础介绍](./docs/Flow2Spec基础介绍.md) · [Product website](https://double-coding-lab.github.io/Flow2Spec/en/)

## License

[MIT](./LICENSE)
