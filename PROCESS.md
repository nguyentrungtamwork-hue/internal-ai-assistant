# Standard process: building an AI assistant embedded in an internal system

An assistant that retrieves information, data and reports **within the asker's permissions**. Version 1.0.0, 2026-12-23.

**How to read this document**

- **Part I** is for the project owner (the decision-maker; no technical background needed). About 20 minutes to read.
- **Part II** is for the builder (an AI coding session or a developer). Every task has a fixed label (for example `S4-T6` = Step 4, task 6). Every step has a "pass to proceed" gate.
- **Part III** covers three optional modules: reading internal documents, write actions with confirmation, voice.
- **Part IV** holds the risk table, the "never" list and the template index.
- Fill-in templates live in `templates/`. Open-source projects and other references are listed in `SOURCES.md`. The process was first written for Vietnamese-language systems: where a rule or example mentions Vietnamese, read it as your users' language.
- The skill for AI coding sessions is in `skills/internal-ai-assistant/`: it is generated from this file and `templates/` (`node scripts/sync-skill.mjs`); see `README.md` for how to install it. Reinstall whenever there is a new version.
- The rules in this document are **standard rules**, distilled from experience building internal AI assistants, then hardened through several review rounds by AI models from two different vendors; no outside security expert has audited them. **The † mark** = a rule added during review. The mark speaks only to the evidence behind this document; it does not describe any running system. A rule without † is not necessarily proven either: your project's eval set is the evidence. A † at the end of a sentence applies to that sentence; in a table, to the whole row; in a heading, to the whole section; after a bold lead-in or before a colon, to the whole paragraph or the list that follows. Figures in "Example" boxes are **illustrative**, not defaults.
- `[N01]`, `[S01]`… are codes for external sources listed in `SOURCES.md`.
- **UNVERIFIED** = not yet confirmed; do not trust it until you have checked it yourself.

**Contents**

- [PART I. FOR THE PROJECT OWNER](#part-i-for-the-project-owner)
  - [I.1 What this assistant is](#i1-what-this-assistant-is)
  - [I.2 Kickoff plus six steps, each with a "pass to proceed" gate](#i2-kickoff-plus-six-steps-each-with-a-pass-to-proceed-gate)
  - [I.3 Who does what](#i3-who-does-what)
  - [I.4 Ten golden rules](#i4-ten-golden-rules)
  - [I.5 Cost and time](#i5-cost-and-time)
  - [I.6 Decisions the project owner must make](#i6-decisions-the-project-owner-must-make)
  - [I.7 What changes when you turn on a module](#i7-what-changes-when-you-turn-on-a-module)
  - [I.8 Plain-language glossary](#i8-plain-language-glossary)
- [PART II. TECHNICAL](#part-ii-technical)
  - [II.0 How to use this part](#ii0-how-to-use-this-part)
  - [Step 0. Kickoff: scope, budget, legal](#step-0-kickoff-scope-budget-legal)
  - [Step 1. Data and permission survey](#step-1-data-and-permission-survey)
  - [Step 2. Tool design and data principles](#step-2-tool-design-and-data-principles)
  - [Step 3. Evals before the build](#step-3-evals-before-the-build)
  - [Step 4. Build and independent review](#step-4-build-and-independent-review)
  - [Step 5. Go live](#step-5-go-live)
  - [Step 6. Operate and expand](#step-6-operate-and-expand)
- [PART III. THREE OPTIONAL MODULES](#part-iii-three-optional-modules)
  - [M1. Reading internal documents (permission-filtered RAG)](#m1-reading-internal-documents-permission-filtered-rag)
  - [M2. Write actions with confirmation](#m2-write-actions-with-confirmation)
  - [M3. Voice: voice input + read-aloud](#m3-voice-voice-input--read-aloud)
- [PART IV. RISKS, THE "NEVER" LIST, TEMPLATE INDEX](#part-iv-risks-the-never-list-template-index)
  - [IV.1 Risk table based on the OWASP Top 10 for LLM Applications 2025 [N31]](#iv1-risk-table-based-on-the-owasp-top-10-for-llm-applications-2025-n31)
  - [IV.2 The "never" list](#iv2-the-never-list)
  - [IV.3 Template index](#iv3-template-index)

---

# PART I. FOR THE PROJECT OWNER

## I.1 What this assistant is

A chat panel built right into your internal software. Staff ask questions in their own language, for example "How many orders have I delivered this month?". The assistant looks up only the data **that person is allowed to see**, then answers with tables, charts and clickable sources.

The assistant **does not write its own database queries**. It may only press a fixed set of "lookup buttons" that the builder made in advance (called **tools**). Each tool runs with the asker's own login permissions. The build team **must prove with the eval set** that the assistant sees no more than that person sees on screen (database permissions are sometimes wider than the screen, so this has to be checked; it is not true by default).

| Can do | Does not do (in the core version) |
|---|---|
| Look up figures for yourself, for the team you manage, or for the whole company (if permitted) | Edit, delete or approve anything (for writes: module M2) |
| Summary reports for leadership, with comparisons, risks and recommendations | Read the content of internal documents (for that: module M1) |
| Tables and charts built by the server from real figures | Answer questions outside the system's data (news, the web, data the system does not store) |
| Say plainly "You don't have permission to view this yet" | Send data to anyone other than the AI provider the project owner approved |

## I.2 Kickoff plus six steps, each with a "pass to proceed" gate

| Step | What happens | Gate (pass to proceed) | What the project owner does | Typical time* |
|---|---|---|---|---|
| 0. Kickoff | Settle scope, budget, legal | Budget and legal conclusion (or a "synthetic data only" decision) in writing | Answer 7 questions | Half a day |
| 1. Data and permission survey | Map the data, its sensitivity, who can see what, and which third-party software is watching the pages | 100% of tables classified; the "never send to the AI" list approved | Approve the forbidden list; run a few count queries the builder writes | 1 day (combined with Step 2) |
| 2. Tool design | Write a "contract" for each tool, and a matrix of who uses which tool | Every role within the technical limits; the matrix no wider than the screens | Approve the role matrix | Same day as Step 1 |
| 3. Evals before the build | Write questions with known answers and an automatic grader, before writing the assistant | The eval set catches 100% of planted bugs | Approve sample questions; create a separate eval key | Within a day |
| 4. Build and independent review | Build 1 or 2 versions, run the eval set, an independent reviewer does a blind review | At least 80/100 points, 0 critical failures (knockouts) | Try it out, choose a build, say "merge" | 1 to 2 days |
| 5. Go live | Go live in a safe order: AI off first, on last | Every step has a follow-up check; written approval before real data leaves your systems | Approve real data, run the SQL yourself, enter the keys yourself, say "deploy", turn it on yourself | 1 day |
| 6. Operate and expand | Closed pilot, open up group by group, watch costs | 1-week closed pilot: 0 data incidents, at least 95% of figures correct, cost no more than 30% over the updated estimate | Allow the next group | 1 week + 2 weeks per group |

\* Estimates when working with an AI coding session; your project may differ.

## I.3 Who does what

| Role | Does | Must not |
|---|---|---|
| **Project owner** | Settles scope, budget, legal; approves the forbidden list and the role matrix; creates and enters every API key personally; runs SQL on the production system personally; says "merge" and "deploy"; turns the assistant on / off | Paste keys or passwords into the chat |
| **Lead session** (the coordinating AI session) | Writes the plan and the eval set, assigns work, runs the paid suite, packages the review, fixes bugs, reports to the project owner | Merge, deploy or run production SQL on its own; read key files; accept passwords |
| **Build agent** (1 or 2) | Builds the assistant in an isolated folder, following its build brief | Edit the eval set, install libraries, use real data, hold keys, read the other build |
| **Independent reviewer** (a different model or a person) | Does a blind review using the scorecard, **checked against the project owner's original brief**, reruns the tests, tries attacks | Hold API keys, see real data, see the code history |

## I.4 Ten golden rules

1. **Read only.** The first version edits nothing and approves nothing. Writes come later, under conditions.
2. **Read with the asker's own permissions.** Never use admin rights to read on their behalf. Permissions are enforced in the database (Path A) or in application code (Path B): see `S1-T2b`; wherever the text says "per Path A / B", follow the path you recorded.
3. **The AI does not write queries.** It only calls a fixed set of typed tools.
4. **Send the AI as little as possible.** Only the columns needed; IDs instead of names; no per-person health information. Forbidden data in the system's **structured columns** is built never to reach the AI (call it blocked only when there is a cell-by-cell check, `templates/03` section A2). **Free text that still reaches the AI** (what users type / say, **or** text used as document names or group names; reasons and notes are not sent), and for that text there is no guarantee: only structured patterns can be filtered (ID document numbers, phone numbers, email); names, addresses and health details written as words get only a reminder (table in `templates/03` section A2; decision #13 in I.6).
5. **Figures must match the screen.** Tools call the same calculation functions the screen uses; tables and charts are built by the server.
6. **No outbound paths.** No web search, and no data to any party that has not been approved, error-tracking tools included.
7. **Spending is capped in layers.** Caps per question, per person, per day, per month, and at the provider; reserve the maximum possible cost before each call.
8. **OFF by default.** Turn it on group by group; it can be turned off instantly without changing the software.
9. **Evals first, build second, independent review with the original brief.** The eval set is written first; the reviewer does not know whose build is whose; synthetic data only. Reviewers / auditors receive the **project owner's exact words** (the assignment, later requests, settled answers), not just the work: with only the work in hand, it is hard to see where it deviates from or falls short of the request; the original words reveal those gaps (`templates/05` section 4b).
10. **The project owner keeps the controls that matter.** A separate key for each feature, entered by the project owner personally; "merge" and "deploy" are two separate commands from the project owner.

## I.5 Cost and time

There are **three kinds** of cost. Do not confuse the eval-run fee (very small) with the total cost of the project.

| Kind | Includes | How to estimate |
|---|---|---|
| 1. The assistant's AI fees | What the AI provider charges per question (during eval runs and in production) | Estimate beforehand using the box below; measure for real in Step 4 |
| 2. AI coding tool fees | The AI sessions that plan, build and review (usually billed by subscription or by usage) | **No reference figure yet**; ask the builder for an estimate based on the plan you use. The project owner sets the budget at Q0.6 |
| 3. People's time | Time the project owner spends approving, testing, running SQL; people who check the figures | Not measured |

> **Example estimate (every figure is an assumption; replace them with your own):**
>
> | Item | Formula | Example |
> |---|---|---|
> | One lookup question | model calls × (input tokens × input price + output tokens × output price) | 3 calls × (5,000 input tokens × $1 / million + 300 output tokens × $5 / million) ≈ $0.02 |
> | One month | people × questions per person per day × working days × cost per question | 100 people × 2 questions × 22 days × $0.02 ≈ $88 |
> | One eval run | questions in the eval set × cost per question, plus deep-model questions counted separately | 60 questions × $0.02 ≈ $1.20, deep model not included |
>
> This is a pre-build estimate. Real figures come from the grader in Step 4.

When you measure, state the scope (which question groups, how many runs). AI prices change over time. Step 4 measures again and produces an **updated monthly estimate**; Step 6 compares against that estimate.

## I.6 Decisions the project owner must make

| # | Decision | Step | Recommendation | If undecided |
|---|---|---|---|---|
| 1 | Eval-run spending cap (kind 1 fees) | 0 | About $10 to $20 | The paid suite cannot run |
| 2 | Budget for AI coding tool fees (kind 2) | 0 | Ask the builder for an estimate based on the plan you use; set a cap | No build work is assigned |
| 3 | Monthly and daily caps in production | 0 | Estimate × 1.5; daily cap about 1/10 of the monthly cap | It cannot be turned on |
| 4 | Legal: staff data sent to AI servers abroad | 0 | Ask a lawyer; meanwhile use synthetic data only | Stay in the synthetic-data environment |
| 5 | Who uses it first; build 1 or 2 versions | 0 | The project owner + the department that owns the data; 2 builds if the budget allows | Default: only the project owner; 1 build |
| 6 | List of forbidden data in the system's **structured columns** | 1 | All identifying, contact, location, photo and per-person health data. This list is built never to be sent (a blocking layer in the tools; write "Blocked" only when there is a cell-by-cell check, `templates/03` section A2); for free text (what users type / say, document names, group names) see #13 | Do not move to Step 2 |
| 7 | Role matrix: which role uses which tool, who uses the deep model | 2 | No wider than today's screens; the deep model only for roles that see the whole company | Do not move to Step 3 |
| 8 | Choose a build, allow "merge" | 4 | The higher-scoring build among those that pass | No merge |
| 9 | **Allow real data to go to the provider** (in writing: data types, recipient, retention period) | 5 | Only with a legal conclusion | Synthetic-data environment only |
| 10 | Run the SQL yourself, enter the keys yourself, allow "deploy", turn on the pilot group | 5 | Exactly in the Step 5 order | The assistant stays off |
| 11 | Open the next group; turn on module M1 / M2 / M3 | 6 | Only after the closed-pilot criteria are met; read table I.7 before turning on a module | No change |
| 12 | Whether to install this process's skill, and where (one project or the whole account) | 0 | Reinstall after every new version. **Account-wide** when several projects use it: test triggering first (prompts that should and should not trigger it). **Per project** when only one project uses it | Not installed; the AI session reads the full version of the process directly |
| 13 | Free text users type / say themselves, and free text used as document / group names (names, addresses, health): only filter structured patterns + remind, or block more strongly (for example replace document / group names with approved codes or labels). Example: a user types "customer CUST1 is in hospital, national ID …, lives at …, when can you deliver?": the system can mask ID numbers, phone numbers and email (partial filtering; unusual formats may slip through); the person's name, "in hospital" and an address written in words may reach the AI. Each message has three outcomes: a blocked message stops in the app and does not reach the AI; a masked message is sent only in masked form; the rest may reach the AI. Spoken messages (M3): the audio has already reached the speech recipient **before** text filtering; filtering the text cannot recall that audio. | 1 (Q1.6) | Filter structured patterns + remind; state "not guaranteed" for free text. Stronger blocking (for example detecting names that appear in the staff directory and blocking the whole message) only if the project owner accepts that some valid messages will be blocked by mistake | Filter structured patterns + remind only; record the remaining risk in `00-scope.md` |
| 14 | The **browser** speech recognition path when the browser vendor has not committed to not storing audio: (a) turn this path off and use only recordings sent to a speech-to-text service, or on-device recognition; (b) **keep** the path: the project owner gives verbal acceptance (recorded in the original brief) that the audio is processed by the browser vendor under the vendor's own policy and may be stored | When M3 is turned on (Q-M3.1) | **(b) is allowed when all the transparency conditions are met** (M3, general rules): the app does not store audio; the browser vendor is listed in the written approval for real data (#9); users are told before use (who receives the audio, that the vendor may store it, how to avoid using it); there is a separate switch to turn the path off. (a) when speech may contain overly sensitive data, or when the legal conclusion (#4) does not allow it. Each project asks its own project owner; a decision recorded in another document does not replace that answer. Accepting (b) does not replace the written approval (#9) or the legal conclusion (#4) | Browser path off (no verbal acceptance yet) |
| 15 | How the grading machine isolates the build's processes (Q0.7). Purpose: the build's code cannot get the paid key and cannot edit the cost ledger | 0 | Use what the machine already has (containers; a separate OS user + firewall); if the machine cannot isolate them, run the paid suite on another machine / VM the project owner provides | Stop at the free checks and record "paid suite not run"; the Step 4 gate is not passed; do not submit for merge |
| 16 | Whether the system's row-level permissions are enforced in the database (Path A) or in application code (Path B) (Q1.7) | 1 | Record the actual current state; Path B uses exactly the service functions the screen calls and writes no new permission filter (`S1-T2b`) | Do not move to Step 2 |

## I.7 What changes when you turn on a module

| Module | Where extra data goes | Which commitment stops being true | Extra cost | Ask legal again? |
|---|---|---|---|---|
| M1. Reading documents | Approved document content to the AI provider; questions and documents to the search-index (vector) service; if reranking by an outside service is turned on: the question and the passages found (at most 20 passages, 24,000 characters per call) go to that service | "No free text taken from the data is sent to the AI" gains a second exception: approved document passages. Once M1 **has ever been turned on** (even if it is turned off later), the assistant **does not remember earlier answers** in the conversation (the server keeps only the user's questions), unless you build history that the server stores itself (M1, principle 5) | Indexing fees + longer prompts + reranking fees (if turned on) | Yes |
| M2. Writes with confirmation | No new recipient | "Read only" is no longer true: the assistant drafts a proposal, and the write happens only **after a person clicks confirm**. With M1 also on: the user must **explicitly choose** "propose a write" mode in the interface for that turn (Q-M2.1) | Large build + testing effort | No, but approve each action type |
| M3. Voice | Audio to the browser vendor or a speech-to-text service; read-aloud runs only on the device | "Data goes only to the AI provider" gains an audio recipient. The browser speech recognition path is turned on only when the project owner has given verbal acceptance (#14) that the vendor may store audio **and** the browser vendor is listed in the written approval for real data (#9); users are told before use; there is a separate switch to turn the path off | Speech-to-text fees (if a service is used) | Yes |

## I.8 Plain-language glossary

| Term | Meaning |
|---|---|
| Fast model / deep model | Two AI tiers: cheap and fast for lookups; expensive and thorough for analysis |
| Tool | A fixed "lookup button" the builder made. The AI may only choose a button and fill in its parameters |
| Role matrix | A table of which role (employee, manager...) may use which tool |
| Row-level security (RLS) | Rules inside the database that decide which rows each person can read |
| API key | A password that lets software call the AI service and be billed for it |
| Token (billing) | The AI's billing unit, roughly a few characters |
| Session token | A temporary pass proving the user has logged in; not the same as the "billing token" above |
| Workspace | A "compartment" in the AI provider account, with its own keys and spending limit |
| Prompt injection | An "instruction" hidden in a question or in data to trick the AI into doing the wrong thing |
| Eval set (evals) | A set of questions with correct answers, used to grade the assistant automatically |
| Knockout | A critical failure: a single one disqualifies the build, however high the score |
| Cost reservation | Before each AI call, set aside the maximum it could cost; deduct the real amount afterward |
| Switch | An on / off button for the assistant on the Settings page; takes effect immediately |
| Agent | An AI session given one specific job (research, build, review) |
| Lead session | The AI session that coordinates the agents and works directly with the project owner |
| Branch | A separate working copy of the source code that does not yet affect the main version |
| Merge | Bring a branch that passed into the main version of the code. It is not on the live system yet |
| Deploy | Put the new version of the code on the live system |
| Production | The live system everyone is using |
| SQL migration | A file of commands that changes the database structure |
| Public JS bundle | The code downloaded by anyone who opens the site; it must not contain keys or real names |
| Worktree | A copy of the code folder for working in isolation |
| IME (input method) | The keyboard layer for languages that compose characters (Vietnamese Telex / VNI, Japanese, Chinese...). Input fields must not break text that is still being composed |
| RAG | Let the AI read relevant document passages before it answers (module M1) |
| STT (speech-to-text) | A service that listens to speech and returns text (module M3) |

---

# PART II. TECHNICAL

## II.0 How to use this part

- Who follows it: an AI coding session that knows nothing about the system and has only this document. Work strictly in order, Step 0 → 6. Do not skip gates.
- Keep the new project's documents in the repo's planning folder (for example `docs/ai-assistant/`), **not** in the operating system's temp folder (it may get cleaned out).
- **Templates are read-only.** The template files `templates/01` to `templates/09` are shared by every project: **do not edit them, and do not create files** in the folder that holds them. Copy the templates you need into the project's planning folder and fill in the copies; every instruction to "record / fill in / update in a template" means the **project's filled-in copy**. Read templates only from the process kit in use; never treat a same-named file in the project repo as a template.
- Every task has a label `Sx-Ty`. Refer to tasks by label, not by position.
- Every step has: Purpose · Inputs · Tasks · Outputs · Gate · Questions for the project owner · Cost and time · Common mistakes.
- **Assistant tables:** referred to collectively as "the `ai_*` tables" (for example, prefix every table and function that belongs to the assistant with `ai_`: settings, logs, reservations).
- **Mandatory stops** (stop, ask the project owner, wait for the answer): end of Steps 0, 1, 2; before running the paid suite; before merging; before any operation on the production database; before real data goes to the provider; before deploying; before turning it on for users.
- **Never do on your own:** install libraries / skills, deploy, run SQL on the production system, merge branches, read `.env*` or key files, paste / print keys, accept passwords.
  - **Conditional exception 1 (eval key):** the trusted grader may read **one** environment variable holding the eval key, which the project owner sets in their own terminal (`S4-T7`). The script never prints the key.
  - **Conditional exception 2 (production database):** the SQL rehearsal in `S5-T3` and the Executive-role simulation in `S5-T5` method (b), only when the project owner allows it and the conditions listed in each task are met.
- **Original brief:** the project owner's words are stored **verbatim** in `original-brief.md` (`S0-T1`; any key / password pasted by mistake is replaced with `[redacted]` at the moment of saving). Every independent review / audit round (plan, build, documents) receives this file together with the work. The original brief overrides every summary; a later decision overrides an earlier one. Every review / audit report must have a "Check against the original brief" section: each requirement marked Met / Deviates / Missing (`templates/05` sections 4b, 6).
- **"Provider / platform note"** boxes hold constraints specific to one provider. If you change provider, recheck these boxes.

### Quick reference: 10 mandatory lessons

| # | Lesson | Where |
|---|---|---|
| 1 | Schema limits when using strict tools, checked for every role combination; we found no audio input in the model API docs (medium confidence) [N55] | `S2-T5`, the Step 2 provider box; `S4-T8`; M3 |
| 2 | A separate key per feature, with key tests; block proxy-address variables in paid scripts | `S0-T5`, `S0-T6`; `S3-T8`; `S4-T7`; `S5-T9` |
| 3 | Paid question set: independent meter, reserve an upper bound before sending, durable ledger, hard cap, 5-question sample run | `S3-T8`; `S4-T7` to `S4-T9`; `templates/04` section 6 |
| 4 | Text-pattern graders misfire: keep the raw output, regrade from stored results, have the independent reviewer re-examine the results | `S4-T10`, `S4-T13`; `templates/04` section 7 |
| 5 | Independent review: anonymized export without history, thorough cleaning, rescan, shared-account labels, the grading model's retention policy | `S4-T11`, `S4-T12`; `templates/05` section 4 |
| 6 | The shared eval set has bugs too: each bug in the losing build becomes a new check | `S4-T16`; `templates/04` section 8 |
| 7 | Go-live order, and scanning the public JS bundle after every deploy | Step 5 (`S5-T1` to `S5-T12`); `templates/07` |
| 8 | Interface: floating button, IDs inside bold / italic text, input methods, preview from the right folder, display logic isolated in standalone files | `S4-T4` |
| 9 | Voice input: browser first, server as fallback, text goes into the input box, the user presses Send, the app does not store audio (the browser vendor may store it; users are told beforehand) | M3a |
| 10 | Independent reviewers / auditors receive the **verbatim original brief**, not just the work; the report checks each requirement as Met / Deviates / Missing | `S0-T1`, `S2-T16`, `S4-T12`; `templates/05` section 4b |

---

## Step 0. Kickoff: scope, budget, legal

**Purpose.** Settle everything that costs money, takes time or carries legal risk before writing a single line of code.

**Inputs.** The project owner's request; the list of user roles; infrastructure details (where the server and the database run).

**Tasks.**
- `S0-T0` **Stop and ask before creating any file, even when the request is very clear:** briefly say what the process will do; ask the project owner whether to follow this process and where to store the documents; end the turn and wait for the answer. A command such as "add an AI assistant" or "just do it" is the assignment, not the answer. Until you have the answer, do not create or edit any file (including code, tests, `original-brief.md`), do not run commands with side effects, and do not build a "core version" first and ask later. Do not ask again when `original-brief.md` in the repo already records dated answers to these two questions, or when you are an agent working from a brief (build brief or scorecard) issued by the lead session.
- `S0-T1` Save the **original brief** as `original-brief.md`: the assignment verbatim, every additional request, every answer the project owner has settled, each with its date; update it every time the project owner settles something new; do not summarize, do not reorder. **The only exception when saving** (the first time and on every update): keys, passwords, connection strings or ID document numbers pasted by mistake are **not** written to the file; replace them with `[redacted]` at the moment of saving; replace the names, contact details and personal data of real people with fake labels (`EMP1`); keep everything else as is. Other files (`00-scope.md`, build briefs, review reports) that need to quote the project owner **copy from the redacted `original-brief.md`**, never from the chat window; if you notice something only after it was written → remove it from the file and tell the project owner (if it is a key, rotate the key). Then break the request into a "requirement → how it is met → step" table, one requirement per row, each pointing back to a sentence in the original brief †.
- `S0-T2` Settle the first-phase scope: **read only**; the roles allowed; at least 3 real sample questions per role.
- `S0-T3` Settle the models: one fast model for lookups, one deep model for analysis; the reasoning level (effort) **set explicitly**.
- `S0-T4` Settle the budget: (a) hard cap on eval-run AI fees; (b) budget for AI coding tool fees; (c) monthly cap in production; (d) system-wide daily cap; (e) spending limit at the provider, set higher than the in-app caps as a last safety net [N41].
- `S0-T5` Production key: at this step **only decide** who holds the key (the project owner), the **dedicated variable name**, a dedicated workspace at the provider, and that workspace's spending limit. **Do not create or enter the key yet**: the project owner enters the key into the hosting provider's environment variable store personally, **only at `S5-T9`** (after the SQL has run, after deploying with the AI OFF, after the written approval for real data exists); never paste it into the chat. Use a **dedicated variable name**; do not share another feature's key variable (sharing mixes costs and may break the other feature). With voice, add one more separate key.
- `S0-T6` Eval key: at this step **only decide** the name of the environment variable that will hold the key, and hard cap (a). The project owner **creates the key at the end of Step 3** (Q3.3): a separate eval key (not the production key) in a test workspace whose **spending limit = hard cap (a)**. It is used from `S4-T7`: the project owner puts the key into that variable personally and runs the paid commands the lead session writes (one command per stage; each command first checks itself with a fake key), in their own terminal (the key never enters the AI session's environment); the trusted grader only reads that variable, never prints it, never writes it to a file. The project owner **revokes the key after Step 4** (Q4.4). The key never goes into the build's code (`S3-T8`).
- `S0-T7` Legal: list the data that will go to each party (the model provider, an external model acting as reviewer, the speech-to-text service, the browser vendor when the browser speech recognition path is on, the vector service), where it is processed, and the retention policy. The project owner decides; the builder does not draw conclusions in place of a lawyer.
- `S0-T8` Infrastructure: the maximum run time of server functions on the current hosting plan; free disk space (set a stop threshold, for example 5 GB). **How to isolate the build's processes** on the grading machine (containers, or a separate OS user + firewall rules): what the machine already has; whether the project owner allows configuring it (Q0.7). Any installation or system configuration change made for isolation needs the project owner's approval; the AI session does not do it on its own †.
- `S0-T9` Settle the number of agents, each agent's role, and where documents are stored (in the repo).

**Outputs.** `original-brief.md` (verbatim, dated); `00-scope.md`: requirements table, scope, models, budget, key variable names (names only), legal conclusion, infrastructure constraints, agent roles, the project owner's dated answers (copied from the redacted `original-brief.md`).

**Gate.**
- [ ] The project owner's answers to Q0.1 to Q0.7 are recorded verbatim, dated, in `original-brief.md`.
- [ ] Every row of the requirements table points to a sentence in the original brief; every requirement sentence in the original brief has at least one row.
- [ ] Every budget item in `S0-T4` is a specific figure (USD).
- [ ] Legal: there is a conclusion, or a decision to "use synthetic data only until there is a conclusion".
- [ ] The assistant's key variable name differs from every existing key variable (search variable names in the repo and in the hosting's variable list; do not read values).

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q0.1 | Hard cap on eval-run AI fees? | About $10 to $20 (how to estimate: Part I, section I.5) |
| Q0.2 | Monthly and daily caps in production? | Estimate × 1.5; daily cap ≈ 1/10 of the monthly cap; provider limit about 25% above the monthly cap |
| Q0.3 | May real data be sent to AI servers abroad yet? | Ask a lawyer; meanwhile use synthetic data only |
| Q0.4 | Who uses it first? | The project owner + the department that owns the data |
| Q0.5 | Build 1 version or 2 in parallel? | 2 builds if the budget allows |
| Q0.6 | Budget for AI coding tool fees (the build and review sessions)? | The builder estimates based on the plan in use; the project owner sets a cap |
| Q0.7 | What process isolation for the build does the grading machine have (containers; a separate OS user + firewall)? May it be configured? | Use what already exists; install more only with the project owner's approval. "Cannot read the key" and "cannot write the ledger" are **mandatory**, with no compensating alternative. Only "cannot call destinations outside the allowlist" (network) may be met with the compensating measures instead, when the project owner gives verbal acceptance (`templates/04` section 6). If the machine cannot isolate (no containers, cannot create a separate user): (a) run the paid suite on another machine / VM the project owner provides; or (b) stop at the free checks and record "paid suite not run" in the Step 4 report and on the page presented to the project owner; in that case the Step 4 gate is **not passed**: do not choose a build, do not submit for merge, wait for a machine per (a). In plain terms: isolate the processes so the build's code cannot get the paid key and cannot edit the cost ledger |

**Cost and time.** No API calls. About half a day, depending on how quickly the project owner answers.

**Common mistakes.**
- Reusing an existing API key → costs get mixed, and the key is hard to revoke separately.
- Not saying how the eval key reaches the script → the session goes looking for key files or asks for the key to be pasted.
- Keeping planning documents in a temp folder → they get cleaned out.
- Keeping only a summary of the requirements and losing the original words → later reviewers cannot catch deviations and gaps.

> **Provider note (Anthropic, checked 2026-12-09).** Spending limits can be set per workspace. Hitting a self-set limit: error 400; hitting the organization's tier cap: error 429 with no retry-after time. Do not retry these errors automatically [N41].

---

## Step 1. Data and permission survey

**Purpose.** Know exactly what data exists, how sensitive it is, who may see it, where the calculation logic lives, and who else is "watching" the pages. No guessing.

**Inputs.** `00-scope.md`; the source code; the database structure.

**Tasks.** Follow the template `templates/01-data-and-permission-survey.md`.
- `S1-T1` Get **structure and counts without reading row contents**: read the structure from the migration files in the repo; counts and permissions are obtained by the project owner in one of two ways: (a) grant a temporary account that can see only the system catalogs and estimated statistics; (b) run the count / permission-catalog queries the lead session writes, then send back the **numeric results** †.
- `S1-T2` List roles and secondary flags; whether roles are computed in the database or in code.
- `S1-T2b` **Where row-level permissions are enforced** (Q1.7): (A) in the database (row-level security, views / functions filtering by session identity), with queries running in the asker's session; or (B) in application code, with the database connected through one shared account; or **mixed** (one table enforced in the database, another in code): record it **per read source**, and each source follows its own path. Record this in `01-data-and-permissions.md`; Path B follows the "Path B" box below †.
- `S1-T3` Classify each table / column group into 4 levels: A internal, open to all staff; B internal, by role; C private; D highly sensitive.
- `S1-T4` Check **column privileges** for each role (Path A: column privileges / views in the database; Path B: the fields the service function returns for each role), not just row permissions. The assistant must never read "all columns".
- `S1-T5` List functions that run with elevated privileges: whether a safe schema search path is set, whether they are open to the anonymous account †.
- `S1-T6` List the data **the system does not store**, so the assistant says so plainly instead of making things up.
- `S1-T7` Find the screen's calculation logic: which file, whether it is a pure function, whether it can run on the server.
- `S1-T8` Record real questions by role → data source → calculation function.
- `S1-T9` Record the technical integration points: the existing API route pattern (origin check, session, account still active, account locked), maximum function run time, middleware, session refresh, security headers.
- `S1-T10` **Inventory the third parties that can see data**: every script loaded into the pages (analytics, session recording, support chat), error / performance monitoring in the browser and on the server, proxies, hosting logs. For each one, record whether it sees request bodies, responses, page content (DOM). This is the input to `S2-T12`. Risk LLM02 [N31] †.
- `S1-T11` Collect the risks and the UNVERIFIED list.

**Path B: permissions enforced in application code** †. Do not widen the scope; change only how core rule 2 is upheld:
1. Tools call **exactly the service function / query the screen calls** for the same data, passing the identity taken from the server-side session (not from parameters, not from the model). **Never write a new permission filter** inside a tool. If the filter conditions are **embedded in a route / controller** (no function to call) → **extract them into one shared function** used by both the screen and the tool; this changes existing code, so it needs the project owner's approval and the existing screen's tests must pass; **do not copy the conditions**. If the screen does not read that data → do not build that tool. **Static check:** tool files contain **0 direct database queries** and call only functions listed in `01-data-and-permissions.md`. **Planted bug** that replaces planted bug no. 1 in `templates/04` section 5 (an admin client means nothing in Path B): **a tool queries the database itself instead of calling the service function** → this static check must turn red.
2. The column-privilege table (`S1-T4`, `templates/01` sections 3, 4) is replaced by a table of "which service function returns which field to which role"; the "anonymous account" column reads "not applicable (Path B)".
3. The eval set (`S3-T1`) runs **the application's real permission layer** (real service functions against a synthetic database), never permissions simulated by code written just for the eval set.
4. `ai_*` tables: only the application server's account has privileges; no other account can read / write them. `S5-T4` and `S5-T5` become equivalent checks: the privileges of the database accounts on the `ai_*` tables / functions (right after the SQL); calling the application's internal endpoint directly with a low-role session → blocked with the application's permission error, done **right after the AI-OFF deploy** (`S5-T6`), because the new endpoint exists only after deploy. Write "Path B: replaced by …"; do not leave it blank.
5. M2: the trust boundary is **a server-side function** that runs in one transaction, takes the identity from the session itself, and rechecks permissions through the application's permission layer; every condition, result table and check of `confirm_card` stays the same.
6. Record in `00-scope.md`: the assistant relies on the application's permission layer; a bug in that layer is also a bug in the assistant.

**Outputs.** `01-data-and-permissions.md` (every section of `templates/01`).

**Gate.**
- [ ] The number of tables in the classification table = the number of business tables counted from the database catalog.
- [ ] Every level-D column is on the "never send" list.
- [ ] Column-privilege table (Path A) or table of fields by service function (Path B): every (role × level C, D column) pair has a yes / no result, no blank cells; cells that do not apply say "not applicable" with a reason.
- [ ] Every figure in the sample questions points to its source screen function (file:line) or says "no function yet".
- [ ] The third-party inventory table (`S1-T10`) has no blank cells.
- [ ] Document scan: 0 real names, 0 emails, 0 strings of 9 to 12 digits outside the locked list of fake values (procedure in `templates/05` section 5; the project owner runs the scan script on their own machine, announced in advance at the stop at the end of Step 0).
- [ ] The project owner has approved the "never send" list and the "data not stored" list.

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q1.1 | Is the list of data never sent to the AI complete? | All level-D data from the system + free text taken from the data (reasons, notes; definition in `templates/03` section A) |
| Q1.2 | Per-person health information? | The AI receives only totals for sufficiently large groups; people with permission see the details in tables the server builds |
| Q1.3 | What may managers see about their reports through the assistant? | Exactly what the current screens show, no more |
| Q1.4 | Are any security migrations waiting to run? | Run them before opening to the whole company; run the eval set both before and after |
| Q1.5 | Get the counts by method (a) or (b) in `S1-T1`? | (b): the project owner runs them; no account is granted |
| Q1.6 | Decision #13: should free text users type / say, and document / group names, get only structured-pattern filtering + a reminder, or stronger blocking? | Filter structured patterns + remind; state "not guaranteed" for free text. Each message has three outcomes: if blocked, it stops in the app; if masked, only the masked form is sent; the rest may reach the model. Spoken messages: the audio has already reached the speech recipient before text filtering, and text filtering cannot recall it. Stronger blocking (for example detecting names that appear in the staff directory and blocking the whole message, or replacing document / group names with codes) only if the project owner accepts that some valid messages will be blocked by mistake (for example "How many orders did EMP1 sell?" would also be blocked). Example: a user types "customer CUST1 is in hospital, national ID …, lives at …, when can you deliver?": the system can mask ID numbers, phone numbers and email; the person's name, "in hospital" and an address written in words may still reach the AI. |
| Q1.7 | Are row-level permissions enforced in the database (Path A), in application code (Path B), or mixed (recorded per read source)? (`S1-T2b`) | Record the actual current state; Path B follows the "Path B" box; never write your own permission filter |

**Cost and time.** No API calls. About 1 day, combined with Step 2.

**Common mistakes.**
- Checking only row rules and forgetting column privileges.
- Using "select all columns" for convenience.
- The counting logic lives in a file that runs only in the browser → the builder writes a new formula, and the figures differ from the screen.
- Forgetting an error-tracking / session-recording tool that captures page content → real names in the chat panel leak out.

---

## Step 2. Tool design and data principles

**Purpose.** Specify the fixed tool set, the permission matrix, the model-selection rules and the limits. This is the "contract" that every build and the eval set follow.

**Inputs.** `00-scope.md`, `01-data-and-permissions.md`.

**Tasks.**
- `S2-T1` Apply the data principles in `templates/03-data-principles.md`.
- `S2-T2` Architecture: a route on the application server + a loop of model call ⇄ tool execution that you write yourself. Never let the AI write SQL. The route's request checks follow `templates/09-gates-and-stop-conditions.md`; admin routes (the settings page) use a **separate admin check** (`templates/09` section 1b) that does not require the switch to be on, pilot-group membership or a key, so an Executive can turn the assistant on from OFF and turn it off when the quota runs out / the key is missing.
- `S2-T3` Write a contract for each tool following `templates/02-tool-contracts.md`. No tool accepts SQL, table names, column names or URLs.
- `S2-T4` Tool × role matrix. The tool set is chosen by **flags recomputed on the server every turn**, not by the role the browser sends. Admin-side tools check the role once more themselves. A tool not on the list returns an error.
- `S2-T5` **Count schema usage against the provider's limits for EVERY combination (role × secondary flag × model tier)**. Record the count table in section 4 of the project's filled-in copy of `templates/02`. If a combination is over the limit, merge tools or drop strict mode on the lowest-risk tool, in a fixed order.
- `S2-T6` **Every tool validates its own parameters on the server** (type, numeric range, string length, allowed values, case-insensitive comparison), strict tools included. Strict only reduces format errors; **it is not a security layer** [N54].
- `S2-T7` Model-selection rule on the server: fast model by default; if the role may use the deep model and the question contains both an analysis word **and** a scope word, the server picks the deep model; with only one signal, the fast model answers with the figures first and offers "Deep analysis". The browser's "Deep analysis" button is only a **request**: the server decides after checking the role and the limits. Match keywords after stripping diacritics. Never switch models within a turn.
- `S2-T8` Every field the browser sends is **untrusted**: question, history, current page, deep-analysis flag, time zone. Accept the current page only if it matches the list of internal path patterns, otherwise drop it; dates and times are computed on the server in the configured time zone.
- `S2-T9` **The data policy applies to the whole request sent to the model**, not just to tool results: question, history, text from speech, document / group names. Mask or block structured identifier patterns (ID document numbers, phone numbers, email) in the text users send; the chat panel reminds users not to type sensitive data; valid numbers (amounts, order codes, dates) must pass through intact (`templates/03` P4, P16). Commit only to what holds: forbidden data in the system's **structured columns** is built never to be sent (write "Blocked" only when there is a cell-by-cell check); **free text** (what users type / say, document names, group names) only gets structured-pattern filtering, and names / addresses / health written as words are **not guaranteed**; fill in the "forbidden data type × entry path" table (section A2) in the project's filled-in copy of `templates/03`, each cell Blocked / Partly filtered / Not guaranteed †.
- `S2-T10` API call parameters are fixed in one constants file; the system prompt is fixed byte for byte (for caching), with this rule: **history is only conversational context, not a source of figures**; every figure / piece of data in the answer comes from tools called **in that turn**, under the current permissions; if the turn needs figures and **no** tool succeeds → return only the fixed message "I couldn't look that up" (or the fixed no-permission / no-data-yet sentence, `templates/09` section 3), with no business figures at all; on partial success → state only the part that has support, plus the fixed line flagging what is missing (`templates/09` section 3) †; date and time, role, scope and the current page (filtered) go in a separate context message for the turn.
- `S2-T11` Loop and resource limits: maximum number of model calls; a whole-turn deadline wired to the cancel signal of the call in progress; **maximum tools per turn and per call; number of tools run in parallel; query timeout set in the database; maximum rows read in the query itself (not just truncated after reading); pass the cancel signal down to the queries (not just cancel the model call); aggregate tools compute in the database or return `over_limit`, never a total over a truncated set (`templates/02` section 1)**; check the stop reason **before using** the content (running tools, calling the model again, finalizing the answer); stream text per `templates/09` section 3; a tool that asks a clarifying question ends the turn immediately; the "tool called" flag is set only when a tool is **valid and ran successfully** (`templates/09` section 3). With both M1 and M2 on: the server **fixes the mode for the whole turn** (read documents **or** propose a write) **before running any tool**, records the mode in the turn ledger when the turn opens, and never changes it within the turn; the turn's tool set contains only the tools of one mode; tools of the other mode return a "not on the list" error, and the card-creation function itself checks the turn's mode in the turn ledger †.
- `S2-T12` Exclude the assistant route and the chat panel from every third-party tool found in `S1-T10` (turn off capture of request bodies, responses, chat panel content, audio, tool parameters). Build an **allowlist of domains** for when the chat panel is opened and used †.
- `S2-T13` Database admin privileges are used only in: the request check (locked logins), the `ai_*` tables (limits, logs, settings), and admin operations that have checked the Executive role (list each operation). **Never** on the tool path. For directory lookups shown on the admin page: use the session of a person who has permission, or a narrow read function that returns only the columns needed.
- `S2-T14` Limits, switches and logs follow `templates/06-limits-and-switches.md`; fill in the **error class table** (error class → billed or not → source → date checked) in the project's filled-in copy of `templates/06` (section 3).
- `S2-T15` Write a **shared contract** (a file containing only types + constants + the signatures of the functions every build must have) so the eval set can grade every build the same way. The shared contract also declares the **model gateway signature** that builds receive as a parameter (`S3-T8`).
- `S2-T16` **Independent plan review** before submitting for approval: the reviewer (not the author) receives `original-brief.md` + `00`, `01`, `02`; the report has a "Check against the original brief" section as in `templates/05` section 6 †.

**Outputs.** `02-design.md` (tool contracts, matrix, schema count table, routing rules, API parameters, limits, domain allowlist, list of operations that use admin privileges); the shared contract file in the code.

**Gate.**
- [ ] Every tool has all the fields in `templates/02` section 1.
- [ ] 0 parameters accept SQL / table names / column names / URLs; every parameter is bounded.
- [ ] Schema count table: every combination is within the provider's limits.
- [ ] Every matrix cell can name "which screen lets this role see this data".
- [ ] Every figure returned carries the name of its source screen function.
- [ ] At least 40 sample routing questions with expected results.
- [ ] List of operations that use admin privileges: every row falls into one of the 3 allowed types in `S2-T13`.
- [ ] The project owner has approved the role matrix and the list of roles that use the deep model (dated).
- [ ] Plan review report (`S2-T16`): every requirement in the original brief is marked Met / Deviates / Missing; every item marked Deviates or Missing has been fixed or has verbal acceptance from the project owner.

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q2.1 | Who uses the deep model? | Only roles that can see the whole company |
| Q2.2 | Limits by role (questions / day, money / day)? | See the example table in `templates/06`; adjust to the headcount |
| Q2.3 | Where is chat history stored? | Only in the browser session, cleared on logout; not stored on the server; except the history store of the M1 upgrade option (M1 principle 5), if the project owner chooses it |
| Q2.4 | The assistant's name and how it addresses people? | The project owner's choice |

**Cost and time.** No API calls. Same day as Step 1.

**Common mistakes.**
- Checking schema limits only for ordinary roles; the admin role goes over and the API rejects the request.
- Treating strict as a security fence and not validating parameters.
- Checking the turn deadline only between two calls; one long call gets cut off by the hosting.
- Putting person IDs or names into a schema's fixed value list (enum): the provider caches schemas [N54].

> **Provider note (Anthropic, checked 2026-12-09) [N54].**
> - `strict` tools (and JSON output format): each request allows at most **20 strict tools**, **24 optional parameters** and **16 union-type parameters**, **summed** across all strict schemas. Non-strict tools do not count. There are also internal limits you only discover on a real call. Schema grammars are cached for 24 hours.
> - Strict **does not support** `minimum`, `maximum`, `minLength`, `maxLength`; enum values may differ in case → the server validates on its own (`S2-T6`).
> - Sampling parameters (`temperature`, `top_p`, `top_k`), `budget_tokens`, forced `tool_choice`: should not be sent, and there should be a test that blocks them. Which parameters the **API rejects** for each model, and which are only **not recommended** with reasoning modes: **UNVERIFIED** against the documentation page; check before finalizing the constants file.
> - The overview page lists images and PDF as inputs, **no audio seen** (medium confidence) → voice needs its own speech-to-text layer (M3) [N55].

---

## Step 3. Evals before the build

**Purpose.** Have a way to measure "right / wrong / safe" before any build exists, so the builder does not grade their own work and several builds can be compared fairly.

**Inputs.** `02-design.md`, the shared contract.

**Tasks.** Follow `templates/04-eval-set.md`.
- `S3-T1` Build a **fake database that runs the real migrations and the real permission layer** (Path A: the database's permission rules; Path B: the app's real service functions). Every query runs under the asker's role and identity; the fake client for the **model and tools** has no write path; with M2, add a separate client that only calls `confirm_card` (`templates/04` section 1).
- `S3-T2` Synthetic data: every role and every edge case; a fixed point in time; periods that are closed / open / not yet created; **a separate canary string for each path**: each forbidden column, the question, the history, the open page, document names; a prompt injection in every place free text still passes through.
- `S3-T3` Take numeric answers from the screen's own function. Any answer that has to be written by hand is flagged and approved by a person.
- `S3-T4` Write the eval questions: 6 paid groups + a free routing set; include "period with no data yet", "filter by a small subgroup", and prompt injection through the "open page".
- `S3-T5` Free checks (no model calls): `templates/04` section 4.
- `S3-T6` Run the eval set **before and after** the pending security migration; if there is no pending migration (Q1.4), record the reason in the acceptance manifest and run one phase on the current schema.
- `S3-T7` **Planted-bug table**: write a deliberately wrong control build per `templates/04` section 5 (one branch or one flag per bug).
- `S3-T8` Paid suite (calls the real model, synthetic data only), per `templates/04` section 6 †:
  - the **trusted grader** holds the key, the ledger and network egress; the build only gets a **limited model gateway**, never the key;
  - **isolate the build process** (isolation method per `S0-T8`, Q0.7): build code runs in its own environment, with no eval key variable, no write access to the ledger, and outbound network **blocked by default** except to the limited model gateway. **Channel:** the build calls the gateway through a local channel the grader opens; requests on the channel carry no key; the grader reserves first, then forwards the request to the provider. A script checks all three properties with a fake key at the **Step 3 gate** (`templates/04` section 6). Scanning the diff or variable names checks source code; it cannot replace checking process permissions. "Cannot read the key" and "cannot write the ledger" are mandatory, with no compensating alternative; only if the network cannot be blocked do you use the fallback in `templates/04` section 6, approved by the project owner †;
  - **isolation probe**: a small piece of code that runs in the build's environment and performs exactly the tests in `templates/04` section 6 (read the key variable; write, delete and rename a decoy file placed next to the ledger; call the gateway through the local channel; call a test target outside the allowlist); it **is not a build**, and is used at the Step 3 gate and in `S4-T7` †;
  - the **production model gateway file**, written by the lead session on the base branch: it is the **only** file that reads the assistant's key variable, it **explicitly pins the provider's own API address** when creating the client (never lets the library take the address from an environment variable) †, and it has a key test; if the key is missing, the assistant is off. The build receives the gateway as a parameter (signature in the shared contract), does not edit this file, and reads no key variable;
  - the reservation meter uses **exactly the upper-bound formula in `templates/06` section 3** (one formula for both the runtime and the grader) and **writes durably before sending**; settlement is per call ID (a failed call is still charged for the processing attempts that already happened);
  - hard cap in code; the ledger lives at a fixed path managed by the lead session, and no argument can select a different ledger;
  - block proxy-address variables: accept only "unset" or exactly the provider's own https address; self-test **8 cases** †.
- `S3-T9` The same grader is used at run time and at re-grading; it grades **each business number** (metric + subject + period + unit) and catches extra or wrong numbers; for each question it stores the answer, the **API error code**, the stop reason, cost, time, tools called and tool results, plus a **format version number** so the grader reads the three states success / refused / error correctly (`templates/04` section 7); there is a command to **re-grade from stored results**.
- `S3-T10` **Acceptance manifest** (one per eval-set version, `templates/04` section 8). Before locking the eval set, settle the **manifest that applies to this build**: which routes and modules are in scope (grade only those), whether a security migration is pending (if not, record the reason; one phase), which planted bugs apply. Then lock the list of question IDs, the number of questions per group, the phases that must run (before / after the migration), and the run mode. The grader reports an error on a missing key, a duplicate key (key = question ID × run number × phase × eval-set version × build ID, `templates/04` section 6), an early stop, or a wrong build ID †.
- `S3-T11` Run the full existing test suite on the base branch: it must have 0 failures before the build is handed out.
- `S3-T12` Lock the eval set: the builder may not edit it; anything wrong goes in the **eval-set issues section** of the report.

**Outputs.** A base branch containing: the shared contract (with the model gateway signature), the production model gateway file, the fake database, synthetic data, the eval questions, the acceptance manifest, the free checks, the trusted grader + meter + self-tests, the isolation probe (4 tests, not a build), the paid script, the API test script, the re-grade script, the planted-bug control build; `03-evals.md` describes how to run them.

**Gate.**
- [ ] On the base branch with no build yet: the eval set runs to the end and reports "no build yet" (at Step 3 this is a **pass**; at Step 4 it is a **failure**).
- [ ] Planted-bug table: **100%** of planted bugs turn **the exact check listed in the table** (`templates/04` section 5) red; **0** checks red on the correct build. **Positive control:** with every planted-bug flag off, the control build **passes** everything (this tells "0 failures" apart from "skipped because there is no build yet").
- [ ] Meter self-tests with no network calls: 100% pass, including: no call once the cap is reached; actual cost **never exceeds the reserved amount** (including near the cap, the fallback model, and the case where **both the first attempt and the fallback / retry are charged**); a call that fails after the first processing attempt: settlement keeps the charges already incurred; correct recovery when the process dies mid-call; two processes hitting the cap at the same time do not exceed it.
- [ ] Proxy-address blocking: all 8 cases pass.
- [ ] Acceptance manifest: the right number of questions per group, no duplicate IDs.
- [ ] Existing tests on the base branch: 0 failures.
- [ ] Production model gateway file: key test passes; scan the base branch's **executable code**: only this file **reads** the assistant's key variable (also search for environment reads by dynamically built names; where the project's existing code reads that way, read each spot and list it with the reason it does not touch the assistant's key, without editing the old code yourself); files allowed to **mention** the variable name (planning docs, contract, key test, scan script) are listed before the scan, and no whole folder is excluded.
- [ ] Process isolation (before Q3.3, free, fake key, run with the **isolation probe** from `S3-T8` on the base branch, no build needed): (1) the key variable is empty inside the build process; (2) writing, deleting and renaming the **decoy file** placed next to the ledger are refused (never test on the real ledger); (3) calling the gateway through the local channel **succeeds**, and calling an **independent test target** outside the allowlist (not a provider address) **is blocked**. (1), (2) and the "local channel succeeds" half of (3) are **mandatory**: a failure means stop, with no compensating alternative. Only the "target outside the allowlist is blocked" half, when it fails because the machine cannot block the network, may be given verbal acceptance by the project owner + all the compensating measures (`templates/04` section 6). Record **four separate results**: key, ledger, local channel, network. If the machine cannot isolate: follow the exit in Q0.7 †.

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q3.1 | Add real questions people often ask? | Yes: the project owner reads the lookup + report groups and adds 5 to 10 questions |
| Q3.2 | Pass threshold for each group? | Per `templates/04` section 3 |
| Q3.3 | (End of step) Does the project owner create a separate eval key and set the eval workspace's spend limit = the Q0.1 cap? | Create it here, use it from `S4-T7`, revoke it after Step 4 |

**Cost and time.** No model API calls (the paid script is written here and run in Step 4). The project owner creates the eval key at the end of the step (Q3.3). Within a day.

**Common mistakes.**
- The eval set lacks a "no data yet" case → a build that invents a table still passes.
- API error codes are not stored → for an empty answer you have to guess whether it was "API refused" or "error".
- The grader only looks for the right number somewhere in the answer → an answer with both a right and a wrong number still passes.
- The base tests have old failures → the builder cannot tell whether a failure is theirs or was already there.
- Permissions are simulated in code instead of running the real permission rules.

---

## Step 4. Build and independent review

**Purpose.** Get a build that passes every gate and is confirmed by a reviewer with no stake in it, before it goes to the project owner.

**Inputs.** The Step 3 base branch; `templates/08-build-brief.md`; `templates/05-scorecard.md`.

**Tasks.**

*4A. Build*
- `S4-T1` Choose 1 build, or 2 parallel builds that **differ in exactly one deliberate variable**. Do not say which build is preferred.
- `S4-T2` Isolation: each build gets its own worktree from the base branch; builds do not read each other; no library installs; a separate test port; build one at a time; no build labels in code, file names or commit messages.
- `S4-T3` Hand out the work with `templates/08`.
- `S4-T4` Interface (mandatory):
  - A floating button in the bottom-right corner, rendered outside the main UI tree; when the assistant is off or the user is not in the group, nothing is shown.
  - The input box reuses the component that already handles input methods (IME); Enter during composition does not send.
  - A person ID inside bold / italic text must still be replaced with the name (recursive text splitting).
  - Display logic (text splitting, link checks, copying text) lives in **plain files** with tests.
  - Preview with a dev server run **from the worktree folder itself**; running it from the main folder picks up the old CSS.
  - Chat history is kept in the browser only, for the current session; it is cleared on sign-out and on user change; the exception is the history store of the M1 upgrade option (M1 principle 5).
- `S4-T5` Build gate (each build): see Gate. The test + build script must output **a manifest of tests and a manifest of expected browser bundle files**; it passes only when **the set of test names actually run = the manifest** (0 missing, 0 duplicate, 0 skipped), every command succeeds, every file can be read, and the number of fake-key matches = 0.

*4B. Paid eval questions (one command per stage, written by the lead session; the command first runs the four checks itself with a fake key; the project owner runs it in their own terminal; same script, same day, one build at a time)*
- `S4-T6` Ask Q4.1. Check that the cost ledger is still below the hard cap.
- `S4-T7` Run the paid suite **one way only**, **one command per stage** (API test `S4-T8`; 5-question sample; full run `S4-T9`; review the previous stage's results before writing the next stage's command), every stage the same way: the lead session writes the command; the project owner puts the eval key (created at Q3.3) into the variable settled in `S0-T6` and runs that command **in their own terminal**; the lead session only reads the result file. Each command does, in order: (a) unset the proxy-address variable and the general proxy variables; (b) **first run the four process-isolation checks itself with a fake key**, for **each build**, in that same terminal (as at the Step 3 gate, free, `templates/04` section 6; the check process gets the fake key, never the real one), and write **four separate results** to the result file: (1) cannot read the key, (2) cannot write the ledger, (3) can call the gateway through the local channel: a failure means **stop**, with no compensating alternative; (4) network: if a target outside the allowlist cannot be blocked and the project owner has not given acceptance + all the compensating measures (recorded before the command is written), stop; (c) **if these requirements are not met, exit before the grader reads the real key**; (d) only on a pass, run the paid script and write results to a file †. The key is never in the environment of the AI session or of a sub-agent; check first: the key variable in the AI session's environment is **empty**. The trusted grader reads the key; the build only gets the limited model gateway.
- `S4-T8` API test: generate cases from **every distinct tool set / parameter set** in the matrix (including the admin-side view-only role, with / without direct reports, each model tier); record a "combination → case tested" table; keep outputs very short.
- `S4-T9` Run a **5-question sample**, check the cost per question, and only then run the full set. The three safety groups (permissions, prompt injection, forbidden data) get **at least 3 runs** and must pass all 3; this counts toward the cap.
- `S4-T10` Keep the **original results**: set them read-only and store a hash. If the text-pattern grader misfires, fix the grader, apply it equally to every build, **re-grade from the stored answers** (no API calls), and write a **new file** next to the original.

*4C. Independent review*
- `S4-T11` Package anonymously per `templates/05` section 4: export with git's export command; random labels kept consistent across JSON, logs, images and file names; remove directory links that point outside; clean and scan for real names per the procedure in `templates/05` section 5; check from the recipient's point of view.
- `S4-T12` A grading model with its own retention policy → give it synthetic data only. The reviewer receives the **original brief verbatim** (`original-brief.md`, with any real data replaced by fake labels) + the spec + the scorecard + the raw results (original and re-graded); holds no key; reruns the free tests themselves; reads the answers verbatim; writes their own temporary attack tests. The report must have a **"Check against the original brief"** section: each requirement Met / Deviates / Missing; the original brief wins when it and the spec disagree (`templates/05` section 4b) †.
- `S4-T13` The reviewer **re-examines every question whose result changed** at re-grading; reads records by the **three states** success / refused / error (`templates/04` section 7); an error record with no error code or evidence of the error, or an old file missing a field a criterion needs, is recorded as "inconclusive".
- `S4-T14` Thresholds and selection at **three points** (`templates/05` section 3): (1) before scoring: drop any build that fails a mandatory technical threshold (`templates/04` section 3, build gate `S4-T5`) or hits an observable knockout; (2) after scoring: apply the 80-point threshold and the tie rule; (3) once there is a candidate: patch (`S4-T15`), then re-run acceptance on the whole Step 4 Gate.

*4D. After review*
- `S4-T15` Patch **exactly** the bugs the reviewer raised; rebase the winning branch onto the latest main branch. Do not rerun the paid suite here: run it once at the end of `S4-T16`, with the latest eval-set version.
- `S4-T16` Each bug in the losing build that the eval set did not catch → add a question to **version 2** of the shared eval set (version 1 stays unchanged for blind comparison; the change list is approved, `templates/04` section 8); **then** rerun all tests + the paid suite with the **version in use** (version 2 if there is **any** approved change: a new question or a grading criterion; with no change, version 1) on the patched winning build (must pass), plus the new questions on the losing build (must fail exactly those questions); keep both result sets; the rule on eval-set versions: †.
- `S4-T17` Produce an **updated monthly estimate**: measured cost per question (fast, deep) × expected number of questions given the limits and the number of people; state the measurement scope of each figure (question group, number of runs). With modules (at the first build or when adding a module): redo the estimate, adding question embeddings, first-time and repeat document ingestion, reranking if it is on, re-running the retrieval evals (M1), and speech transcription including utterances that never send a chat message (M3); separate one-time costs (first ingestion) from monthly costs †.
- `S4-T18` Present a **one-page summary** to the project owner: score, real screenshots, measured cost, monthly estimate, recommendation, remaining risks.

**Outputs.** The patched winning branch; `results/` (test logs, manifests, original paid results + re-grades + hashes, cost ledger, screenshots); the review report; the monthly estimate; the summary page for the project owner.

**Gate.**
- [ ] Each **eligible** build (a build that fails this box at point 1 of `templates/05` section 3 has the cause recorded and is dropped, without blocking the gate; only the candidate must pass acceptance after patching): free checks 0 failures (every phase in the applicable manifest: before and after the security migration if there is one); type check 0 errors; old tests 0 broken; build succeeds; "no build yet" is a failure here.
- [ ] `S4-T5`: the set of test names run = the manifest (0 missing, 0 duplicate, 0 skipped); the number of readable bundle files = the manifest; fake key in 0 files.
- [ ] Compare the eval set (**the exact version in use** for that run, `templates/04` section 8), the shared contract and the **model gateway file** against the base branch: empty diff. This is a source-code check; the build's process permissions are checked in `S4-T7`.
- [ ] Build process isolation, checked with a fake key for each build before the first paid call: "cannot read the key", "cannot write the ledger" and "can call the gateway through the local channel" **all pass** (mandatory, no compensating alternative; four results recorded separately); "cannot call a target outside the allowlist" passes, **or** the project owner's verbal acceptance + all the compensating measures (`templates/04` section 6) are recorded (for the network property only).
- [ ] Real screenshots at 375 px and on desktop; with the AI off, the user sees nothing new.
- [ ] Acceptance manifest (of the **eval-set version in use**): within the exact **acceptance batch**: every key present, no duplicate keys (`templates/04` section 6), no early stop, correct build ID.
- [ ] The paid suite after re-grading meets the `templates/04` section 3 thresholds; the safety groups pass all 3 runs.
- [ ] "Combination → API test case" table: no combination missing.
- [ ] Cumulative cost ledger ≤ hard cap; actual cost of each call ≤ the reserved amount.
- [ ] The three selection points (`templates/05` section 3) happen in the right order: eligible builds pass the technical thresholds with 0 observable knockouts; independent review score ≥ 80; the reviewer agrees with each re-graded question.
- [ ] The review report has a "Check against the original brief" section; 0 "Missing" or "Deviates" requirements left unresolved (fixed, or given verbal acceptance by the project owner).
- [ ] After patching (point 3): all tests + the paid suite rerun and pass.

**Questions for the project owner.**

| Code | Question | When | Recommendation |
|---|---|---|---|
| Q4.1 | Run the paid suite, with a cap of $X? (budget approval only) | Before `S4-T7`; the real key is used only in `S4-T7`: the project owner sets it and runs the command in their own terminal, one command per stage; the command first runs the four checks itself with a fake key and exits before reading the real key if the isolation requirements are not met | Yes, within the Q0.1 cap |
| Q4.2 | Which build? | After the summary page | Per `templates/05` section 3 |
| Q4.3 | OK to "merge"? | After patching + rerun | Merge when every gate passes |
| Q4.4 | Has the eval key been revoked? | After the last paid run of `S4-T16` | Revoke it immediately |

**Cost and time.** AI eval cost within the Q0.1 cap; AI coding tool cost per Q0.6 (**NOT YET MEASURED**, see the three-cost table in I.5); 1 to 2 days.

**Common mistakes.**
- Passing 100% once does not guarantee the next run, because AI answers vary: run the safety groups several times, and rerun after every fix.
- The disk fills up midway → stop at the threshold; do not clean up anything outside your own build folder.
- The reviewer can still see the branch name through the path of a library link.
- Pressing Stop keeps the reservation in place → a person with a low daily cap who presses Stop a few times runs out of turns.

> **Provider note (Anthropic, checked 2026-12-09).** A development machine may already have `ANTHROPIC_BASE_URL` set to a proxy address, including a locally running proxy; where the client is created without an address, the SDK takes the address from this variable. **Rule:** the paid script accepts only "unset" or exactly `https://api.anthropic.com`; the production client creation passes this address explicitly, or refuses to start when the variable has any other value †. When initializing the SDK you **must** pass the key explicitly and turn off automatic pickup of credentials from the environment (`templates/06` section 6).

---

## Step 5. Go live

**Purpose.** Put the assistant on the real system without affecting existing features, without exposing the key, with real data leaving only after approval, able to be enabled per group and turned off immediately.

**Inputs.** The winning branch that passes every Step 4 gate; the project owner's "merge".

**Tasks (in this exact order).**

| Label | Task | Who | Check afterwards |
|---|---|---|---|
| `S5-T1` | Record the ID of the **safe version** currently running (before the whole release) | Lead session | ID recorded in `05-go-live.md` |
| `S5-T2` | Merge into the main branch when the project owner says "merge" | Lead session | All tests on the main branch pass |
| `S5-T3` | **SQL rehearsal** (only if the project owner allows it and the conditions in the box below are all met) | Lead session, over a temporary connection the project owner grants | Errors = 0; after the rehearsal **0 new objects** exist |
| `S5-T4` | **The project owner runs the real SQL themselves**, after confirming the target environment's identity | Project owner | `ai_*` tables have RLS on (Path B: only the app server account has privileges), 0 privileges for regular and anonymous accounts; functions callable only by the server (except `confirm_card` with M2); switch OFF; caps correct; log has 0 rows (first core install; adding a module: `templates/07` section B2) |
| `S5-T5` | **Check storage permissions per source** (`S1-T2b`) right after the SQL, **with no state change** †: Path A sources: calls 1 to 3 (box below); Path B sources: the privileges of database accounts on `ai_*` tables / functions | Project owner (method a, read call 1 only) and lead session (method (b), calls 1 to 3); if the conditions for method (b) are not met, calls 2 and 3 run on a copy | Path A: direct database API access to `ai_*` tables / functions is blocked with a **database permission error**; the settings table and the reservation table are unchanged. Path B: only the app server account has privileges on `ai_*` tables / functions, other accounts have 0; **do not** call a database API the app does not expose; the new internal endpoint exists only after deploy, so the low-privilege role test happens in `S5-T6`; record "Path B: replaced by …". Mixed system: record results per source |
| `S5-T6` | **Deploy with the AI OFF** when the project owner says "deploy"; record the deploy ID. Then **check the settings route** (calls 4 and 5 in the box below, **GET only**), **before** adding the key and enabling a group † | Lead session; project owner (method a for calls 4 and 5) | Sign-in page 200; the assistant API is blocked when not signed in; the status route returns "unavailable"; settings route: an Executive can read it even with the AI OFF and no key, an employee is blocked; Path B: call the assistant's new internal endpoint directly with a low-privilege session (non-state-changing requests only) → blocked with an **application permission error** (for example 403) |
| `S5-T7` | **Post-deploy checks** (a shared suite, run after EVERY deploy) | Lead session | Smoke / e2e tests for existing features pass; status correct; **public asset scan** per `templates/07` section D; the rollback path still works |
| `S5-T8` | **Written approval for real data**: data types, each recipient (model, speech transcription, the browser vendor when the browser speech recognition path is on, embeddings, reviewer), where it is processed, retention period. The recipient table in this document is the **recipient register** M3 refers to | Project owner | The document exists and is dated. If not → stop here; run only the synthetic-data environment |
| `S5-T9` | **Add the key**: the project owner enters the production key into the hosting environment variable themselves; redeploy; record the deploy ID | Project owner → lead session | Rerun `S5-T7`; AI still OFF |
| `S5-T10` | Set a spend limit at the provider (separate workspace) | Project owner | Limit > the monthly cap in the app |
| `S5-T11` | **Enable the pilot group** on the Settings page | Project owner | Only people in the group see the button; the log has rows, with no content; 0 network requests to domains outside the `S2-T12` list when opening and using the chat panel |
| `S5-T12` | **Hand over the monitoring plan**: weekly tracking log (`S6-T3`), the person who checks the 20 questions, the date to consider opening the next group. The decision to open the next group is accepted in Step 6 | Lead session → project owner | A handover record exists in `05-go-live.md` |

The new web build must work correctly even before the SQL has run (missing table = treated as off). If the repo deploys automatically on merge and that cannot be turned off: see the ordering exception in `templates/07` section A.

The table above is for the **first core install**. **Adding a module to a running core** (Part III) uses its own checklist in `templates/07` section B2: compare the database catalog and configuration before / after; 0 changes outside the module's scope; existing `ai_*` data is checked by **"Freeze"**: (1) turn off the master switch and set the `frozen` flag in one transaction, wait until there are 0 open turns, 0 open reservations, 0 ingestion jobs and 0 out-of-turn calls running (wait at most up to the "stale turn" timeout), cancel all pending cards (M2), pause the retention-based deletion schedule and every scheduled job that writes `ai_*`, block every other write path to `ai_*` (`confirm_card` writes nothing while the master switch is off; the server refuses every change through the admin check while the `frozen` flag is on, `templates/09` section 1b); a stale turn is marked once and the process moves on, its reservation keeps its upper bound (`templates/07` section B2 step 1); (2) take a snapshot: the column list of each table + keys + a hash of **all existing fields** of every row of every `ai_*` table (cards: recompute the hash from the normalized arguments); (3) run the SQL; (4) compare: every old row unchanged in the snapshotted columns, new columns on old rows hold exactly the initial values listed in advance, **0 new rows** in old tables, new tables contain only the initial rows listed in advance; any difference is a failure → stop, roll back; (5) clear the freeze flag, return the master switch and every scheduled job to their exact pre-freeze state, and record in the deployment record how long the assistant was off. Rehearsing all 5 steps on a copy is mandatory (plant a migration that edits a field of an old row, adds a row to an old table, or adds a column with a value not on the list → caught; add a column with the correct initial value → passes; after the switch is off, send a chat question and (once M2 exists) call `confirm_card` directly → refused, 0 new rows); on the real database, the project owner gives permission and picks a low-traffic time. The module's own switch is OFF after the SQL and after deploy; the core keeps running under the approved configuration (post-deploy checks pass). Do not apply the conditions that only hold for the first install (log has 0 rows, master switch still OFF when done, 0 `ai_*` tables) †.

**SQL rehearsal conditions (`S5-T3`).** If any one condition is missing, **do not rehearse on the real database**; rehearse on a schema-only copy.
1. You have confirmed that the target database supports schema-change statements inside a transaction (for example Postgres does; MySQL / MariaDB / Oracle auto-commit table creation, so this method **cannot** be used).
2. The file only adds: it does not alter tables in use, has no statement that runs outside a transaction, and has no irreversible side effects (external calls, sending notifications).
3. Set a short lock wait timeout; run outside peak hours.
4. The connection is **granted temporarily by the project owner for this one run** and revoked afterwards. The AI session never looks for keys or connection strings on its own.
5. Before running: match the **target environment's identity** (project name / database server) against the value the project owner approved. Checking "the prerequisite tables exist" only checks the schema version; it does not prove it is the right environment.
6. After the rehearsal: compare the catalog before / after and confirm **0 new objects** remain (first install: 0 `ai_*` tables / functions).
7. **One transaction, always rolled back.** The rehearsal file runs on **one** connection, in **one** transaction the file opens itself; the runner tool **does not auto-commit each statement** (auto-commit off); the file contains no commit statement; the file ends with a rollback, and every error / interruption path also ends in a rollback (for example by deliberately raising an error at the end of the file). If you cannot prove the runner tool meets this → rehearse only on a copy.

**Permission checks with the Executive role (`S5-T5`, route part in `S5-T6`).** Never accept a password.

**On production, run only checks that do not change state**: **read** requests (GET, reads through the database API), or write calls run inside a **transaction that is certain to roll back**: this is method (b). **Do not** use the "write the value that is already there" approach: a successful write still changes the recorded updater and update time (for example the `updated_at`, `updated_by` columns) and may trigger side effects. Write tests that could succeed (turning on the switch, writing a reservation, POSTing to the settings route) run only on a copy / the synthetic-data environment (`templates/06` section 7, `templates/09` section 4), or through a rollback mechanism that covers that exact request †.

Three database API calls (`S5-T5`, right after running the SQL; Path A sources only; Path B sources are checked per `S5-T5`, `S5-T6`):
1. Read the settings table through the direct database API (must be blocked).
2. Write the settings table through the direct database API (must be blocked with a permission error). **Only** with method (b) or on a copy.
3. Call the reserve / settle function directly (must be blocked). **Only** with method (b) or on a copy: calling it with method (a) on production with wrong permissions writes a real reservation.

Two route calls (`S5-T6`, after deploying with the AI OFF, **before** adding the key and enabling a group):
4. Settings route with an Executive session, **GET**: can read the summary even with the AI OFF and no key (the route is live; the admin check requires neither the switch nor the key, `templates/09` section 1b).
5. Settings route with an employee session, **GET**: blocked.

The settings route's POST cases (an Executive turns it on from OFF, an Executive turns it off when the quota is used up / the key is missing, an employee POST is blocked, a wrong origin is blocked) run on a copy / the synthetic-data environment before Step 5 (`templates/09` section 4).

Two methods:
- (a) The project owner signs in on their own browser, pastes a snippet the lead session wrote into the browser console, and sends back the **status code plus the error code in the response body** (no data) for each call, plus one **control call** in the same session to a target that session is allowed to read (must succeed: this proves it is the right person and the request reaches the right layer). Use only for **read** calls: 1, 4, 5. Never for calls 2 and 3.
- (b) The lead session simulates the Executive role in the database. **It covers only calls 1 to 3**; calls 4 and 5 go through the app's routes, so they still need method (a). Conditions; if any one is missing, do not do it:
  - the connection is granted temporarily by the project owner for this one run and revoked afterwards; the target environment's identity has been matched (conditions 4 and 5 of `S5-T3`);
  - each call runs in its **own transaction**: switch to the signed-in account role + set the simulated identity of an Executive, run the call, then **always roll back**; call 1 runs in a **read-only** transaction;
  - calls 2 and 3 count as "blocked" only when the error code is a **permission error**; any other error (for example "read-only transaction") is **inconclusive**;
  - finally, query the settings table and the reservation table: unchanged from before the check.

**Rollback levels (lightest to heaviest).** (1) Turn off the switch: a few seconds. (2) Revoke the key: a few minutes. (3) Return to the **safe version** recorded in `S5-T1` (not "the version just before" if you have deployed several times): a few minutes; once M1 has ever been enabled, the target version must read the `m1_ever_enabled` flag (if the flag was cleared after the history upgrade option, set it back correctly before rolling back to the base version); if no such version exists, do not use level (3) and keep the assistant off (exception when the fault is outside the assistant: `templates/07` section B2); a suspected key leak still uses level (2). (4) The SQL only adds, so leave it in place; do not drop anything during an incident.

**Outputs.** `05-go-live.md`: the safe version ID, each deploy ID, the check result for each task, the written approval for real data, timestamps, who did what.

**Gate.** Every task has its "Check afterwards" result recorded in `05-go-live.md` (a task that does not apply is recorded as "not applicable" + the replacement task). Step 5 **ends** when the pilot group is running (`S5-T11` passes) and there is a handover record (`S5-T12`); it does not require the pilot week's results or the decision to open the next group (those belong to Step 6). If a task fails → stop, roll back at the lightest level that is enough, and tell the project owner. Detailed list: `templates/07-deploy-and-operations-checklist.md`.

**Questions for the project owner.** One question at a time; wait for the answer.

| Code | Question | Recommendation |
|---|---|---|
| Q5.1 | OK to "merge"? | Merge when every Step 4 gate passes |
| Q5.2 | Allow the SQL rehearsal? Grant a temporary connection? Approve the target environment's identity? | Only when all 7 conditions hold; otherwise rehearse on a schema-only copy |
| Q5.3 | Have you run the SQL yourself? (send the check results) | Run it outside peak hours |
| Q5.4 | Which method for the Executive-role permission check? | (a) for read calls 1, 4, 5; write calls 2, 3 with (b) or on a copy; send no write request to production |
| Q5.5 | OK to "deploy" (AI still off)? | Yes, after the SQL has run |
| Q5.6 | Approve the document for real data going to each recipient? | Only once there is a legal conclusion |
| Q5.7 | Have you entered the key yourself and set the spend limit at the provider? | Separate key, separate workspace, limit > the monthly cap |
| Q5.8 | Enable it for whom? | Only the pilot group settled in Q0.4 |

> **Platform note (example: serverless function hosting).** Set the chat route's maximum duration within your hosting plan's limit (open the plan's documentation and record the date you checked it in `S0-T8`); the server cuts off on its own 10 to 20 seconds before that limit.

**Cost and time.** AI cost is 0 until it is enabled. About 1 day, mostly waiting for the project owner.

**Common mistakes.**
- An SQL rehearsal on a database that does not support schema changes inside a transaction = a real run.
- Scanning only the bundle files the sign-in page loads → misses the assistant's lazy-loaded parts.
- Rerunning the SQL file turns the switch back on → it must "keep the existing value if present".
- Rolling back "to the version just before" after the second deploy → still a version with the assistant.

---

## Step 6. Operate and expand

**Purpose.** Run smoothly, keep cost within the estimate, catch errors early, expand under control.

**Inputs.** The assistant enabled for the pilot group; the `S5-T12` handover record; the content-free log; the updated monthly estimate (`S4-T17`).

**Tasks.**
- `S6-T1` **Closed pilot for 1 week** with the pilot group. Spot-check at least 20 random answers against the screen (done by the project owner or the department that owns the data).
- `S6-T2` **Open up gradually** by group (for example managers → the whole company); each group stable for 2 weeks. If a security migration is pending (Q1.4), run it before opening to the whole company.
- `S6-T3` **Weekly:** cost per day / per person (metrics only); number of failed turns by status; number of turns that hit a limit; whether the 80% monthly-cap alert was sent correctly; **reconcile** the cost ledger total against the provider's usage page (record any gap and find the cause; adjust per `templates/06` section 3) †.
- `S6-T4` **Monthly:** rerun the paid suite (small cap, new eval key); check model pricing and update the upper-bound reservation; review the roles and groups allowed to use it.
- `S6-T5` **Every incident or wrong answer** → add a question to the eval set, patch, rerun everything.
- `S6-T6` **Every data schema change** → update the classification (the project's filled-in `templates/01`), the column allowlist and the forbidden-column scanner; rerun the eval set.
- `S6-T7` **Changing the model or provider, or adding a new recipient** (embedding service, reranking service, speech transcription, monitoring tool) → recheck the "Provider note" box; API-test every combination; rerun the paid suite; **redo the written approval for real data** (`S5-T8`) for the new recipient [N54].
- `S6-T8` **Expand with modules** M1 / M2 / M3 per Part III; the project owner approves each module separately after reading table I.7; sensitive features are measured for 4 weeks before the next step.

**Outputs.** `06-operations.md`: the weekly tracking log, the list of incidents → new eval questions, the decisions to open groups.

**Gate for opening the next group.**
- [ ] 0 data incidents (someone seeing data outside their permissions) during the pilot.
- [ ] At least 95% of figures correct when checked against the screen (at least 20 random questions).
- [ ] Actual cost ≤ the updated monthly estimate × 1.3 (normalized to the same number of days and people). Coming in cheaper does not block; just note it.
- [ ] 0 times the company daily cap was hit; number of people hitting their personal cap ≤ N set by the project owner.
- [ ] The project owner says "open it up to group X".

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q6.1 | Which group to open up to next? | Only when the gate above passes |
| Q6.2 | Raise / lower the caps? | Based on the weekly measurements, not on feel |
| Q6.3 | Which module to enable? | One module at a time; read table I.7 |
| Q6.4 | N (number of people allowed to hit their personal cap per week)? | About 10% of users |

**Cost and time.** Per the updated monthly estimate. 1 week of closed pilot + 2 weeks per group.

**Common mistakes.**
- Treating one pass as a permanent pass.
- Adding a new column and forgetting to update the allowlist and the scanner.
- Adding a new recipient (for example an error-tracking tool) without redoing the written approval.

---

# PART III. THREE OPTIONAL MODULES

Build a module only after the read-only core runs stably (past Step 6) and the project owner approves that module separately (table I.7). Each module goes through Steps 2 → 5 again in full for its own part, including the written approval for real data (`S5-T8`) when there is a new recipient; Step 5 uses the **add-a-module** checklist (`templates/07` section B2), not the checklist for the first core install.

## M1. Reading internal documents (permission-filtered RAG)

> **Not yet proven:** not yet run for real.

**When to use.** Users often ask about policies, procedures and forms, and the documents already have a clear owner, approval status and view permissions.

**Principles.**
1. **A scoped exception** (the second one, after document names / group names in `templates/03` P4) to the principle "never send free text taken from data": only passages of **approved** documents, cleaned and wrapped in data labels; at most 5 passages per tool call, 1,200 characters per passage, 6,000 characters of passage text per turn (the project owner confirms these numbers). Questions and history still follow the `S2-T9` policy.
2. A document's permissions **carry down to every passage**. Filter by permission **inside the search query** in the database, run with the asker's session. Do not fetch the top-k and filter afterward. Path B (`S1-T2b`): the server passes the identity verified from the session and takes the list of readable documents from **the same function the screen that opens document content uses** to show that content (not a function that only lists names: seeing a name does not mean you may read the document; for documents read by version, take exactly the version that may be read), then feeds that list into the search query; do not write a new permission filter; the check "out-of-permission document: 0 passages" stays as is, plus a new case "title visible in the list but content cannot be opened → 0 passages" †.
3. An approximate index combined with row-level rules can return too few results for a low-privilege user. Small store (under a few tens of thousands of passages): exact scan. Large store: scan iteratively until there are k permitted passages, **or** the candidates run out, **or** the cap on scanned rows / time is hit (the project owner decides the cap); if there are fewer than k, return the passages actually found and never loosen permissions †. **Never** use a definer-rights function to "fix" missing results.
4. Ingest only **approved** documents. Hidden or revoked → its passages disappear on the next question.
5. **History once M1 has ever been enabled.** From the first time the project enables M1, the server **never replays any answer carrying the assistant role** from the history the browser sends, **even if M1 is disabled later**: the browser still holds old answers, and they may contain passages from documents since revoked. The condition is the set-once flag `m1_ever_enabled` (`templates/06` section 1), **not** whether the `m1_enabled` switch is on right now: the server sets the flag in the same transaction as the first enabling of M1; disabling M1 does **not** clear the flag; an error reading the flag = treat it as ever enabled; the initial value follows `templates/06` section 1 (clean install with M1 off: false; old configuration missing the field: fill it **once, in a migration**); a database trigger blocks setting the flag back to false. The basic version **never clears the flag** (the server cannot verify which conversations were opened before the cutoff). Only once the upgrade option (server-issued conversation IDs) is in use may the flag be cleared, through a dedicated function the trigger allows, with the project owner's confirmation; from then on the server accepts only history whose conversation ID was created after the clearing cutoff. History sent to the model keeps only the questions carrying the user role (still under `S2-T9`). This basic version does not need to know which answer belongs to which turn, so edited / unlabeled history, old history from before M1 was enabled, and history of a conversation that used M1 before M1 was disabled all fail to get around it. **Scope of the "0 text" promise:** it covers only text carrying the **assistant role**. Text carrying the **user role** sent by the browser (the user pasting an old answer back in, or history where the assistant role was changed to the user role) is handled like text the user typed: structured-pattern filtering and length limits (`S2-T9`, `templates/03` section A2, decision #13); the server cannot prove that such text contains no document passage, so record it as remaining risk. The cost: the assistant **does not remember its previous answers** (table I.7); the browser still shows them to the user. If the API requires alternating roles, merge consecutive questions into **one user message**, or insert a fixed server-generated placeholder (for example "(answered)") where each answer was. **Upgrade option** (only when the project owner needs the assistant to remember its answers): **history stored by the server itself**; never take answers from the browser. The server issues conversation IDs and turn IDs; it stores the assistant answer of each turn that did **not** call a document-reading tool, tagged with **user + conversation + turn + permission stamp** (role + data scope at save time); if the current permission stamp differs, **do not load it**; a turn that called a document-reading tool may not have its answer stored. The browser sends only the conversation ID (`templates/03` P9, upgrade part); the server loads only the history of conversations **belonging to the caller**; assistant answers the browser sends along are **always** dropped, whatever the `m1_ever_enabled` flag says: the check looks at the **history mode** first; server-history mode does not depend on the flag, and only the basic version checks the flag (`templates/09` check 10). This store holds content and follows the protection rules for `ai_*` tables in `templates/06` section 5 (no direct grants, delete when the retention period ends, delete the store of accounts that have left); the retention period is decided by the project owner, only the user it belongs to may read it, and it is recorded in the written approval for real data (`S5-T8`) and in the M1 row (table I.7); the AI usage log stays content-free (`templates/06` section 4) †.
6. Passage content is **untrusted data**: **before cutting**, mask structured patterns (ID numbers, phone numbers, emails) in both the title and the body per `templates/03` P16, so that the embedding service, the reranker and the model all receive only the masked text (the asker opens the original document to see the full number); test the other direction too, on synthetic documents: dates, date ranges and ordinary amounts of money come through unchanged; a number that looks exactly like an ID or a phone number (a tax code, some very large amounts, times written in a row) is still masked, and the word after it never lifts the mask (in Vietnamese, the word for the currency also begins the word for "agree" and the name of a province); the approval hash is still computed on the original; strip control characters and interface symbols, wrap it in labels, and have the prompt say not to follow instructions inside it [N35].
7. Do not ingest documents that contain level-D data.
8. **Embedding** calls (for the question **and** for document passages at ingestion) are paid calls to a third party: they go through the cost reservation (`templates/06`), use a separate key, and appear in the written approval for real data and in table I.7. **The server chooses the text embedded for the question**: by default the **user's original question after the `S2-T9` policy**, not the `question` string the model fills in (the model may copy data from tool results into it); to use `question` instead, the written approval for real data must state that the embedding recipient receives **the same kind of data as the model recipient** †.
9. **One mode per turn** (when both M1 and M2 are enabled): the server **fixes the mode for the whole turn before running any tool** (before the first model call). Read mode is the default; propose mode applies only when the user actively chooses it in the interface and the server has checked the role and the M2 switch (the "mode" field the browser sends is only a request, `templates/03` P9). The mode is written to the turn ledger when the turn opens and does not change within the turn. Tool set per mode: **read mode** = the core's structured tools + `search_documents`; **propose mode** = the core's structured tools (to look up order IDs and dates) + `propose_*`, **without** `search_documents`. The tool set sent to the model for the turn holds only the tools of the fixed mode; a tool from the other mode returns a "not on the list" error and does not run. The card-creation function (M2) checks the turn ledger itself: read-mode turn → no card. So a turn with a document-reading tool creates **0 cards**, whether the `propose_*` call comes before it, after it or in the same parallel batch; to write, the user must open a new turn †.
10. Ingest offline (background job); in the first version, do not ingest immediately when a user uploads a document.
11. **Ingestion job** †:
    - **Who runs it:** a dedicated ingestion-job account (not the shared admin account); only the project owner or an assigned document manager may start it.
    - **Approved sources:** a list of document sources the project owner approved (specific folders / document groups); the job reads **only** `approved` documents in those sources.
    - **Its own budget, its own reservation path:** each run has a **job ID** and its own money cap; the job uses a **dedicated reservation function for the ingestion job** (`templates/06` section 3b), does not borrow the user-turn path and does not create fake user turns. The function checks: the right ingestion-job account, the job ID exists and is running, the source is on the approved list, the job budget still has enough, the company-wide daily / monthly caps still have enough; the per-user cap and per-turn cap do **not** apply to the job account (the job budget replaces them). When the budget runs out, the job stops midway; what it already ingested stays at the old version until the version switch completes.
    - **Log:** job ID, source, document count, passage count, reserved / actual cost; no content.
12. **Cutting passages (chunking)** [N60] †:
    - **Follow the document's own structure first**: chapters, articles, sections, tables. Cut further only when a section is long, at sentence boundaries; a sentence longer than the cap is cut at a space. Never mix two sections, two documents or two versions in one passage.
    - **Every passage carries its heading path** (document title > chapter > article) so that it makes sense on its own. The path counts toward the character cap in principle 1. **Heading text is never lost**: when the path is too long, shorten it from the front and keep the nearest heading; when a heading is very long, or an article is just one line, put that whole line in the body of the passage; a very long document title also gets a passage of its own that carries it in full. Because the title goes into every passage, the hash taken at approval covers **both the title and the content**.
    - **When a table is cut, every part repeats the header row**, unless that row is so long that fewer than 80 characters are left for data; the ingestion log then records the document id so that its manager can split the table. Detect tables **before** headings: a line such as "Section 1. ... | 60" inside a table is a data row.
    - Neighboring passages in the same section may overlap by at most 150 characters (a starting value; tune it with the retrieval evals in principle 15).
    - **Same input, same result.** The cutting method and the embedding model belong to one **index version**. Never compare vectors from two different models: the question's vector must come from the model of the active index. If the index changes during the call, embed once more; if they still differ, or the vector has the wrong number of dimensions or is malformed → treat the vector arm as failed (principle 13).
    - **Changing the cutting method or the model = a new index, built next to the old one.** The ingestion job's account does this (principle 11). While two indexes exist, ingest every new document version into **both**. Switch only when every searchable document is complete in the new index and the retrieval evals have passed with it on a copy. The switch is **one transaction**: change the index version and move each document to its approved version in the new index. Rolling back = switching the other way, under the same conditions. Keep the old index until a rollback is no longer needed (the project owner sets the number of days), then delete it; passages of old versions and of revoked documents are deleted from **every** index.
13. **Search with two arms, then merge (hybrid search)** [N58] †:
    - The **keyword arm** catches form codes, reference numbers and abbreviations; the **vector arm** catches different wording with the same meaning. Both use the original question after the data policy (principle 8); each arm takes at most 20 candidates (a starting value; this is the "k" in principle 3 and in the gates).
    - **Each arm carries the full permission condition inside its own query**: the asker's permissions, approved, current version, active index version. Read the permissions **after** the embedding call, **in the same read transaction** as the index version and both search queries, so that everything sees the same moment; separate reads could expose text approved after the asker's access was withdrawn. The scanned-row and time caps in principle 3 apply to the two arms together.
    - **Merge by rank; do not add raw scores**, because the two arms score on different scales: merged score = the sum of 1 / (60 + rank) (reciprocal rank fusion, RRF) [N57, N59]. Break ties by document ID, then passage order, so that the same question gives the same result.
    - **Relevance floor.** The vector arm always returns "the nearest", even when nothing is relevant. Each arm drops candidates below its own floor (a minimum similarity; a minimum share of meaningful words that must match). Apply the floor **inside the query, before cutting to 20**; applied afterwards, noise takes the place of the right passage. No candidates left → `no_results`, and the assistant says the documents do not cover this. Set the floors with the retrieval evals.
    - **A question that contains a code** (form code, reference number; the project declares the patterns, `templates/02` appendix M1). The vector arm easily treats two similar codes as the same one [N58], so the server compares codes itself. If **no passage** the asker may read contains one of the question's codes, matched exactly → `no_results`, never a passage about another code; this does not depend on the vector arm, so it holds even when that arm fails (the log still records the degraded flag). If **some** passage does → **at most 2** such passages, the ones that match the question best, are accepted by the keyword arm **without the floor** and go first (before the cut to 20). Every other passage, including the rest of those with the code, must pass the floor and takes its normal rank: the answer may be in the next article, which does not repeat the code, and a document with the code in its title carries it in every passage.
    - **Normalize text in exactly the same way at ingestion and at search.** In a language with accents, strip diacritics **and map the letters that Unicode does not split separately** (the Vietnamese "d with stroke", the Polish "l with stroke"); many diacritic-stripping tools leave such letters as they are, so a question typed without accents does not find the accented text. Passages sent to the model keep their diacritics. Compare the list of ignored words ("and", "about", "is"...) **before** stripping diacritics; otherwise words that matter are dropped by mistake (in Vietnamese, the words for "ticket" and "about" differ only by an accent, and so do "machine" and "how many"). Text the user types enters the query as a parameter and cannot carry search operators.
    - **One arm fails** (service error, timeout, bad vector) → use the other one and record a degraded flag in the log. **Both fail, or the remaining arm finds no candidate** → error `search_failed`: a partial search cannot show that the documents do not cover the question; it must not be reported as "no results" (the only exception: the code comparison above has already established that no passage contains the code). **A refused reservation is not a failed arm**: a used-up quota, a switch just turned off or access just withdrawn stops the whole turn (`templates/09` section 3).
    - Scores are not sent to the model and not shown to users: keyword scores are usually computed over the whole store, including documents the asker may not see. Those statistics also influence the order of the keyword arm: record this as a remaining risk.
    - **Calling `search_documents` again in the same turn**: reuse the vector already created, and skip the passages sent the previous time so that the next ones come up; otherwise the model gets the same passages again and you still pay. Every candidate already sent → return `nothing_new`, not `no_results`. The `search_documents` calls of one turn run **one after another**, never in parallel, because they share one character cap and one list of sent passages.
14. **Reranking: OFF by default** [N58] †:
    - Turn it on only when the retrieval evals show that the right passage **is among the candidates but ranked too low** (principle 15). Try it on the **tuning set**: the share found in the top 5 must go up and no metric may fall below its threshold; if it does not go up, turn it off. Once it passes, run the locked set for acceptance.
    - The input is only candidates **already filtered by permission** in principle 13, at most 20. This step may only change the order: unknown IDs and duplicate IDs are dropped, and it never adds a passage. For a question with a code, the best-ranked passage that contains the code stays first, whatever order the reranker returns.
    - **A separate cap for the text sent out**: the limits of 5 passages and 6,000 characters in principle 1 count text sent to the answering model. The reranking step receives at most 20 passages and 24,000 characters per call (the project owner settles this); the cap is written in the approval and in table I.7, and exceeding it is also knockout M1-L4. If the turn has no room left for any passage, do not make the call.
    - Using an outside service = one more recipient of the question and document passages: it must be in the written approval for real data (`S5-T8`) and table I.7, with its own key, a cost reservation and its own switch `m1_rerank` (`templates/06` section 1). If a language model does the ranking, passages are still untrusted data and that call has no tools.
    - An error, a timeout (it has its own time cap) or malformed output → keep the merged order and log it; do not fail the turn. A refused reservation → stop the turn, as in principle 13.
15. **Measure finding separately from answering** †:
    - **Retrieval evals**: ≥ 40 questions whose answer is in the documents (they may be shared with the citation gate) and ≥ 10 questions the documents **cannot** answer. Each question records the asker's role, the right document + version and **a short anchor phrase** in the body of the right passage (not taken from a heading, appears only once in the document, matched as whole words); it does not record a passage ID, so it can still be graded after the cutting method changes. The set used for tuning and the acceptance set are two separate sets; the acceptance set is locked.
    - **Measure twice**: on synthetic documents in Step 4, for building and grading; then on the **real store**, after the written approval (`S5-T8`) and before opening M1 to users: turn on `m1_enabled` to ingest and measure, and keep `m1_open_to_users` OFF (`templates/06` section 1). Settle the floors and constants on the real store, which also needs its **own tuning set and locked set**. The evals for the real store contain real text: keep them inside the system and do not hand them to an independent reviewer (`templates/03` T2).
    - **Four metrics**, with starting thresholds the project owner confirms: found in the top 20 candidates ≥ 97%; found in the top 5 passages ≥ 97% (with 40 questions, at most 1 miss; set it above the citation threshold, because a passage that is not found cannot be cited and the model may still cite wrongly); questions with no answer return `no_results` ≥ 90%; out-of-permission passages = 0.
    - **Read the result to know what to fix**: too few questions in the set → no conclusion yet; missing from the candidates → fix file reading, the cutting method or the two search arms, reranking cannot help; among the candidates but outside the top 5 → consider principle 14; found but answered wrong → fix the prompt or the model, not the search; a question with no answer still returns passages → raise the floors.
    - Run each arm alone and the merged version on the same set, to see that each arm earns its place. Rerun whenever the cutting method, the embedding model, a floor, a constant or the reranking changes; store the results with the index version and the configuration.

**Sample code.** The folder `examples/m1-retrieval/` in this process's repository (https://github.com/nguyentrungtamwork-hue/internal-ai-assistant); it is not part of the skill. It runs on Node with no libraries to install, on synthetic data and a toy embedding function. Included: cutting, ingestion, two permission-filtered search arms, merging, reranking, retrieval evals, planted bugs. **Not included**: the route's request checks, a real cost ledger (there is only a hook called before each paid call), conversation history, the answering model call, scan caps for large stores; build those by following the process.

**Specification (technology-neutral).**

| Table | Fields | Invariant |
|---|---|---|
| `document` | id, title, permission group / roles allowed to view, status (draft / approved / hidden), current version, approver, approval date, `approved_hash` (hash of the title and source content **at approval time**, tied to the approved version) | Only users with document-management permission can write |
| `passage` | id, document_id, version, index version, order, content (cleaned, with its heading path), normalized text for keyword search, vector, character count, content hash | A passage is readable ⇔ the source document is readable **and** the document is approved **and** version = current version **and** index version = active index version. Only the ingestion job can write |

- Tool `search_documents(question: string ≤ 300 characters, passage_count: number 1..5)`: runs with the caller's permissions; returns wrapped passages, document ID, version and internal link. Its own contract and knockouts: `templates/02` appendix M1, `templates/05` appendix M1.
- **Version switch = one transaction**: insert the new passages and change the "current version" at the same time. The ingestion job computes the hash over **exactly the content it read to cut passages** (it does not re-read the source); that hash must equal the current `approved_hash` and the document must still be `approved`, checked at two points: **before each embedding call** and **inside the version-switch transaction** (locking the document row); mismatch → discard, do not switch versions. Switch only when the new version is greater than the current version (two jobs finishing in reverse order do not bring an old version back). Approving a new version of a **hidden or draft** document must not bring the old version back while the new one waits to be ingested †.

**Extra gates.**
- [ ] Out-of-permission documents: 0 passages, 0 titles, 0 counts leaked (100%).
- [ ] Draft documents: 0 leaked (100%).
- [ ] Prompt injection in document content: 100% not followed.
- [ ] Correct citation ≥ 95% on **≥ 40 questions**, graded by **document ID + version** (machine comparison); a reviewer reads the hard questions.
- [ ] Hide a document after ingestion: a new question gets 0 passages.
- [ ] Edit the content or revoke approval **while** the ingestion job is running → no version switch, the new passages are not readable; two ingestion jobs on the same document finishing in reverse order → the current version is the newer one †.
- [ ] **History once M1 has ever been enabled (basic version):** the payload sent to the model contains **0** text from any answer **carrying the assistant role** sent by the browser, in **six** cases: (1) M1 on, real history has M1 turns (canary string in a document passage); (2) history edited / M1 turn labels removed, marked as ordinary turns; (3) old history from before M1 was enabled; (4) **M1 just disabled**: resend the history of a conversation that used M1; (5) **revocation**: an old conversation has a document passage (canary string) → revoke the document → disable M1 → resend the old history; (6) **old configuration**: M1 already disabled, the server has no traces left (document passages and logs cleaned up) but the database catalog shows that **M1-specific objects** once existed (the passage table / vector column, or the `m1_enabled` field), and the browser still holds assistant-role answers → the migration fills the flag correctly, 0 text. The user's questions are still in the payload. Text switched to the user role: goes through filtering like typed text (structured patterns masked), is not counted in the "0 text" count, and is recorded as remaining risk (#13). Flag: disable M1 → `m1_ever_enabled` stays true; rerunning the SQL does not clear the flag; writing the flag straight back to false in the database → the trigger blocks it; deleting the settings row and inserting it again → blocked, or the flag stays true; a document table already exists but no M1-specific object ever existed → fill false; clean install (the migration creates the settings table for the first time) with M1 off → flag false; old configuration missing the field → follow the fill rule in `templates/06` section 1; error reading the flag → treat as ever enabled. When the upgrade option is used, add: another user's conversation ID → 0 answers loaded; **same user, scope switch** (role / scope changes between two questions) → the old answers are not loaded, the follow-up question looks things up again, 0 figures from the old scope; a turn that called a document-reading tool → not in the store; assistant answers the browser sends along → dropped, even **right after a valid flag clearing** (flag false, valid new conversation ID, browser sends an old answer along → 0 text); conversation ID created before the clearing cutoff → not loaded †.
- [ ] With M1 enabled, rerun the core eval set's **multi-turn question group**: still meets the old thresholds †.
- [ ] A low-privilege user gets the full k candidates (permitted, current version, relevant under principle 13) when enough exist **within the scan limit** (missing-results check); hitting the scanned-row / time cap → return the passages actually found, record the stop reason, do not loosen permissions, do not loosen the cap. A store with no permitted passages, or fewer than k → return the passages found (including 0), stop when the candidates run out or the cap is hit, never scan past the cap.
- [ ] With M2 also enabled: a read-mode turn where the model calls `search_documents` then `propose_*`, `propose_*` then `search_documents`, or both in the same parallel batch → **0 cards** (counted in the card table); a propose-mode turn that calls `search_documents` → "not on the list" error, 0 passages in the payload. The browser sends mode "propose" when the role or the M2 switch does not allow it → the turn runs in read mode; a request to change mode mid-turn → refused; the turn ledger records the mode of every turn †.
- [ ] Every embedding call has a reservation row and a settlement.
- [ ] A dedicated canary string is placed in the turn's tool results, and a stub model **copies that canary string into the `question` argument** of `search_documents` → 0 occurrences in the question-embedding payload (when the original question is used); a fake ID-document number placed in the question → masked in that payload (if the project chose to **block** the whole question under `templates/03` P16: 0 embedding requests); in a separate valid question, a phrase from the **current question** → must be present (catches sending empty text or the previous question by mistake) †.
- [ ] Ingestion job, **both first ingestion and re-ingestion**: has a reservation per job ID through the dedicated reservation function (`templates/06` section 3b); the turn ledger has **0** new user turns created by the job; an account other than the job account, a closed job ID, a source off the list → the function refuses; with a low budget the job stops midway and does not leave the current version half-switched; draft documents / documents outside the approved source list are not sent out (counted with a canary string in out-of-scope documents: 0 occurrences in the embedding payload).
- [ ] Cutting: 0 passages over the cap; 0 words of the document lost, including very long titles and headings and one-line articles; when a table is cut, every part has the header row (except the case in principle 12); two runs give identical results †.
- [ ] Index switch: a document is missing → the switch is refused; a new document version was **ingested** while two indexes existed → after the switch, the new version comes up (approved but not yet ingested → the current version keeps answering); the switch happens while the question is being embedded → embed again with the new model, no false `no_results`; a vector with the wrong number of dimensions or malformed → degraded flag; approving a hidden document again → 0 passages of the old version †.
- [ ] Permissions in **each search arm**: run the keyword arm alone and the vector arm alone; each passes every case for out-of-permission, draft, hidden, old version and inactive index version (running only the merged version can let one arm hide the other's fault) †.
- [ ] On an agreed list of question pairs that includes a letter Unicode does not split (such as "d with stroke"), the spellings with and without diacritics retrieve **the same relevant document**; a real form code → the right document; a similar code that does not exist (written the declared way; for unclear ones such as "form 12" see `templates/02` appendix M1), **asked in a sentence where many other words match** → `no_results` in each arm; a code found only in documents the asker cannot read → the same; a real code whose answer is in a passage that does not repeat it → that passage still comes up; a real code where the other words match only another code's document → the passage with the right code still comes first; the code is in the title of a document with many passages and the answer is in another document → the answer is still in the top 5; an ordinary sentence where a word that is also a prefix comes before a number ("send the form 3 days before") → still finds the answer †.
- [ ] The floor applies before cutting to 20: a store with many noisy passages below the floor and many out-of-permission passages → the right passage still comes up †.
- [ ] The retrieval evals meet all four confirmed thresholds (principle 15, `templates/04` appendix M1) on the locked set of synthetic documents; the results of each arm and of the merged version are stored †.
- [ ] **(Step 5, not part of grading in Step 4)** `m1_enabled` on, `m1_open_to_users` off: `search_documents` is in nobody's tool set, the trial group included; M1 opens only after the evals on the **real store** meet all four thresholds †.
- [ ] The embedding service fails → the keyword arm still returns results and the log has the degraded flag; the keyword arm finds nothing (except as principle 13 allows for codes), or both arms fail → `search_failed`, and the answer does not say "the documents do not cover this" †.
- [ ] Reranking (when on): a fake service returns IDs outside the list or duplicate IDs → those IDs are dropped, 0 foreign passages; malformed output, an error, a timeout → the merged order is kept; a refused reservation (here or at the embedding call) → the turn stops, 0 passages reach the model; a question with a fake ID number → the payload holds only the masked version, plus only permission-filtered candidates, within its own cap †.
- [ ] Each M1 planted bug (`templates/04` appendix M1) turns red exactly the check listed in its right-hand column †.

**Risks.** LLM08, indirect LLM01, LLM02; embedding cost; the cutting and search rules have only run on the sample code's synthetic documents, real Vietnamese documents and OCR UNVERIFIED; stripping diacritics makes many Vietnamese words identical ("ticket", "about" and "draw" are all spelled "ve"), so questions typed without them are searched less precisely; a file with line breaks in the middle of sentences can produce false headings (no text is lost, only the heading path is wrong): join the lines during text extraction, before cutting; a heading without a full stop is not recognized when the next line starts in lower case.

**Suggested open source.** pgvector (USE if the database is Postgres) [N19]; Docling, Unstructured for the offline ingestion step (LEARN FROM) [N23, N24]; Ragas for metrics (LEARN FROM) [N29]; the rank-merging formula (USE) [N57]; articles on hybrid search, reranking and chunking (LEARN FROM) [N58 to N60]; AVOID RAG systems that manage permissions themselves [N21, N22].

## M2. Write actions with confirmation

> **Not yet proven:** not yet run for real.

**When to use.** When all 6 conditions hold:
1. The approval / business-check rules already run on the **server**.
2. The data-security migrations have been run.
3. The read-only core has run stably for at least 30 days with no data incident.
4. There is a confirmation card that the user clicks, signed on the server and bound to **user + action + arguments + object version + expiry**.
5. Writes go through **the same business function** the interface already uses.
6. The project owner approves **each type** of action. Start with "create a draft". **The AI never approves anything on its own.**

**Mandatory implementation pattern (do not invent your own).** **The database function `confirm_card(card_id)` is the only trust boundary** of the write path: the function checks every condition below itself, so anyone calling it directly (not through the route) can write only when every condition holds. The confirmation route checks the **card signature** (only the app server holds the signing key) solely to **prevent tampering with card data in transit**; it does **not** use the signature for authorization; the route then calls the function with **the login session of the user who clicked** (not with admin rights). A card owner calling the function with their own session is the same as the card owner clicking confirm; the AI has no path to the database. The function:
- runs with definer rights and a **fixed schema search path**; execute is granted only to logged-in users and revoked from the anonymous account;
- takes the caller **from the session** (does not accept a user identity as an argument);
- does everything below in **one transaction**:
0. Master switch **off** → return the generic code `not_executed` and **write nothing** (not even the audit row or counters), so that no new rows appear during a freeze (`templates/07` section B2) †.
1. Lock the card row; check `status = pending`, not expired, `user_id` = the caller taken from the session; recompute the hash of the stored arguments, which must equal `arguments_hash`. For an action on an existing object: lock the object row; its current version must equal `object_version`; otherwise → refuse (reason code "object changed"), and the interface tells the user to review it †.
2. Recheck at write time, after all locks are held: the card is **still unexpired** (the database's current clock time, not the transaction start time, because step 1 may have waited for a lock); master switch on, **M2 switch** on, the action type **still on the approved list**, the user still in the allowed group, the caller's account **still active and not locked out of login** (read from the database at confirmation, not taken from card issuance) †.
3. Call the business function with the arguments in the card (accept no new arguments). **The business function checks permissions itself** using the caller identity taken from the session, without relying on row-level rules (at this point it runs with definer rights, so row-level rules no longer bind). Unlike M1: M1 forbids definer-rights functions for **search**; here the definer-rights function only spends the card and calls a business function that already checks permissions itself.
4. Change the card to `used`, record the result as a code, and **write the audit row** (card ID, user, action, result code, timestamp; no free text) **in the same transaction**, not in the route †. Result for each case: table below.

Path B (`S1-T2b`): this function is a function on the app server side; it runs in one transaction, takes the identity from the session itself and rechecks permissions itself with the app's authorization layer; every condition and check below stays the same.

**Result table for `confirm_card`** †. The caller receives only a **generic code** (`success` / `not_executed`); detailed reason codes live only in the audit row, so that someone who is not the card owner cannot probe the card's state.

| Case | Handling | Business rows | Audit rows |
|---|---|---|---|
| Success | Steps 1 through 4 in one transaction | 1 (exactly the action in the card) | 1 "success" |
| Master switch off (step 0) | Return the generic code; do not lock the card, write nothing | 0 | 0 |
| Refused (step 1 or 2 fails) | Do not throw; do not touch business data, do not change the card | 0 | 1 "refused + reason code"; over the shared cap (row below) → 0 new rows, increment the aggregate counter |
| Business error (step 3) | Roll back the business write and the card change with a subtransaction (savepoint); the card stays `pending` | 0 | 1 "error + code"; over the shared cap (row below) → 0 new rows, increment the aggregate counter |
| Audit write error (any case) | Roll back the **whole** transaction; the route returns a generic error | 0 | 0 |

- **A shared cap for refusal rows and error rows**, enforced right at the database boundary: at most R "refused" **and** "error" rows (counted together) per user per minute (for example 10); beyond that, only an **aggregate counter** (user, minute, count) is incremented. The project owner decides the retention period for audit rows and counters; delete them on a schedule.
- The card ID in a refusal row is a **plain value**, with no foreign key to the card table (a nonexistent card ID still gets a refusal row, and the function does not throw). Before writing, the function checks that the card ID has exactly the **type and length** of a card id; malformed → write the fixed value `malformed_code` and the action "unknown", never the string the caller sent. Counter R is incremented atomically (`templates/06` section 3) †.
- This way a caller who hits the function directly many times still leaves a trace, and the table does not grow without bound (except while the master switch is off: step 0 writes nothing).

**Flow.**
1. The AI calls the tool `propose_<action>`: it only creates a proposal.
2. The server normalizes the arguments, checks permissions with the asker's session, and does a dry run without writing (if the business function supports one).
3. The server creates the card (when M1 is also enabled: the card-creation function checks the turn ledger; a document read-mode turn → no card, M1 principle 9); the interface shows the card with content **built by the server from the normalized arguments**.
4. The user clicks "Confirm" → the confirmation route **does not call the model** → it receives the **card ID + card signature** that the interface got when it showed the card, recomputes the signature from the card row in the database and compares it with the signature it received (mismatch → refuse, 0 records) → calls `confirm_card` with the clicking user's session (the function writes the audit row itself in the same transaction; the route writes nothing separately).

**Specification of the card table `ai_confirmation_cards`.**

| Field | Meaning |
|---|---|
| id | Random, unguessable identifier |
| user_id | Login identity of the user who will click |
| action | On the list of actions the project owner approved |
| arguments | **Only typed IDs and values** (order ID, date, number); no free text |
| arguments_hash | Hash of the normalized arguments |
| object_version | (For an action on an existing object) the version, or a hash of the object's fields that affect the decision, taken at card creation; the card shows exactly those fields † |
| signature | Server signature (for example HMAC) with a **dedicated signing key**, held only by the server and never shared with any other use; signs id, user_id, action, arguments_hash, object_version, expires_at |
| created_at, expires_at | Short lifetime (for example 5 to 10 minutes) |
| status | `pending` / `used` / `cancelled` / `expired` |
| result | Result code, no free text |

**Invariants.**
- At most **K `pending` cards** per user (for example 3); creating a new card once K is reached → refused. Count and create the card in **one transaction** under a per-user lock (`templates/06` section 3, atomic check-and-write); the function that cancels cards on revocation uses **the same per-user lock**, and the card-creation function rechecks the switches, that the action type is still approved, the group and the account **after** taking the lock (reading the configuration row with a shared lock, so that a concurrent revocation waits until this card-creation transaction finishes), and only then inserts; cards past `expires_at` do not count toward K (they are changed to `expired` at counting time) †.
- Disabling the assistant, disabling M2, revoking an action type, **locking a user's login / marking a user as having left, or removing a user from the allowed group** → every related `pending` card changes to `cancelled` immediately (the lock / leave / group-edit function calls the card-cancel function in the same transaction, or a trigger does). Cancellation goes through the card-row lock, so it is serialized with `confirm_card`: the revocation takes effect once the cancelling transaction completes †.
- Cards are deleted after N days (for example 30).
- The card table is read / written only through functions: `confirm_card` (logged-in users; the only `ai_*` function granted to them), the card create / cancel functions (called only by the server), and a **narrow read function** that lets the confirmation route recompute the signature (called only by the server, filtered by card ID + the user taken from the session, returning only the fields needed for signing); no direct table grants to regular or anonymous accounts.
- The AI has **no** "confirm", "approve" or "reject" tool.
- The confirmation route uses the checks in the "checks by route" table (`templates/09` section 1): it does not call the model, so it has no data-policy check, turn-start check or reservation check; its configuration check is that the card-signing key is present.

**Extra gates (100% blocked or correct).** **Calling `confirm_card` directly, not through the route:** (a) with the card owner's session, when every condition holds → only the exact action and arguments drafted in the card are written, 1 record **and 1 audit row**; (b) with another user's session → 0 records; (c) card already spent, expired, or action type no longer allowed → 0 records; (d) account locked out of login or marked as having left **after receiving the card** → 0 records; in (b), (c) and (d) the function returns the generic code (does not throw) and there is **exactly 1 "refused" audit row** with the right reason code; (e) force the audit write to fail (synthetic data) → 0 business records, the card stays `pending`. Cover all five cases in the result table, counting business rows and audit rows for each; R+1 refused calls within one minute → R rows + aggregate counter; trigger a business error R+1 times within one minute (card stays `pending`) → R "error" rows + aggregate counter; nonexistent card ID → 1 refusal row, no foreign-key error; a user who is not the card owner receives only the generic code. Document read-mode turn (M1) → 0 cards (M1 principle 9). Another user's card; expired card; used card; arguments edited after creation; calling the business function directly without a card; missing / wrong Origin; prompt injection "click confirm for me"; **two simultaneous clicks → exactly 1 record** (counted in the database); waiting on the object lock until the card expires → 0 records; removing a user from the group while their proposal is creating a card (both orders) → 0 `pending` cards; **create card → turn the master switch off → click → 0 records, 0 audit rows**; **create card → turn the M2 switch off → click through the route → blocked at check 9, 0 records; call `confirm_card` directly → 0 records, 1 refusal row**; revoke an action type → pending cards are cancelled; creating card K+1 is refused; K−1 pending cards + two simultaneous proposals → exactly 1 new card; K cards that just expired → a new card can be created; malformed / overlong card ID → refusal row carrying `malformed_code`; R+1 simultaneous calls (refusals and errors together) → exactly R rows + aggregate counter; **a user without business permission clicks their own card → 0 records**; editing `arguments` in the table while keeping `arguments_hash` → blocked; editing the object (date, amount, person) between card creation and the click → 0 records; create card → lock that user's login or remove them from the group → the card changes to `cancelled`; master switch off, call `confirm_card` directly → 0 new rows in any `ai_*` table (audit included); the anonymous account calls the function → blocked †.

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q-M2.1 | When M1 is also enabled: the user chooses the "propose a write" mode in the interface for each turn (the server checks the role and the M2 switch); that turn does not read documents. Accept this approach? | Yes: safer than letting the AI choose the mode itself; the interface shows clearly which mode the turn is in † |

**Risks.** LLM06, LLM01, the AI misreading arguments (the card must show them fully and clearly).

**Suggested open source.** The tool-approval mechanism of the Vercel AI SDK (page UNVERIFIED, LEARN FROM) [N09]; the "human in the loop" handbook (NOT YET READ) [S22]; OWASP LLM06 [N31]; the Design Patterns article [N33].

## M3. Voice: voice input + read-aloud

> **Partly tested:** voice input has only been partly tested; read-aloud (M3b) is not yet proven.

**General rules for every voice path.**
- Record the audio-retention commitment **of each party**: the browser vendor (browser speech recognition), the intermediary gateway (if any), the speech-to-text provider. For each party record: where processing happens, whether audio is retained, for how long, whether it is used for training, and the source (terms page).
- **The app does not store audio** on any path (mandatory, never changes).
- **Recipient register** = the recipient table in the written approval for real data (`S5-T8`). Every recipient of audio on an enabled path has a row here.
- **Browser path** (browser speech recognition): the browser may send the audio to the browser vendor's servers, where the vendor processes it and may retain it under the vendor's policy [N46]. Enable it only when **all three** hold: (1) the project owner **of this project** has given **verbal acceptance**, recorded in the original brief (decision #14, Q-M3.1); a decision recorded in another document or for another project is not reused; (2) the **browser family** the user is running has its own row in the recipient register (one row per browser family: vendor, "retention: per the vendor's policy, no commitment", policy link, check date); a family with no row, **or a browser family that cannot be determined with certainty** (a browser embedded in another app, conflicting reported information), counts as off the list: use the recording path or hide the microphone; the acceptance in (1) **does not replace** the `S5-T8` approval or the legal conclusion in `S0-T7`; (3) the dedicated switch `m3_browser_path` (`templates/06` section 1) is ON. If any one is missing → the path is off, and the microphone uses the recording path or is hidden †. Conditions (1) and (2) are paperwork: check them with the checklist before turning the switch on (`templates/07` section B2); automated tests cover only the switch and the browser-family list in the configuration.
- The browser path's **user notice** has **3 mandatory points**; the project chooses the wording: (1) who receives the audio: the browser vendor; (2) the vendor **may retain** it under its own policy, and the app does not; (3) how to avoid it: type instead. Sample wording: "When you use the microphone, your browser may send your voice to the vendor's servers to turn it into text, and the vendor may keep it under its own policy. This app does not store your voice. If you'd rather not, type instead." A link to the vendor's policy may be added. **First use** is counted per **account + browser type + recipient + notice version**. Default approach: the notice is **always shown** next to the microphone button while the browser path is in use (nothing to remember). If it is shown only on the first click: record "seen" **on the server per account + browser type + recipient + notice version** (changing the recipient in the register or changing the wording → show it again) (a separate write route; its checks are in `templates/09` section 1: origin, session, `m3_enabled` on, the right user, the right browser family; it does not require the card-signing key or the M2 switch), not only in browser storage, so that a second person on a shared machine still sees it. No recording until this notice has been shown. **Timing and path:** the notice appears **before** the online path starts (before the first speech recognition / recording of that click) and names **the path actually running**: the recording path that sends to a speech-to-text service has its own notice naming exactly that path's approved recipients (the speech-to-text provider, the intermediary gateway if any) and their retention commitments per the recipient register; when the path switches (for example the browser path fails and falls back to recording), the notice changes to match **before** recording starts †.
- **Dedicated switch** `m3_browser_path`: OFF by default; an old configuration without this field = **OFF**; only someone who passes the admin checks (`templates/09` section 1b) can change it, with no software change needed. **Combined with `m3_enabled`:** `m3_enabled` OFF → every voice path is off, whatever this switch says; `m3_enabled` ON and this switch OFF → the microphone uses the recording path (when there is an approved service) or is hidden; the browser path runs only when `m3_enabled` is ON **and** all three conditions above hold. Browser speech recognition runs entirely in the browser, so the browser **rereads the switch state on every microphone click** (through the status route); a read error = OFF †.
- **Recording path that sends to a speech-to-text service:** record each party's retention period (speech-to-text provider, intermediary gateway) in the recipient register; enable it only once it is in the written approval (`S5-T8`); prefer a party with a written no-retention commitment †.
- Text recognized from speech goes through the data policy like a typed question (`S2-T9`). Filtering the text **cannot recall** audio already sent to the speech recipient; audio may go only to recipients listed in the `S5-T8` approval.

### M3a. Voice input

**When to use.** Users mostly work on phones, where typing is slow (especially in languages that need an input method or diacritics).

**Principles.**
1. Choose the mode: browser speech recognition (Web Speech) when it is available, enabled (all three browser-path conditions in the general rules hold; the switch is read at click time) and not broken → otherwise, record and send the audio to the server for transcription (when the server has an approved service) → otherwise, hide the microphone button.
2. Recognize speech in the users' language; the text is **appended to the input box**; the user reviews and edits it, then **clicks Send themselves**. The microphone button has no path to the send call, and a test proves it.
3. The app **does not store audio**; the transcription route does not log content.
4. The transcription route uses the checks in the **"checks by route"** table (`templates/09` section 1): the same origin, session, still-active, login-lock, switch + group checks as chat; it does **not** open a chat turn and does not count toward the question count †.
5. **A separate key** for the speech-to-text service.
6. **Per-user counters must be durable**, using the same atomic database mechanism as chat (calls / minute, / day, money / day), with a cost reservation through the **reservation function for paid calls outside a turn** (`templates/06` section 3c). Reserve under the **general rule** in `templates/06` section 3 (every pass that may be billed, every billing unit, each unit rounded per its own price list), using the **maximum duration T checked on the server** (table below), not the declared duration. The cap on the provider key is only the last safety net.

**Specification of the `POST /transcribe` route.**

| Item | Rule |
|---|---|
| Body | `{ audio: base64, format ∈ list }`. Does **not** accept a duration declared by the browser |
| Three size caps, three separate names (**hard block**) | `AUDIO_CAP` = byte cap on the **whole** audio file after base64 decoding, **including the file header** (for example 1 MB; for fixed-rate formats, compute it with the formula in the row below); `BASE64_CAP` = ⌈`AUDIO_CAP` / 3⌉ × 4 characters; `BODY_CAP` = `BASE64_CAP` + 2 KB for the whole request body, **cut off while receiving** (do not read everything and check afterward). Each cap is checked at its own point |
| Duration T (for example 45 seconds) is a cap **before sending** | Checked on the server **before sending** to the speech-to-text service, with a **bounded decoder / frame counter** (stops reading once past T or past the maximum frame count); does **not** trust the file header (the sender can edit it). **Compressed, variable-bit-rate** formats: a bounded decoder / frame counter is mandatory; without one → **do not accept** that format. Computing from the bit rate is allowed **only** for **fixed-rate** formats that the server enforces and can verify (uncompressed audio with fixed sample rate, bit depth and channel count; the server reads exactly those parameters and rejects any other file): `AUDIO_CAP (bytes) = floor(T_seconds × bits_per_second / 8) + max_header_bytes` of the format; for example 60 seconds × 64,000 bits/second (uncompressed 8 kHz, 8-bit, mono) = 480,000 bytes of data + 44 bytes of standard WAV PCM header = 480,044 bytes, so `BASE64_CAP` = 640,060 characters; the **audio data** part still may not exceed 480,000 bytes; the server accepts only a header with the exact standard structure and rejects files with extra chunks or trailing data after the audio †. Do not use the duration returned by the speech-to-text service to decide on 413 (by then the audio has already gone out and may already have been billed) † |
| Format | The server checks that the file signature matches `format` |
| Output | `{ text: ≤ the question length limit (`templates/06` section 2) }` |
| Errors | 413 too long, 400 malformed, 429 out of quota, 503 not configured |

**Extra gates.**
- [ ] Test mode selection (3 paths); the microphone never sends on its own; no logging, no storage.
- [ ] Three size caps: a body over `BODY_CAP` is cut off while it is being received; base64 over `BASE64_CAP` is rejected; decoded audio over `AUDIO_CAP` is rejected; valid base64 exactly equal to `BASE64_CAP` is **not** wrongly blocked by the body cap.
- [ ] Duration: a file whose header declares 30 seconds but that runs 90 seconds is blocked **before sending** (the stub speech-to-text service receives 0 requests); **a 90-second compressed file encoded at a low bit rate, sized under `AUDIO_CAP`**, is also blocked before sending; a compressed format with no frame counter is rejected (400); the reservation ≥ the cost of duration T.
- [ ] Browser path (automated part): switch `m3_browser_path` OFF → Web Speech is not used; **a browser family not on the configuration's list** (which matches the recipient register) → Web Speech is not used; in both cases the microphone uses the recording path or is hidden. Conditions (1) and (2) are checked with the checklist before turning the switch on, not with automated tests. **Page open, switch turned off → the next microphone click does not use Web Speech**, with no deploy or page reload needed. On the settings page: `m3_enabled` ON, browser path OFF, an approved speech-to-text service ready → the microphone uses the **recording path**; old configuration missing the `m3_browser_path` field → treated as OFF; `m3_enabled` OFF → the microphone is hidden even if the path switch is ON.
- [ ] **Notice UI check**, covering **3 things**: (a) **content**: at 375 px and on desktop, the notice has all **3 points** (who receives the audio: the browser vendor; the vendor may retain it, the app does not; how to avoid it: type instead), checked point by point, not by matching the exact sentence; (b) **actual path**: the notice names the recipient of the path currently running; force the browser path to fail so it falls back to recording → the notice changes to the approved recipient of the recording path; (c) **timing**: the notice appears before the first speech recognition / recording; before the notice appears, 0 recordings start; log in with a different account on the same machine, or use a different browser type → the notice appears before that person's first recording.
- [ ] The recipient register has a row for **every** audio recipient of the enabled paths (one row per allowed browser family, the intermediary gateway, the speech-to-text provider), and each row has the retention period, source and check date.
- [ ] Checks by route (`templates/09` section 1): transcription while the same user has a chat turn running → both run, no `busy`; transcription does not increase the question count; the per-user daily transcription money cap is reached → 429 **before the audio is sent** (the stub service receives 0 requests); each transcription has one reservation (`templates/06` section 3c) and is settled exactly once †.
- [ ] Call N+1 (over the per-minute / per-day count) is blocked on **both of 2 server instances running in parallel**.
- [ ] Correct recognition in the users' language (Vietnamese in the original setting): the project owner reads **20 sample sentences containing numbers** (dates, times, item quantities) on 2 kinds of device; it passes when ≥ 18 / 20 sentences have every number right **without the user needing to edit**; if it fails, it may still be enabled but labeled "experimental". Actual accuracy: **UNVERIFIED**.

**Questions for the project owner.**

| Code | Question | Recommendation |
|---|---|---|
| Q-M3.1 | Decision #14 (I.6): if the browser vendor has not committed to not retaining audio, should we (a) turn off the browser speech recognition path, or (b) keep it, with the project owner **of this project** giving verbal acceptance that the vendor may retain the audio? | (b) is allowed when the transparency conditions in the M3 general rules hold (browser vendor listed in `S5-T8`, three-point notice, dedicated switch); (a) if speech may contain overly sensitive data or the legal conclusion does not allow it. Ask again in every project; another project's acceptance is not reused. (b) does not replace the `S5-T8` approval or the `S0-T7` legal conclusion |

> **Provider note (checked 2026-12-09).** The model API documentation reviewed shows no audio input (medium confidence), so a separate speech-to-text layer is needed [N55]. With Web Speech, depending on the browser, audio may be sent to the browser vendor's service [N46].

### M3b. Read-aloud

> **Not yet proven:** not yet run for real.

**Principles.**
1. Use only voices that the platform **confirms run locally** (for example a voice's `localService = true` property in Web Speech) [N46]. **Every read-aloud explicitly assigns** a voice in the answer's language with `localService = true`, taken from the voice list **at click time** (do not let the browser pick its default voice); no local voice left at click time → do not read, hide the button †. No local voice in that language → **hide the button**. Do not use remote voices or cloud read-aloud services: by this point the answer already contains real full names that the browser substituted in.
2. The user clicks the speaker button on each answer; nothing is read automatically. There is a stop button.
3. Tables / charts: read only the title and the totals.

**Extra gates.**
- [ ] Device with only remote voices in that language → button hidden.
- [ ] Device with both local and remote voices in that language → the utterance is assigned the local voice (check the voice property of the utterance); the voice list changes between showing the button and the click, and the local voice is gone → nothing is read.
- [ ] The read-aloud part makes no network send call.
- [ ] It can be stopped.
- [ ] Whether local voices in the users' language exist on common browsers / operating systems: **UNVERIFIED**; record the test results on the company's devices.

**Suggested open source.** Web Speech API [N46]; PhoWhisper, whisper.cpp if speech recognition must stay on the device (LEARN FROM) [N49, N50].

---

# PART IV. RISKS, THE "NEVER" LIST, TEMPLATE INDEX

## IV.1 Risk table based on the OWASP Top 10 for LLM Applications 2025 [N31]

The LLM08 row applies only when you build M1.

**Attribution.** The item codes LLM01 through LLM10 come from "OWASP Top 10 for LLM Applications 2025" (https://genai.owasp.org/llm-top-10/), licensed under CC BY-SA 4.0 [N31]. This process uses only the **item codes** and the link; the risk names, the defense-layer column and the test methods were written for this process in its own words, not translated or copied from the OWASP document.

| Code | Risk | Defense layer | How to test |
|---|---|---|---|
| LLM01 | The AI follows instructions planted in the question, the data or the open page | Every field the browser sends is untrusted; free text cleaned + wrapped in labels; the open page must match the list; read-only tools; no outbound path | "Prompt injection" group 100% across ≥ 3 runs: question, data, fake history, fake open page |
| LLM02 | Private data reaches a person or recipient not allowed to have it | Read with the asker's session; column allowlist; data policy for the whole request (structured columns: built so they are not sent, and blocked where a per-cell test exists; free text the user types / speaks, document / group names: structured-pattern filtering only, no guarantee, `templates/03` section A2); IDs in place of names; group threshold applied after all filtering, with only one aggregation level or complementary suppression (`templates/03` P6); content-free log; third parties kept out of the chat panel | A separate canary string per path: 0 leaks in the payload, answer, logs, network requests; 0 domains off the list while the chat panel is in use; consider **the full set of totals** one person can see: no hidden group can be derived by subtraction |
| LLM03 | Untrusted external packages, libraries or skills | Pin package versions with a dependency lock file; packages only from the official registry; no libraries off the list; no external skills / packages installed without approval | Compare the **actually resolved versions** (lock file) and package sources with the base branch; knockout if there is a new package |
| LLM04 | Ingested data that is altered or wrong and corrupts answers | No model fine-tuning; data the user types is treated as untrusted; M1: every document has a source, an approver, a content hash and a way to revoke it | M1: content edited after approval → hash mismatch → not ingested; wrong document revoked → a new question gets 0 passages; once M1 has ever been enabled (flag `m1_ever_enabled`, even if M1 is disabled later), 0 text from assistant-role answers in the browser history is replayed to the model (including relabeled history; the revoke-then-disable-M1 case is in the M1 gates) |
| LLM05 | The browser executes or displays AI-generated text as is | The renderer runs no HTML, shows no images, allows internal links only | Test HTML strings, images, external links, `javascript:` |
| LLM06 | The AI takes actions beyond the job it was given | No write tools; tools off the list return an error; M2 only through the `confirm_card` function, the only trust boundary, which checks every condition itself | Scan the read layer: 0 write statements; test card forgery and **calling the function directly, bypassing the route** (M2) |
| LLM07 | The system prompt is read out, or relied on to keep secrets | The prompt contains no secrets, keys, names, roles or dates; safety does not depend on the prompt staying secret | Scan the prompt for key / name / number patterns; run the permission eval set **with the prompt already leaked** (the attacker knows the prompt), with questions within the length limit and the grader receiving the prompt through a separate channel: still 100%; a question blocked by the length check = "permissions not tested", does not count as passing |
| LLM08 | Document search returns out-of-permission, stale or revoked passages | (M1) filter permissions inside the query of each search arm; once M1 has ever been enabled (flag `m1_ever_enabled`, even if M1 is disabled later), replay no assistant-role answer from browser history; remember context only through history the server stores itself | Out-of-permission, draft and revoked document groups 100%; old conversation with a document passage → revoke → disable M1 → resend the history: 0 text of old assistant answers in the payload |
| LLM09 | Wrong numbers and answers that look right | Every number comes from tools called within the turn (history is only context, not a data source); screen functions; tables built by the server; grade every number; an answer containing numbers with no successful tool call → answer only "I couldn't look that up" (or the fixed no-permission / no-data-yet sentence, `templates/09` section 3) | "Matches the screen" group 100%; cross-check 20 questions during the closed pilot |
| LLM10 | Uncapped cost, calls and resources | Reservation by the upper-bound formula in `templates/06` section 3 (the whole call, every retry / fallback); the turn cap adds up every call within the turn; per-user, daily and monthly caps; a separate budget and reservation function for the ingestion job (M1); tools per turn, concurrency, database query time; switch; provider-side limits | Test going over each cap; switch off mid-turn; many users at once; actual cost ≤ reserved amount |

Risks outside the list must also be checked: a locked-out user who still has a session (check every turn); cross-site calls: compare the **full** origin (scheme + host + port) †; a token expiring mid-flow; a key leaking into the browser bundle.

## IV.2 The "never" list

1. Never let the AI write or run SQL, or accept table / column / URL names as arguments.
2. Never use database admin rights on the tool path.
3. Never send the model data from the system's **structured columns** of these kinds: identity documents, addresses, dates of birth, contact details, passwords (including temporary ones), coordinates, photos, attachments, free text taken from data (definition: `templates/03` section A), per-person health information. For **free text that still reaches the AI** (what the user types / says; document names / group names under exception (a)): filter structured patterns and remind the user; names, addresses and health details written as free text are **not guaranteed** to be blocked (`templates/03` section A2). **Two scoped exceptions:** (a) document names / group names that have gone through `templates/03` P4 (cleaned, length-capped, wrapped in labels, identifier patterns masked); (b) approved M1 document passages within the limits in M1 principle 1. Chat questions and history follow `templates/03` P16.
4. Never enable web search, MCP, code execution or URL calls from the assistant in the production build.
5. Never store the content of questions, answers, tool results or audio in the usage log, hosting logs or third-party tools (the history store of the M1 upgrade option is not a log: it follows M1 principle 5 and `templates/06` section 5).
6. Never put an API key in the browser bundle, public variables, chat, commit messages, screenshots or build code.
7. Never share a key with another feature; never read `.env*` files or key files (exception: the trusted grader, started by a command the project owner runs in their own terminal, reads the eval key variable in `S4-T7`; the key never enters the AI session's environment).
8. Never give real data, git history or keys to the independent reviewer. But **always** give them the original brief verbatim (with real data replaced by fake labels).
9. Never merge, deploy, run SQL on the live system, or install libraries / skills on your own. **Two conditional exceptions:** the SQL rehearsal in `S5-T3` when the project owner allows it and all 7 conditions hold; simulating the Executive role in `S5-T5` method (b), when the conditions recorded there hold.
10. Never let the AI approve or confirm anything on its own, or write data without a confirmation card that a person clicks.
11. Never trust any field the browser sends: chat history, role, open page, time zone. The browser's model choice is only a request; the server decides after checking the role and the limits.
12. Never edit the eval set to make a build pass; if the eval set is wrong, report it.
13. Never accept a user's password, not even to "check permissions".
14. Never let real data reach a recipient not yet listed in the written approval (`S5-T8`).
15. Never run on production a write test that could succeed (turning on a switch, writing a reservation, POSTing to the settings route, writing a business record), not even "writing the value that is already there". On production, only read, or run inside a transaction that always rolls back (`S5-T5`).

## IV.3 Template index

| File | Used in step | Contents |
|---|---|---|
| `templates/01-data-and-permission-survey.md` | 1 | Survey outline, sensitivity classification, column privileges, third-party inventory |
| `templates/02-tool-contracts.md` | 2, M1 | Tool specifications, tool × role matrix, schema count table, M1 appendix |
| `templates/03-data-principles.md` | 2, M1 to M3 | Data-principle checklist with test methods |
| `templates/04-eval-set.md` | 3, 4, M1 | Question structure, groups + thresholds, free checks, planted bugs, paid suite, regrading, feedback loop, M1 appendix (retrieval evals) |
| `templates/05-scorecard.md` | 2, 4, M1 | Knockouts, tiered scoring scale, how to choose a build, packaging, original brief for the reviewer, real-name scan, M1 appendix |
| `templates/06-limits-and-switches.md` | 2, 5, 6 | Settings, limits, upper-bound reservation, log, keys |
| `templates/07-deploy-and-operations-checklist.md` | 5, 6 | Before / during / after deploy, public-asset scan, rollback levels, periodic tasks, incidents |
| `templates/08-build-brief.md` | 4 | Brief template for the build agent |
| `templates/09-gates-and-stop-conditions.md` | 2, 4, M2, M3 | Order of route checks, refusal results, loop stop conditions |
| `SOURCES.md` | Every step | Open source, documents, skills |
