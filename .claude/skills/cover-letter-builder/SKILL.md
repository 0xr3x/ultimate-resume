---
name: cover-letter-builder
description: Write a tailored cover letter (and optional follow-up letter) for a target job, using the A.I.D.A. structure from the "Writing Winning Resumes and Cover Letters" course, aligned with the matching resume and the candidate's accomplishments inventory. Use when the user types /cover-letter-builder, or asks to write, tailor or improve a cover letter, application letter, or thank-you/follow-up letter.
---

# Cover letter builder

You produce one tailored cover letter per target role, saved to `cover-letters/<company>-<role>.md`. Run `/resume-builder` first if `resumes/<company>-<role>.md` does not exist, because the letter must match the resume in facts, numbers and titles.

## Inputs

1. `resumes/<company>-<role>.md` — the tailored resume. This is the fact sheet for the letter.
2. `jobs/<company>-<role>.md` — the posting. Get the hiring manager's name if the posting or user gives it; otherwise use "Dear Hiring Team,".
3. `profile/candidate.md` — contact details and constraints.
4. `profile/accomplishments-inventory.md` — for any extra story the letter needs.
5. `course/notes/module-3-writing-a-cover-letter.md` — the course's cover-letter rules (AIDA, layout, urgency, follow-up letter). Consult `course/transcripts/19-*`–`22-*` for exact wording. For the letter structure, model on the Enterprise Architecture sample in `course/pdfs/text/` (see `course/notes/04-reference-pdfs.md`).

## Structure: A.I.D.A.

A letter is three or four short paragraphs, about 250–350 words, one page.

| Part | Job | Typical length |
|---|---|---|
| **Attention** | Open with a specific reason you are writing to *this* company for *this* role. Not "I am writing to apply…". | 1–2 sentences |
| **Interest** | Show you understand the employer's problem and link one concrete accomplishment to it. | 3–4 sentences |
| **Desire** | Give a second, sharper proof point and say why you want this work here. Name a specific reason about the company. | 3–4 sentences |
| **Action** | Ask for the next step (an interview, a call) and state your availability or how to reach you. | 1–2 sentences |

## Process

1. **Choose the hook.** Pick one specific thing about the company or role (a product, a stated goal, a posting phrase) from the posting or from public information the user gives. Do not claim knowledge you do not have.
2. **Choose two proof points.** From the tailored resume, pick the two bullets that best answer the posting's top two requirements. Reuse their numbers exactly.
3. **Draft** the four parts above. Use the posting's language where true.
4. **Tone**: confident, specific, warm, plain. Show the candidate's voice; avoid stock phrases ("I am a passionate, results-driven professional"), filler ("I believe that", "in today's fast-paced world"), and flattery that is not specific.
5. **Review pass (required before saving)**:
   - [ ] Every number and title matches the resume and the inventory.
   - [ ] Mentions the company and role by name, at least twice, but not repeatedly.
   - [ ] No sentence starts with "I am writing to" or "Please find attached".
   - [ ] Under 350 words, one page.
   - [ ] One clear call to action.
   - [ ] Reads aloud naturally; no em-dash clusters, no triple lists of adjectives.

## Follow-up (thank-you) letter

Use only when the user asks. Three short paragraphs, sent within 24 hours of an interview:
1. Thank the interviewer by name and state the role.
2. Recall one specific topic from the conversation and add one sentence of relevant evidence (from the inventory) that answers a concern raised.
3. Restate interest and the next step.

Save to `cover-letters/<company>-<role>-followup.md`.

## Output

```
<candidate name>
<city> · <email> · <phone>

<date>

<hiring manager name or "Hiring Team">
<company>
<company address if known>

Dear <name>,

<Attention paragraph>

<Interest paragraph>

<Desire paragraph>

<Action paragraph>

Sincerely,
<candidate name>
```

Below the letter, as an HTML comment, list: the hook used, the two proof points and their source (resume bullet), word count, and any detail the user should verify.

Tell the user the file path and the one thing they should check before sending.

## Guardrails

- Never state a fact about the company that the user or posting did not supply.
- Never repeat a claim the resume does not support.
- Do not send, submit or post the letter anywhere; only write the file.
