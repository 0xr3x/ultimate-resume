---
name: cover-letter
description: Write a cover letter for one job posting from the agreed nodes of the career knowledge graph, using the method's A.I.D.A. structure and quoting the user's bullets word for word. Also writes follow-up letters. Use when the user types /ultimate-resume:cover-letter, or asks for a cover letter, application letter or follow-up letter.
---

# Cover letter builder

Produces one letter at `cover-letters/<slug>.md`, where `<slug>` is the posting's file name in `jobs/` without `.md`. A follow-up letter is saved as `<slug>-followup.md`.

## The rules that do not bend

1. **The graph is the only source of facts about the candidate.** Read it with `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs export`. The only other inputs are the job posting and, for consistency, the resume already built for the same posting. Nothing else supplies facts about the candidate, including what the user said earlier in the chat.
2. **Only agreed nodes exist.** Anything under `pending` may be mentioned by id in your report but never quoted or paraphrased.
3. **Proof points are quoted exactly.** The letter's evidence is two or three agreed bullets, copied character for character as list items (`- ...`). Do not reword them.
4. **Your own prose carries no new facts.** The sentences you write around the proof points may connect, frame and address the employer. They may not claim an experience, skill, result, number, title or date that is not in an agreed node, and they may not state anything about the company that is not in the posting. Where the method calls for a personal connection, a compliment or limited availability, use the matching agreed `statement` from the export, as its own line exactly as written, or nothing. If there is no matching statement, leave that element out and say so in the report. Never write one yourself.
5. **Never change the graph or run `agree`.**

## Inputs

- The graph, through `export`.
- `jobs/<slug>.md`, the posting. If it does not exist, say so and stop.
- `resumes/<slug>.md` if it exists: the letter should lead with the same strongest bullets.
- The method rules, in `${CLAUDE_PLUGIN_ROOT}/method/03-cover-letter.md`, and `01-resume-content.md` for the vocabulary of competencies.
- `${CLAUDE_PLUGIN_ROOT}/taxonomy/competencies.json` and `graph/taxonomy/skills.json` (or the plugin default `${CLAUDE_PLUGIN_ROOT}/taxonomy/skills.json` if you have none yet), for matching the posting to tags.

## Process

### 1. Preflight

Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs validate`. Stop on any error and show it. Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs export`. If `person` is `null` or no agreed bullet exists, stop and say what is missing.

### 2. Match the posting to the graph

Extract the top requirements from the posting and map them to competency and skill ids exactly as the resume builder does (definitions and aliases). Find agreed bullets that evidence them. Choose the two or three bullets that answer the most important requirements; if a resume exists, prefer the bullets it already leads with, and prefer bullets marked `signature: yes` when they fit. Note the live statements in the export (`availability`, `connection`, `motivation`) and which of them fit this employer.

### 3. Draft in the method's A.I.D.A. structure

Three to four short paragraphs, 250 to 350 words excluding header and signature, one page.

| Part | Content | Constraint |
|---|---|---|
| Attention | A specific reason for writing to this employer about this role | Built from the posting's own words. If the export has a live `connection` or `motivation` statement whose `org` matches the employer (or has no `org` and plainly fits), put it on its own line exactly as written; otherwise use the posting alone. Never open with "I am writing to apply". |
| Interest | The employer's need, linked to one proof point | Name the requirement from the posting; follow with a quoted bullet as a list item. |
| Desire | One or two more proof points | Each a quoted bullet as a list item. Mirror the posting's keywords in your connecting sentences. |
| Action | A direct call to action | Standard form: "Call me at <phone>" using `person.phone`; if there is no phone, ask for a reply to `person.email`. Add the live `availability` statement from the export, on its own line exactly as written, if there is one; otherwise state no availability. No "if interested", no "please call me anytime", no "looking forward to hearing from you". |

Salutation: the named hiring manager if the posting gives one, otherwise "Dear Hiring Team," (comma, not colon). Close with "Sincerely," and `person.name`.

### 4. Layout

```
<person.name>
<person.location> · <person.email> · <person.phone>

<today's date>

<hiring manager, if named>
<organisation from the posting>

Dear <name or "Hiring Team">,

<Attention paragraph>

<Interest paragraph>
- <bullet text, exactly>

<Desire paragraph>
- <bullet text, exactly>
- <bullet text, exactly>

<Action paragraph>

Sincerely,
<person.name>
```

### 5. Verify

Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs verify cover-letters/<slug>.md --posting jobs/<slug>.md`. It must exit 0: every list item is an agreed bullet, and every figure in your prose comes from agreed content or the posting. Fix the letter, never the graph, until it passes.

`verify` checks quotations and figures only, and accepts a statement only as a whole line. Check the rest yourself before finishing: read each sentence of your own prose and confirm it makes no claim about the candidate that is not in an agreed node.

### 6. Report block

Append an HTML comment at the end of the file:

```
<!-- report
Hook: <what the Attention paragraph rests on, and where it comes from>
Proof points: <bullet ids>
Requirements answered: <requirement | tag ids | bullet id>
Statements used: <ids, or none>
Left out because no agreed statement exists: <connection, motivation, availability, or none>
Word count: <n>
-->
```

## Follow-up letter

Only when the user asks for one. Three short paragraphs, one page, written the day of the interview (see the follow-up notes in `${CLAUDE_PLUGIN_ROOT}/method/03-cover-letter.md`):
1. Thank the interviewer by name for their time and role, and refer to something said in the interview only if the user has supplied it in this request. Do not invent interview content.
2. Match the candidate to a need the user names, with one quoted agreed bullet as a list item.
3. A close with a direct call to action. The method's "try before you buy" hook is used only if the user supplies the problem and the idea; never invent either.

Run `verify` on it as above.

## Before you finish

Check the letter against the points in ${CLAUDE_PLUGIN_ROOT}/method/03-cover-letter.md, under "Before you finish", and report any point you could not meet in the final message.

## Final message

State the file path and the `verify` result. List what was left out because no agreed statement or node supported it. Do not suggest what to do about it.
