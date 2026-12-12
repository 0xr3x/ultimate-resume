---
name: cv
description: Build a tailored resume or CV for one job posting using only agreed nodes from the career knowledge graph, quoting the user's bullets word for word. Use when the user types /ultimate-resume:cv, or asks to write, tailor or rebuild a resume or CV.
---

# Resume builder

Produces one tailored resume at `resumes/<slug>.md`, where `<slug>` is the posting's file name in `jobs/` without `.md` (for example `acme-data-analyst`).

## The rules that do not bend

1. **The graph is the only source of facts about the candidate.** Read it with `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs export`, and nothing else: not memory of earlier chats, not other files in the repo, not the user's phrasing in this chat. The only other input is the job posting, which defines the target and carries no facts about the candidate.
2. **Only agreed nodes exist.** `export` returns agreed nodes with their content. Anything not agreed appears only as an id and tags under `pending`. You may report that such nodes exist; you may never quote, paraphrase or use them.
3. **Quote bullets exactly.** A bullet's `text` goes into the document character for character. Do not shorten, reword, merge, split, correct, reorder words, change tense or add a result. If a bullet reads badly, use it as written or leave it out, and say so in the fit report.
4. **Write nothing about the candidate in your own voice, except a summary the user agrees.** The only prose you may write is the summary for this resume (step 6), and it goes into the file only after the user has read it and said yes. No invented skills, scope, titles, dates or figures anywhere. The "Core competencies" line is built from tag names, not prose.
5. **Never change the graph.** Do not edit nodes and do not run `agree`. Agreement is the user's decision. The one command you may run to record agreement is `agree-summary`, on this resume only, and only after an explicit yes to the exact summary text. If the document cannot be built from agreed material, say what is missing.

## Inputs

- The graph, through `export`.
- `jobs/<slug>.md`, the posting. If it does not exist, say so and stop; do not guess a posting.
- The method rules, in `${CLAUDE_PLUGIN_ROOT}/method/`: `01-resume-content.md` (what a strong resume does and what to leave off), `02-resume-formats.md` (format) and `05-knowledge-graph-method.md` (how formats are views over the graph). Read them before choosing a format.
- `${CLAUDE_PLUGIN_ROOT}/taxonomy/competencies.json` and `graph/taxonomy/skills.json` (or the plugin default `${CLAUDE_PLUGIN_ROOT}/taxonomy/skills.json` if you have none yet), for matching the posting to tags.

## Process

### 1. Preflight

Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs validate`. If it reports any error, show the errors and stop. Then run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs export` and read the JSON.

- `person` is `null`: stop and say there is no agreed person node.
- `roles` is empty or has no agreed bullets: stop and say the graph has nothing agreed to build from.

### 2. Read the posting as a hiring manager would

From the posting, list: the target job title; the requirements and responsibilities; the tools and skills named; the behaviours or culture asked for. Rank the competencies that matter most, at most 15 (rank and prioritise).

Map each to graph tags. For each requirement find the competency whose definition or `aliases` fits (competencies.json) and any skill whose name or `aliases` fits (skills.json). A requirement with no matching tag is recorded as unmapped. Do not force a match.

### 3. Find the evidence

For each mapped tag, collect agreed bullets that carry it, either on the bullet or on its story (`export` lists both). Record, per requirement: bullet ids, or "no agreed evidence".

Also check `pending`: if unagreed nodes carry a mapped tag, note their ids in the report. Do not look inside them.

### 4. Choose the format

Pick one, with a one-line reason, following the method:
- **Chronological** (default): steady progression in one field. Roles newest first, each with its selected bullets.
- **Functional**: career change, gaps, or competencies stronger than titles. Selected bullets grouped under competency headings, then a short list of roles with dates.
- **Combination**: linear career with strong accomplishments. Accomplishments by competency first, then roles.
- **Direct competency**: competency headings with bullets, then roles.

Every format is only an arrangement of the same agreed bullets.

### 5. Select the bullets

Choose by relevance, not by completeness:
- A bullet is worth including for each critical requirement it evidences. Prefer bullets that evidence several, then ones with `metrics`.
- If a story's primary bullet is chosen, include its secondary and tertiary bullets when they also fit the posting (the method's skills tier method).
- Prefer bullets and stories marked `signature: yes` when they fit the posting; the user has chosen them as their strongest.
- Prefer recent roles, but a relevant older role beats an irrelevant recent one.
- Three to six bullets per role; one page under ten years' experience, two at most.
- Order bullets within a role by the importance of the requirement they evidence.
- Omit roles with nothing relevant (the method allows this). Education, volunteer and other roles are included when they support the posting.

### 6. Draft the summary and get it agreed

The summary is written for this posting, so it is the one place where you write words about the candidate. It stays under the user's control.

1. Draft two or three sentences, using only what the agreed nodes support: the posting's target title, the competencies and skills you mapped in steps 2 and 3, and facts and figures that appear in the selected bullets, roles and credentials. Use the posting's own keywords where they are true. No personal pronouns, no "I am" or "I bring", no adjectives about character ("dedicated", "passionate"), no figure that is not in an agreed node or the posting.
2. Show the user the draft, and under it list which agreed node supports each claim (bullet, role or tag ids). If `person.summary` exists, show it as an alternative and say it is already agreed and can be used as it is.
3. Ask which they want: the draft as written, their own wording, the stored summary, or no summary. Accept their own wording exactly as they give it. Wait for the answer. If they change the wording, show the new text and ask again.
4. Only on an explicit yes to the exact text: put it under `## Summary` in the file and, after the file is written, run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs agree-summary resumes/<slug>.md`. A stored `person.summary` needs no `agree-summary`; it is quoted verbatim. If they want no summary, omit the heading.

### 7. Write the file

Layout, ATS-safe: single column, standard headings, no tables or graphics.

```
# <person.name>
<person.location> · <person.email> · <person.phone> · <person.links, separated by " · ">

## Summary
<the summary the user agreed in step 6, or person.summary exactly as exported; omit this heading if there is none>

## Core competencies
<competency and skill names from the tags of the selected bullets, separated by " · ">

## Experience
### <role.title>, <role.org> (<role.start> – <role.end>)
- <bullet text, exactly>
- <bullet text, exactly>

## Education and other
### <role.title>, <role.org> (<role.start> – <role.end>)
- <bullet text, exactly, if any are selected>

## Credentials
- <credential.line, exactly as exported>
```

Rules for the file:
- Role headings use the stored fields as they are; render `present` as written. Omit empty parts (no phone, no links) without a placeholder.
- The competency line uses the names under `tags` in the export, for the tags the selected bullets carry and the posting asks for. It is a keyword line, not a sentence.
- Functional, combination and direct competency formats use competency names as `###` headings, with the same bullets underneath.
- Credentials come from `export`'s `credentials`: include those that support the posting (matching tags, or a language or licence the posting asks for), newest first, each as its `line` exactly. Omit the heading when none are included.
- Statements are not used in a resume.
- No prose sentences about the candidate anywhere. No personal data beyond the person node. Never add salary, age, photo, reasons for leaving or ratings.

### 8. Verify

Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs verify resumes/<slug>.md --posting jobs/<slug>.md --no-prose`. It must exit 0. With `--no-prose` the check also rejects any sentence you wrote yourself, so a resume that passes has only agreed wording, a summary that is either the person's or one the user agreed for this resume (unchanged since, with no pronouns and no figure from nowhere), and name lists. If you change the summary after it was agreed, the check fails until the user agrees it again. If it reports a problem, fix the document, not the graph, and run it again. Do not finish with a failing check.

### 9. Fit report

Append, as an HTML comment at the end of the file (lines inside a comment are not checked):

```
<!-- fit report
Target: <title>
Format: <chosen> because <reason>
Requirement -> tags -> bullets:
  <requirement> | <tag ids> | <bullet ids or "no agreed evidence">
Unmapped requirements: <list or none>
Bullets omitted although relevant: <ids and why, for example page limit>
Pending (not agreed) nodes that match: <ids or none>
Summary: <agreed draft | user's own wording | person summary | none>, supported by <node ids>
-->
```

## Before you finish

Check the document against these points before you report it:

- Role match: the job title from the posting appears near the top.
- The summary was agreed by the user for this resume, uses the posting's keywords where they are true, and contains no personal pronouns.
- Every bullet starts with its strong action verb, is specific, quantifies the result where the evidence allows, and states the benefit to the organisation.
- Each competency the posting lists in the top tier has at least one bullet of evidence, or is recorded as unmapped.
- No personal data, photograph, graphics, salary or reasons for leaving appear.
- The resume is tailored to this one job.
- One of the four formats is used, chosen for purpose and audience, and the reason is stated. Gaps, career changes and seniority are handled in line with that format.

## Final message

State the file path, the result of `verify`, and which summary was used. Then list, plainly: requirements with no agreed evidence; unmapped requirements; pending nodes that match. Do not suggest what to do about them.
