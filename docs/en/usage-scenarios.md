[中文](../使用案例-模拟对话.md) | [English](./usage-scenarios.md)

# Usage scenarios

**Prerequisite**: The project has executed `flow2spec init`, and `flow2spec.config.json` uses these example settings (`subAgent: false`; `changeTracking.feat/implement: true`, `changeTracking.fix: false`). `f2s-*` skills do not modify the configuration root `rules/` or `skills/` files.

## Refund requirements

> **You** /f2s-req-clarify The product team provided a refund requirement doc, but it does not specify whether partial refunds and full refunds go through the same API, or whether points should be reversed after a successful refund. The document is at `.Knowledge/req-docs/refund-requirements-v1.md`.

> **Agent** Open questions
>
> 1. Do partial refunds and full refunds reuse the same endpoint, differentiated by the `amount` field, or should they be two separate endpoints?
> 2. Should points be reversed after a successful refund? If the reversal fails, should it block the refund flow?
> 3. Is the refund processed synchronously or asynchronously (T+1)?
> 4. Is there a seller-side review step?

> **You** 1. Same endpoint, differentiated by amount; 2. Points are reversed; failure does not block the flow, retry asynchronously; 3. Asynchronous T+1; 4. No review needed.

> **Agent** I recorded the shared endpoint, asynchronous settlement and points retries. Should an amount above the remaining refundable balance be rejected or reduced? Should a repeated request reuse the original refund?

> **You** Reject excess amounts. Return the original refund for a repeated request ID. Never issue a second refund.

> **Agent** I saved those edge cases and acceptance criteria to `.Knowledge/req-docs/refund-clarification.md`. I’ll use `/f2s-req-tech` to draft the design now.

> **Agent** Generated `.Knowledge/req-docs/refund-tech-design.md`, which includes:
> - API design: `POST /refunds`, `amount` field distinguishes full / partial refunds
> - State machine: `PENDING -> SUCCESS / FAILED`
> - Points reversal: asynchronous queue, failures go to dead letter queue, alert for manual handling
> - Rejection of excess amounts, deduplication by request ID and error codes

To stop at clarification, add “write the clarification document only” to the first request. By default, saving the clarification leads to a design. Implementation requires a separate request.

## Architectural Documentation into Knowledge Base

> **You** /f2s-doc-arch Help me draft an order service architecture document, focusing on the creation flow, payment callback, idempotency, and message delivery. The code is in `src/order` and `src/payment`.

> **Agent** Scanned the relevant directories. Generated `.Knowledge/stock-docs/project-architecture_draft.md`, which includes:
> - Module boundaries and dependencies
> - Creation flow sequence diagram
> - Payment callback idempotency mechanism (based on the `payment_callback_log` table)
> - Message delivery retry strategy
>
> Use `/f2s-doc-final` to generate a standardized final document.

> **You** /f2s-doc-final .Knowledge/stock-docs/project-architecture_draft.md

> **Agent** Generated `.Knowledge/stock-docs/project-architecture_final.md`, formatted according to the final-draft template, with placeholders for items still to be filled in.

> **You** /f2s-kb-build .Knowledge/stock-docs/project-architecture_final.md

> **Agent** Knowledge base sync complete:
> - Added `.Knowledge/topics/project-architecture.md` for the overview and `.Knowledge/topics/order-service.md` for order-specific rules
> - Updated `.Knowledge/manifest-routing.json` (added routing rule)
> - Generated `.Knowledge/matchers/order-service.json` (keywords: order creation, payment callback, idempotency, message delivery)
> - Updated `.Knowledge/index.md`

## Implementation from Technical Design

> **You** Implement according to `.Knowledge/req-docs/refund-tech-design.md`. Only modify `src/refund/`; do not touch the payment module.

> **Agent** I have read the design document. Task list for implementation:
>
> 1. Create `RefundController` with `POST /refunds`
> 2. Create `RefundService` with state machine transition logic
> 3. Create `RefundRepository` for the `refund` table
> 4. Create `PointRollbackProducer` to send rollback messages to the points queue
> 5. Unit tests covering state machine transitions
>
> Before proceeding, I need to confirm:
> - Does the `refund` table already exist, or do I need to generate a migration?
> - What is the points queue topic name?

> **You** The table already exists; no migration needed. The topic is `point-rollback-events`.

> **Agent** Completed all 5 tasks above, all within `src/refund/`. Did not touch `src/payment/`.
>
> **Requires manual action**:
> - Consumer side for `point-rollback-events` (on the points service side)
> - Dead letter monitoring and alerting rule configuration
>
> Synced the implemented refund flow and verified the knowledge base.

### When verification fails

Here is an alternative outcome during verification of the same change.

> **You** Submit the same request ID twice and check both the refund records and points messages.

> **Agent** There is one refund record but two reversal messages. Record deduplication passed. Message deduplication failed. I kept the failing case on the checklist and left the claim that points are reversed only once unverified.

> **You** Fix the duplicate send and test an excessive refund amount too.

> **Agent** The repeated request returns the original refund and sends only one reversal message. Excess amounts are rejected with no record or message. The refund service tests passed. This verifies the producer. The points consumer still needs a separate test for duplicate delivery.

## Post-Implementation Knowledge Base Recording

> **You** /f2s-kb-sync The refund feature has gone live. Help me record the payment failure retry queue naming, dead letter table fields, and monitoring alerting criteria into the knowledge base.

> **Agent** Backfill complete. KB checks passed.
>
> **Update topic**: `order-service` (already exists)
>
> - Add "Payment Failure Retry Mechanism": queue name `payment-retry-queue`, max retries 3, intervals 30s / 120s / 300s
> - Add "Dead Letter Table": table name `payment_dead_letter`, fields `order_id / error_code / retry_count / created_at`
> - Add "Monitoring Criteria": alert threshold `retry_count >= 3`, notification channel DingTalk
>
> Updated `order-service` from revision 6 to 7.

## Non-compliant Implementation Found, Fix and Sync Knowledge Base

> **You** /f2s-kb-fix `RefundService` directly calls `new RestTemplate()`, which violates the Spring Bean injection convention.

> **Agent** Fixed: Line 34 of `RefundService.java` changed to constructor injection; `RefundConfig` supplemented with `@Bean` declaration.
>
> The constructor injection test passed. I recorded the rule requiring Bean injection for `RestTemplate` and the evidence for the fix, checked the revision, applied the delta and validated the result. The commit check can focus on subsequent edits.

## Knowledge Base Conflicts After Git Merge

> **You** /f2s-kb-merge `.Knowledge/index.md` and `.Knowledge/stock-docs/project-architecture_final.md` have conflict markers after the merge. I have already resolved the conflicts in the business code manually.

> **Agent** Scanned the conflict markers in both files:
>
> - `index.md`: 2 conflicts, both in topic description fields. Checked the merged topic bodies and preserved new index entries from both sides.
> - `project-architecture_final.md`: 1 conflict. The "monitoring alert threshold" differs between branches (3 vs. 5). Please confirm which one to keep.

> **You** Use 3.

> **Agent** All conflict markers have been cleaned up per your confirmation. The files are ready to commit.

## Two Developers Change the Same Topic

> **Background** Alice and Bob both started from `order-service revision: 6`. Alice adds the refund arrival time; Bob adds refund retry rules. Both changes target the same topic.

> **Alice** Use f2s-kb-sync to add "return through the original payment method within three business days after approval" to the order-service knowledge.

> **Agent (Alice)** Created `.task/alice/active/refund_arrival/kb-delta.json` with `baseRevisions.order-service = 6`. Plan passed; after apply, `order-service` is revision 7.

Alice commits and pushes the implementation and `.Knowledge/` change.

> **Bob** I pulled Alice's latest commit. Continue checking my refund retry delta.

> **Agent (Bob)** Plan failed:
>
> ```text
> order-service: revision mismatch 6 -> 7
> ```
>
> Alice added the arrival time; your delta adds failure retries. The rules do not conflict, but both edit one topic. Reread revision 7 and rewrite the change; changing only the base number is not enough.

> **Bob** Keep Alice's timing rule. Put "retry at most three times, after 30s / 120s / 300s" under refund failure handling and try again.

> **Agent (Bob)** Rewrote the delta against revision 7, preserving the timing rule and placing the retry policy under the current structure. The second plan passed; apply advanced the topic to revision 8, and build/check passed.

This is a **revision conflict**: pull, reread the latest topic, and rewrite the delta. It becomes a Git conflict only when the file contains markers such as `<<<<<<<`, which belongs to the `f2s-kb-merge` path.

## Related Documentation

- [Usage Guide](./usage-guide.md)
- [Commands Reference](./commands-reference.md)
- [Directory Conventions](./directory-conventions.md)
- [Architecture](./architecture.md)
- [Team Collaboration](./team-collaboration.md)
- [Project Milestones](./milestones.md)
