---
name: to-tickets
description: Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each declaring its blocking edges, published to the configured tracker (edges as text in one file per ticket locally, or native blocking links on a real tracker).
disable-model-invocation: true
---

# To Tickets

Break a plan, spec, or conversation into a set of **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it.

The issue tracker and the ticket conventions are in `docs/agents/issue-tracker.md` (sections „Tickets für Agenten“ and „Ablauf (Nehemia)“). If `docs/agents/issue-tracker.md` is missing, stop and tell the user.

## Process

### 1. Gather context

Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments.

### 2. Explore the codebase (optional)

If you have not already explored the codebase, do so to understand the current state of the code. Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching.

Look for opportunities to prefactor the code to make the implementation easier. "Make the change easy, then make the easy change."

### 3. Draft vertical slices

Break the work into **tracer bullet** tickets.

<vertical-slice-rules>

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer
- A completed slice is demoable or verifiable on its own
- Each slice is sized to fit in a single fresh context window
- Any prefactoring should be done first

</vertical-slice-rules>

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket with no blockers can start immediately.

**Wide refactors are the exception to vertical slicing.** A **wide refactor** is one mechanical change (rename a column, retype a shared symbol) whose **blast radius** fans across the whole codebase, so a single edit breaks thousands of call sites at once and no vertical slice can land green. Don't force it into a tracer bullet; sequence it as **expand–contract**. First expand: add the new form beside the old so nothing breaks. Then migrate the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand, keeping CI green batch to batch because the old form still exists. Finally contract: delete the old form once no caller remains, in a ticket blocked by every migrate batch. When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there.

### 4. Quiz the user

Present the proposed breakdown as a numbered list. For each ticket, show:

- **Title**: short descriptive name
- **Blocked by**: which other tickets (if any) must complete first
- **What it delivers**: the end-to-end behaviour this ticket makes work

Ask the user:

- Does the granularity feel right? (too coarse / too fine)
- Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?
- Should any tickets be merged or split further?

Iterate until the user approves the breakdown.

### 5. Publish the tickets on GitHub

Publish one issue per ticket in dependency order (blockers first), following `docs/agents/issue-tracker.md`, section „Tickets für Agenten“:

- Body in the structure described there, ending with `Umsetzung mit /ticket <nr>.`
- Label `agent:sonnet`, no other labels (except `bug` for real bugs).
- Blockers as native dependencies.
- Every ticket is a sub-issue of the map issue (`wayfinder:map`) of its effort, in implementation order. No map issue yet: create one first (Notes, Decisions so far, Tickets, Fog).
- No migration numbers in tickets.

Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.

Afterwards update the map issue: move resolved fog items to „Decisions so far“ (one line plus link), add new open questions to „Fog“. Do not touch anything else in it.


<issue-template>

## Ziel

One paragraph in the terms of `CONTEXT.md`: what this ticket makes work, from the user's or client's perspective. Links to the relevant ADRs.

## Umfang

Tables, endpoints with request/response, rules, configuration.

## Akzeptanzkriterien

- [ ] Criterion 1, each one testable
- [ ] Criterion 2

## Nicht Teil dieses Tickets

## Freigabeliste

New edges in `FEATURE_DEPENDENCIES`, or „Keine neuen Kanten“.

Umsetzung mit /ticket <nr>.

</issue-template>

Contracts belong in the ticket (paths, tables, columns, error codes, config keys); code snippets and implementation file paths do not, they go stale fast. Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.
