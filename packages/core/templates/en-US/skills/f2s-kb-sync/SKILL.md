---
name: f2s-kb-sync
description: Automatically sync verified implementation changes from an explicit scope or the current task. Triggers include f2s-kb-sync, 全局同步, 知识库同步, 已实现能力, global sync, sync knowledge base and implemented capability.
---

> Execution scope: this skill only maintains `.Knowledge`; by default it does not modify the configuration-root `rules/skills`.

# Sync implemented capabilities

## Scope

Code completion already triggers sync under the unified entry. Use this skill for explicit backfills too. Ordinary Q&A stays read-only.

## Orchestration

Use the switches in `f2s-flow2spec-unified-entry`. With `subAgent=true`, delegates may collect evidence read-only. The main agent consolidates, writes and verifies, with sole write access to the manifest and index.

## Input

Accept capabilities, paths or a scope. With no arguments infer scope from the current task, conversation and relevant diff. Use requirements and designs only as leads.

## Workflow

### Step 1: Verify facts

Compare the implementation with relevant topic bodies, stock-docs, index and matchers. Identify missing, outdated and covered facts per capability. Exclude unrelated changes and proposed work. Report unclear scope.

### Step 2: Merge automatically

Follow “Automatic KB sync after implementation” in `f2s-flow2spec-unified-entry` without requesting outline approval.

- Read `f2s-topic-authoring`, match nearby topics, prefer in-place edits and split only for independently retrievable responsibilities. Check metadata and dependencies.
- Prepare a `kb-delta` and run `plan → apply → build → check`. When a long-form source is needed, generate or update `stock-docs/*_final.md` in the `f2s-doc-final` format after planning succeeds and before linking. Preserve fixed architecture names.
- Register routing, matchers and index entries for new topics. Verify links and summaries against the changes.

## Output summary

Summarize updated topics, paths and validation. Include reasons for skipped or conflicting items.

## Constraints

- Maintain only `.Knowledge/`. Use stock-docs for long-form sources. Keep req-docs out of background links.
- For local code changes use `kb pending` and `kb record` under the unified entry. For inferred backfills record only fully verified files.

## Completion self-check

1. Every change has implementation evidence and covered facts were not duplicated.
2. The main agent checked revisions, routing, index and sources and reported conflicts or validation failures.
