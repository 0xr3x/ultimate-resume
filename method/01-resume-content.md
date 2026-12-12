# Resume content

This note covers what goes into a resume and how each part should read. The graph holds the evidence; the resume selects from it. Where a rule below is also enforced by `scripts/kg.mjs`, the tool's check is noted, so the note and the tool never disagree.

## Core ideas

A resume has one job: to get an interview. It is a document written for one position and one audience, not a record of everything you have done. A generic resume, sent to many employers, rarely gets past the first reader, because it answers no particular question.

Write from the employer's side. Read the posting closely and note what it asks for. Requirements may appear as "requirements", "key responsibilities", "what you bring" or "skills", and each one is a competency the employer wants evidence of. Pick the ten to fifteen that matter most for the role; a resume that tries to prove everything proves nothing. Company websites, the team's own description of its work, and other postings for similar roles all help you see what the employer values beyond the list.

Three kinds of match make a resume relevant. A **role match** means the job title in the posting appears near the top, so the reader sees at once that you have done this kind of job before. A **value match** means your experience overlaps with what the employer needs, including the behaviours and working culture the posting describes. A **skill match** means you use the posting's own words for what you do, where they are true, so that both a reader and an automated filter recognise them.

Each competency the target role lists needs at least one bullet of evidence in the resume. The competency vocabulary is in `taxonomy/competencies.json`, and the tags on your graph nodes point to it. If a requirement has no matching competency, say so in your notes rather than forcing a tag onto it.

## Gathering material

Gather the material before you write anything. The interview questions in [06-interview-questions.md](06-interview-questions.md) draw out roles, stories, results, people, credentials and the reasons an employer should hire you. Capture each answer as a graph node, and agree to it, before it can appear in a document.

## Transferable skills

Skills gained outside paid work count as evidence too: study, family responsibilities, volunteering, or a project run for others. Start from those experiences, list the skills each one needed, and only then ask which role they fit. Employers who hire for skills rather than titles look first for adaptability, communication, problem-solving and teamwork, which is why this lens supports the functional and combination formats in [02-resume-formats.md](02-resume-formats.md).

Two of those skills have no exact entry in `taxonomy/competencies.json`, and the mapping is a judgement, not a match:

- **Handling ambiguity** (working when the task or the answer is unclear) is closest to *Flexibility*, whose aliases include adaptability and agility.
- **Composure under pressure** (keeping steady when things go wrong) is closest to *Stress Management*, whose aliases include resilience and composure.

Record these mappings in your notes rather than forcing a tag. Changing the taxonomy is a separate decision, to be made once for the whole vocabulary, not one course at a time.

## Applicant tracking systems

Many employers use an applicant tracking system (ATS) to store and sort applications before a person reads them. Such systems read the text of the resume, look for the posting's keywords, and sometimes struggle with tables, text boxes, graphics, headers and footers, or unusual section names. The safe approach is a plain structure: a single column, standard headings such as "Experience" and "Education", and text that a parser can read in order.

Use the posting's exact keywords where they are true, in the summary and in the bullets. Do not stuff keywords into a list the candidate cannot back up. The keyword only helps if the evidence under it is real.

## Words that work

Start each bullet with a strong action verb. Verbs are not equal: *develop*, *create* and *design* show that you originated something, which usually counts for more than *manage* or *lead*, and *manage* or *lead* in turn count for more than *implement* or *carry out*. The verb groups in [../taxonomy/accomplishment-verbs.json](../taxonomy/accomplishment-verbs.json) are grouped by the result each verb shows. Choose the group that matches what you can prove, and do not reach for a verb that claims more than the evidence supports.

Avoid these phrases, which readers have learned to skip:

- "Responsible for" and "duties included". They describe a job description, not what you achieved. Say what you did instead.
- Vague quantities such as "various", "numerous" and "approximately". Give the real figure, or give none.
- Stock claims such as "results-oriented", "team player", "excellent communication skills" and "goal oriented". Show the behaviour in a bullet rather than naming it.
- Personal pronouns. A resume is written in implied first person, so "I" and "my" are unnecessary.

For finding stronger words, a thesaurus is fine, but check each suggestion against the evidence. Corpus tools such as the Corpus of Contemporary American English show which verbs are commonly paired with a noun, for example which verbs go with "a team", which helps when a verb does not sound natural.

## Accomplishment statements

An accomplishment statement is the one-line proof of a competency. Write each one to these rules, which the graph tool checks as far as it can:

1. **Lead with the verb.** The statement must start with the verb recorded for it. The tool rejects a bullet whose text does not begin with its verb.
2. **Say what you did and in what context.** Name the scope, the method or tool, and the people or customers affected. Specific detail is what makes a statement believable.
3. **Give the result.** A result is what changed because of the work: a figure, a saving, a deadline met, a person helped. Where a number exists, quote it. The tool rejects a metric that does not appear word for word in the text.
4. **State the benefit to the organisation** when the result alone does not show it. A cost saving for the team, or a customer who stayed, says more than the activity.
5. **Cut what adds nothing.** Remove articles and filler words that do not change the meaning. Shorter bullets are easier to scan; the tool warns when a bullet runs past 260 characters.

Build bullets in three passes: write an inventory of everything the story contains, quantify each entry where the evidence allows, and then cut until only the parts that show a competency remain.

A weak statement describes a duty. A strong one names the action and its result. For example, "Responsible for managing social media" becomes a statement that names what was built, how it grew and over what period, once you have those facts from the story.

## Skills tier method

When one project shows several competencies, do not squeeze them into a single bullet. Write a **primary** bullet that states the lead competency in full, then up to two **secondary** or **tertiary** bullets, each evidencing a different competency from the same project. In the graph, these are three bullets that share one story and carry a `tier` field. The method suits one rich project and takes more thought than a single bullet, but it shows breadth without repeating yourself.

## Summary

Use a summary rather than an objective if you have experience in the field. Use an objective only if you are new to work, changing careers or returning after a long gap, where a statement of direction helps the reader.

Place the summary at the top of the first page, directly below the name and target title, where it is seen before anything else. It works as an elevator pitch: two or three sentences that tell the reader who you are for this role.

Write it from the keywords and evidence the graph already holds. The summary may use the nouns that describe your expertise, and it should avoid personal pronouns and finite verbs such as "I am" or "I bring". Optionally, list areas of expertise as keyword nouns after the paragraph. Build it by answering three questions: what you do well and enjoy, what the target organisation needs, and where those two overlap.

## Objective

An objective, where used, describes what the employer gains rather than what you want. Do not open with "I am seeking a role that". Take the organisation's mission or the posting's stated goal, pick out its key phrases, and write one sentence that shows how your skills serve that goal. The test is whether the sentence would still make sense if your name were removed and another candidate's name put in its place. If it would, it is not specific enough.

## What never to put on a resume

Leave out salary history and salary expectations. Leave out personal details such as age, marital status, health, a photograph and hobbies, unless a hobby is directly part of the job. Do not give reasons for leaving a job, whether you were laid off, dismissed or left by choice; the interview is the place for that conversation.

Avoid graphics, progress bars and skill ratings. A claim needs evidence, not a star. Charts and icons add noise and often fail the ATS parser.

Check for errors before you send anything. A single typo can be enough for a reader to stop, and the tool cannot catch every mistake in the prose you write yourself.

Finally, leave out anything that does not help you get an interview for this role. A true achievement can still weaken a resume if it is unrelated to the job being sought.

## Tracking applications

Each posting in `jobs/` has one matching record in `applications/`, named with the same slug (for example `jobs/acme-data-analyst.md` and `applications/acme-data-analyst.md`). The slug already ties a posting to its resume in `resumes/` and its letter in `cover-letters/`; the record adds what was sent, when, and what happened next. Start a record from [templates/application.md](../templates/application.md).

The record holds dates, status and the file names sent, and nothing else about you. It is never a source of wording or facts for a document: the resume and cover letter skills read only the graph and the posting. Keep the names of people you contacted in your own notes, not in the record, since they are third parties.

Status moves in one direction through these values: `planned`, `applied`, `interview`, `offer`, `rejected`, `withdrawn`. Add a dated line in the body for each event (a call, an interview, a follow-up sent), and set `next_action` and `next_date` so the next step is visible. Keep the record in the folder where you run Claude Code; it is yours and is not part of the plugin.
