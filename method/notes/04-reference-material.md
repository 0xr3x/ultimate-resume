# Reference PDFs — what each one is for

> The plugin does not depend on these PDFs. Its own versions are [06-interview-questions.md](06-interview-questions.md) and [../../taxonomy/accomplishment-verbs.json](../../taxonomy/accomplishment-verbs.json). The PDFs stay local, as the source of those versions.

The 19 reference PDFs are in `method/pdfs/` and their text in `method/pdfs/text/`. Neither is committed (see `.gitignore`). This note says what each file is good for when writing a resume or cover letter.

## Writing material

| PDF | What it is | Use it for |
|---|---|---|
| 20 Questions | Self-interview questionnaire (20 questions) | Gathering material before drafting. Capture the answers as graph nodes (see `05-knowledge-graph-method.md`). |
| Example Accomplishment Statements | Excerpts from real resumes that won interviews. Formula: **Action verb + object + context + results** | Model bullets. Check each bullet against the formula. |
| Example Resume Tier Method Statements | Worked examples of the primary / secondary / tertiary (tier) method | Turning one project into several competency-backed bullets. |
| Examples of Resume Summary Statements | Four summary paragraphs (magazine editor, curriculum designer, sales manager, administrative assistant) | Summary tone: specific, tailored, value-first, no pronouns. |
| Enterprise Architecture Cover Letter | One complete sample cover letter with three bullets | AIDA letter model: referral opening, three proof bullets, a "call me … within ten days" close. |
| List of Core Competencies | 31 competencies from *The Value-Added Employee*, each with definition and observable behaviours | Mapping a job posting to competencies, and writing evidence for each. |
| Typical Competencies for Certain Professions | Competency clusters for technical staff, managers, salespeople, helping professionals, professors (from Spencer & Spencer) | Choosing the competencies to target for a given role. |
| Action Verbs to Describe Accomplishments | Verbs grouped by what they show (led, created, saved, improved, managed, researched, wrote, achieved) | Varying verbs; pick the group that matches the result. |
| Action Verbs to Refer to Skills | Verbs grouped by skill type (leadership, people, data, communication, research, technical, teaching, creative, helping, organisation, achievement) | Matching verbs to the skill the posting names. |
| Action Verbs to Refer to People, Ideas and Things | Verbs grouped by people / ideas and information / things and procedures | Quick lookup by object. |
| Bibliography of Additional Resources | Books and sites on special formats, federal resumes, military transition | Further reading only. |

## Formats

| PDF | Format |
|---|---|
| Sample Chronological | Reverse-chronological; accomplishments as bullets under each job; one-page summary |
| Sample Functional | Accomplishments grouped by competency (sales awards, technical sales, sales management, project management, marketing), then a short work history |
| Sample Combination | Chronological jobs, with each job's bullets grouped under sub-headings such as "Results" or "Impact and Influence" |
| Sample Direct Competency | Key competencies as headings (Achieving Results, Customer Focus, Interpersonal Skills, Organization, Technical Expertise), then work history |
| US Federal Government Resumes | KSA statements (numbered requirements, each answered in a paragraph with examples) and ECQ statements (executive qualifications, e.g. Leading Change, Leading People, Results-Driven, Business Acumen, Building Coalitions). Longer than a normal resume. |

## Background research (optional reading)

| PDF | Source / point |
|---|---|
| 21st Century Competencies and their Impact | Finegold & Notabartolo literature review for the Hewlett Foundation. Groups 15 competencies into five: analytic skills, interpersonal skills, ability to execute, information processing, capacity for change. Key finding: employers agree these matter, but evidence linking them to outcomes is thin. |
| Competencies in the 21st Century | Boyatzis (2008): competencies are behaviours driven by an underlying intent. Threshold competencies (expertise, knowledge, basic cognition) vs. differentiating ones (cognitive, emotional, social). |
| Protean Careers of the 21st Century | Hall (1996): the career is driven by the person, with psychological success as the goal. Metaskills: self-knowledge and adaptability. Useful for framing career change and "why you" statements. |

## Where these fit in the graph workflow

- Verb lists, the accomplishment-statement formula and the tier-method examples guide how a bullet is worded when it is captured into the graph. Once agreed, a bullet is quoted as written and is never reworded by a document skill.
- "List of Core Competencies" and "Typical Competencies for Certain Professions" are the source of the competency vocabulary in `taxonomy/competencies.json`, and guide mapping a posting to competency tags.
- The four sample resumes (chronological, functional, combination, direct competency) show the arrangements `ultimate-resume:cv` can produce from the same agreed bullets.
- The Enterprise Architecture letter is the structural model for `ultimate-resume:cover-letter`: an opening tied to the employer, proof bullets, and a direct close.
