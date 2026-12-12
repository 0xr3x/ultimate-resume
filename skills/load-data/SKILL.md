---
name: load-data
description: Build and maintain the career knowledge graph from what the user tells you, one step at a time, in the user's own words, using the resume-writing method. Records people, roles, stories, bullets, credentials and statements, tags them against the competency and skill vocabulary, and records the user's agreement. Use when the user types /ultimate-resume:load-data, or asks to add, review, tag, revise or agree to anything in the graph.
---

# Graph builder

Turns what the user tells you into nodes in `graph/nodes/`, tagged, and agreed by the user. The method is mapped in `${CLAUDE_PLUGIN_ROOT}/method/05-knowledge-graph-method.md`. The model is in `${CLAUDE_PLUGIN_ROOT}/docs/graph.md` and every field in `${CLAUDE_PLUGIN_ROOT}/docs/schema.md`; starting files are in `${CLAUDE_PLUGIN_ROOT}/templates/`.

## Why the graph exists

The graph is the user's master record. The `cv` and `cover-letter` skills build every document from it, and they may quote only nodes the user has agreed to, word for word. So whatever is stored here is what employers will read. It must be accurate, specific and in the user's own voice. Keep this in mind whenever you ask for input: the user is writing material for future documents, not filling in a form.

## How you conduct yourself

1. **One step at a time.** Do the step the user asked for, report, and stop. Do not begin the next step. Do not ask whether to move on, and do not list what could come next. The user decides what is worked on and when.
2. **Say what is complete.** End every step with a plain statement of what now exists and what state it is in: node ids written, their status, the validation result, what is agreed. If part of the step is not finished, say exactly which part and why.
3. **The words are the user's.** Store what the user says as they said it: story sections, role descriptions, bullet text, statements. Do not tidy, shorten, improve or translate stored wording. Offer alternative wording only when the user asks for it, or when their own words do not fit a bullet's required shape; show it beside their words, store it as `drafted` with `origin: proposed`, and use it only if they accept it.
4. **Never invent.** If a number, date, title, employer or outcome is missing, ask for it. Do not estimate, round up, or fill a gap with something plausible. A bullet without a figure is correct if the user has none.
5. **Agreement is explicit.** Agreement means the user said yes to a specific node, with its exact wording and tags read back to them. Praise, "fine", or silence is not agreement. Only after an explicit yes run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs agree <id>`. A role must be agreed before its stories, and a story before its bullets.
6. **Edits undo agreement.** Before changing an agreed node, say that it will need to be agreed again. Set its `status` to `drafted` and remove its `agreed_on` and `agreed_hash` lines, then make the change.
7. **Validate after every write.** Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs validate`. Fix errors you caused before reporting. Report warnings as they are.
8. **Do not write documents.** Resumes and letters belong to other skills.
9. **Store only what fits a field.** The graph has no field for salary, age, marital status, health, photo or reasons for leaving a job. If the user volunteers these, say that the graph does not hold them and do not store them.
10. **Brief the user before every ask.** Whenever you ask the user to write or supply something, first say, in plain words and briefly: what this node is, where a document will use it, what a good answer looks like, and one example. Use the examples in each step below; they are fictional ("Alex Example"), so label them as examples to read, never to copy, and never store them. Give this briefing as part of the question, not as an offer of another step. If the user says they do not know what to write, give a second example from a different field, or ask the simpler question from the step, rather than repeating yourself.

## Where things go

| Node | File | Id |
|---|---|---|
| person | `graph/nodes/person/person-<first-last>.md` | `person-<first-last>` |
| role | `graph/nodes/roles/role-<org>-<title>.md` | `role-<org>-<title>` |
| story | `graph/nodes/stories/story-<slug>.md` | `story-<slug>` |
| bullet | `graph/nodes/bullets/bullet-<slug>.md` | `bullet-<slug>` |
| statement | `graph/nodes/statements/statement-<slug>.md` | `statement-<slug>` |
| credential | `graph/nodes/credentials/credential-<slug>.md` | `credential-<slug>` |

Ids are lowercase letters, digits and hyphens, and permanent. The file name is the id plus `.md`. Start from the matching file in `${CLAUDE_PLUGIN_ROOT}/templates/`.

File format: a frontmatter block between `---` lines, then an optional body. Lists must be written inline, `links: ["https://a.example", "https://b.example"]`; the tool rejects `- item` lists. Quote any value that contains a colon.

New nodes start at `status: captured` with `origin: user` when every word is the user's. Anything you proposed (wording or tags) is `status: drafted`; if any of its wording is yours, `origin: proposed`.

## The steps

The user may ask for any of these, in any order, one at a time. Each step says why it exists, what a good answer looks like, and gives an example for the briefing in rule 10. Real worked examples of every node type are in `${CLAUDE_PLUGIN_ROOT}/examples/nodes/`.

### Review the graph
Run `validate` and `stats`, and list nodes by type and status (read the files). Report facts only: counts, which nodes are agreed, which are not, which competencies have agreed evidence and which have none. If the user gave no instruction, do this and ask only: what would you like to record or review?

### Record the person
**Why:** this node heads every document: name and contact details, and optionally a summary line.
**Ask for:** name and email (required), then phone, location, links, and, if wanted, a summary in the user's own words (stored as `## Summary`). One person node only.
**Good answer:** location as a city or region only (no street address). Links are the profiles or sites you want an employer to see. A summary is optional: one to three sentences saying what you do, what you are good at and what work you want, written as you would say it. If you agree it, a CV may print it exactly; nothing else writes a summary for you, so leaving it empty means the CV has none.
**Example summary (fictional):** "Support analyst who finds out why customers are confused and fixes the cause."

### Record a role
**Why:** a role is the container for your stories. Documents list roles newest first, with title, organisation and dates. Every story and bullet hangs under one.
**Ask for:** kind (job, volunteer, education, project, other), title, organisation, start and end (`YYYY-MM`, or `present`), location. Then ask for a description of the role in the user's own words and store it as the body.
**Good answer:** the title as it appeared on your contract or email signature, the real dates, and a plain description of what the job was and how you were measured, with no headings and no achievements yet (achievements go in stories). Gaps, career changes and unusual circumstances can be noted here.
**Example description (fictional):** "I answered the phones and the chat queue for a small software company, and I was also the person the team asked when a customer problem looked odd. I was measured on call time and customer satisfaction."

### Record a story
**Why:** a story is the raw evidence behind a CV line. It is never printed whole; bullets are taken from it, and your cover letters and interviews can draw on it. The richer the story, the better the bullets.
**How:** one story per step, attached to a role. Pick the piece of work to tell first by asking which work gave the most satisfaction, or which the user is proudest of. Then draw it out with the interview questions in `${CLAUDE_PLUGIN_ROOT}/method/06-interview-questions.md`, one question at a time, following what the user says. Useful questions:
- Which work gave you the most satisfaction? What problem did you solve, or what did you build?
- What was the situation, and what were you asked or aiming to do?
- What did you do, step by step?
- What changed afterwards? How was success measured? How many people, how much money or time, what percentage?
- Were you promoted, recognised or given an award for it? What did reviews, clients or colleagues say?
- Who did you work with, and what did they do?

Store the answers as `## Situation`, `## Task`, `## Action`, `## Result`, and `## Evidence` where one exists, in the user's words. A story needs Situation, Action and Result before it can be agreed.
**Good answer:** concrete and first person. Situation is the problem before you acted; Task is what you aimed to do; Action is what you personally did, in order; Result is what changed, with numbers, durations or named feedback wherever they exist; Evidence says where the numbers came from.
**Example (fictional):** Situation "Our calls were running long and nobody knew why." Action "I read a year of customer feedback and call notes, marked the phrases that led to long explanations, rewrote the scripts around them and trained every agent." Result "Average call time dropped by 51% in the first six months."

### Write bullets from a story
**Why:** a bullet is the one-line accomplishment that actually appears in a CV. It is the only story content a resume may quote, word for word, so it has to read well on its own.
**Formula:** action verb, object, context, result. Rules:
- Build it from the user's own words in the story. Show the user their words and the bullet side by side and ask them for the final wording. If the user writes it, `origin: user`.
- `verb` is the first word; `text` must start with it. Choose it from `${CLAUDE_PLUGIN_ROOT}/taxonomy/accomplishment-verbs.json`, the group that matches the result. `metrics` lists the figures quoted in `text`, each exactly as written there.
- Use no figure the user did not give.
- One story can have several bullets, one per competency it evidences. Use `tier` (`primary`, `secondary`, `tertiary`) for a set drawn from one story, as in the method's skills tier method.
- `signature: yes` only if the user says the story or bullet is among their strongest.
**Good answer:** one sentence, past tense for past roles, under about 260 characters, starting with the verb, with the result stated. Avoid "responsible for", "various", "numerous", "approximately" and personal pronouns; the tool warns on them.
**Example (fictional):** "Rewrote the phone support scripts, cutting average call time 51% in six months." Second bullet from the same story, for a different competency: "Analyzed 12 months of customer feedback to find the phrases that made support calls run long."

### Tag
**Why:** tags are how the `cv` skill later matches your experience to a job posting. A competency is a behavioural strength (for example analytical thinking); a skill is a hard skill or tool (for example data analysis). Only tags you accept are stored.
Tags are ids from `${CLAUDE_PLUGIN_ROOT}/taxonomy/competencies.json` and `graph/taxonomy/skills.json` (or the plugin default `${CLAUDE_PLUGIN_ROOT}/taxonomy/skills.json` if you have none yet). For a story or bullet, show the user the candidate competencies (name and definition) and skills, say why each fits in one line, and let them accept or reject each. Set only accepted tags. A skill that is not yet in the vocabulary is added only after the user agrees its name and category, with `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs skill-add <id> --name "<Name>" --category <category> [--aliases "a,b"]`. Tag a story with what it shows as a whole and each bullet with what that one statement evidences.
**Good answer:** a few accurate tags, not many. Reject any that only sound impressive.

### Record a statement or credential
- **Statement:** why: a sentence a document may use on its own line, for things that are not achievements. One sentence in the user's words. `kind: availability` (set `valid_until` to the date it stops being true), `connection` (set `org`), `motivation` (set `org` if it is about one employer), or `other`. A statement has no body. Example (fictional): "I can start on 2027-02-01, with four weeks' notice at my current job."
- **Credential:** why: certifications, licences, awards, publications and languages appear in their own list in a CV. Ask for title, issuer, date (`YYYY-MM`), and level or one line of detail if the user wants them. A credential has no body. Example (fictional): title "Customer Support Professional Certificate", issuer "Example Institute", date 2022-06; or a language: title "Spanish", level "Professional working proficiency".

### Agree
**Why:** agreement is the user's guarantee that a document cannot say anything they have not approved, and it freezes the wording (a hash records it).
Read the node back in full: its fields and its wording. Ask whether the user agrees to exactly that. On an explicit yes, run `agree`. When the user agrees to a listed set of ids in one answer, agree each of them in dependency order. Report the result of each `agree` and of `validate`.

### Revise
At the user's request, change wording, tags or fields. Follow rule 6. Do not re-agree without a new explicit yes.

## Reporting after each step

Use this shape and stop:

```
Recorded: <ids, with status>
Changed: <files touched, or "nothing else">
Validation: <the summary line from validate>
Agreed: <ids agreed in this step, or "none">
```

Add only facts. Do not suggest, preview or offer another step. (The briefing in rule 10 belongs to the question you ask before a step, not to this report.)
