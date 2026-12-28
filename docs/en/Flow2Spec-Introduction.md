[中文](../Flow2Spec基础介绍.md) | [English](./Flow2Spec-Introduction.md) · [项目首页](../../README.md) | [Project home](../../README.en.md)

# Flow2Spec overview

[Product deck (EN)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/) · [产品演示 PPT (中文)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public/)

**Flow2Spec is a project knowledge management framework for AI coding tools.**

In Codex, Claude Code, Cursor or DeepSeek Harness, the AI Agent reads code, makes changes and runs tests. Flow2Spec provides a shared knowledge base and the rules and skills the AI Agent uses to consult and maintain it.

**Once a code change passes verification, the AI Agent automatically updates the project knowledge base.** Commit and push those updates with the code, and your teammates get the latest notes when they pull the changes.

<p><img src="../images/flow2spec-intro-cover-en.jpg" width="1451" height="1084" loading="eager" alt="A project knowledge graph connects API contracts, business rules and development conventions." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

<a id="1-who-keeps-project-knowledge-up-to-date"></a>

## I. Introduction

When you introduce an AI Agent to an existing project, you might start with an `AGENTS.md` or `CLAUDE.md` file. It can explain the directory structure, how to run tests and which APIs must stay backward compatible. As the collection grows, you might publish a documentation site and add full-text or vector search.

When the code changes, who updates the notes? By the time a teammate spots an outdated page, someone may have to retrace the original decision and work out which parts of the project it affected. We designed Flow2Spec to update the notes while the developer still has the evidence at hand.

Suppose you use Codex to add refund tracking to your store. Once the tests pass, Codex records how to check a refund’s status. You don’t need to request a separate sync.

A teammate who uses Claude Code with Flow2Spec can pull the changes and ask, “Where can I check a refund?” Claude Code can use the shared notes to point them to “Track refund” on the order details page.

<p><img src="../images/flow2spec-intro-01-preface-en.jpg" width="1448" height="1086" loading="lazy" alt="Project instructions, documentation and search provide context. Keeping those sources current requires a maintenance process." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

### Why update the summary after verification?

The developer has the code and test results at hand and can check the notes in the same review. Anyone who takes over later can trace the change and its supporting evidence through Git.

<a id="2-why-project-memory-goes-stale"></a>

<a id="2-where-to-look-for-requirements-designs-and-current-rules"></a>

## II. Why memory alone isn’t enough

An AI Agent can remember a discussion accurately and still miss a change a teammate made later.

Last week, customers checked refund progress under “Order details.” This week, a teammate moved it to “After-sales support.” A search turns up both discussions. To give the right directions, support needs to know which version the customer is using.

Once the change passes verification, the AI Agent updates the refund tracking instructions to point to “After-sales support” and references the code and tests. The team commits the notes with the code in Git. Support can look up the new location or retrieve the instructions for an earlier release.

<p><img src="../images/flow2spec-intro-02-memory-en.jpg" width="1451" height="1084" loading="lazy" alt="Loading unrelated rules can crowd out the constraints that matter for the task." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

<a id="3-how-development-builds-a-project-knowledge-graph"></a>

## III. How Flow2Spec builds a knowledge graph during development

A project knowledge graph can start with a single module. The first time the team changes order exports, it records the export rules. When the team discovers that reconciliation uses the same scheduler, it links both modules to the scheduler.

A **topic** is a summary you can maintain independently. It might describe an API contract, a set of business rules or the responsibilities of a module. Matching conditions tell the AI Agent where to start. Dependencies tell it which other rules to read.

<p><img src="../images/flow2spec-intro-03-knowledge-graph-en.jpg" width="1451" height="1084" loading="lazy" alt="Initial setup creates the structure. Imports and verified changes populate the topics." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

`flow2spec init` installs client rules and skills and creates missing knowledge base files. It does not infer every business rule in the repository. You can import existing modules as needed and let the AI Agent maintain their topics during development.

When taking over a project, you can draft an architecture overview with `/f2s-doc-arch`, review and structure it with `/f2s-doc-final` and build topics with `/f2s-kb-build`. If you only maintain the orders module, you can start with `/f2s-kb-add <path>`.

### How a rule gets into the knowledge base

An order export used to retry every failure up to five times. The on-call engineer noticed that accounts without export permission got the same error on every attempt. The team revised the requirement.

> Retry an order export at most three times after a network timeout. Fail immediately on permission errors. Leave other background jobs unchanged.

Suppose order exports and reconciliation jobs share a scheduler. Changing its default could make every export test pass while also changing reconciliation behavior. The AI Agent needs to identify which caller supplies the retry limit and add a regression check for reconciliation.

| Test case | Expected behavior |
| --- | --- |
| The first attempt succeeds | Run once |
| Two timeouts, then success | Return the result on the third attempt and stop |
| Every attempt times out | Stop after the fourth failed attempt |
| The first attempt fails with a permission error | Return the error without retrying |
| A reconciliation job hits a network timeout | Keep the existing retry settings for reconciliation |

After verification, the export topic might read as follows.

```text
Order exports retry only on network timeouts, up to three retries.
The first attempt does not count as a retry. Return permission errors immediately.
This limit applies only to exports. Reconciliation keeps its existing settings.
```

After checking out the change, a teammate notices four attempts for one export in the logs. **The initial attempt doesn’t count as a retry.** If the first three attempts timed out, the fourth was expected. If the first failed with a permission error, even a second attempt was a bug.

| When | How the AI Agent uses the rule |
| --- | --- |
| The change passes its tests | Record the affected jobs, limit and exceptions in the export topic. Update the index if needed. |
| You commit through Flow2Spec | Compare file fingerprints and check whether edits since the last review affect the rule. |
| A teammate asks about the logs | Consult the current branch without editing files. Explain how three retries can mean four attempts. Check reconciliation settings separately. |

### What changes after verification

The AI Agent compares the code and test results with existing topics. In the export example, it records the new limit and exceptions. If a change only moves a constant, the behavior stays the same, but a topic may still point to the old file.

When a topic needs an update, the AI Agent prepares a structured change in `kb-delta.json`, checks the topic revision, applies the change, updates the index and match terms as needed, then validates the knowledge base. It skips facts already covered. Ordinary questions, planning, documentation-only work and unverified implementations do not trigger automatic writes.

The next time the scheduler changes, reviewers can follow those dependencies to identify two jobs for regression testing, order exports and reconciliation.

Switching branches brings back the corresponding topics and code. To find out when permission errors stopped triggering retries, follow the topic’s Git history to the change and its tests.

<a id="4-how-the-agent-finds-the-right-topic"></a>

<a id="4-how-the-ai-agent-finds-the-right-topic"></a>

## IV. The knowledge base interface and routing protocol

The routing protocol tells the AI Agent how to get from a request to the relevant project knowledge. The manifest lists candidate topics, matchers specify when they apply, and topic summaries describe the rules and where to verify them.

“Will an order export retry after a timeout?” The repository may also have topics on payment callback retries, report exports and connection pool timeouts. Order exports and payment callbacks both mention retries, but each may handle different errors.

<p><img src="../images/flow2spec-intro-04-routing-protocol-en.jpg" width="1451" height="1084" loading="lazy" alt="The routing manifest points to matchers, topic summaries and supporting documents." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

```text
.Knowledge/
  manifest-routing.json   Tasks, topic paths and dependencies
  matchers/               Matching conditions for each route
  topics/                 Summaries of implemented rules
  index.md                Topic index for readers
  stock-docs/             Architecture and details of implemented features
  req-docs/               Requirements and technical designs
```

The AI Agent reads `manifest-routing.json` and follows `matcherPath` to the relevant matcher. A route might require both “order” and “export” so that “timeout” alone cannot select a payment callback rule.

`includeAny` requires at least one match. `includeAll` requires every listed phrase. An exact task name can bypass those inclusion requirements. A match on any `excludeAny` phrase or all `excludeAll` phrases still rules out the candidate.

The AI Agent uses the `summary` in the manifest to narrow the search, then reads the matching conditions in the corresponding file. People can browse `index.md`. It follows the paths in the manifest. To add an alias for a module, edit its matcher. The topic still owns the business rule.

<a id="5-how-much-does-the-agent-need-to-read"></a>

<a id="5-how-much-does-the-ai-agent-need-to-read"></a>

## V. Progressive retrieval

The AI Agent starts with the relevant topic and its prerequisites. If the summaries answer the question, it can stop there. When a key detail is missing, it consults the full documents, code and tests as needed.

<p><img src="../images/flow2spec-intro-05-progressive-reading-en.jpg" width="1451" height="1084" loading="lazy" alt="Match the task, load prerequisites, check for gaps, then act or ask for clarification." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

“How long do we wait before the third retry?” The order export topic is a good place to start, but a limit of three retries tells us nothing about the delay. The AI Agent follows four steps, `match → expand → verify → act`.

| Step | How it applies to the delay |
| --- | --- |
| `match` | Use the manifest and matchers to select order exports. Keep report exports as a candidate if the wording fits both. |
| `expand` | Follow `topicDependencies` to read the scheduler and permissions rules before the export contract. |
| `verify` | Check whether the scheduler sets the delay or the caller overrides it. Consult the index and relevant documents as needed, then inspect the implementation and tests if a gap remains. |
| `act` | Answer and cite the evidence. If both kinds of export still fit the question, ask which one the user means. |

```mermaid
flowchart TD
  A["Routing manifest and matchers"] --> B["Select candidates and load prerequisites"]
  B --> C{"Enough evidence?"}
  C -->|Yes| D["Answer or carry out the request"]
  C -->|Missing details| E["Check related documents, then code and tests as needed"]
  E --> F{"Is the scope clear?"}
  F -->|Yes| D
  F -->|No| G["Explain the gap and ask for clarification"]
```

The AI Agent searches across other matchers only when no route matches, the candidates are too close to distinguish, key context is missing or the user asks for an exhaustive check.

### Which sources answer which questions?

The reason behind a design decision and the behavior of a live system call for different evidence. Consider the questions a team might ask about refunds.

| Question | Where to look |
| --- | --- |
| Why did the product team put refund tracking on the order details page? What alternatives did they consider? | Check the requirements and design records. If the rationale is missing, ask the person who made the decision. |
| Which modules would a developer need to check before adding partial refunds? | Follow the architecture notes and module dependencies to the review entry point, order status and payment API. |
| Which conditions should a tester expect in this build? | Read the topic summary in `.Knowledge/topics/` and follow its references to the code and boundary tests. |
| Why did a particular refund go to manual review in production? | Identify the deployed version and compare its rules with the order status and logs at the time of the request. |

<a id="6-which-rules-does-a-feature-depend-on"></a>

## VI. When a feature depends on several rules

The export code determines which errors qualify for a retry. The scheduler defines how it counts attempts. The permissions module identifies access errors. Copying all three rules into the export document would leave several copies to update whenever the scheduler changes.

<p><img src="../images/flow2spec-intro-06-dependencies-en.jpg" width="1451" height="1084" loading="lazy" alt="A task can depend on several topics, each with its own rules." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

With `topicDependencies`, a task that matches the export topic also loads its prerequisites. Here is a fragment of the example project’s routing manifest.

```json
{
  "topicDependencies": {
    "order-export": ["job-scheduler", "access-control"]
  }
}
```

If the scheduler counts the initial call in `maxAttempts`, the caller must pass `4` to allow three retries. An API that counts only retries in `maxRetries` would take `3`. Check the scheduler’s contract before choosing the value.

Development tasks have prerequisites too. Before changing a setting, check what happens when it’s omitted. When implementing a design, distinguish the requirements in `req-docs/` from the description of the existing system in `stock-docs/`. Before a commit, compare task progress with the changes on disk and the files selected for the commit.

Skip the scheduler contract and you might set `maxAttempts` to `3`, costing the user one retry. Declare a dependency when a rule affects a parameter, a permission check or the order of operations. A link is enough for background reading.

<a id="7-how-to-spot-an-incorrect-rule"></a>

## VII. Checking the accuracy of the knowledge base

`flow2spec kb check` validates routing, topic metadata and revisions. A topic that mistakenly says “four retries” can still pass a structural check. Catching that error requires comparing the wording with the implementation and boundary tests.

<p><img src="../images/flow2spec-intro-07-knowledge-validation-en.jpg" width="1451" height="1084" loading="lazy" alt="When a summary is incomplete, check the source and flag any missing facts." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

Suppose a scheduler test reveals the delay before the third retry. Before answering, the AI Agent checks what the topic says about that delay.

| What the AI Agent finds | What it reports in a read-only answer |
| --- | --- |
| The topic covers the delay and its scope | Point to the topic and explain how the test confirms it. |
| The topic covers only the retry count, or the module has no topic | Answer the question and identify the missing condition or rule. |
| The summary conflicts with the current implementation | Describe the discrepancy, name the branch, cite the evidence and flag any open questions. |

Ordinary questions are read-only. After checking code, the AI Agent must point to the passage that supports its answer or explain what’s missing. To save a verified finding, run `/f2s-kb-distill`. It decides whether to extend an existing topic or create one.

“Callers can override the default delay” is worth keeping. The local variable and line number that helped you find it can stay in the answer.

<a id="8-is-the-user-asking-a-question-or-requesting-a-change"></a>

## VIII. Recognizing user intent

“Why did this retry?” and “Fix the retry bug” concern the same job. Only the second request authorizes an edit. With `intentRecognition` enabled, the AI Agent uses the request to choose how to proceed.

| Request | Response |
| --- | --- |
| “Why did the export run four times?” | Check the rules and, if necessary, the code. Answer without making changes. |
| “Are three retries reasonable?” | Discuss latency, failure costs and constraints. |
| “First, help me decide which errors qualify.” | Clarify the scope with `/f2s-req-clarify`. |
| “Add timeout retries to order exports.” | Implement the feature with `/f2s-kb-feat`. |
| “Permission errors are being retried. Fix it.” | Fix and verify the behavior with `/f2s-kb-fix`. |

<p><img src="../images/flow2spec-intro-08-intent-recognition-en.jpg" width="1451" height="1084" loading="lazy" alt="A question, a request for clarification and an instruction to change code lead to different actions." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

New projects enable `intentRecognition` by default. The AI Agent starts development automatically only when the request for a feature or fix is clear. Naming a skill takes precedence over automatic selection and still works when intent recognition is off. Automatic sync after a verified code change runs independently.

<a id="9-from-a-request-to-a-commit"></a>

## IX. A complete development workflow

Suppose the team has agreed to retry order exports after a network timeout. It still needs to decide how far the change should extend, implement and test it, and commit the new retry policy with the code.

Adding a retry policy to every background job raises a separate question. Which jobs can safely run twice, and which need protection against duplicate writes? Use `/f2s-req-tech` to record those decisions in `req-docs/` before implementation. The material in `stock-docs/` describes the existing system and serves as background.

The change determines what the design needs to cover. For a note next to the export button, specify where it appears, in which states and how to check it. If a retry could charge a customer twice, document the idempotency key, how the payment state changes after a failure and how to reverse an unintended charge.

<p><img src="../images/flow2spec-intro-09-dev-loop-en.jpg" width="1451" height="1084" loading="lazy" alt="A larger change can involve clarification, design, implementation, verification, knowledge updates and a commit." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

The `f2s-kb-sync` step in the illustration represents knowledge updates. The AI Agent handles this automatically after verifying code changes. You can still invoke `/f2s-kb-sync` to backfill several existing features at once.

```mermaid
flowchart TD
  A["Request or named skill"] --> B{"What is needed?"}
  B -->|Unclear scope| C["Clarify with f2s-req-clarify"]
  B -->|Design| T["Record a design with f2s-req-tech"]
  C -->|By default once resolved| T
  B -->|Clear feature or fix| D["Read topics and prerequisites"]
  T -->|Implementation requested| D
  D --> E["Implement and verify"]
  E -->|Fail| F["Keep the failing test and fix the issue"]
  F --> E
  E -.->|When changeTracking is on| J["Record progress and outstanding checks"]
  E -->|Pass| G["Sync verified rules"]
  G --> H["Check for omissions with f2s-git-commit when asked to commit"]
  H --> I["Use the updated rules for the next request"]
```

By default, `/f2s-req-clarify` proceeds to a technical design once the key questions are resolved and the clarification document is saved. To stop there, ask for the clarification document only. Request implementation separately when the design is ready.

### What happens at commit time

Suppose the AI Agent has checked the export code and its tests. You then edit one test file. When you use `/f2s-git-commit`, it first compares local file fingerprints. To inspect the same classification, run this command with your project’s paths.

```bash
flow2spec kb pending --json -- src/export.ts tests/export.test.ts
```

| Result | Example path | What the AI Agent does |
| --- | --- | --- |
| `covered` | `src/export.ts` | Reuses the previous check |
| `pending` | `tests/export.test.ts` | Checks whether the new assertions change the scope of the rule |

A renamed variable may only require recording a new fingerprint after review. An assertion that allows retries on permission errors calls for investigating the discrepancy.

Fingerprints live in the current worktree’s Git metadata. A restored or switched knowledge base, a missing cache or a file changed during verification can require a fresh comparison. For staged-only commits, both the check and the recording step use `--staged`. If all fingerprints match and the current developer has no pending delta, the AI Agent skips a full content review. Running `git commit` directly does not invoke the skill.

The commit skill also checks the diff, conflict markers and the staged files. If you’re committing the export fix while a report change is still in progress, check that only the files for the fix are included.

<a id="10-picking-up-work-in-a-new-session"></a>

<a id="10-personal-task-progress-and-shared-project-knowledge"></a>

## X. Tracking and verifying work during development

You’ve changed the export settings and still need to test a permission error. That reminder belongs on your checklist in `.task/` so you can resume in another session. Once the test confirms that the job stops immediately on a permission error, the AI Agent records that behavior in `.Knowledge/` for the team.

<p><img src="../images/flow2spec-intro-10-dev-closure-en.jpg" width="1451" height="1084" loading="lazy" alt="A checklist preserves unfinished steps across sessions, while version checks protect shared changes." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

`changeTracking` controls task tracking per workflow. New projects enable `feat` and `implement` and disable `fix` by default. When tracking is enabled, the AI Agent creates or resumes a checklist in the current task directory and archives it on completion. `/f2s-req-plan` always creates a checklist.

In the task directory, `task.md` tracks progress, `context.md` points to relevant files and evidence, and `user-todos.md` lists what still needs human attention. When you say “Resume the order export change and test permission errors first,” the AI Agent can find your checklist in your task index.

To resume on a different computer, both machines must resolve the same `developerId`. With `collaboration.syncActiveTasks` enabled by default, commit the active task files and get the commit on the second machine. Archives in `completed/` stay local. If a task is missing, run `flow2spec doctor` to inspect the identity source and `TASK_ROOT`.

### Who verifies the work?

In `flow2spec.config.json`, `subAgent` allows skills that support delegation to split up independent work. For example, one AI Agent could check how the scheduler counts attempts while another checks the arguments the export module passes. With `switchAgentVerification` enabled, a different AI Agent verifies the work only when the skill explicitly calls for it and the work was actually delegated. Otherwise, the original AI Agent checks its own work.

<a id="11-when-two-people-edit-the-same-rule"></a>

## XI. Two developers, one knowledge base

Alice changes the export retry limit. Bob documents permission errors. Their task directories are separate, but they are editing the same export topic.

By default, `.task/<developerId>/` keeps each developer’s tasks separate. Even if both checklists are in Git, Alice’s AI Agent searches only her `TASK_ROOT` for work to resume. The two developers share the project knowledge in `.Knowledge/` through Git.

<p><img src="../images/flow2spec-intro-11-team-collaboration-en.jpg" width="1448" height="1086" loading="lazy" alt="Alice and Bob keep separate task directories and check revisions when updating a shared topic." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

1. Both start with `revision: 7`. Each delta records revision 7 in `baseRevisions`.
2. Alice applies her delta, bringing the topic to revision 8. Bob gets the update and runs `flow2spec kb plan <delta.json>` against his local delta.
3. The revisions differ, so the plan returns `mergeable: false`. Bob reads revision 8, keeps the new retry limit, prepares a delta for the permission rule alone and reruns the plan.
4. Once the plan succeeds, Bob runs `flow2spec kb apply <delta.json>`, reviews the diff and checks the validation results.

The revision check uses the topic on local disk. Two developers on separate branches may both pass local checks and still have a Git conflict when they merge. See [Team collaboration](./team-collaboration.md).

Changes to different topics can be applied independently. If both developers edit the same topic, even in separate paragraphs, Bob needs to review Alice’s changes first. Simply changing the base revision from 7 to 8 could undo her correction to the retry limit.

<a id="12-finding-documents-and-maintaining-rules"></a>

## XII. How Flow2Spec differs from a conventional knowledge base

Flow2Spec makes maintaining project knowledge part of development. The AI Agent reads the rules before editing code, updates the affected topics after verification and checks for omissions when you commit through Flow2Spec.

A colleague investigating an export failure finds two designs. One allows five retries, the other three. Both were correct at some point. To interpret a log entry, the colleague still needs the commit deployed at the time and the errors that qualified for a retry in that version.

<p><img src="../images/flow2spec-intro-11-vs-ordinary-kb-en.jpg" width="1451" height="1084" loading="lazy" alt="Document retrieval finds passages. A topic workflow also tracks dependencies and updates verified rules." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

| Approach | How it answers a question about retries | What to maintain when the rule changes |
| --- | --- | --- |
| Project notes or rule files | Read the designated document | Edit the relevant section and check for duplicate guidance |
| Retrieval-augmented generation (RAG) | Retrieve relevant passages for the model to use | Update the sources and search index as needed by the implementation |
| Flow2Spec | Match a topic, load prerequisites and check for gaps | Update topics after verification and check for missed changes at commit time |

The approaches can coexist. A team might use full-text or vector search to find an older design, then consult topics and tests on the current branch to check what shipped. Flow2Spec routes tasks using JSON and Markdown in the repository. It requires no vector database.

The earlier design can still explain why the team chose five retries. If you confirm a bug in the current version and request a fix, the AI Agent follows the project instructions, reads `flow2spec.config.json` and runs the appropriate `f2s-*` skill. Outstanding checks stay in `.task/`. Verified behavior goes into `.Knowledge/`. A reviewer can see which rule the fix changed and which test demonstrates it in the same commit.

<a id="13-common-questions"></a>

## XIII. Common questions

<p><img src="../images/flow2spec-intro-12-faq-en.jpg" width="1451" height="1084" loading="lazy" alt="Review which rules a topic covers, identify missing details and split large topics when necessary." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

### How can I check whether a change affects other topics?

Dependencies give you a starting point. The actual change determines which topics need edits. Suppose you raise the batch size limit for a job that recalculates scores.

| Topic | Questions to check |
| --- | --- |
| Feature behavior | Does the job reject an oversized request or split it into smaller batches? |
| Configuration | Did any flags, defaults, thresholds or override priorities change? |
| Rules | Could resubmitting a batch award points twice? Do the locks, error codes and pre-commit checks still apply? |
| Modules | Which callers share the batch method? Did the call chain or module boundaries change? |

Consider a prize draw. Changing how many entries each person gets can affect the fields for claimed and remaining entries, rewards for browsing or buying, duplicate claim restrictions, prize settings, the campaign switch and its start and end dates. A note saying “updated the draw API” won’t help the next developer explain why a customer still has one entry left.

The AI Agent checks the main topic and its dependencies against the implementation and tests, updates only what changed and reports the validation results. You can save findings from a conversation and check the diff again at commit time. Unrecorded dependencies can still slip through, so check callers of shared code during review and regression testing.

### How does a new AI Agent know which rules to follow?

Install the entry instructions and skills for each client. They can all share the same project knowledge. If you tell a new AI Agent “First help me decide which errors qualify for a retry,” it should stick to clarification. Finding an existing design in the repository doesn’t authorize implementation.

The entry instructions define what to read first and what the AI Agent must avoid. The AI Agent consults the routing manifest and checks the configuration before running a skill. The skill specifies when to ask questions and when to write files.

The AI Agent previews knowledge changes before applying them, checks the task list and acceptance criteria before archiving, and compares the diff with the rules before committing. After consulting code to answer a question, it cites the evidence and flags gaps. You decide whether to save the findings.

### Do we need to document the whole repository first?

Start with one frequently changed module. You could import order exports first and add a scheduler topic when you need to investigate retry delays. If the team needs a project-wide overview first, start with the architecture draft in section III.

### What if a topic gets too long?

Separate rules that change independently. The scheduler topic can own attempt counts and delays, while the export topic documents the caller’s business constraints. Connect the topics with `topicDependencies` and keep longer discussions in the original design documents.

A campaign module might span tens of thousands of lines. Split its topics by responsibility, keeping the scope, constraints and sources in each summary and the details in the reference documents.

| What you need | Summary in `topics/` | Reference in `stock-docs/` |
| --- | --- | --- |
| Campaign scope and entry points | `campaign.md` | `campaign-overview-final.md` |
| Task states and claim conditions | `campaign-tasks.md` | `campaign-task-rules-final.md` |
| Fields for claimed and remaining entries | `campaign-data.md` | `campaign-data-model-final.md` |
| External dependencies such as the prize service | `campaign-integrations.md` | `campaign-integrations-final.md` |

For “Why can’t I claim an entry?” the AI Agent checks the campaign scope, then the task states and claim conditions. For “Which field stores the remaining entries?” it turns to the data model. Separate matchers keep the word “campaign” from pulling in all four reference documents.

### Where do I start if a module has no topic?

Use `/f2s-kb-add <path>` to import a module from existing code and tests. To backfill several verified features, specify the scope with `/f2s-kb-sync`. To save a single fact you just verified in conversation, use `/f2s-kb-distill`. Routine code changes sync automatically after verification.

### Will a template update overwrite project rules?

The startup check compares Core and template versions separately. If only Core changed, update the runtime and run `flow2spec init` to refresh client hooks. If the templates changed, check the topic revisions after initialization.

A normal `flow2spec init` fills in missing templates and directories. If `projectRev` and `pkgRev` differ, follow the [upgrade guide](./upgrade-guide.md) and run `f2s-kb-upgrade`. Omit `--reset-knowledge` to preserve existing content. That flag overwrites template-managed knowledge files.

<a id="14-try-it-in-your-project"></a>

## XIV. When to use Flow2Spec and how to get started

Choose a rule that changes often and that several people need to look up. For instance, developers and testers might each keep a copy of the refund policy and have to reconcile them before every release. That’s a good place to try a shared summary.

Topics are most useful for long-lived projects with frequent handoffs. For a one-off script or a small personal project, such as a tool with fewer than 5,000 lines and a handful of conventions, a README may be enough.

<p><img src="../images/flow2spec-intro-13-quick-start-en.jpg" width="1448" height="1086" loading="lazy" alt="Try a single module with recurring questions or frequent handoffs." style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

### Using shared knowledge outside software development

Teams that share documents through Git can maintain procedures by topic too. A support team revising its refund policy could record the effective date, channels covered, exceptions and approval record together. A new colleague handling a request filed last month could use the filing date to find the policy in effect at the time.

Flow2Spec’s automatic updates currently focus on software development. When support procedures, operations manuals or project decisions change, the owner needs to confirm where the change applies and explicitly request a knowledge update. Ordinary questions and copy edits leave the knowledge base unchanged.

### Quick start

Run these commands at the project root.

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

Choose a client when prompted. Templates default to Chinese. For English, run `flow2spec init --locale en-US`. You can use the same knowledge base when you add another client later.

### Try automatic sync

Ask the AI Agent to make a small change. Once it passes verification, review the code and the changes to `.Knowledge/` in Git. Commit and push both together. Have a teammate pull the changes and ask their AI Agent what changed. If the answers differ, check that you’re both on the same commit, then compare the summary with the tests.

### Common skills

When you’re getting started, try calling a skill by name. Once you know what it does, you can use everyday requests with `intentRecognition` enabled.

| Goal | What to enter for your AI Agent |
| --- | --- |
| Clarify scope and exceptions | `/f2s-req-clarify` |
| Write a technical design from clear requirements | `/f2s-req-tech` |
| Add a feature or fix a bug and sync verified changes | `/f2s-kb-feat` or `/f2s-kb-fix` |
| Import an existing module | `/f2s-kb-add <path>` |
| Backfill implemented features | `/f2s-kb-sync` |
| Save facts verified in a conversation | `/f2s-kb-distill` |
| Write a user guide or adjust a landing page layout while keeping the knowledge base read-only | `/f2s-doc-polish` |
| Check changes, write a commit message and commit locally | `/f2s-git-commit` |

You can run the same check with the order export in section III. Once your teammate finds the three-retry limit, try two more questions.

- **“What if the first attempt failed with a permission error?”** The job should stop immediately. If the AI Agent suggests another attempt, check whether the topic spells out the exception.
- **“What about reconciliation?”** The AI Agent should consult the reconciliation settings. If it assumes the export limit applies, check the scope in the export topic and the matching conditions for both jobs.

## Closing

Reviewing project notes alongside the code gives teammates who missed the discussion a way to check what changed, when the new rule applies and which test verifies it.

[Usage guide](./usage-guide.md) · [Command reference](./commands-reference.md) · [Architecture](./architecture.md)

[GitHub](https://github.com/double-coding-lab/Flow2Spec) · [Website](https://double-coding-lab.github.io/Flow2Spec)
