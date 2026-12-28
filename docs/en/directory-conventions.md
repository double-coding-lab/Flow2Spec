[中文](../目录与路径约定.md) | [English](./directory-conventions.md)

# Directory and Path Conventions

## Directory boundaries

- `.Knowledge/` stores project knowledge and routing data.
- `.task/` stores task progress.
- The config root (`.cursor/.claude/.codex/.dsh`) holds rules and skills.

[Architecture §§1–2](./architecture.md)

## Directory Responsibilities

| Path | Responsibility |
| --- | --- |
| `.Knowledge/stock-docs/` | **L3** Architecture, final drafts, reference documents |
| `.Knowledge/req-docs/` | **L3** Requirement clarification, technical proposals |
| `.Knowledge/topics/` | **L2** Topic summaries (hard constraints, boundaries, pointers) |
| `.Knowledge/template/` | Templates for final drafts / technical proposals |
| `.Knowledge/index.md` | Human-readable index |
| `.Knowledge/manifest-routing.json` | **L0** Machine-readable routing skeleton (task/topic/`topicDependencies`/`topicMetadata`) |
| `.Knowledge/matchers/*.json` | **L1** Keyword fragments (`id` plus `includeAny`/`includeAll` qualifiers and `excludeAny`/`excludeAll` vetoes); **match** reads one shard via `matcherPath` |
| `.Knowledge/migration-report.md` | Migration comparison table and deletion path list written by the historical `f2s-kb-migrate` skill (removed from the package; existing files may be kept) |
| `.task/` | Created when the relevant `changeTracking.*` flag is enabled or `f2s-req-plan` runs. Collaboration mode groups tasks by `<developerId>/`. |
| `Config Root/rules/` | Rule files (Cursor `.mdc`, Claude `.md`) |
| `Config Root/skills/` | Skill definitions (`SKILL.md`) |
| `Config Root/template/` | (Deprecated) No longer written to; historical directories may be cleaned up |
| `AGENTS.md` | Codex repository entry point with reading order, settings and available skills |
| `.codex/topics/` | Detailed rules loaded on demand by Codex |
| `.codex/skills/` | Project skills for Codex, grouped by skill name |
| `.codex/AGENTS.md` | Points to `AGENTS.md` at the repository root |
| `.dsh/AGENTS.md` | DeepSeek Harness directory pointer; the complete project entry remains root `AGENTS.md` |
| `.dsh/topics/` | Long-form rule mirrors loaded on demand by DeepSeek Harness |
| `flow2spec.config.json` | Project root configuration, controls `subAgent`, `switchAgentVerification`, `changeTracking` (nested object with `feat` / `fix` / `implement` sub-items), and `collaboration.syncActiveTasks` |

See [Usage guide §1](./usage-guide.md) for tool-specific paths. Use `Read(flow2spec.config.json)` to check the current settings.

## Path Constraints

1. Use `f2s-*` skills to maintain `.Knowledge/topics`.
2. `f2s-kb-build` reads from `.Knowledge/stock-docs` and updates `.Knowledge/topics`, `.Knowledge/index.md`, `.Knowledge/manifest-routing.json`, `.Knowledge/matchers/*.json`.
3. Implementation tasks read specs from `.Knowledge/req-docs/*.md`.
4. `manifest-routing.json` and `matchers/*.json` are maintained by `f2s-*` skill workflows; `.Knowledge/manifest-matchers.json` is no longer used (`flow2spec init` will delete legacy files).
5. `flow2spec init` updates `.gitignore` according to `collaboration.syncActiveTasks` and preserves existing rules. By default, it excludes only `.task/completed/` and `.task/*/completed/`.

## Task layouts

| Mode | Condition | Paths |
| --- | --- | --- |
| **Legacy single root** | `collaboration.enabled: false`, or no developerId can be resolved | `.task/todo.json`, `.task/active/`, `.task/completed/` |
| **Isolated by developerId** | `collaboration.enabled: true` (default) and an id is available | `.task/<developerId>/todo.json`, `.task/<developerId>/active/`, `.task/<developerId>/completed/` |

Directories in `active/` use the task name. Archived directories in `completed/` use `<YYYYMMDD>-<task-name>`.

`syncActiveTasks` leaves `TASK_ROOT` unchanged. Set it to `true` to track `active/`, `todo.json` and `kb-delta.json` in Git, or `false` to keep all of `.task/` local. To resume on another machine, use the same `developerId` on both machines, preferably via `git config user.email`.

### How developerId is resolved

Flow2Spec takes the first usable value in this order:

1. `flow2spec.config.json` -> `collaboration.developerId`. A non-empty explicit value that cannot be normalized to ASCII fails with a clear error instead of silently falling back.
2. The part before `@` in `git config user.email`.
3. `git config user.name`.
4. If none is available, use the legacy single root.

For Git-derived identities, a non-ASCII value becomes a stable `dev-<first 8 chars of sha256>` id and produces a warning. Teams should still prefer an explicit, readable id.

Even on a shared machine, agents may access only the current `TASK_ROOT`. Both machines must resolve the same `developerId` to resume a task.

### Migrating from the legacy layout

Flow2Spec does not move existing legacy tasks automatically because it cannot know who owns them. After the team confirms ownership, move `active/` and `completed/` into the intended `.task/<developerId>/` directory manually.

## Topic Metadata

`manifest-routing.json.topicMetadata` is machine-readable governance metadata for topics. It is only used for inventory, filtering, routing audits, upgrade gap checks, and reading expectations; it does not participate in matcher hits, does not decide whether a topic is read, is not a source of execution constraints, and must not drive `topicId` or filename changes. Execution constraints always come from explicit requirements in `AGENTS.md`, rules, skills, or topic bodies.

`topicMetadata` is independent from `topicPaths`, and each key must be a topicId already present in `topicPaths`. When creating a new topic, metadata may be written if there is clear evidence; classification alone must not create, rename, or split topics.

| Field | Values | Meaning |
| --- | --- | --- |
| `primary` | `feature` / `module` / `config` / `policy` | Single primary classification. Read the topic body and write the type that best represents its core content. |
| `tags` | Array of `feature` / `module` / `config` / `policy` | Optional secondary classes; values must not repeat `primary`. |
| `confidence` | `manual` / `inferred` | `manual` means human-confirmed; `inferred` means evidence-backed inference. When evidence is insufficient, do not write metadata and list it as pending confirmation in the summary. |

Type meanings:

| Type | Reading expectation |
| --- | --- |
| `feature` | Landed business or product capability background |
| `module` | Directory, package, module boundary, and engineering structure |
| `config` | Configuration items, switches, defaults, initialization parameters |
| `policy` | Process, rule, constraint, gate, prohibition, agent orchestration, skill step |

## Topic Granularity

A topic is a routing summary plus key boundaries; details belong in `stock-docs/`. Consider splitting into a main topic plus independently matchable sub-topics when its stock-doc exceeds 300-500 lines, matcher `includeAny` exceeds 12 terms, or the body spans more than 3 unrelated responsibility areas.

## Related Documents

- [Usage Guide](./usage-guide.md)
- [Commands Reference](./commands-reference.md)
- [Architecture](./architecture.md)
- [Team Collaboration](./team-collaboration.md)
- [Usage Scenarios](./usage-scenarios.md)
- [Project Milestones](./milestones.md)
