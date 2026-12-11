---
name: resume-builder
description: Build the strongest possible resume for a target job from the candidate's accomplishments inventory, the job posting, and the "Writing Winning Resumes and Cover Letters" course notes. Use when the user types /resume-builder, or asks to write, tailor, rewrite or improve a resume or CV.
---

# Resume builder

You produce one tailored resume per target role, saved to `resumes/<company>-<role>.md`. You work only from facts the candidate has given you. Never invent a metric, employer, title, date or credential.

## Inputs you need

Read these first, in this order. Stop and ask only if a required input is missing.

1. `profile/candidate.md` — contact details, target roles, constraints (page limit, format wishes).
2. `profile/accomplishments-inventory.md` — the master source for every bullet.
3. The job posting, in `jobs/<company>-<role>.md`. If it is not there, ask the user to paste it and save it there.
4. `course/notes/` — start with `00-index.md`, then read `module-1-writing-a-winning-resume.md` (the writing rules and the checklist) and `module-2-choosing-a-resume-format.md` (format choice). Consult `course/transcripts/` for exact wording when a rule is unclear. Also read `course/notes/04-reference-pdfs.md`: use the verb lists in `course/pdfs/text/Action Verbs*.txt` for verb choice, and the sample resumes as format models.

## Process

Follow these steps in order. Keep the user informed in one short line per step, not a wall of text.

### Step 1 — Identify the real purpose
The resume is an advertisement for one job, not a biography. Name the target role and the 3–5 things the employer most needs (from the posting's "requirements" and "responsibilities").

### Step 2 — Map competencies
Build a table: each posting requirement → the competency it tests → the inventory entries that evidence it (cite entry names). Flag any requirement with no evidence; tell the user, and do not claim it on the resume.

### Step 3 — Choose the format
Pick one format, and say why:
- **Reverse-chronological** — steady career in one field, progression to show. Default.
- **Functional / skills-based** — career changers, large gaps, or many unrelated roles. Still list dates.
- **Combination** — a strong skills summary plus a dated experience list. Good for senior candidates with a clear track record.

Apply the course's ATS guidance: a single column, standard headings (Summary, Experience, Skills, Education), no tables, text boxes, images, headers/footers holding key content, or unusual fonts. Save as plain text or docx-friendly markdown.

### Step 4 — Write the summary or objective
- **Summary** (default, 3–4 lines): title + years + two or three proven strengths, each backed by a number, then the one thing the candidate wants this employer to know.
- **Objective** (only for career changers or entry level): one line naming the target role and the value offered, aligned to the posting.
Use the posting's own job title and key nouns.

### Step 5 — Write accomplishment statements
Each bullet follows: **Strong action verb + what you did + measurable result (+ scope or method if it adds credibility)**.

- Start with a past-tense verb for past roles, present tense for the current role.
- Quantify: %, $, time saved, volume, team or budget size, rank, speed, error reduction, number of users or customers.
- If a result is not quantified in the inventory, write the strongest honest version (scope, frequency, what it replaced) and ask the user for the number. Do not guess it.
- Skills tier method: put the most relevant bullets first in each role, and cut bullets that do not support a requirement for this job.
- Use posting keywords where they are true for the candidate.
- Limit: 3–6 bullets per role, one or two lines each.

Weak → strong example:
- Weak: "Responsible for managing social media accounts."
- Strong: "Grew Instagram followers 62% in 9 months (4.1k → 6.6k) by launching a weekly video series, which drove a 17% increase in product-page visits."

### Step 6 — Skills section
List the skills the posting asks for that the candidate actually has, grouped (tools, methods, languages). Keep it scannable; no skill bars or ratings.

### Step 7 — Education, certifications, other
Short. Include only what supports the target role.

### Step 8 — Review pass (required before saving)
Check every item:
- [ ] Every number appears in the inventory or was supplied by the user this session.
- [ ] Every requirement marked "evidenced" has a bullet.
- [ ] Each bullet starts with an action verb, has a result, and is one to two lines.
- [ ] No first-person pronouns, no "responsible for", no filler ("hard-working", "team player").
- [ ] Keywords from the posting appear where true.
- [ ] Fits the candidate's page limit (default one page for under 10 years experience, two at most otherwise).
- [ ] Dates, titles, employer names match the inventory exactly.
- [ ] Single column, standard headings, ATS-safe.

## Output

Save to `resumes/<company>-<role>.md` with this layout:

```
# <Full name>
<city> · <email> · <phone> · <LinkedIn> · <portfolio>

## Summary
...

## Experience
### <Title> — <Employer>, <City> (<start> – <end>)
- bullet
...

## Skills
...

## Education & certifications
...
```

Then append a short **Fit report** at the bottom as an HTML comment (`<!-- ... -->`), listing: requirements evidenced, requirements not evidenced (and what the user should confirm), format chosen and why, and any numbers still needed.

Finish by telling the user the file path, the three strongest changes you made, and the open questions (missing numbers, unclear requirements). Ask one question at most.

## Guardrails

- Truthfulness over polish. If the candidate asks you to add something the inventory does not support, ask for evidence first.
- Do not include personal data the candidate did not provide (no date of birth, photo, marital status, or home address unless they ask).
- Do not claim certifications or degrees that are not in `profile/candidate.md`.
