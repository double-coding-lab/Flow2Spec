---
name: f2s-git-commit
description: Use file fingerprints to backfill only unsynced changes before committing. Quick commit skips coverage. Show the subject and commit directly. Pull requires permission. Triggers include f2s-git-commit, 提交代码, 快捷提交, git commit, 帮我提交, quick commit and commit code.
---

> Execution scope: this skill performs Git operations for the user. Do not use `git add -A` / `git add .`, do not skip hooks (`--no-verify`), and do not push automatically. Before any `git pull` / `git fetch` operation that merges into local work, obtain explicit user confirmation for the "pull". `git commit` does not require a separate confirmation round (see Steps 3-4). When the user explicitly asks for "快捷提交", skip only Step 2, the knowledge-base coverage check; all other safety steps still apply.

## Orchestration (main / sub agent)

- The semantics of `subAgent` / `switchAgentVerification` use the unified entry as the only source of truth: **Cursor/Claude** read the config-root `rules/f2s-flow2spec-unified-entry.*`; **Codex** reads `.codex/topics/f2s-flow2spec-unified-entry.md`.
- This skill is performed entirely by the main agent (**pull confirmation** cannot be delegated to a sub agent; `git commit` does not require a separate user-confirmation round; see Steps 3-4).

# f2s-git-commit (Commit Code)

## Mandatory Flow

### Quick Commit Mode

When the user explicitly says **"快捷提交"**, **"快速提交"**, or **"quick commit"** in this turn, enter quick commit mode:

- Skip **Step 2: Knowledge-base coverage check**. Do not read `.Knowledge/topics/` / `.Knowledge/stock-docs/` for coverage judgment.
- Do not prompt the user to run `f2s-kb-sync` / `f2s-kb-feat` first.
- **Do not skip** Step 1 change reading and conflict-marker checks.
- **Do not skip** Step 3 commit-message generation and display.
- **Do not skip** Step 4 precise `git add <file list>`, normal `git commit`, and Git hooks.
- **Do not** use `git add -A` / `git add .` / `--no-verify` / automatic push because this is a quick commit.

### Step 1: Read Changes (Read-Only)

```bash
git status --short
git diff HEAD
```

- Distinguish three file categories from `git status --short`:
  - **Staged**: already `git add`ed, prefixes such as `M `, `A `, `D ` (first column non-empty)
  - **Unstaged**: tracked but not added, prefixes such as ` M`, ` D` (second column non-empty)
  - **Untracked**: `??` prefix, new files not tracked yet
- If all three categories are empty (nothing to commit), tell the user and stop.

**Conflict check (required, before everything else)**:

Scan all changed file contents. If any file contains conflict markers `<<<<<<<`, `=======`, or `>>>>>>>`, stop immediately and report:

```
❌ Unresolved merge conflict detected:
  - <file path>

Please resolve the conflict before committing.
```

**Task-file sync and security check (only when pending files include `.task/**`)**:

1. Read `collaboration.syncActiveTasks` from `flow2spec.config.json` (default `true`). If it is `false` but `.task/**` changes still appear, the root `.gitignore` is not taking effect; stop and ask the user to fix the ignore rules. Do not commit task files.
2. Scan the `.task/**` files to be committed (especially `user-todos.md` / `context.md` / `todo.json` / `kb-delta.json`) for sensitive data: passwords, tokens, secrets, API keys, private keys, database connection strings, and internal addresses. On a hit, stop, list the file and line, and ask the user to remove it or replace it with a placeholder. Do not commit.
3. When the check passes, commit `.task/**` together with the code; also commit the deletion diff produced by archiving a task. Mention which task files were synced in the closing note.

### Step 2: Knowledge-Base Coverage Check (Required by Default; Skipped for Quick Commit)

If in **quick commit mode**, skip this step and mention in the Step 5 closing note that "the knowledge-base coverage check was skipped according to quick commit mode."

**First check whether `.Knowledge/` exists:**

- If `.Knowledge/manifest-routing.json` does not exist: skip this step, mention in Step 5 that "the project has not initialized the Flow2Spec knowledge base; consider running flow2spec init", and continue to Step 3.

**Skip rule: Changes are pure documentation / knowledge base itself** (evaluated before running the coverage check)

If **every** pending file collected in Step 1 matches one of these patterns, skip this step directly (in Step 5, note "changes are pure docs; coverage check skipped"):

- `.Knowledge/**` (you're editing the knowledge base itself; checking coverage against itself is meaningless)
- `docs/**` / `docs/en/**`
- `README*.md` / `LICENSE` / `CHANGELOG*`
- `.claude/**` / `.cursor/**` / `.codex/**` (agent config roots; distributed by `flow2spec init` and unrelated to business capability coverage)
- `.task/**` (personal task working state; whether it travels with the code is controlled by `collaboration.syncActiveTasks`)
- `presentations/**` / `assets/**` / other pure static resources

**Any** file falling under `src/` / `lib/` / `cli.js` / `templates/` / business code directories disables this shortcut; continue to the coverage check.

**Filter by file fingerprints**

1. Start with `flow2spec kb pending --json`. Append `-- <project-relative paths...>` for a scoped commit. Use the default worktree view for files to be staged in full. For staged-only commits or partial staging, use `--staged` and compare `git diff --cached`. Check mixed scopes separately. Include the related KB files in the commit.
2. If `pending` is empty and `hasDeltas=false`, go directly to Step 3. Skip full KB validation, topic reads and semantic analysis. Keep Git diff, conflict and hook checks. If unavailable, unsupported or uncertain, check the actual commit diff.
3. Otherwise run `flow2spec kb status --json` to check validation, routingDrift and active deltas. Process only clearly attributable unapplied deltas for this commit. Analyze only `pending` paths for missing facts. Skip `covered`. Retain the token to avoid rescanning.
4. Follow “Automatic KB sync after implementation” in `f2s-flow2spec-unified-entry` for `plan → apply → build → check` or verify existing coverage. Run `flow2spec kb record <token> [--staged] -- <pending paths...>` in the same view. For the staged view stage the relevant KB edits first. Recheck changed snapshots. Stop on unclear ownership, conflicts or validation failures.
5. Refresh the commit scope and check conflicts after backfill. For partial staging or changed content, rerun `kb pending --staged --json` on the final index and handle additional differences. Preserve unrelated working changes.

### Step 3: Generate a Commit Message Draft (Required)

Generate the message from the actual commit scope, using `git diff --cached` for partial staging.

#### First-Line Format (Required): Type Emoji + Conventional Commits

The **first line** must satisfy all of the following:

1. **Start with one emoji** corresponding to the `type` table below. **Do not** stack multiple decorative emojis.
2. Follow it with **one ASCII space**, then lowercase **`type`**, an English colon `:`, **one space**, and a short Chinese or English summary.
3. **Optional scope**: use Conventional `type(scope):`, directly after `type` and before the colon, for example `🐛 fix(auth): fix lost login state`.
4. Recommended total first-line length: **<= 72 characters** (including emoji). If too wide, shorten the description first.

**Recommended template (single line)**:

```text
<emoji> <type>[(scope)]: <summary>
```

Omit the parentheses segment when there is no scope, for example: `🚀 feat: add cache warmup`.

**`type` -> first-character emoji (use exactly from this table for searchability and release notes)**:

| `type` | emoji | Typical scenario |
|--------|--------|----------|
| `feat` | 🚀 | New feature or user-visible capability increment |
| `fix` | 🐛 | Bug fix or production/test issue |
| `docs` | 📚 | Docs only, comments, README, knowledge-base body content |
| `style` | 💄 | Pure formatting, indentation, semicolons, and layout with no behavior change |
| `refactor` | ♻️ | Refactor, rename, structural change with no behavior change |
| `perf` | ⚡ | Performance optimization |
| `test` | 🧪 | Tests, stubs, snapshots |
| `build` | 🏗️ | Packaging, dependencies, compile scripts, artifacts |
| `ci` | 👷 | CI config, pipelines, automation scripts |
| `chore` | 🔧 | Miscellaneous maintenance or tooling not build/ci |
| `revert` | ↩️ | Revert a commit |

**Examples**:

```text
🚀 feat: support activity cache warmup
🐛 fix(coupon): correct coupon window boundary condition
📚 docs: add QConfig notes for shared modules
♻️ refactor: extract group-buying validation
🔧 chore: upgrade ESLint config
```

**Body (optional)**: from the second line onward, use paragraphs or list items. **Do not require** an emoji on each body line. Use `- ` for list items if needed.

**If the user already provided the first line**: if it already contains one table emoji and the emoji matches the `type`, respect the user's wording. If it has only `type:` without an emoji, **add the emoji** before Step 4.

**Confirmation strategy for `git commit` (required)**:

- In the **same assistant reply**: **first** show the finalized commit message **first line** (and optional body), then immediately execute Step 4 (`git add` item by item + `git commit`). **Do not require** the user to reply "confirm" before committing.
- If the user already provided a compliant commit message in this turn, use it directly and enter Step 4, but still **repeat the first line** before committing.
- If the user explicitly says "change the commit message / use another type": revise it, then under the same strategy **show and commit** without adding a "please confirm" gate.

### Step 4: Execute the Commit (Immediately After Showing the Message)

Use the file list refreshed after Step 2 for all three categories.

```bash
# 1. Unstaged files: add first
git add <unstaged file list>

# 2. Untracked files: add first
git add <untracked file list>

# 3. Staged files: already added; no need to add again

# Execute commit
git commit -m "<final full commit message from Step 3>"
```

- Stage the Step 1 scope plus relevant KB changes from Step 2. Stage only relevant hunks for mixed files. Never use `git add -A` or `git add .`.
- If a pre-commit hook fails: output the full error, ask the user to fix it and trigger this skill again, and **do not** bypass it with `--no-verify`.
- If commit succeeds: read the commit hash (`git rev-parse --short HEAD`) and proceed to Step 5.

### Step 5: Closing Note

```
✅ commit <hash> complete
   <commit message first line>

[If coverage ran] Report synced or covered topics.

[If Step 2 was skipped because .Knowledge does not exist]
💡 This project has not initialized the Flow2Spec knowledge base. To enable it, run: flow2spec init

[If Step 2 was skipped by quick commit]
⚡ The knowledge-base coverage check was skipped according to quick commit mode.

[If skip rule matched: pure-doc changes]
📄 Changes are pure docs / knowledge base itself; coverage check skipped.

[If this commit includes .task/ files]
📌 Synced <N> in-progress task file(s). On another computer, pull and resume with the same developerId resolution; never write credentials into task files.
```

## Constraints

- Do not use `git add -A` / `git add .`; add only confirmed changed files.
- Do not use `--no-verify`; if a hook fails, fix and retry.
- Do not `--amend` a pushed commit unless the user explicitly asks.
- Do not push automatically. Stop after the commit completes.
- Backfill automatically before proceeding. Quick commit skips coverage checks.
- **`git pull` / `git pull --rebase` / `git fetch` followed by merge operations that modify the current branch working tree**: you **must** explain the purpose and risk first and obtain explicit user confirmation for the **pull** (for example the user replies "confirm pull") before executing it. **Do not** silently pull as part of committing.
- **`git commit`**: a separate user reply of "confirm" is **not required**; however, it is **forbidden** to commit without showing the proposed first line in the same reply first.
- The commit-message **first line** must follow the **emoji + type** format in Step 3 (keep a user-provided compliant line as-is).
- If merge-conflict markers exist, stop and do not continue.
- Whether `.task/**` enters the commit is controlled by `collaboration.syncActiveTasks`; when it is `false`, do not commit `.task/`. The sensitive-data scan is mandatory before committing task files.

## Completion Self-Check

1. Did Step 1 check merge conflicts? Must be yes.
2. Were staged / unstaged / untracked files distinguished? Must be yes.
3. Was `git add -A` / `git add .` used? Must be no.
4. Was coverage checked against actual changes or skipped for quick commit, missing initialization or docs-only work?
5. Was the Step 3 commit message generated from actual `git diff` content? Must be yes, not only `--stat`.
6. Was the proposed first line **shown in the same reply** before executing commit? Must be yes; do **not** require the user to separately "confirm commit".
7. Does the commit-message **first line** match `<emoji> <type>[(scope)]: <summary>`, with emoji and type consistent with the table? Exceptions such as merge revert must be explained when shown.
8. If pre-commit failed, was the hook bypassed? Must be no.
9. If pending files include `.task/**`, was `syncActiveTasks` checked, was the sensitive-data scan completed, and does the closing note list the synced task files?
10. After backfill, was the commit scope refreshed to include the relevant KB edits?
11. If this flow ever needed `git pull`: was explicit confirmation for **pull** obtained before running it? Must be yes; if not involved, mark N/A.
