[中文](../Flow2Spec基础介绍.md) | [English](./Flow2Spec-Introduction.md) · [项目首页](../../README.md) | [Project home](../../README.en.md)

# Flow2Spec overview

Flow2Spec helps coding agents maintain a project knowledge base in Git. Before making a change, the agent reads the relevant rules. Once the change passes verification, it updates the topic summaries. Anyone working on that branch can read the updated rules alongside the code, even in a fresh session.

A teammate spots four attempts for the same order export in the logs. Last week, the team lowered the limit to three. **Did the job run one time too many?**

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-cover.jpg" width="1600" height="1200" loading="eager" alt="Project knowledge graph diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>A project knowledge graph connects API contracts, business rules and development conventions.</figcaption></figure>

## Where project rules live

Chat history can explain why someone made a decision. It can also preserve decisions the team later reversed. An early spec might say “retry every failure,” even though the team later restricted retries to network timeouts after seeing repeated permission errors in production.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-01-preface.jpg" width="1600" height="1200" loading="lazy" alt="Project context sources diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Project instructions, documentation and search provide context. Keeping those sources current requires a maintenance process.</figcaption></figure>

Flow2Spec stores rules for the current implementation in Markdown files under `.Knowledge/topics/`. A retry policy might have its own topic documenting the jobs it applies to, the conditions that trigger a retry, the limit and the relevant tests. Alternatives considered during design stay in the requirements documents.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-02-memory.jpg" width="1600" height="1200" loading="lazy" alt="Context selection diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Loading unrelated rules can crowd out the constraints that matter for the task.</figcaption></figure>

Keeping topics in the same repository as the code lets reviewers compare both diffs. Checking out an older branch also brings back its version of the rules. To establish what’s running in production, check the deployment record.

## How many retries are allowed?

In this example, an order export can retry up to five times after the initial attempt times out. The team requests a change.

> Retry an order export at most three times after a network timeout. Fail immediately on permission errors. Leave other background jobs unchanged.

If the first three attempts timed out, the fourth is expected. **One initial attempt plus three retries allows up to four attempts.** If the first attempt failed with a permission error, even a second attempt is a bug.

| Test case | Expected behavior |
| --- | --- |
| The first attempt succeeds | Run once |
| Two timeouts, then success | Return the result on the third attempt and stop |
| Every attempt times out | Stop after the fourth failed attempt |
| The first attempt fails with a permission error | Return the error without retrying |

Suppose order exports and reconciliation jobs share a scheduler. Changing its default could make every export test pass while also changing reconciliation behavior. The agent needs to identify which caller supplies the retry limit and add a regression check for reconciliation.

After verification, the export topic might read as follows.

```text
Order exports retry only on network timeouts, up to three retries.
The first attempt does not count as a retry. Return permission errors immediately.
This limit applies only to exports. Reconciliation keeps its existing settings.
```

A new session can now answer “How many retries does an export allow?” directly from the topic. A question about reconciliation still requires checking that job’s configuration.

## Automatic sync

`flow2spec init` installs client rules and skills and creates missing knowledge base files. It does not infer every business rule in the repository. You can import existing modules as needed and let the agent maintain their topics during development.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-03-knowledge-graph.jpg" width="1600" height="1200" loading="lazy" alt="Topic lifecycle diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Initial setup creates the structure. Imports and verified changes populate the topics.</figcaption></figure>

### What changes after verification

The agent compares the code and test results with existing topics. In the export example, it records the new limit and exceptions. If a change only moves a constant, the behavior stays the same, but a topic may still point to the old file.

When a topic needs an update, the agent prepares a structured change in `kb-delta.json`, checks the topic revision, applies the change, updates the index and match terms as needed, then validates the knowledge base. It skips facts already covered. Ordinary questions, planning, documentation-only work and unverified implementations do not trigger automatic writes.

### What happens at commit time

Suppose the agent has checked the export code and its tests. You then edit one test file. When you use `/f2s-git-commit`, the agent first compares local file fingerprints. To inspect the same classification, run this command with your project’s paths.

```bash
flow2spec kb pending --json -- src/export.ts tests/export.test.ts
```

| Result | Example path | What the agent does |
| --- | --- | --- |
| `covered` | `src/export.ts` | Reuses the previous check |
| `pending` | `tests/export.test.ts` | Checks whether the new assertions change the scope of the rule |

A renamed variable may only require recording a new fingerprint after review. An assertion that allows retries on permission errors calls for investigating the discrepancy.

Fingerprints live in the current worktree’s Git metadata. A restored or switched knowledge base, a missing cache or a file changed during verification can require a fresh comparison. For staged-only commits, both the check and the recording step use `--staged`. If all fingerprints match and the current developer has no pending delta, the agent skips a full content review. Running `git commit` directly does not invoke the skill.

## Knowledge routing

A new session asks, “Will the system retry an order export after a timeout?” The repository may also contain topics on payment callback retries, report exports and connection pool timeouts. The agent needs to distinguish them.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-04-routing-protocol.jpg" width="1600" height="1200" loading="lazy" alt="Routing files diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>The routing manifest points to matchers, topic summaries and supporting documents.</figcaption></figure>

```text
.Knowledge/
  manifest-routing.json   Tasks, topic paths and dependencies
  matchers/               Matching conditions for each route
  topics/                 Summaries of implemented rules
  index.md                Topic index for readers
  stock-docs/             Architecture and reference material
  req-docs/               Requirements and technical designs
```

The agent reads `manifest-routing.json` and follows `matcherPath` to the relevant matcher. A route might require both “order” and “export” so that “timeout” alone cannot select a payment callback rule.

`includeAny` requires at least one match. `includeAll` requires every listed phrase. An exact task name can bypass those inclusion requirements. A match on any `excludeAny` phrase or all `excludeAll` phrases still rules out the candidate.

### When to check source code

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-05-progressive-reading.jpg" width="1600" height="1200" loading="lazy" alt="Progressive reading diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Match the task, load prerequisites, check for gaps, then act or ask for clarification.</figcaption></figure>

The topic summary answers a question about the retry limit. It may say nothing about the delay before the third retry. The agent follows dependencies, checks the index and reference documents as needed, and inspects the scheduler implementation and tests if the delay is still unclear.

Flow2Spec calls this sequence `match → expand → verify → act`. The agent broadens the search when no candidate matches, several are too close to distinguish or the available evidence is incomplete. If it still cannot tell whether you mean order exports or report exports, it asks.

## Dependencies and validation

The export code determines which errors qualify for a retry. The scheduler defines how it counts attempts. The permissions module identifies access errors. Copying all three rules into the export document would leave several copies to update whenever the scheduler changes.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-06-dependencies.jpg" width="1600" height="1200" loading="lazy" alt="Topic dependencies diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>A task can depend on several topics, each with its own rules.</figcaption></figure>

With `topicDependencies`, a task that matches the export topic also loads its prerequisites. Here is a fragment of the example project’s routing manifest.

```json
{
  "topicDependencies": {
    "order-export": ["job-scheduler", "access-control"]
  }
}
```

If the scheduler counts the initial call in `maxAttempts`, the caller must pass `4` to allow three retries. An API that counts only retries in `maxRetries` would take `3`. Check the scheduler’s contract before choosing the value.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-07-knowledge-validation.jpg" width="1600" height="1200" loading="lazy" alt="Verification workflow diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>When a summary is incomplete, check the source and flag any missing facts.</figcaption></figure>

`flow2spec kb check` validates routing, topic metadata and revisions. A topic that mistakenly says “four retries” can still pass a structural check. Catching that error requires comparing the wording with the implementation and boundary tests.

When answering a question, the agent can cite its evidence and point out gaps without writing to the knowledge base. To save verified findings from that conversation, run `/f2s-kb-distill` explicitly.

## Workflow

With `intentRecognition` enabled, the agent chooses a skill based on what you ask it to do.

| Request | Response |
| --- | --- |
| “Why did the export run four times?” | Check the rules and, if necessary, the code. Answer without making changes. |
| “Are three retries reasonable?” | Discuss latency, failure costs and constraints. |
| “First, help me decide which errors qualify.” | Clarify the scope with `/f2s-req-clarify`. |
| “Add timeout retries to order exports.” | Implement the feature with `/f2s-kb-feat`. |
| “Permission errors are being retried. Fix it.” | Fix and verify the behavior with `/f2s-kb-fix`. |

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-08-intent-recognition.jpg" width="1600" height="1200" loading="lazy" alt="Intent recognition diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>A question, a request for clarification and an instruction to change code lead to different actions.</figcaption></figure>

When intent recognition is off, name the skill explicitly. This setting controls skill selection. Automatic sync after a verified code change runs independently.

### When a change needs a design

Adding a retry policy to every background job raises a separate question. Which jobs can safely run twice, and which need protection against duplicate writes? Use `/f2s-req-tech` to record those decisions in `req-docs/` before implementation. The material in `stock-docs/` describes the existing system and serves as background.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-09-dev-loop.jpg" width="1600" height="1200" loading="lazy" alt="Feature development diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>A larger change can involve clarification, design, implementation, verification, knowledge updates and a commit.</figcaption></figure>

The `f2s-kb-sync` step in the illustration represents knowledge updates. The agent handles this automatically after verifying code changes. You can still invoke `/f2s-kb-sync` to backfill several existing features at once.

## Resuming work

Suppose you changed the export settings but have yet to test a permission error. The next session needs to know both what remains to be tested and which rules have been verified. Flow2Spec keeps unfinished work in `.task/` and verified project knowledge in `.Knowledge/`.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-10-dev-closure.jpg" width="1600" height="1200" loading="lazy" alt="Task tracking diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>A checklist preserves unfinished steps across sessions, while version checks protect shared changes.</figcaption></figure>

`changeTracking` controls task tracking per workflow. New projects enable `feat` and `implement` and disable `fix` by default. When tracking is enabled, the agent creates or resumes a checklist in the current task directory and archives it on completion. `/f2s-req-plan` always creates a checklist.

To resume on a different computer, both machines must resolve the same `developerId`. With `collaboration.syncActiveTasks` enabled by default, commit the active task files and get the commit on the second machine. Archives in `completed/` stay local. If a task is missing, run `flow2spec doctor` to inspect the identity source and `TASK_ROOT`.

## Maintenance

Alice changes the export retry limit. Bob documents permission errors. Their task directories are separate, but they are editing the same export topic.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-11-team-collaboration.jpg" width="1600" height="1200" loading="lazy" alt="Concurrent edits diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Alice and Bob keep separate task directories and check revisions when updating a shared topic.</figcaption></figure>

1. Both start with `revision: 7`. Each delta records revision 7 in `baseRevisions`.
2. Alice applies her delta, bringing the topic to revision 8. Bob gets the update and runs `flow2spec kb plan <delta.json>` against his local delta.
3. The revisions differ, so the plan returns `mergeable: false`. Bob reads revision 8, keeps the new retry limit, prepares a delta for the permission rule alone and reruns the plan.
4. Once the plan succeeds, Bob runs `flow2spec kb apply <delta.json>`, reviews the diff and checks the validation results.

The revision check uses the topic on local disk. Two developers on separate branches may both pass local checks and still have a Git conflict when they merge. See [Team collaboration](./team-collaboration.md).

## Document retrieval and RAG

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-11-vs-ordinary-kb.jpg" width="1600" height="1200" loading="lazy" alt="Retrieval workflows diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Document retrieval finds passages. A topic workflow also tracks dependencies and updates verified rules.</figcaption></figure>

| Approach | How it answers a question about retries | What to maintain when the rule changes |
| --- | --- | --- |
| Project notes or rule files | Read the designated document | Edit the relevant section and check for duplicate guidance |
| Retrieval-augmented generation (RAG) | Retrieve relevant passages for the model to use | Update the sources and search index as needed by the implementation |
| Flow2Spec | Match a topic, load prerequisites and check for gaps | Update topics after verification and check for missed changes at commit time |

The approaches can coexist. A team might use full-text or vector search to find an older design, then consult topics and tests on the current branch to check what shipped. Flow2Spec routes tasks using JSON and Markdown in the repository. It requires no vector database.

## Common questions

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-12-faq.jpg" width="1600" height="1200" loading="lazy" alt="Topic maintenance diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Review which rules a topic covers, identify missing details and split large topics when necessary.</figcaption></figure>

### Do we need to document the whole repository first?

Start with one frequently changed module. Use `/f2s-kb-add <path>` to import the existing implementation. For an architecture overview, use `/f2s-doc-arch` to draft it, `/f2s-doc-final` to structure it and `/f2s-kb-build` to build topics.

### What if a topic gets too long?

Separate rules that change independently. The scheduler topic can own attempt counts and delays, while the export topic documents the caller’s business constraints. Connect the topics with `topicDependencies` and keep longer discussions in the original design documents.

### Will a template update overwrite project rules?

A normal `flow2spec init` fills in missing templates and directories. If `projectRev` and `pkgRev` differ, follow the [upgrade guide](./upgrade-guide.md) and run `f2s-kb-upgrade`. Omit `--reset-knowledge` to preserve existing content. That flag overwrites template-managed knowledge files.

## Quick start

Try Flow2Spec on a single module if your team often repeats the same business rules or hands tasks between sessions. A short README may be enough for a one-off script.

<figure style="max-width:640px;margin:2em auto;"><img src="../images/flow2spec-intro-13-quick-start.jpg" width="1600" height="1200" loading="lazy" alt="Project setup diagram (Chinese)" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /><figcaption>Try a single module with recurring questions or frequent handoffs.</figcaption></figure>

Run these commands at the project root.

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

In your coding assistant, ask about an existing rule. Request a small, testable change. After verification, review the Git diff for `.Knowledge/`. Open a fresh session, repeat your original question and check the rule and tests the agent cites.

[Usage guide](./usage-guide.md) · [Command reference](./commands-reference.md) · [Architecture](./architecture.md)

[Product deck (EN)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/) · [产品演示 PPT (中文)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public/) · [GitHub](https://github.com/double-coding-lab/Flow2Spec) · [Website](https://double-coding-lab.github.io/Flow2Spec)
