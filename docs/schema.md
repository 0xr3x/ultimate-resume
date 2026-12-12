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
| `type` | yes | `person`, `role`, `story`, `bullet`, `statement`, `credential` |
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

Body: an optional `## Summary` section in your own words. If it is agreed, a generated document may use it exactly as written. It is a fixed default; a resume can instead carry a summary written for its posting, which you agree for that resume only (see below).

## statement

One sentence in your own words that a document may use as a line of its own: when you are available, a personal connection to an employer, why you want this kind of work.

| Field | Required | Notes |
|---|---|---|
| `kind` | yes | `availability`, `connection`, `motivation`, `other` |
| `text` | yes | the sentence, exactly as it may appear |
| `org` | no | the organization it applies to (for a connection or motivation) |
| `valid_until` | no | `YYYY-MM-DD`; after this date the statement is warned about and not exported |

No body. A document may use a statement only as its own line, word for word.

## credential

A certification, licence, award, publication or language, which has no start and end like a role.

| Field | Required | Notes |
|---|---|---|
| `kind` | yes | `certification`, `licence`, `award`, `publication`, `language`, `other` |
| `title` | yes | |
| `issuer` | no | |
| `date` | no | `YYYY-MM` |
| `level` | no | for example a language proficiency |
| `detail` | no | one line in your own words |
| `skills`, `competencies` | no | `[ids]` as for stories |

No body. The export gives each credential a ready-made `line`: title, issuer, date and level joined with commas, empty parts left out. A document lists that line exactly as a list item.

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
| `signature` | no | `yes` marks a story you consider among your strongest; default `no` |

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
| `signature` | no | `yes` marks a bullet you consider among your strongest; default `no` |

A bullet has no body.

## Edges

Derived, never stored:

| From | To | Edge | Source field |
|---|---|---|---|
| story | role | `during` | `role` |
| bullet | story | `part_of` | `story` |
| story, bullet, credential | skill | `uses` | `skills` |
| story, bullet, credential | competency | `evidences` | `competencies` |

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
- A statement has no body and a valid kind; `valid_until` and credential `date` are well formed; `signature` is `yes` or `no`.

Warnings (reported, not blocking): bullet text over 260 characters; personal pronouns or weak phrases the method advises against ("responsible for", "various", "numerous", "approximately"); roles without stories; stories without bullets.

## What generated documents may use

Documents are produced from `kg.mjs export`, which returns only agreed nodes with their content. Nodes that are not agreed appear only as an id, a status and their tags, never with their wording. `kg.mjs verify <document>` then checks the finished document:

- Every list item (`- ...`) must equal the `text` of an agreed bullet, or the `line` of an agreed credential, character for character.
- A line that equals the `text` of an agreed statement (not past its `valid_until`) is accepted as it is.
- Every figure (numbers, percentages, amounts) in a prose line of eight or more words must occur in agreed content or in the job posting passed with `--posting`.
- With `--no-prose`, prose lines of eight or more words are errors, except the agreed person summary, a summary agreed for the document, and lines made only of known names joined by " · " (the contact line and the competency line). Resumes use this.
- Text under `## Summary` must be the agreed person summary, or a summary you agreed for that document with `agree-summary`. The tool stores a hash of the section in a `<!-- summary-agreed ... -->` comment; if the text changes afterwards, `verify` fails until you agree again. An agreed summary may not use personal pronouns, and its figures must occur in agreed content or the posting.
- Headings, short lines and `<!-- comments -->` are not checked.

Without `--no-prose`, verification does not judge prose for truth. It guarantees that quoted wording is yours and that no figure was introduced from nowhere.

## What counts as content for the agreement hash

Person: name, email, phone, location, links, origin, summary. Statement: kind, text, org, valid_until, origin. Credential: kind, title, issuer, date, level, detail, skills, competencies, origin. Role: kind, title, org, start, end, location, origin, body. Story: role, title, skills, competencies, origin, body sections. Story and bullet also include `signature` when it is `yes`. Bullet: story, text, verb, metrics, skills, competencies, tier, origin. Changing any of these on an agreed node requires agreeing again. Order within a list does not matter.
