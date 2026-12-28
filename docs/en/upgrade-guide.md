# Flow2Spec Upgrade Guide

## Current update policy (CLI 3.6.5 onward)

The CLI declares a caret Core range such as `^3.8.2`, allowing compatible Core releases independently. Existing CLI dependency declarations stay unchanged until users update the CLI once.

- `flow2spec update --core` retains the current CLI version, refreshes its compatible Core, and verifies the actually resolved version.
- `flow2spec update --cli` refreshes the latest CLI and its compatible Core; use it to enter a new compatibility range.
- Installed dependencies do not change silently; lockfiles retain resolved versions. After template updates, run `flow2spec init <agents...>` and compare `projectRev` / `pkgRev` for knowledge upgrade.

### Which update does this project need?

Run `flow2spec version` and `flow2spec update --check` in the project root. Record the CLI, the Core version actually loaded and the template version. Run `flow2spec version` again after updating.

| Change | Action | How to verify |
| --- | --- | --- |
| Core only, same templates | Update Core, then run `flow2spec init` for the existing clients to refresh hooks. | Core has changed and the template version is the same. |
| Template update | Run `flow2spec init` and inspect `projectRev` and `pkgRev` in `.Knowledge/manifest-routing.json`. | If equal, setup is complete. Otherwise run `/f2s-kb-upgrade` in the assistant and validate again. |
| Legacy V1 layout | Follow the migration steps in the FAQ first. | Verify the project after migrating to the current layout. |

The version numbers below describe a historical migration. For a current installation, check the effective versions and the result of `flow2spec kb check --strict`.

## Historical migration example (CLI 3.6.2 / Core 3.7.2 / Template 3.6.2)

Each route in `manifest-routing.json` uses the topic’s frontmatter `summary` for initial matching.

## Version matrix

| Dimension | Example version | Notes |
| --- | --- | --- |
| CLI (`@double-coding/flow2spec`) | 3.6.2 | historical release; see the current update policy above |
| Core (`@double-coding/flow2spec-core`) | 3.7.2 | installed automatically with the CLI, no separate action needed |
| Template Version | 3.6.2 | templates carry topic-layer changes (projectRev 3) |
| Qoder plugin | 3.7.2 | self-built (`npm run build:qoder-plugin`), named after the Core version |

## New users (first-time setup)

### Option 1: CLI (Codex / Cursor / Claude / DSH)

```bash
npm install -g @double-coding/flow2spec
flow2spec init   # Select one or more clients at the prompts
```

Installing the CLI automatically brings Core within its dependency range; no separate install is needed. Init enables the bundled knowledge templates and summary-based first-pass recall.

### Option 2: Qoder plugin (self-built install)

The Qoder plugin marketplace hosts official plugins only; build the Flow2Spec plugin yourself and install it locally:

1. Clone the repository and build the plugin package:

   ```bash
   git clone https://github.com/double-coding-lab/Flow2Spec.git
   cd Flow2Spec && npm install && npm run build:qoder-plugin
   # produces output/flow2spec-3.7.2.zip
   ```

2. In Qoder's plugin management, choose local install and import the zip;
3. On first use in a project, run `flow2spec init plugin` as prompted (plugin mode: initializes only the knowledge base and config, writes no client directories).

Use `f2s-kb-build` for finalized documents or `f2s-kb-add` for existing modules.

## Existing users (projects with `.Knowledge`)

Template 3.5.0 → 3.6.x **includes topic-layer changes** (projectRev 2 → 3), so updating the packages alone is not enough — run one knowledge-base upgrade. Three steps:

### Step 1: Update the package

Update to the latest CLI and its compatible Core:

```bash
npm install -g @double-coding/flow2spec@latest
flow2spec version   # confirm CLI 3.6.2 / Core 3.7.2
```

Once on 3.6.2 or later, future upgrades can also use `flow2spec update --cli` (it verifies the effective Core version and auto-repairs a broken dependency tree by reinstalling).

**Qoder plugin users**: pull the latest code and rebuild the plugin package (`npm run build:qoder-plugin`, producing `output/flow2spec-3.7.2.zip`), then re-import it in Qoder's plugin management; no global npm package needed.

### Step 2: Upgrade the knowledge base

In your project session, tell the agent:

```text
f2s-kb-upgrade
```

1. Run `flow2spec init` to refresh templates and routes while preserving existing project knowledge.
2. `kb build --fix-topics` fills in frontmatter skeletons for existing topics;
3. Use `kb check --strict` to locate missing or placeholder summaries. Write each `summary` from the topic body and run `kb build` to refresh routes.
4. Writes back `projectRev` and prints an upgrade summary.

No manual edits to any `.Knowledge` file are needed.

### Step 3: Verify

```bash
flow2spec version          # CLI 3.6.2 / Core 3.7.2 / Template 3.6.2
flow2spec kb check --strict   # expect: knowledge check: ok, no summary warnings
```

Then try one natural question (e.g. "where do the prototypes / requirement docs of this project live") and confirm the agent hits the right topic.

## FAQ

**Q: Does a Core release require a CLI release?**
Not within the compatibility range. CLI 3.6.5 onward uses a caret range; run `flow2spec update --core` for compatible Core releases, or update to a supporting CLI before entering a new compatibility range.

**Q: On an older CLI, `flow2spec update --core` said "updated" but `flow2spec version` did not change?**
A known defect in CLI ≤ 3.6.1: that command installed Core globally at the top level while the CLI loads a nested copy. Reinstall the CLI once (`npm uninstall -g @double-coding/flow2spec && npm install -g @double-coding/flow2spec@latest`). Current update commands refresh the CLI dependency tree, verify the effective Core version, and fail if verification does not pass.

**Q: Will the upgrade overwrite the knowledge base I already wrote?**
No. The init run by `f2s-kb-upgrade` is incremental and only updates template-owned routing structure and rules; your business content in `stock-docs` / `req-docs` / topic bodies is untouched. `--reset-knowledge` is used only when you explicitly ask for an overwrite reset.

**Q: Can I just update the packages and skip `f2s-kb-upgrade`?**
Check whether templates changed and compare the revisions after initialization. Core-only updates and matching revisions can skip the full upgrade. In the historical migration above, installing packages alone leaves missing or placeholder topic summaries, which affects initial matching. Complete the upgrade and check for warnings in that case.

**Q: My project is still on the very old V1 layout (no `.Knowledge/manifest-routing.json` shards)?**
V1 auto-migration has been removed from the package. First do a one-time migration with the historical `@double-coding/flow2spec@3.4.x` (or move things into the `.Knowledge` shape manually), then run `f2s-kb-upgrade` on the latest version.

**Q: I told the agent `f2s-kb-upgrade` and it just replied "everything is up to date" and did nothing?**
A known misjudgment in older skills (Template ≤ 3.6.0): they only compared "installed packages vs npm" and never checked "project knowledge base vs package templates" — an old project right after a package upgrade hits exactly this. Fixed since Template 3.6.1 (a project-side alignment check is now mandatory before stopping). If you hit it during the first upgrade of an old project, just be more explicit:

```text
f2s-kb-upgrade, force the full flow: run flow2spec init first, then kb build --fix-topics and kb check --strict, and rewrite summaries per 3a.8
```

**Q: After upgrading, git shows lots of changes under `.cursor/` and `.codex/` — is that normal?**
Review rule and skill changes with `git diff -w`, including the removal of `f2s-kb-migrate`. Upgrades affect `.Knowledge/`, client configuration directories, `AGENTS.md` and `flow2spec.config.json`. Keep these changes separate from application code. The manifest `version` is the template version (3.6.2 in this example), independent of Core.

**Q: After upgrading, my commit is blocked by `kb check` reporting routing drift?**
The manifest and topics are out of sync (usually after hand-editing the manifest). Ask the agent to run `flow2spec kb build` once (idempotent) and it self-heals.
