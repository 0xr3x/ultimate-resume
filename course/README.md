# Course: Writing Winning Resumes and Cover Letters

- **Provider:** Coursera, University of Maryland, College Park
- **Instructor:** Charles Duquette
- **Course page:** https://www.coursera.org/learn/resume-writing
- **Specialization:** Interviewing and Resume Writing in English
- **Length:** about 2 weeks at 10 hours a week; 9 assignments (some AI-graded)

**How the course is used here:** as the method for building the career knowledge graph in `graph/`. Each technique the course teaches (the 20 questions, STAR stories, quantified accomplishment statements, competencies, the skills tier method, keyword matching) corresponds to a node type, a field or a rule in the graph. The mapping is in `notes/05-knowledge-graph-method.md`.

Coursera only serves lecture pages to enrolled learners, so the lecture URLs return "page not found" to anyone not signed in.

## Module outline (from the public course page)

| Section | Length | Title |
|---|---|---|
| Preparing to Write | — | Preparing to write |
| Module 1 | 5 h | Writing a Winning Resume |
| Module 2 | 5 h | Choosing a Resume Format |
| Module 3 | 3 h | Writing a Winning Cover Letter |
| Module 4 | 4 h | Earn a career certificate |

## Learning outcomes

1. Identify the real purpose of a resume.
2. Identify relevant competencies for a position.
3. Adapt resumes to Applicant Tracking Systems (ATS).
4. Write accomplishment statements from an accomplishments inventory, aimed at a specific position.
5. Use the resume skills tier method.
6. Write summary sections and objective statements aligned to a position.
7. Use web resources to find power language.
8. Produce a resume in a format that fits your background and target role.
9. Produce cover letters that use A.I.D.A. (Attention, Interest, Desire, Action).
10. Produce follow-up letters.

## Folder layout

- `pdfs/` — course PDFs (drop them here, then run `scripts/extract_pdfs.sh`)
- `transcripts/` — video transcripts, one `.txt` or `.vtt` per lecture (see `scripts/fetch_transcripts.sh`)
- `notes/` — the distilled study notes the skills use (one file per module, plus `00-index.md`)

## Status

- **Transcripts:** all 22 lecture transcripts downloaded and read, in `transcripts/` as `NN-title.txt` (clean text) and `NN-title.vtt` (captions). Numbered in course order.
- **Notes:** written from the transcripts in `notes/` (start at `notes/00-index.md`).
- **PDFs:** all 19 readings are in `pdfs/` (not committed, see `.gitignore`), extracted to `pdfs/text/`. Summarised in `notes/04-reference-pdfs.md`.
