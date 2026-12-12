# Graph schema

## File format

One node per file at `nodes/<anything>/<id>.md`. The file name must equal the id plus `.md`.

```
---
key: value
list_key: [a, b, c]
quoted_key: "a string with: colons, commas and \"quotes\""
---

Body (markdown).
```

Frontmatter is a deliberately small subset of YAML: one `key: value` per line, keys in lower snake case, values either a bare string, a double-quoted string (JSON escapes), or a one-line `[list]`. No nesting, no multi-line values, no duplicate keys. Lines starting with `#` are comments. Everything about structure is in the frontmatter; everything in your own voice that is longer than a line is in the body.

## Ids

`<type>-<slug>`, lowercase letters, digits and hyphens: `role-acme-analyst`, `story-script-rewrite`, `bullet-cut-call-time`. Ids are permanent; other nodes refer to them.

## Common fields (all nodes)

| Field | Required | Values |
|---|---|---|
| `id` | yes | see above |
| `type` | yes | `person`, `role`, `story`, `bullet` |
| `status` | yes | `captured`, `drafted`, `agreed` |
| `origin` | yes | `user` (the wording is yours) or `proposed` (Claude suggested it) |
| `agreed_on` | when agreed | `YYYY-MM-DD` |
| `agreed_hash` | when agreed | set by `kg.mjs agree`; do not edit |

## person

Exactly one per graph. It holds the details that head a document.

| Field | Required | Notes |
|---|---|---|
| `name` | yes | |
| `email` | yes | must look like `name@host` |
| `phone` | no | |
| `location` | no | city or region only |
| `links` | no | `["site or profile URL", ...]` |

Body: an optional `## Summary` section in your own words. If it is agreed, a generated document may use it exactly as written; nothing else writes a summary for you.

## role

| Field | Required | Notes |
|---|---|---|
| `kind` | yes | `job`, `volunteer`, `education`, `project`, `other` |
| `title` | yes | |
| `org` | yes | |
| `start` | yes | `YYYY-MM` |
| `end` | yes | `YYYY-MM` or `present`; not before `start` |
| `location` | no | |

Body: a free description of the role in your own words (no headings).

## story

| Field | Required | Notes |
|---|---|---|
| `role` | yes | id of a role |
| `title` | yes | short name |
| `skills` | yes | `[ids]` from `taxonomy/skills.json`; may be `[]` |
| `competencies` | yes | `[ids]` from `taxonomy/competencies.json`; may be `[]` |

Body sections, in your own words: `## Situation`, `## Task`, `## Action`, `## Result`, `## Evidence`. An agreed story needs non-empty Situation, Action and Result. Task and Evidence are optional.

## bullet

| Field | Required | Notes |
|---|---|---|
| `story` | yes | id of a story |
| `text` | yes | the accomplishment statement, in your words |
| `verb` | yes | the opening action verb; `text` must start with it |
| `metrics` | yes | the figures quoted in `text`, e.g. `["51%", "six months"]`; each must appear in `text`; `[]` if none |
| `skills` | yes | `[ids]`; may be `[]` |
| `competencies` | yes | `[ids]`; may be `[]` |
| `tier` | no | `none` (default), `primary`, `secondary`, `tertiary`: position in a skills tier set drawn from one story |

A bullet has no body.

## Edges

Derived, never stored:

| From | To | Edge | Source field |
|---|---|---|---|
| story | role | `during` | `role` |
| bullet | story | `part_of` | `story` |
| story, bullet | skill | `uses` | `skills` |
| story, bullet | competency | `evidences` | `competencies` |

## Validation rules

Errors (the tool exits non-zero):

- Frontmatter parses; required fields present; `type`, `status`, `origin`, `kind`, `tier` take allowed values.
- Ids are well formed, unique, match the type and the file name.
- Dates are well formed; `end` is not before `start`.
- Every competency and skill tag exists in the taxonomy.
- Every `role` and `story` reference resolves to a node of the right type.
- Story sections are only the five allowed names; agreed stories have Situation, Action and Result.
- A bullet's `text` starts with its `verb`; every metric appears in the text.
- An agreed node has `agreed_on`, an `agreed_hash`, and the hash matches the current content.
- An agreed story has an agreed role; an agreed bullet has an agreed story.
- There is at most one person node, and its email is well formed.

Warnings (reported, not blocking): bullet text over 260 characters; personal pronouns or weak phrases the course advises against ("responsible for", "various", "numerous", "approximately"); roles without stories; stories without bullets.

## What generated documents may use

Documents are produced from `kg.mjs export`, which returns only agreed nodes with their content. Nodes that are not agreed appear only as an id, a status and their tags, never with their wording. `kg.mjs verify <document>` then checks the finished document:

- Every list item (`- ...`) must equal the `text` of an agreed bullet, character for character.
- Every figure (numbers, percentages, amounts) in a prose line of eight or more words must occur in agreed content or in the job posting passed with `--posting`.
- Headings, short lines and `<!-- comments -->` are not checked.

Verification does not judge prose for truth. It guarantees that quoted wording is yours and that no figure was introduced from nowhere.

## What counts as content for the agreement hash

Person: name, email, phone, location, links, origin, summary. Role: kind, title, org, start, end, location, origin, body. Story: role, title, skills, competencies, origin, body sections. Bullet: story, text, verb, metrics, skills, competencies, tier, origin. Changing any of these on an agreed node requires agreeing again. Order within a list does not matter.
