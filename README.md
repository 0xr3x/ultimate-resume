# Resumes

A repository for building the strongest possible resume and cover letter, from the course "Writing Winning Resumes and Cover Letters" (University of Maryland, Coursera) plus your own experience.

## Workflow

1. **Course material** — add PDFs to `course/pdfs/`, transcripts to `course/transcripts/`, then run `scripts/extract_pdfs.sh`. Study notes live in `course/notes/`. See `course/README.md`.
2. **Your profile** — fill in `profile/candidate.md`, and build `profile/accomplishments-inventory.md`. Everything else is selected from these two files.
3. **Per job** — put the job posting in `jobs/<company>-<role>.md`.
4. **Generate** —
   - `/resume-builder` writes `resumes/<company>-<role>.md` (and a tailored version per job).
   - `/cover-letter-builder` writes `cover-letters/<company>-<role>.md`. It reads the matching resume so the two agree.

## Layout

```
course/            course material: pdfs/, transcripts/, notes/
profile/           candidate.md, accomplishments-inventory.md (master source)
jobs/              one job posting per file
resumes/           generated resumes, one per target role
cover-letters/     generated cover letters, one per target role
scripts/           extract_pdfs.sh, fetch_transcripts.sh
.claude/skills/    resume-builder, cover-letter-builder
```

## Principles the skills enforce

- Every bullet is an accomplishment statement: action verb, what you did, measurable result.
- Tailor to the job posting's own language so applicant tracking systems (ATS) match it.
- Keep the resume truthful. Only use numbers and facts that appear in the inventory.
