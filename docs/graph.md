# Career knowledge graph

The graph is the master record of everything you have done. It stores your roles, the stories behind your achievements, and the bullets that summarise them, all tagged against a fixed vocabulary of skills and core competencies. Nothing is generated from it unless you have agreed to it.

Field-by-field reference: [schema.md](schema.md). How the method maps onto building the graph: [../method/05-knowledge-graph-method.md](../notes/05-knowledge-graph-method.md).

## Shape

```
person   (one; heads every document)

role ◄── story ◄── bullet
 (during)   (part_of)
              │  │
      (uses)  │  │ (evidences)
              ▼  ▼
          skill   competency          ← taxonomy/ (controlled vocabulary)
```

| Node | What it is | Lives in |
|---|---|---|
| person | You: name, contact details, optional default summary (exactly one) | `nodes/person/` |
| statement | One sentence of yours a document may use as its own line: availability, a connection, motivation | `nodes/statements/` |
| credential | A certification, licence, award, publication or language | `nodes/credentials/` |
| role | A job, volunteer post, degree, project or other period | `nodes/roles/` |
| story | One situation → task → action → result, in your own words | `nodes/stories/` |
| bullet | One accomplishment statement taken from a story | `nodes/bullets/` |
| skill | A hard skill or tool you use | `taxonomy/skills.json` |
| competency | One of the 37 competencies (31 core, 6 added), in five clusters | `taxonomy/competencies.json` |

Each node is one markdown file named `<id>.md`: a small block of frontmatter fields (the structure) and, where it fits, a body (your words). Plain text, readable, and diffable in git. Edges are not stored separately; they come from the reference fields (`role`, `story`, `skills`, `competencies`), so they cannot drift out of sync.

## Words stay yours

- `story` bodies and `bullet` text hold your wording. Claude may propose wording, but a proposal is stored with `origin: proposed` and status `drafted`, and does not count until you accept it.
- Anything that consumes the graph must use `text` and story sections as written. It may select and order; it may not reword, merge or embellish.

## Status and agreement

Every node has a `status`:

| Status | Meaning |
|---|---|
| `captured` | Recorded from what you said. Not yet reviewed. |
| `drafted` | Tags or wording were proposed and are waiting for you. |
| `agreed` | You confirmed the text and the tags. This is the only status downstream use may rely on. |

Agreement is your decision, made in conversation. `kg.mjs agree <id>` only records it: it sets `status: agreed`, today's date, and a hash of the content. If the content later changes, the hash no longer matches and `validate` fails until you agree again. Agreement goes top-down: a role, then its stories, then their bullets. An agreed node can never sit under an unagreed parent.

## Tagging

Tags are ids from a controlled vocabulary, never free text.

- **Competencies** (`taxonomy/competencies.json`): the 31 core competencies from Cripe & Mansfield, plus six added for resume work, *The Value-Added Employee*, in five clusters (Leading Others, Communication and Influencing, Preventing and Solving Problems, Achieving Results, Self-Management). Each has a definition and `aliases` for matching the wording in job postings.
- **Skills** (`taxonomy/skills.json`): your own vocabulary of hard skills and tools, in nine categories taken from the method's skill-verb lists. The list starts empty. A skill is added to the file, with your agreement, before a node can use it.
- A story tags the skills and competencies it shows as a whole. A bullet tags what that one statement evidences. When a story supports several competencies, give each its own bullet (the skills tier method; see the `tier` field).

## Commands

Run from your project folder (the working directory). `${CLAUDE_PLUGIN_ROOT}` is the plugin folder, which Claude sets when a skill runs. Node 20 or newer, no dependencies.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs validate
```

Checks every node against the schema, taxonomy, references and agreement hashes. Exits non-zero on any error.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs agree <node-id>
```

Records your agreement for one node (parent must already be agreed).

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs query --competency <id> --skill <id> [--all]
```

Lists matching bullets with their role and story. Agreed only, unless `--all`.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs stats
```

Counts nodes by status and shows how many agreed bullets evidence each competency.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs export
```

Prints JSON of everything a document may use: the agreed person, agreed roles with their agreed stories and bullets (newest role first), agreed credentials each with a ready-made `line`, live agreed statements, the names of the tags used, and a `pending` list of nodes that are not agreed, as ids and tags only. This is the one way documents read the graph. Refuses to run while there are errors.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs verify <document.md> [--posting <file>] [--no-prose]
```

Checks a finished document: every list item must be the exact text of an agreed bullet or the line of an agreed credential, a line equal to a live agreed statement is accepted, and every figure in prose must come from agreed content or the posting. `--no-prose` additionally rejects any other prose, which is how resumes are checked. A summary under `## Summary` passes only if it is the agreed person summary or one agreed for that document with `agree-summary`.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs agree-summary <document.md>
```

Records your agreement to the text under `## Summary` in one generated document, as a hash in a comment in that file. The `cv` skill drafts a summary for each posting and runs this only after you have said yes to the exact text. It does not touch the graph.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs skill-add <id> --name "<Name>" --category <category-id> [--aliases "a,b"]
```

Adds one skill to `graph/taxonomy/skills.json`, keeping the file valid. The first run copies the plugin default there. Run only after you have agreed to the skill and its name.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs build
```

Writes `graph/build/graph.json` (nodes and edges together; git-ignored). Refuses to build while there are errors.

```bash
${CLAUDE_PLUGIN_ROOT}/scripts/test.sh
```

Runs the tool against the fictional graph in `examples/`, including cases that must fail.

All commands accept `--dir <nodes dir>` and `--taxonomy <dir>`; the tests use these to point at `examples/`.

## Layout

```
Plugin folder (${CLAUDE_PLUGIN_ROOT}):
  .claude-plugin/  plugin and marketplace manifests
  skills/          start, cv, cover-letter
  scripts/         kg.mjs (tool), test.sh
  docs/            graph.md (this file), schema.md (field reference)
  templates/       person.md, role.md, story.md, bullet.md, statement.md, credential.md
  taxonomy/        competencies.json, skills.json (plugin defaults)
  examples/        a fictional, fully agreed graph for tests and reference
  method/          the resume method behind the graph (notes and interview questions)

Your folder (working directory):
  graph/
    nodes/         your graph: person/, roles/, stories/, bullets/, statements/, credentials/
    taxonomy/      skills.json, your copy once you add a skill
    build/         generated graph.json (git-ignored)
  jobs/            job postings, one per file
  resumes/         generated resumes
  cover-letters/   generated cover letters
```
