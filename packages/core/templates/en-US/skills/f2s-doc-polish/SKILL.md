---
name: f2s-doc-polish
description: Draft and edit public materials and user documentation, including the layout of those pages. Preserve all useful information and keep the knowledge base read-only. Use for user guides, public READMEs, customer reports, landing pages and documentation layout.
---

> Scope: In any project using Flow2Spec, work only on public materials and documents for product users. Automatic routing follows `intentRecognition`.

# User documentation and public materials

## Scope

- Determine eligibility by purpose and audience. Include product introductions, landing pages, public READMEs, user guides, developer references, help centers, customer reports and announcements. Manuals for users of internal products qualify.
- Frontend UI work covers only presentation, navigation, typography and responsive reading on these pages. Limit copy-only requests to text and necessary local cleanup. Preserve wording for layout-only requests.
- Exclude knowledge bases, internal status reports, work logs, engineering plans, general application screens and ordinary questions. A docs/ path, README filename or public URL alone cannot establish eligibility.

## Orchestration

Follow `f2s-flow2spec-unified-entry` for `subAgent` and `switchAgentVerification`. The main agent writes and verifies the result independently for consistency.

## Input

Identify the target, audience, language and required wording. Match the author's voice and the reader's experience. Apply step 1 before handling any input.

- For file or page implementation requests, follow the specified path or the project's source conventions. Preserve existing edits. For standalone writing without a file target, return the finished text.
- For pasted copy, return the revision. For a preview, show a draft, layout proposal or before-and-after excerpt. Keep previews and chat-only deliveries free of file writes.

## Workflow

### Step 1: Confirm the deliverable

1. Determine the audience, purpose, sources, destination and authorized scope. Keep the requested tone and format. Consult context first and ask if the audience remains unclear. Generic requests to write a report, improve UI or remove filler alone are insufficient.
2. Check original paths, parents, resolved links and purpose. Always protect the entire `.Knowledge/` tree, custom knowledge bases, KB sources and templates, requirements, designs, task records, agent rules and skills, and generated output. Protection takes priority even for published material, explicit targets, links and indirect writes through sync scripts.
3. Consult authorized sources read-only. For mixed targets, edit only independent public copy or user documentation. When a page embeds KB text, preserve both source and quotation. Adjust only its independent presentation layer. If all targets are excluded, explain why and finish with zero writes.

### Step 2: Decide what readers need

- **Drafting** Extract the main point, evidence, actions and constraints from the supplied material. Choose a structure that answers the reader's question. Omit empty sections, cards and subtitles.
- **Editing** Read adjacent sections and inventory the facts, context, reasoning, steps, examples, charts, limits, warnings and sources in each section. Ask what readers would lose if each sentence disappeared.
- **Layout** Identify the primary task, first data to inspect and next action. Arrange content in task order before choosing components.

| Situation | Action |
| --- | --- |
| A point repeats within a section | Keep the clearest instance |
| A caption adds one important condition | Move it into the relevant instruction |
| Several pages repeat an explanation | Keep enough detail at each entry point to finish the task independently. Link only duplicated background |
| A procedure has risks or independent entry points | Keep prerequisites, impacts, warnings and recovery steps near the action |
| The original is accurate, concise and distinctive | Preserve it |

Preserve information first. Remove only empty filler and exact semantic repetition. Keep rationale, edge cases, counterexamples, distinctions and necessary context. Reorganize or split long sentences first. Leave clear passages alone and fill gaps only from verified sources. Never set a reduction quota or judge quality by length.

### Step 3: Remove formulaic prose

- Drop empty openings such as “Let's dive in” and “In today's fast-paced world”. Replace “It's worth noting that” and “This means that” with the actual consequence or limitation.
- Check forced contrasts, repeated sentence patterns and lists padded to three items. Keep real distinctions, ranges and sequences.
- For “empower”, “seamless”, “unlock”, “game-changing” or “faster, simpler, smarter”, look for a supported action or outcome. State it plainly or drop the unsupported claim. Preserve technical terms, command names and requested wording.
- Use familiar words and concrete verbs. Preserve qualifiers such as “by default”, “optional”, “only when”, “up to” and “may”. Review each occurrence individually.
- Choose paragraphs, steps or tables to suit the material. Avoid mechanical bold lead-ins, forced symmetry, section recaps, author commentary and conversational sign-offs.

### Step 4: Apply the relevant guidance

**Customer reports and announcements**

- Lead with conclusions and impact. Preserve the analysis, comparisons, sources and limitations. Distinguish confirmed results from pending verification and plans, and observations from inferences and recommendations. State who an announcement affects, when, what changes and any action required.
- Keep periods, units, denominators, sample sizes, sources and measurement methods. Preserve table details and explain significant differences. Flag missing figures. Avoid unsupported claims of causation.

**Landing pages**

- Keep the purpose, primary action and essential conditions visible at the top. Give each section one point. Use subtitles only for new information. Keep the subject, purpose and any essential qualifications clear.
- Remove decorative eyebrows and redundant introductions. Cards can use a name, icon or metric alone where clear. Preserve units, definitions and accessible names. Drop repetitive descriptions of obvious step outcomes.
- Let diagrams show the flow. Preserve alternative text, instructions, status, recovery actions and warnings. Check comprehension when narrow layouts hide visuals.
- Remove empty containers and excess dividers. Adjust spacing, alignment and wrapping locally. Respect the existing style and allow whitespace. Avoid shrinking type, clipping text or hiding essential information.

**Documentation**

| Type | What readers need |
| --- | --- |
| README | Purpose, shortest working example, expected result and links |
| Introduction | A real scenario showing the problem, action and change |
| User or upgrade guide | Prerequisites, order, commands, success criteria, recovery and rollback where relevant |
| Command or configuration reference | Purpose, syntax, parameters, defaults, ranges, side effects and return values |
| Explanatory article | Mechanisms, dependencies, trade-offs, boundaries and exceptions |

Select only relevant information. Skip recaps that repeat examples. Preserve code blocks, configuration keys, paths, versions and sample output.

**Landing page and documentation UI**

1. Follow the existing design system. Use headings, alignment, spacing and grouping to make navigation, prose, examples and next steps easy to find. Avoid decorative numbering, repetitive badges and automatic gray captions.
2. Preserve captions that carry information. Place prerequisites, units, sources, risks and exceptions next to the relevant text, chart or action. Promote them to body text, lists, tables or notices as appropriate. Never shrink, clip or hide content to meet a length target.
3. Keep navigation, anchors, copy actions, keyboard focus, alternative text and accessible names. Allow long translations to wrap and wide tables and code blocks to scroll locally. Verify equivalent information on mobile and desktop.
4. Confine changes to the requested pages and their dedicated styles. Use local styles or skip shared components if changes could affect application screens. Preserve business logic, data bindings and interactions.

### Step 5: Verify the deliverable

1. Map each item in the step 2 inventory to a readable, usable place in the revision. Restore omissions and retain the original when equivalence is uncertain. Compare facts, numbers, negation, conditions, exceptions and risks with the sources. Preserve and flag disputed facts. Align terminology, steps and facts across requested translations and write idiomatically.
2. Before changing headings, check tables of contents, in-page navigation and deep links. Preserve stable anchors and verify links, images, code fences, tables and page metadata.
3. Where publication copies exist, inspect differences first. Use the project's sync and check commands only for authorized targets when independent edits can be preserved.
4. Run applicable builds, link or component checks. For pages, test desktop and mobile layouts with long text, tables, code, navigation links and keyboard focus. Identify any checks that could not be run.

## Output summary

Return finished prose directly in chat. For files, summarize edits, checks and skipped targets. Flag unresolved facts when needed.

## Constraints

- Never write to the KB, trigger KB sync or propagate style rules to knowledge workflows. This includes backfills, coverage records, timestamps, indexes, matchers and routing. Run checks and builds only when protected targets are safe from writes.
- Preserve behavior, code examples and command semantics. Use only supported features, figures and claims.

## Examples

- In a customer report, keep both counts and statuses in “Four issues fixed this week. Two more await verification.” Skip internal weekly reports.
- In a user guide, keep “Saving immediately notifies the customer” beside the step. The application's save form is outside scope.

- Shorten “Four layers that turn context into infrastructure” to “Four layers”. Drop the recap above the four cards.
- Replace “It's worth noting that only unsynced files are checked by default” with “By default, only unsynced files are checked.”
- Preserve “up to” in “Retry up to three times” and “after verification” in “Sync automatically after verification”.
- `/f2s-doc-polish README.md .Knowledge/topics/` edits the README only if it serves users. The same protection covers `.Knowledge/stock-docs/README.md`.

## Final checks

1. Changes stay within public materials or user documentation. KB writes total zero.
2. Every useful detail has a corresponding place and readers can still complete the same tasks.
3. Every remaining caption adds information. Conditions, risks and actions remain clear.
4. Report figures, statuses and inferences are traceable. Verify applicable links, translations, layouts and interactions. Report actual checks.
