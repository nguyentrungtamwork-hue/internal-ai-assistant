# For the project owner: cost, decisions, turning on modules

Copied verbatim from Part I of the full process document (version 1.0.0, 2026-12-23) so the AI session can present it to the project owner without any file outside the skill.

## Cost and time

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

## Decisions the project owner must make

| # | Decision | Step | Recommendation | If undecided |
|---|---|---|---|---|
| 1 | Eval-run spending cap (kind 1 fees) | 0 | About $10 to $20 | The paid suite cannot run |
| 2 | Budget for AI coding tool fees (kind 2) | 0 | Ask the builder for an estimate based on the plan you use; set a cap | No build work is assigned |
| 3 | Monthly and daily caps in production | 0 | Estimate × 1.5; daily cap about 1/10 of the monthly cap | It cannot be turned on |
| 4 | Legal: staff data sent to AI servers abroad | 0 | Ask a lawyer; meanwhile use synthetic data only | Stay in the synthetic-data environment |
| 5 | Who uses it first; build 1 or 2 versions | 0 | The project owner + the department that owns the data; 2 builds if the budget allows | Default: only the project owner; 1 build |
| 6 | List of forbidden data in the system's **structured columns** | 1 | All identifying, contact, location, photo and per-person health data. This list is built never to be sent (a blocking layer in the tools; write "Blocked" only when there is a cell-by-cell check, `references/03` section A2); for free text (what users type / say, document names, group names) see #13 | Do not move to Step 2 |
| 7 | Role matrix: which role uses which tool, who uses the deep model | 2 | No wider than today's screens; the deep model only for roles that see the whole company | Do not move to Step 3 |
| 8 | Choose a build, allow "merge" | 4 | The higher-scoring build among those that pass | No merge |
| 9 | **Allow real data to go to the provider** (in writing: data types, recipient, retention period) | 5 | Only with a legal conclusion | Synthetic-data environment only |
| 10 | Run the SQL yourself, enter the keys yourself, allow "deploy", turn on the pilot group | 5 | Exactly in the Step 5 order | The assistant stays off |
| 11 | Open the next group; turn on module M1 / M2 / M3 | 6 | Only after the closed-pilot criteria are met; read the table "What changes when you turn on a module" (below) before turning on a module | No change |
| 13 | Free text users type / say themselves, and free text used as document / group names (names, addresses, health): only filter structured patterns + remind, or block more strongly (for example replace document / group names with approved codes or labels). Example: a user types "customer CUST1 is in hospital, national ID …, lives at …, when can you deliver?": the system can mask ID numbers, phone numbers and email (partial filtering; unusual formats may slip through); the person's name, "in hospital" and an address written in words may reach the AI. Each message has three outcomes: a blocked message stops in the app and does not reach the AI; a masked message is sent only in masked form; the rest may reach the AI. Spoken messages (M3): the audio has already reached the speech recipient **before** text filtering; filtering the text cannot recall that audio. | 1 (Q1.6) | Filter structured patterns + remind; state "not guaranteed" for free text. Stronger blocking (for example detecting names that appear in the staff directory and blocking the whole message) only if the project owner accepts that some valid messages will be blocked by mistake | Filter structured patterns + remind only; record the remaining risk in `00-scope.md` |
| 14 | The **browser** speech recognition path when the browser vendor has not committed to not storing audio: (a) turn this path off and use only recordings sent to a speech-to-text service, or on-device recognition; (b) **keep** the path: the project owner gives verbal acceptance (recorded in the original brief) that the audio is processed by the browser vendor under the vendor's own policy and may be stored | When M3 is turned on (Q-M3.1) | **(b) is allowed when all the transparency conditions are met** (M3, general rules): the app does not store audio; the browser vendor is listed in the written approval for real data (#9); users are told before use (who receives the audio, that the vendor may store it, how to avoid using it); there is a separate switch to turn the path off. (a) when speech may contain overly sensitive data, or when the legal conclusion (#4) does not allow it. Each project asks its own project owner; a decision recorded in another document does not replace that answer. Accepting (b) does not replace the written approval (#9) or the legal conclusion (#4) | Browser path off (no verbal acceptance yet) |
| 15 | How the grading machine isolates the build's processes (Q0.7). Purpose: the build's code cannot get the paid key and cannot edit the cost ledger | 0 | Use what the machine already has (containers; a separate OS user + firewall); if the machine cannot isolate them, run the paid suite on another machine / VM the project owner provides | Stop at the free checks and record "paid suite not run"; the Step 4 gate is not passed; do not submit for merge |
| 16 | Whether the system's row-level permissions are enforced in the database (Path A) or in application code (Path B) (Q1.7) | 1 | Record the actual current state; Path B uses exactly the service functions the screen calls and writes no new permission filter (`S1-T2b`) | Do not move to Step 2 |

## What changes when you turn on a module

| Module | Where extra data goes | Which commitment stops being true | Extra cost | Ask legal again? |
|---|---|---|---|---|
| M1. Reading documents | Approved document content to the AI provider; questions and documents to the search-index (vector) service; if reranking by an outside service is turned on: the question and the passages found (at most 20 passages, 24,000 characters per call) go to that service | "No free text taken from the data is sent to the AI" gains a second exception: approved document passages. Once M1 **has ever been turned on** (even if it is turned off later), the assistant **does not remember earlier answers** in the conversation (the server keeps only the user's questions), unless you build history that the server stores itself (M1, principle 5) | Indexing fees + longer prompts + reranking fees (if turned on) | Yes |
| M2. Writes with confirmation | No new recipient | "Read only" is no longer true: the assistant drafts a proposal, and the write happens only **after a person clicks confirm**. With M1 also on: the user must **explicitly choose** "propose a write" mode in the interface for that turn (Q-M2.1) | Large build + testing effort | No, but approve each action type |
| M3. Voice | Audio to the browser vendor or a speech-to-text service; read-aloud runs only on the device | "Data goes only to the AI provider" gains an audio recipient. The browser speech recognition path is turned on only when the project owner has given verbal acceptance (#14) that the vendor may store audio **and** the browser vendor is listed in the written approval for real data (#9); users are told before use; there is a separate switch to turn the path off | Speech-to-text fees (if a service is used) | Yes |
