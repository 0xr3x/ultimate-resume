# The course as a method for building the knowledge graph

In this repository the course is not used to write one resume. It is used to build the career knowledge graph in `graph/`, because the course's core techniques are all ways of turning what you have done into well-formed, tagged, quantified evidence. Every technique below maps to a node type, a field, or a rule in the graph.

Source lectures are named by number (`course/transcripts/NN-*`, local only). The graph itself is documented in `graph/README.md` and `graph/schema.md`.

## 1. The purpose the graph serves (lectures 01, 02)

The course says a resume has one purpose, an interview, and must be focused on one position. A single resume cannot hold everything, so the graph is the layer underneath: it holds everything you have done, once, and every document is a focused selection from it. That is why the graph stores more than any one document would use.

## 2. Gathering material becomes capturing nodes (05)

The 20 Questions and the accomplishments journal are the elicitation method. Each question group feeds a node type:

| Course question group | Feeds |
|---|---|
| Positions held, dates, promotions, employers | `role` nodes |
| Tasks and projects you enjoyed; problems solved | `story` nodes (one per project or problem) |
| How you contributed; how success was measured | story `## Result`; bullet `metrics` |
| Reviews, client or colleague feedback | story `## Evidence` |
| Education, licences, awards, associations, volunteering, publications | `role` nodes with `kind: education`, `volunteer`, `project`, `other` |
| Special skills: languages, tools, technical expertise | skill taxonomy entries |
| What traits make you stand out; why hire you | story choices and competency tags |

Capturing is separate from deciding. Everything recorded starts at status `captured`.

## 3. STAR is the story shape (09)

The course asks for situation, task or target, action and result. A story node has exactly those sections (`## Situation`, `## Task`, `## Action`, `## Result`), written in the user's words. The same story is told at three lengths: the full node, the two-to-three-minute interview version, and the one-line bullet.

## 4. Quantify and state the benefit (09)

"Quantify the accomplishment, then add the benefit to the organization" is two fields: `metrics` on the bullet (the figures, which must literally appear in the text) and the `## Result` section of the story (what changed and who benefited). The validator rejects a metric that is not in the text, so a number cannot appear in the tags and be missing from the statement, or the reverse.

## 5. Writing the bullet (07, 08, 09)

The course formula is action verb + object + context + results produced, with six principles: evidence of competencies, STAR shape, strong verbs, specific detail, quantified results, and as few words as possible. In the graph:

- `verb` is the strong opening verb, and `text` must start with it.
- The nine skill categories in `taxonomy/skills.json` come from the course's skill-verb lists, so the verb you choose points at the kind of skill being shown.
- The validator warns about "responsible for", "various", "numerous", "approximately", personal pronouns, and bullets over 260 characters, all of which the course advises against.

## 6. Competencies are the tag system (03, 04, 08)

The course's central idea is that employers hire against competencies and that you must evidence them. The graph's competency vocabulary is the course's 31 core competencies, in five clusters, with aliases for the phrasing used in job postings. The three matches taught in lecture 03 (role, value, skill) become three kinds of query over the graph: by role, by competency and by skill. Tagging is controlled, so the same competency is never spelled two ways.

The course also tells you to rank the 10 to 15 competencies that matter most for a position. In the graph that is a selection of competency ids, and `stats` shows how many agreed bullets evidence each one, which makes gaps visible.

## 7. The skills tier method is one story, many bullets (10)

One project often shows several competencies. The tier method writes a primary statement and two supporting statements, each evidencing a different competency. In the graph that is one story with up to three bullets sharing a `story` reference, each with its own `competencies` and a `tier` of `primary`, `secondary` or `tertiary`. The fictional graph in `graph/examples/` is built this way.

## 8. Keywords are aliases (06)

Applicant tracking systems match keywords, so the same competency must be findable under the words a posting uses. Each competency carries `aliases`, and each skill can too. Aliases belong to the vocabulary, not to individual bullets, so adding one improves matching for every node that carries the tag.

## 9. Agreement keeps it truthful (09, 13)

The course's rule that a resume must not contain what does not help, and must be credible and specific, becomes the status field. A node is usable only once you have confirmed both its wording and its tags (`agreed`), and a later edit invalidates the agreement. The `origin` field records whether the wording was yours or proposed.

## 10. Formats are views, not copies (14, 15, 16, 17)

The course's formats are different ways of arranging the same evidence:

| Course format | Graph view |
|---|---|
| Chronological | role order, newest first, each role's agreed bullets underneath |
| Functional | agreed bullets grouped by competency, then a short list of roles |
| Combination | accomplishments by competency before the role list |
| Direct competency | competency headings, each with its agreed bullets |
| Summary and objective | drawn from the competencies with the strongest agreed evidence |

Because the graph holds roles, stories, bullets and tags as separate nodes, each format is a query over it rather than a separate document to maintain.

## 11. What the graph does not hold

The course lists items that should never appear on a resume: salary history, age, marital status, health, photo, reasons for leaving a job, hobbies unrelated to the role, and graphics. The graph has no field for any of them.

## 12. Things a letter needs that a role cannot hold (20, 21, 05)

Three more parts of the course have a home in the graph:

- **Personal connection and compliment (lecture 20).** The course opens a cover letter with a referral, a connection, or a sincere compliment. These are facts about you and an employer, so they are `statement` nodes with `kind: connection` or `motivation` and an `org`.
- **Limited availability (lecture 21).** The course closes with a direct call to action and a statement of limited availability. That is a `statement` with `kind: availability`, and a `valid_until` date so it stops being used when it stops being true.
- **Education, licences, awards, publications and languages (lecture 05, 16, 17).** The 20 Questions ask for these and the CV and professional formats feature them. They are `credential` nodes, which carry a title, issuer, date and level rather than a start and end.

Statements and credentials follow the same agreement rule as every other node, and a document may use them only word for word.

## 13. Choosing your strongest material (09, 10)

The course advises leading with the strongest evidence for the position. The graph lets you say which material is yours to lead with: `signature: yes` on a story or bullet. It is a preference the user states, not a score the tool computes.
