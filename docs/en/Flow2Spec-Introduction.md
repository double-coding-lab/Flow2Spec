[中文](../Flow2Spec基础介绍.md) | [English](./Flow2Spec-Introduction.md) · [项目首页](../../README.md) | [Project home](../../README.en.md)

# Flow2Spec overview

A rule in a previous chat can go stale after a code change. Flow2Spec keeps API contracts and business rules in `.Knowledge/` alongside the code in Git. Each session reads the relevant rules from the current checkout.

## Automatic sync

| Action | Result |
| --- | --- |
| Change the retry limit from five to three | After verification, the agent updates the topic summary and index. |
| Ask a new session how many retries are allowed | It reads the updated rule and answers “three” without writing to the repository. |
| Commit with Flow2Spec | File fingerprints identify unsynced changes. A stale knowledge snapshot triggers a fresh check. |

## Knowledge routing

`topicDependencies` lists prerequisite rules. The agent checks source documents or code when the summaries lack detail.

```mermaid
flowchart LR
  subgraph entry["Routing entry"]
    direction LR
    A["manifest-routing.json<br/>Machine-readable manifest"] --> B["matchers<br/>Keyword shards"]
  end

  B --> M["match<br/>Primary candidate"]
  M --> E["expand<br/>Dependency topics first, then primary<br/>+ secondary candidate"]
  E --> V{"verify<br/>Gap check"}

  V -->|sufficient| H["act<br/>Execute / clarify / suggest knowledge update"]
  V -->|insufficient| F["stock-docs / req-docs<br/>Long-form docs (on demand)"]
  F --> V2{"Still insufficient?"}
  V2 -->|yes| G["Fall back to source code"]
  V2 -->|sufficient| H
  G --> H

  entry ~~~ M
```

## Workflow

With `intentRecognition` enabled, the agent matches clear requests to skills. You can also name a skill explicitly.

```mermaid
flowchart TD
  A[User submits requirement] --> B{Explicit f2s-* skill<br/>or intentRecognition}
  B -->|unclear requirement| C[f2s-req-clarify<br/>Requirements clarification]
  B -->|new capability| D[f2s-kb-feat<br/>Add capability]
  B -->|bug fix| E[f2s-kb-fix<br/>Fix issue]
  B -->|large requirement / needs design| F[f2s-req-tech<br/>Technical design]
  C --> F
  D --> G[Incremental retrieval<br/>match -> expand -> verify -> act]
  E --> G
  F --> G
  G --> H[Code implementation / fix]
  H --> I[changeTracking<br/>Task progress persisted]
  H --> J[Automatically sync verified facts]
  J --> K[.Knowledge<br/>Knowledge graph incremental update]
  I --> L[f2s-git-commit<br/>Pre-commit check]
  K --> L
  L --> M[Next similar requirement<br/>Reuse knowledge]
  M --> G
```

## Maintenance

- **Resume on another device** Both machines must resolve the same `developerId`. With `collaboration.syncActiveTasks` enabled, you can commit active tasks. Archives stay local.
- **Concurrent edits** `flow2spec kb plan` compares `baseRevisions` with the topic on disk. If they differ, reread the topic, reconcile changes and regenerate the delta. See [Team collaboration](./team-collaboration.md).
- **Large topics** Split by feature and link dependencies with `topicDependencies`. Store reference material in `stock-docs/` and technical designs in `req-docs/`.
- **Missing modules** Import existing code with `/f2s-kb-add <path>`. Explicitly run `/f2s-kb-distill` to save facts from a conversation.
- **Existing projects** Use `/f2s-doc-arch` to scan the architecture. After a template update, run `f2s-kb-upgrade` if `projectRev` and `pkgRev` differ.

## Quick start

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

```text
/f2s-req-clarify   Requirements clarification
/f2s-req-tech      Generate technical design
/f2s-kb-feat       Add capability and sync knowledge
/f2s-kb-fix        Fix issue and correct knowledge
/f2s-kb-add <path> Parse an existing module into the knowledge base
/f2s-kb-sync       Global / batch sync of shipped capabilities into the KB
/f2s-kb-distill    Extract this round's Q&A into the KB (auto-decides new topic or supplement)
/f2s-git-commit    Pre-commit check and generate commit message
```

[Product deck (EN)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/) · [产品演示 PPT (中文)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public/)

https://github.com/double-coding-lab/Flow2Spec · https://double-coding-lab.github.io/Flow2Spec

<details>
<summary>Project illustrations</summary>

<p><img src="../images/flow2spec-intro-cover.jpg" alt="Flow2Spec cover" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-01-preface.jpg" alt="Introduction" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-02-memory.jpg" alt="Why memory alone isn't enough" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-03-knowledge-graph.jpg" alt="Knowledge graph growing during development" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-04-routing-protocol.jpg" alt="Knowledge base routing protocol" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-05-progressive-reading.jpg" alt="Incremental retrieval" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-06-dependencies.jpg" alt="Multi-dependency capability" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-07-knowledge-validation.jpg" alt="Knowledge base correctness" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-08-intent-recognition.jpg" alt="User intent recognition" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-09-dev-loop.jpg" alt="Development loop" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-10-dev-closure.jpg" alt="Development loop management" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-11-vs-ordinary-kb.jpg" alt="vs ordinary knowledge bases" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-12-faq.jpg" alt="Common questions" style="max-width:720px;width:100%;" /></p>

<p><img src="../images/flow2spec-intro-13-quick-start.jpg" alt="What projects and quick start" style="max-width:720px;width:100%;" /></p>

</details>
