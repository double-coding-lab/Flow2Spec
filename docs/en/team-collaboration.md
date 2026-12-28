[中文](../团队协作.md) | [English](./team-collaboration.md)

# Team Collaboration

## 1. Shared and local files

| Content | Typical path | Visibility | Collaboration model |
| --- | --- | --- | --- |
| Personal task state | `.task/<developerId>/` | Members who pull the relevant commits | Resume by developerId; archive completed tasks locally |
| Project knowledge | `.Knowledge/` | Everyone who pulls the repository | Delta merge and Git review |
| Implementation and formal docs | Source code and `docs/` | Everyone who pulls the repository | Branches, PRs, and commits |

Keep unverified assumptions and unfinished checklists in `.task/`. Record verified rules and implementation constraints in the shared `.Knowledge/` directory.

```text
.task/alice/active/...  --produces delta--\
                                           +--> plan/apply --> .Knowledge/ --> Git
.task/bob/active/...    --produces delta--/

personal process (isolated)                   team facts (shared)
```

## 2. Task isolation and TASK_ROOT

Example `flow2spec.config.json` at the repository root

```json
{
  "collaboration": {
    "enabled": true,
    "developerId": "alice"
  }
}
```

Alice uses `.task/alice/` and Bob uses `.task/bob/`. Even after a sync, `f2s-task` restricts the agent to the current `TASK_ROOT`. It cannot scan other developers’ directories for tasks to resume.

### developerId resolution

Flow2Spec uses the first available value:

1. `collaboration.developerId`
2. The part before `@` in Git `user.email`
3. Git `user.name`
4. Legacy single-root `.task/` if none is available

An explicit id must normalize to lowercase `[a-z0-9-]`; an invalid explicit value fails because the user deliberately selected that identity. A non-ASCII Git-derived identity becomes a stable `dev-xxxxxxxx` hash id and produces a warning. A readable explicit id is preferable on shared machines.

### Legacy mode remains supported

The legacy layout is used when `collaboration.enabled` is false or no identity is available:

```text
.task/todo.json
.task/active/<task-name>/
.task/completed/<YYYYMMDD>-<task-name>/
```

Flow2Spec does not move old tasks automatically because it cannot infer ownership. A team should confirm the owner before moving those directories under `.task/<developerId>/`.

## 3. Knowledge changes as deltas

`kb-delta.json` records each operation and the topic revision it was based on.

```json
{
  "taskId": "add-payment-rule",
  "developerId": "alice",
  "baseRevisions": {
    "payment-rules": 3
  },
  "changes": [
    {
      "type": "appendBody",
      "targetTopic": "payment-rules",
      "summary": "Add refund timing",
      "content": "## Refund timing\n\nReturn funds through the original payment method within three business days."
    }
  ]
}
```

`flow2spec kb plan` compares `baseRevisions` with the current topic frontmatter:

- revision is still 3: the delta is mergeable;
- revision is now 4: stop and reread the current topic;
- the target is missing, or a new topic id is already occupied: report a conflict.

The lock is at topic granularity. Two changes to different sections of the same topic still conflict after the first apply. This is conservative by design: two individually reasonable paragraphs can still contradict each other as business rules.

### Allowed change types

| Type | Purpose |
| --- | --- |
| `appendBody` | Append to an existing topic body |
| `replaceBody` | Replace an existing topic body |
| `updateFrontmatter` | Update topic metadata |
| `createTopic` | Create a topic, optionally with a matcher and task route |

Legacy knowledge bases may lack topic revisions. Run `flow2spec kb build --fix-topics` once, inspect the frontmatter diff, then validate with `flow2spec kb check --strict` and commit the migration.

### Delta lifecycle

```text
skill forms a knowledge change
  -> writes kb-delta.json under the active task
  -> plan previews the merge
  -> apply writes topics and routing
  -> build/check validate the graph
  -> .Knowledge/ is committed with the implementation
  -> task is archived locally after its gates pass
```

`plan` does not write files. `apply` plans again immediately before writing, so a stale preview cannot force an outdated change onto disk. The delta stays with the task and can be committed for continuation; the `.Knowledge/` diff holds the confirmed result.

## 4. Workflow

```bash
git pull
flow2spec kb status
```

Knowledge-producing skills such as `f2s-kb-feat`, `f2s-kb-fix`, `f2s-kb-distill`, and `f2s-kb-sync` assemble evidence and write the delta. The CLI decides whether that delta can still merge into the current disk state.

After verifying code changes, the agent automatically runs `plan → apply → build → check`. The default commit flow uses local fingerprints to check only unsynced changes and pending deltas for the current task. On version drift, the agent rereads and replans. Unclear ownership or unresolved conflicts stop the affected writes. The following commands support diagnosis and CI.

```bash
flow2spec kb plan .task/alice/active/add_payment_rule/kb-delta.json
flow2spec kb apply .task/alice/active/add_payment_rule/kb-delta.json
flow2spec kb build
flow2spec kb check --strict
```

After apply, inspect the real `.Knowledge/` diff and commit it with the implementation. Include active tasks and `todo.json` when continuation on another computer is needed.

## 5. Two developers change the same topic

Revision checks read local files. Update your branch before committing.

Suppose Alice and Bob both start from `payment-rules revision: 3`:

1. Alice applies first, advances the topic to revision 4, and pushes.
2. Bob pulls Alice's commit before applying his local delta.
3. Bob runs plan and receives `revision mismatch 3 -> 4`.
4. Bob reads revision 4 and decides whether the two rules should coexist, be rewritten, or replace one another.
5. Bob rewrites the change and its base revision. A successful apply advances the topic to revision 5.

In step 4, reconcile the rules before merging the text.

| Conflict | Appears when | Resolution |
| --- | --- | --- |
| Revision conflict | `kb plan/apply` | Pull, reread the latest topic, rewrite the delta |
| Git conflict | Merge/rebase produces conflict markers | Resolve as a Git conflict; knowledge context files can use `f2s-kb-merge` |

`f2s-kb-merge` does not update stale `baseRevisions`.

## 6. Team conventions

- Use the same Git identity on both machines (preferably the same `git config user.email`). Do not put a personal `developerId` into the tracked `flow2spec.config.json` in a shared repository; an explicit value is appropriate for a single-developer repository.
- Pull before starting; keep a knowledge change and its implementation in the same PR or in traceable commits.
- Keep topics focused. Oversized topics enlarge both the routing surface and the revision conflict surface.
- With `collaboration.syncActiveTasks=true`, ignore `.task/completed/` and `.task/*/completed/`; active tasks can be committed, while `todo.json` remains a personal continuation index. With `false`, the whole `.task/` stays local.
- Prefer delta-producing `f2s-kb-*` workflows for topic changes. Direct edits bypass revision preflight.
- Review the `.Knowledge/` diff before merging. “Mergeable” means structurally safe, not necessarily correct business wording.
- Keep the team on one Flow2Spec version so CLI schemas and templates agree.

## 7. Progress tracking

Committed active checklists provide task context. Formal team progress should come from durable commitments and outputs:

- PRs or draft PRs for current delivery and blockers;
- commits and `.Knowledge/` diffs for actual capability or rule changes;
- `.Knowledge/req-docs/` for approved work waiting for implementation;
- milestones for results spanning multiple commits;
- the team's issue tracker, board, or status reports for owners and deadlines.

Use `.task/active/` for resumable working state and the existing issue tracker for owners, deadlines, and blockers. Completed archives stay local. Archiving a previously committed active task produces deletions that should travel with the next commit.

## 8. Common questions

### If `.task/` can travel through Git, why keep developerId?

Shared workspaces, build machines, and devcontainers can host multiple identities. More importantly, `TASK_ROOT` gives the Agent an enforceable boundary for task continuation.

### Does switching computers restore active tasks?

Commit and push the active task and `todo.json`, then pull them on the other computer (requires `collaboration.syncActiveTasks=true`). Make sure both machines resolve the same Git identity, preferably the same `git config user.email`; the Agent then resumes from the same `TASK_ROOT`. `flow2spec doctor` shows the resolved source.

### How do I keep task files out of Git?

Set `collaboration.syncActiveTasks` to `false`. `flow2spec init` restores the blanket `.task/` ignore rule, and task state stays on the local machine.

### Does `collaboration.enabled: false` disable knowledge collaboration?

No. It only selects the `.task/` layout. Git still controls how `.Knowledge/` is shared.

### Can `kb status` see a teammate's uncommitted delta?

No. It scans only the current `TASK_ROOT/active/`. Use PRs, issues, or the team board for visible progress.

### Is a revision the same as a Git commit hash?

The integer revision identifies a version of one topic. A Git hash identifies a repository commit.

### Why can Git still conflict after `kb plan` succeeds?

Plan checks only the local disk. It cannot see remote commits that have not been pulled.

### Can I edit `.Knowledge/topics/*.md` directly?

Git allows it, but it bypasses the delta schema and revision preflight. For an emergency manual repair, update the revision consistently, then run `flow2spec kb build` and `flow2spec kb check --strict` and review routing changes.

### Should I delete the delta after applying it?

A task-scoped delta stays with its task. Once the checklist and acceptance requirements are complete, the task moves to the local `completed/` archive. The team uses the applied changes in `.Knowledge/`. Review those changes before committing.

## Related Documents

- [Usage Guide](./usage-guide.md)
- [Commands Reference](./commands-reference.md)
- [Directory Conventions](./directory-conventions.md)
- [Architecture](./architecture.md)
- [Project Milestones](./milestones.md)
