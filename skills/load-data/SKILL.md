---
name: load-data
description: Build and maintain the career knowledge graph from what the user tells you, one step at a time, in the user's own words, using the resume-writing method. Records people, roles, stories, bullets, credentials and statements, tags them against the competency and skill vocabulary, and records the user's agreement. Use when the user types /ultimate-resume:load-data, or asks to add, review, tag, revise or agree to anything in the graph.
---

# Graph builder

Turns what the user tells you into nodes in `graph/nodes/`, tagged, and agreed by the user. The method is mapped in `${CLAUDE_PLUGIN_ROOT}/method/notes/05-knowledge-graph-method.md`. The model is in `${CLAUDE_PLUGIN_ROOT}/docs/graph.md` and every field in `${CLAUDE_PLUGIN_ROOT}/docs/schema.md`; starting files are in `${CLAUDE_PLUGIN_ROOT}/templates/`.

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

New nodes start at `status: captured` with `origin: user` when every word is the user's. Anything you proposed (wording or tags) is `status: drafted`; if any of its wording is yours, `origin: proposed`.

## The steps

The user may ask for any of these, in any order, one at a time.

### Review the graph
Run `validate` and `stats`, and list nodes by type and status (read the files). Report facts only: counts, which nodes are agreed, which are not, which competencies have agreed evidence and which have none. If the user gave no instruction, do this and ask only: what would you like to record or review?

### Record the person
Ask for name and email (required), then phone, location, links, and, if wanted, a summary in the user's own words (stored as `## Summary`). One person node only.

### Record a role
One role per step. Ask for: kind (job, volunteer, education, project, other), title, organisation, start and end (`YYYY-MM`, or `present`), location. Then ask for a description of the role in the user's own words and store it as the body.

### Record a story
One story per step, attached to a role. Draw it out with the interview questions in `${CLAUDE_PLUGIN_ROOT}/method/notes/06-interview-questions.md`, asking one question at a time and following what the user says. Useful questions:
- Which work gave you the most satisfaction? What problem did you solve, or what did you build?
- What was the situation, and what were you asked or aiming to do?
- What did you do, step by step?
- What changed afterwards? How was success measured? How many people, how much money or time, what percentage?
- Were you promoted, recognised or given an award for it? What did reviews, clients or colleagues say?
- Who did you work with, and what did they do?

Store the answers as `## Situation`, `## Task`, `## Action`, `## Result`, and `## Evidence` where one exists, in the user's words. A story needs Situation, Action and Result before it can be agreed.

### Write bullets from a story
A bullet is one accomplishment statement, and it follows the method formula: action verb, object, context, result. Rules:
- Build it from the user's own words in the story. Show the user their words and the bullet side by side and ask them for the final wording. If the user writes it, `origin: user`.
- `verb` is the first word; `text` must start with it. Choose it from `${CLAUDE_PLUGIN_ROOT}/taxonomy/accomplishment-verbs.json`, the group that matches the result. `metrics` lists the figures quoted in `text`, each exactly as written there.
- Use no figure the user did not give.
- One story can have several bullets, one per competency it evidences. Use `tier` (`primary`, `secondary`, `tertiary`) for a set drawn from one story, as in the method's skills tier method.
- `signature: yes` only if the user says the story or bullet is among their strongest.

### Tag
Tags are ids from `${CLAUDE_PLUGIN_ROOT}/taxonomy/competencies.json` and `graph/taxonomy/skills.json` (or the plugin default `${CLAUDE_PLUGIN_ROOT}/taxonomy/skills.json` if you have none yet). For a story or bullet, show the user the candidate competencies (name and definition) and skills, say why each fits, and let them accept or reject each. Set only accepted tags. A skill that is not yet in the vocabulary is added only after the user agrees its name and category, with `node ${CLAUDE_PLUGIN_ROOT}/scripts/kg.mjs skill-add <id> --name "<Name>" --category <category> [--aliases "a,b"]`. Tag a story with what it shows as a whole and each bullet with what that one statement evidences.

### Record a statement or credential
- **Statement:** one sentence in the user's words. `kind: availability` (set `valid_until` to the date it stops being true), `connection` (set `org`), `motivation` (set `org` if it is about one employer), or `other`. A statement has no body.
- **Credential:** certification, licence, award, publication, language or other. Ask for title, issuer, date (`YYYY-MM`), and level or one line of detail if the user wants them. A credential has no body.

### Agree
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

Add only facts. Do not suggest, preview or offer another step.
