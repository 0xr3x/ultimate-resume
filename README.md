# Resumes

A career knowledge graph built from your own words, using a method inspired by the course ["https://www.coursera.org/learn/resume-writing?specialization=english-interview-resume"]("Writing Winning Resumes and Cover Letters" (University of Maryland, Coursera)). The graph holds your roles, the stories behind your achievements, and the accomplishment statements that summarise them, all tagged to a fixed vocabulary of skills and core competencies. Your documents are then selections from it according to what best suits your role.

## The graph

`graph/` is the master record. See [graph/README.md](graph/README.md) for the model, the agreement rules and the commands, and [graph/schema.md](graph/schema.md) for every field.

- Six node types: `person` (you, one only), `role`, `story` (situation, task, action, result), `bullet` (one accomplishment statement), `credential` (certifications, awards, languages) and `statement` (a sentence of yours about availability, a connection or motivation).
- Tags come from a controlled vocabulary: the 31 core competencies from the course, and a skills list that is yours.
- Wording stays yours. A node counts only once you have agreed to its text and tags, and an edit after agreement invalidates it.
- `node graph/scripts/kg.mjs validate` checks the graph; `graph/scripts/test.sh` tests the tool against the fictional graph in `graph/examples/`.

## The course

`course/notes/05-knowledge-graph-method.md` explains how each technique maps onto the graph.

## Layout

```
graph/             knowledge graph: nodes/, taxonomy/, templates/, examples/, scripts/
course/            notes/ (committed); transcripts/ and pdfs/ (local only)
jobs/              job postings, one per file
resumes/           generated resumes
cover-letters/     generated cover letters
scripts/           extract_pdfs.sh, fetch_transcripts.sh
.claude/skills/    graph-builder, resume-builder, cover-letter-builder
```

## The skills

- `/graph-builder` records what you tell it as graph nodes, in your words, one step at a time, and records your agreement to each node. It is the only skill that writes to `graph/nodes/`.
- `/resume-builder` writes `resumes/<posting>.md`.
- `/cover-letter-builder` writes `cover-letters/<posting>.md`.

The two document skills read only the graph, through `node graph/scripts/kg.mjs export`, plus the job posting in `jobs/`. They quote agreed bullets, credentials and statements word for word and check their output with `node graph/scripts/kg.mjs verify`.
