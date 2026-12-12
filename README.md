# Resumes

A career knowledge graph built from your own words, using a method inspired by the course [Writing Winning Resumes and Cover Letters](https://www.coursera.org/learn/resume-writing?specialization=english-interview-resume) (University of Maryland, Coursera). The graph holds your roles, the stories behind your achievements, and the accomplishment statements that summarise them, all tagged to a fixed vocabulary of skills and core competencies. Your documents are then selections from it according to what best suits your role.

## Install

You need Claude Code and Node.js 20 or newer. The tool uses only Node's built-in modules.

In Claude Code, run:

```bash
/plugin marketplace add 0xr3x/ultimate-resume
```

```bash
/plugin install ultimate-resume@ultimate-resume
```

Then start Claude Code in the folder where you want your data kept. The skills create `graph/`, `jobs/`, `resumes/` and `cover-letters/` there; `applications/` is yours to start from `templates/application.md`. Your data is never written inside the plugin.

## The graph

Your graph lives in `graph/` in your working folder. See [docs/graph.md](docs/graph.md) for the model, the agreement rules and the commands, and [docs/schema.md](docs/schema.md) for every field.

- Six node types: `person` (you, one only), `role`, `story` (situation, task, action, result), `bullet` (one accomplishment statement), `credential` (certifications, awards, languages) and `statement` (a sentence of yours about availability, a connection or motivation).
- Tags come from a controlled vocabulary: the 31 core competencies from the course plus six added for resumes, and a skills list that is yours.
- Wording stays yours. A node counts only once you have agreed to its text and tags, and an edit after agreement invalidates it.
- The skills run the tool, `scripts/kg.mjs`, for you. `scripts/test.sh` tests it against the fictional graph in `examples/`.

## The course

[method/05-knowledge-graph-method.md](method/05-knowledge-graph-method.md) explains how each technique maps onto the graph.

## Layout

```
Plugin folder (installed by /plugin install)
  .claude-plugin/  plugin and marketplace manifests
  skills/          start, cv, cover-letter
  scripts/         kg.mjs (tool), test.sh
  docs/            graph.md, schema.md
  templates/       starting file for each node type
  taxonomy/        competencies.json and skills.json (defaults)
  examples/        fictional graph for tests and reference
  method/          the resume method behind the graph (notes and interview questions)

Your folder (where you run Claude Code)
  graph/           nodes/ (your graph), taxonomy/skills.json (your skills), build/
  jobs/            job postings, one per file
  applications/    one application record per posting (status, dates, files sent)
  resumes/         generated resumes
  cover-letters/   generated cover letters
```

## The skills

- `/ultimate-resume:start` guides you through building the graph: it checks what you already have, asks one question at a time, records your answers as nodes in your words, and records your agreement to each node. You can also ask it for a single step, such as adding or revising one node. It is the only skill that writes to `graph/nodes/`.
- `/ultimate-resume:cv` writes `resumes/<posting>.md`.
- `/ultimate-resume:cover-letter` writes `cover-letters/<posting>.md`.

The two document skills read only the graph, through the tool's `export` command, plus the job posting in `jobs/`. They quote agreed bullets, credentials and statements word for word and check their output with the tool's `verify` command.

## Development

Run `bash scripts/test.sh` from a clone of this repository to test the tool.
