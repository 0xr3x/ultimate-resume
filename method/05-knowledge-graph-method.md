# How the graph applies the resume guidance

The career knowledge graph in `graph/` is this project's own design. It is not something the resume guidance describes, and no external source defines its fields, node types or commands. What the graph does is turn the guidance in notes 01 to 03 into data: each rule about resumes and letters is given a node type, a field or a check, so that a document can only be built from evidence the user has agreed to.

This note explains that link, rule by rule. The graph's own reference is in [../docs/graph.md](../docs/graph.md), and every field is in [../docs/schema.md](../docs/schema.md).

## 1. Why a graph at all

A resume has one purpose and must be focused on one position, so a single resume cannot hold everything a person has done. The graph is the layer underneath. It holds each piece of evidence once, and every resume and letter is a focused selection from it. That is why the graph stores far more than any one document would use, and why a document can always be regenerated for a different role without retyping anything.

## 2. Gathering material becomes capturing nodes

The interview questions in [06-interview-questions.md](06-interview-questions.md) are the way material is drawn out before anything is written. Each group of questions feeds a particular kind of node:

| Question group | Feeds |
|---|---|
| Positions held, dates, promotions, employers | `role` nodes |
| Tasks and projects enjoyed; problems solved | `story` nodes, one per project or problem |
| How you contributed; how success was measured | the story's `## Result` section; the bullet's `metrics` |
| Reviews, client or colleague feedback | the story's `## Evidence` section |
| Education, licences, awards, volunteering, publications | `role` nodes with `kind: education`, `volunteer`, `project` or `other`, and `credential` nodes |
| Special skills: languages, tools, technical expertise | entries in the skills taxonomy |
| What makes you stand out; why you should be hired | story choices and competency tags |

Capturing is separate from deciding. Everything recorded starts at status `captured`, and nothing becomes usable until it is agreed.

## 3. A story has the shape of an interview answer

The resume guidance asks for a situation, the task, the action taken and the result. A story node has those sections (`## Situation`, `## Task`, `## Action`, `## Result`), written in the user's own words, plus an optional `## Evidence` section for feedback. The same story can be told at three lengths: the full node, a two-to-three-minute spoken version, and the one-line bullet. The graph keeps the full story and each bullet as separate nodes that point back to it.

## 4. Quantify, then state the benefit

Notes 01 and 03 ask for a figure where one exists and for the benefit to the organisation. In the graph these are two fields. `metrics` on a bullet lists the figures, and each must appear word for word in the bullet's text. The `## Result` section of the story records what changed and who benefited. The validator rejects any metric that is not in the text, so a number cannot appear in the tags and be missing from the statement, or the other way round.

## 5. Writing the bullet

Note 01 gives the rules for an accomplishment statement: lead with a strong verb, be specific, give the result, and cut what adds nothing. The graph applies them as follows.

- `verb` records the opening verb, and `text` must begin with it.
- The skills taxonomy (`taxonomy/skills.json`) has nine categories, and each lists verbs for that kind of skill. The verb you choose therefore points at the kind of skill the bullet shows.
- The validator warns about "responsible for", "various", "numerous" and "approximately", about personal pronouns, and about bullets longer than 260 characters. Those are the phrases note 01 says to avoid.

The verb groups in `taxonomy/accomplishment-verbs.json` are the plugin's own, arranged by the result each verb shows, and they are used the same way.

## 6. Competencies are the tag system

The employer hires against competencies, and the resume must show evidence for each one the posting lists. The graph's competency vocabulary, in `taxonomy/competencies.json`, has 37 entries in five clusters: 31 from a published list of core competencies, and six added for resume work. Each has its own definition and a set of aliases, so a bullet can be found whichever wording a posting uses.

Notes 01 and 03 ask for the three matches: role, value and skill. In the graph these become three ways of querying the same data: by role, by competency and by skill. Because tagging is controlled, one competency is never spelled two different ways, and `stats` shows how many agreed bullets evidence each competency, which makes gaps visible before you apply.

A posting usually names more competencies than a resume can carry, so note 01 asks for the ten to fifteen that matter most. In the graph, that choice is a selection of competency ids.

## 7. Several competencies from one project

Note 01 describes the tier method: one project shows several competencies, so it produces a primary bullet and up to two supporting ones. In the graph, that is one story with up to three bullets, each with its own competencies and a `tier` of `primary`, `secondary` or `tertiary`. The fictional graph in `examples/` is built this way, and it is the reference for the pattern.

## 8. Keywords are aliases

Applicant tracking systems match keywords, so each competency and skill carries `aliases` for the wording that postings use. An alias belongs to the vocabulary rather than to any one bullet, so adding one improves matching for every node that carries that tag.

## 9. Agreement keeps the evidence honest

Note 01 says that a resume must not contain anything the candidate would not stand behind. The graph enforces this through a status field. A node is usable only once the user has confirmed both its wording and its tags, and the status becomes `agreed`. A later edit invalidates the agreement, and a node can never sit under a parent that is not yet agreed. The `origin` field records whether the wording came from the user or was proposed by the tool.

## 10. Formats are views, not copies

Note 02 describes four formats, each a different arrangement of the same evidence. Because the graph keeps roles, stories, bullets and tags as separate nodes, each format is a query over the graph rather than a separate document to maintain:

| Format | Graph view |
|---|---|
| Chronological | roles, newest first, each with its agreed bullets underneath |
| Functional | agreed bullets grouped by competency, then a short list of roles |
| Combination | accomplishments grouped by competency, then the role list |
| Direct competency | competency headings, each with its agreed bullets |

## 11. What the graph does not hold

Note 01 lists what never belongs on a resume: salary history, age, marital status, health, a photograph, reasons for leaving a job, hobbies unrelated to the role, and graphics. The graph has no field for any of them, so they cannot be exported into a document by accident.

## 12. What a letter needs beyond a role

Note 03 describes a few parts of a cover letter that have no home in a job record: a personal connection to the employer, a sincere compliment, and a statement of availability. The graph stores each as a `statement` node, with a `kind` of `connection`, `motivation` or `availability`, and with an `org` where it concerns a particular employer. A statement of availability carries a `valid_until` date, so it stops being exported once it is no longer true.

Statements follow the same agreement rule as every other node. A letter may use one only word for word, and only when it is live and agreed.

## 13. Choosing the strongest material

Note 01 advises leading with the strongest evidence for the position. The graph lets the user say which material to lead with: `signature: yes` on a story or bullet marks it as one the user wants to feature. It is a preference the user states, not a score the tool calculates.
