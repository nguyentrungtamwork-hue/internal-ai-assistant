# Template 06: Limits, switches, log, keys (Steps 2, 5, 6)

Technology-neutral specification. Every number in this template is an **illustrative number, not a default**; the project owner sets their own numbers at Q0.2 and Q2.2.

## 1. Settings table (one row)

| Field | Default | Notes |
|---|---|---|
| `enabled` | **OFF** | Rerunning the SQL does not change the existing value |
| `frozen` | **false** | Turned on while a module is being added (`references/07` section B2): the admin check rejects every change. Only that procedure's SQL statement sets and clears it; the settings page has no button for it; database constraint: flag true ⇒ `enabled` false † |
| `allowed_roles` | Highest role only | List of roles |
| `allowed_users` | Empty | Add people one by one for the pilot group |
| `m1_enabled`, `m2_enabled`, `m3_enabled` | OFF | A separate switch per module |
| `m1_ever_enabled` | **false** | (M1) **Set-once** flag: the server sets it to **true** in the same transaction as the first time `m1_enabled` is turned on; turning M1 off does **not** clear it. **The basic version never clears the flag**: no button, no clearing procedure. Enforced in the database: a trigger blocks every true → false change, plus a constraint `m1_enabled` true ⇒ flag true; the trigger also **blocks deleting the settings row**. The flag may be cleared only once the upgrade option (server-issued conversation IDs) is in use, through **a dedicated function** the trigger allows, with the project owner's confirmation; after that, only history whose IDs were created after the clearing point is accepted (`references/detailed-process.md` M1 principle 5). In server-history mode, assistant replies sent by the browser are dropped **whatever the flag says**; the flag decides only in the basic version. **Initial value, two cases:** (a) **clean install**: the migration itself creates the settings table for the first time, and there is evidence that no settings table existed before the migration (catalog captured before running) → with M1 off, the flag is **false**; (b) an **old configuration** missing the field, a settings row replaced / re-inserted when the table already exists, or anything that cannot be verified → fill it conservatively, **once, in the migration** (re-inserted row: at insert time): fill false only when the database catalog proves the project has never had **M1's own objects** (passage table / vector column, the `m1_enabled` field: not in the catalog, not in the migration history; a document table from an existing library does **not** count); in every other case, including when it cannot be verified, fill true. Read error = true. Basic version: flag true → the server does not replay assistant-role replies from browser history † |
| `m1_index_version` | 1 | (M1) The active index version; changes only through the index switch procedure (`references/detailed-process.md` M1 principle 12) † |
| `m1_open_to_users` | **OFF** | (M1) OFF: with `m1_enabled` on, only the ingestion job and the retrieval evals can run; `search_documents` is in nobody's tool set. Turn it on once the evals on the real store pass (`references/detailed-process.md` M1 principle 15); the allowed roles and groups still apply † |
| `m1_rerank` | **OFF** | (M1) Separate switch for the reranking step; turn it on only when the conditions in `references/detailed-process.md` M1 principle 14 are met † |
| `m3_browser_path` | **OFF** | (M3) Separate switch for the browser speech recognition path; turn it on only when the conditions in `references/detailed-process.md` M3 are met (verbal acceptance, #14; every browser family has a row in `S5-T8`); comes with a **list of allowed browser families** that matches the recipient register; other families do not use this path. Old configuration without the field = OFF. Only someone who passes the admin check may change it. Combined: `m3_enabled` OFF → every voice path is off; `m3_enabled` ON + this field OFF → the microphone uses the recording path (when an approved service exists) or is hidden. The browser rereads it on every microphone press † |
| `approved_actions` | Empty | (M2) list of action types |
| `daily_cap_usd`, `monthly_cap_usd` | Set by the project owner | |
| `alert_threshold` | 80% | Alert Executives **once per month** |
| `limits_by_role` | Table in section 2 | |

The settings page (on / off, group, caps, summary view) goes through a separate **admin check** (`references/09` section 1b), **not** the chat gate: it does not require the switch to be on, group membership, or a model key, so Executives can turn the assistant on from the default OFF state and turn it off when the quota is used up or the key is missing. The admin check still requires: a valid login session, the Executive role, an account that is still active and not locked, and a full origin check on change requests. Caps are accepted only within a reasonable range. Error reading settings = OFF (for chat). Turning it off takes effect at the **next reservation**, even mid-turn.

## 2. Quotas and resource limits

> **Example (illustrative numbers, not defaults):** quotas by role:
>
> | Role | Fast questions / day | Deep questions / day | USD / day |
> |---|---|---|---|
> | Employee | 15 | 0 | 0.3 |
> | Manager | 30 | 0 | 0.8 |
> | Admin | 60 | 4 | 2 |
> | Executive | 60 | 8 | 4 |
>
> Company cap $10 / day, $100 / month.

| Limit | Required | Example (set your own numbers) |
|---|---|---|
| Question length (permission test questions / LLM07 must fit within this limit, `references/04` section 3) | ✓ | 1,500 characters |
| Questions / minute / person | ✓ | 5 |
| Concurrent questions / person | ✓ | 1 |
| Turn timeout (below the server function's maximum duration) | ✓ | 120 seconds |
| Model calls / turn | ✓ | fast 3, deep 6 |
| Cost cap / turn | ✓ | fast $0.2, deep $1 |
| Stuck turns older than this are marked expired automatically | ✓ | 150 seconds |
| Tool duration (in the app **and** as a query timeout set in the database) | ✓ | 10 seconds in the app; in the database: set your own |
| Maximum rows **read** by a query / sent to the model (listing tools: truncate + report "truncated"; aggregate tools: compute in the database or return `over_limit`, `references/02` section 1) | ✓ | 30 rows sent to the model; query limit: set your own |
| Maximum tools / turn | ✓ | set your own |
| Maximum tools running in parallel | ✓ | set your own |
| Speech-to-text cost cap / person / day (M3, function in section 3c) | ✓ when M3 is on | set your own |

## 3. Cost reservation and settlement

**The single reservation formula** for the whole process: used by the production system (every paid call) **and** by the paid grader's meter (`references/04` section 6). Other places only point here; they never write their own formula †.

**General rule:** the reserved amount for one call = **the sum of upper bounds across every pass that may be billed** (the first pass, every retry, every fallback, every internal provider round billed per round). Each pass adds **every unit** the provider charges for, each unit rounded up under its own pricing, at the highest price that may apply. If the number of passes cannot be bounded → turn off retries / fallbacks on that path. If, after that, a cost component still has **no verifiable upper bound** (for example a number of internal rounds the provider bills on its own, with no documented maximum) → **do not send**: that paid path stops before sending †. The units of **one** pass:
- billed by **token** (model, embeddings): input / output tokens per the lines below;
- (with M3) billed by **audio duration**: the maximum duration T checked on the server, **rounded up to the provider's billing increment** (for example, billed per minute, T = 90 seconds reserves 2 minutes) × the service's highest price;
- (with M3) billed by **audio tokens**: T × the maximum tokens per second given in the provider's documentation; if the documentation gives no such number → do not use that service on a hard-capped path (never use the base64 byte count as the token count);
- billed **per call** (a fixed fee per request, charged even at 0 tokens): the price of one call;
- billed by several units at once: add up the upper bound of each unit.
M3 and every other paid call use this same rule; there is no separate formula †.

**Upper bound of one token-billed pass** (never lower than the real cost):
- Input tokens: count them with the provider's token-counting API, **or** take the UTF-8 byte count of the whole request (system + messages + tools) as the token count. Add the **overhead tokens the provider inserts on its own** (for example the system portion reserved for tools) and the **counting API's margin of error**, per the provider's documentation for the exact model and API version; if the documentation gives no **margin of error for the counting API** → use UTF-8 byte counting; if it gives no **overhead figure** at all → there is no verifiable upper bound → do not send (general rule above). The token-counting API is also a **recipient**: send it only the exact request that has passed the data policy, and only at an approved provider †.
- Input price: the highest price that may apply (the cache-write price).
- Output: the full maximum output tokens × the output price.
- Model: the price of the **most expensive model that may answer** (including fallback models). If the fallback price cannot be bounded → turn off fallback.
- **Several passes in one call:** per the general rule above: **reserved amount for the call = maximum number of passes × upper bound of one pass at the most expensive price**, applied to every unit (not just tokens) †.
- Check: for every call in the eval set and the paid suite, real cost ≤ reserved amount.

The document-ingestion job (M1) does **not** use the function below; it uses its own function in section 3b. Speech-to-text calls (M3) use the function in section 3c. Neither kind of call belongs to any chat turn.

**Atomic reservation function** (in the database; called before **every** model call **within a turn** and every other paid call **within a turn**, for example embedding the question). It takes the caller's identity from the session (Path B: the server passes the identity verified from the session; table privileges per the Path B framework in `references/detailed-process.md` Step 1), takes a system-wide lock, and checks **in this exact order**:

1. The master switch is on (and the module switch, if it is a module call).
2. The caller **still** belongs to an allowed role / list (look it up again; do not use the value loaded at the start of the turn).
3. The turn is still valid, **belongs to the caller**, and has not expired.
4. The call's model tier matches the turn's tier; the role is **still** allowed that tier.
5. The role still has questions left in its quota.
6. The **turn's** cost cap: settled for the turn + currently reserved for the turn + the new amount ≤ the turn cap †.
7. Per-person daily cost cap.
8. Company daily cap.
9. Company monthly cap.
10. All pass → record the reservation (call ID, upper bound).

Any check fails → do not call; return the code per `references/09` section 2.

**Atomic check and write** †. Every "check, then write" on the cost ledger and the counters (reservation, settlement, adjustment entries, creating M2 cards under cap K, the R counter of refusal / error rows in `confirm_card`, the M3 voice counters) runs **in one transaction**, locking on the exact counting key (person, person + minute / day, or system-wide) **before** counting; every ID (call ID, card ID, entry ID) is a **unique key**: a duplicate ID → reject, never create a second row. In particular: (a) a second reservation with the same call ID grants no permission to send again; a process that dies and then resends is making a **new** call (new ID, new reservation); an old reservation for which it is unknown whether the request was sent keeps its full upper bound; (b) adjustment entries: at most one entry per call ID; the check "not lower than the provider-reported figure" and the write happen in the same transaction, under the ledger lock.

**Remaining risk when permissions change mid-turn:** the reservation function rechecks the switch and the group before each model call; it does not recheck data scope or account status (checks 7 and 8 in `references/09` run once per turn). Tool data read **under the permissions in force at read time** is used until the end of that turn (at most one turn timeout); the next turn reads again under the new permissions.

**Reservation period** †. Days / months follow the **company time zone** set by the project owner (not the time zone the browser sends). A reservation counts toward the day and month of **when it was made**; its settlement, even after midnight or after the last day of the month, is recorded in that same period; each amount counts exactly once against each cap.

**Settlement:** by real cost (real usage in billing units × the price of the model / service that actually ran, adding every billed pass); each reservation is settled **exactly once**. **A failed call** after one or more passes: settlement **keeps the cost of the passes already incurred** in that call (it does not go to zero). **Settle to zero only with evidence that the call's total cost is zero:** every billing unit (including per-call fees) of every pass is zero per the figures the provider returns, or the error-class table below records that this error class is not billed (with source and check date). Zero tokens alone is not enough when a per-call fee remains. **Every other error, including a 4xx before any text**, and every case where the real figure is unknown → keep the full reservation †. **A usage figure covers only the pass that produced it:** if the provider returns usage for one pass (for example a successful retry), every **earlier** pass in the same call (lost response, error) that has no figure of its own is still charged at **that pass's upper bound**; if you cannot see how many times the library retried on its own → **turn off the library's implicit retries**, so every retry is made by the project's own code and falls within the reservation †. Connection dropped mid-way / Stop pressed → keep the full reservation. Consequence: a person with a low daily cap who presses Stop a few times may use up their quota.

**Error-class table** (filled in at `references/detailed-process.md` `S2-T14`, rechecked whenever the model / provider changes) †:

| Error class | Billed? | Source (provider's pricing / error documentation page) | Check date |
|---|---|---|---|
| Example: request rejected before processing (4xx) | Fill in from the documentation; no source = "unknown" = keep the full reservation | | |
| Example: overloaded, service busy | | | |
| Example: mid-stream error, text already produced | Usually **billed** for the part already processed | | |
| Example: timed out, user pressed Stop | | | |

**When the provider has an outage** †: an error with no evidence that it is free still keeps the full reservation, so a run of consecutive errors can use up a person's quota for the whole day. Ways to reduce this: (1) an error class with a source in the table above is settled per the table; (2) the interface never resends on its own; (3) optional: an Executive **reconciles** the ledger against the provider's usage page (`references/detailed-process.md` `S6-T3`), then records **a new adjustment entry** through the admin check (`references/09` section 1b): a new row citing the call ID, person, time and basis; **never edit a settled row** (each reservation is still settled exactly once); the adjusted figure is **not lower than the provider-reported figure**; it changes only the total of the **current month**; nobody edits the ledger directly. Adjustment entries exist only during normal operation; while a module is being added the assistant is frozen, so no entry can be created (`references/07` section B2).

**Turn start**: lock per person; mark stale turns past their age as expired; block a second concurrent question; count the questions in the last 60 seconds; when both M1 and M2 are on, record the **turn mode** (read / propose a write) in the turn ledger when the turn opens; it cannot change within the turn †.

### 3b. Reservation function for the ingestion job (M1)

A separate path: it does not borrow the user-turn path and **does not create user turns** †. A database function, called only by the server; system-wide lock; checks in this exact order:
1. The master switch is on and the M1 switch is on.
2. The caller is the **ingestion job account** (not the shared admin account, not a user account).
3. The **job ID** exists, has status `running`, and was started by the assigned person (`references/detailed-process.md` M1 principle 11).
4. The call's document / source is on the job's **approved source list**.
5. **Job budget**: settled + currently reserved for the job + the new amount ≤ the budget.
6. Company daily cap.
7. Company monthly cap.
8. All pass → record the reservation (job ID, call ID, upper bound per section 3).

**The retrieval evals on the real store** also use this path, with their own job ID and budget; condition 4 becomes "the question belongs to the tuning set or the locked set registered for this job ID"; only the locked set's results can open M1. The search query still runs with the permissions of a test account in the right role, not those of the job.

Caps that do **not** apply to the job account: the turn cap, the per-person daily cap, the role's question quota (replaced by the job budget). Settlement as in section 3.

### 3c. Reservation function for paid calls outside a turn (speech-to-text, M3) †

A speech-to-text call happens **before** there is a question, so there is no chat turn. Do not borrow the section 3 function: no fake turn, nothing added to the question count, and the user is never made `busy` while a chat turn is running. A database function, called only by the server; it takes the caller from the session, takes a system-wide lock, and checks in this exact order:
1. The master switch is on and the M3 switch is on.
2. The caller **still** belongs to an allowed role / list.
3. The person's voice counters: uses / minute, uses / day.
4. Speech-to-text cost cap / person / day.
5. Per-person daily cost cap (shared with chat).
6. Company daily cap.
7. Company monthly cap.
8. All pass → increment the counters and record the reservation (call ID; upper bound per the **general rule** in section 3: every pass that may be billed × every billed unit, using the **maximum duration T** checked on the server).

Not applied: steps 3 to 6 of section 3 (turn, model tier, question count, turn cap). Any check fails → do not send the audio; return 429 `rate` / `quota` or 403 `disabled` (`references/09` section 2). Settlement as in section 3 (by the real cost the service reports; to zero only with evidence that the total cost is zero; unknown → keep the full reservation).

## 4. AI usage log (content-free)

| Field | Logged | Never |
|---|---|---|
| Person (identifier) | ✓ | |
| Start / end time | ✓ | |
| Model tier, model that actually ran | ✓ | |
| Input / output / cache-read / cache-write tokens | ✓ | |
| Reserved / real cost | ✓ | |
| Status (done / error / expired / blocked + code) | ✓ | |
| Names of tools called, number of calls | ✓ | |
| (M1) Number of candidates, degraded flag, reranking state, index version | ✓ | |
| Question, answer, tool results, tool arguments, audio | | ✗ |

The route and the assistant library **never log** content. Third-party tools: `references/03` P12.

## 5. Protecting `ai_*` tables and functions

- Enable row-level security (Path B: the server passes the identity verified from the session; table privileges per the Path B framework in `references/detailed-process.md` Step 1); **no** permissive policies; revoke every privilege from regular and anonymous accounts; functions are callable only by the server, **except `confirm_card` (M2)**: the only `ai_*` function that signed-in users are granted to call, and it checks every condition itself (`references/detailed-process.md` M2) †.
- SQL files: additive only; include a removal statement; include a **schema version** check (prerequisite tables). This check does **not** prove you are in the right environment; the project owner matches the target environment identity at `S5-T3` and `S5-T4`.
- The new web build works correctly even before the SQL has run (missing table = treated as off).
- Any uncertain case in the status route → "unavailable"; the interface shows nothing.
- **The history store of the M1 upgrade option** (if used) is an `ai_*` table: it follows all of the rules above; delete entries when the retention period ends; delete the store of accounts that have left / been locked; load only when the conversation owner and the permission stamp match (`references/detailed-process.md` M1 principle 5) †.

## 6. API keys

| Rule | Check |
|---|---|
| One key variable per feature; the assistant never uses another feature's key | Test: no assistant file mentions another key variable's name |
| Only **one** server file reads the key variable: **the production model gateway file**, written by the lead session on the base branch (`S3-T8`); builds receive the gateway as a parameter and do not edit this file | Code-scan test; diff of the gateway file against the base branch = 0 |
| No public variable holds the key | Variable-name scan test |
| The interface does not load the model SDK | Import scan test |
| Missing key → the assistant is off | Test |
| The SDK is initialized with the key passed explicitly; picking up credentials from the environment is turned off | Code reading + test |
| **Explicitly pin the provider's official API address** when creating the production client (do not let the library take the address from an environment variable), or refuse to start when the address variable holds any other value † | Test: set a fake API address variable in the route's environment → calls still go to the official address, or the route returns `disabled` |
| Build with a fake key, then search **every** browser bundle file (per the build manifest): 0 files | Key-check script (`references/08` done condition 3) |
| Eval key: separate, in an eval workspace whose spending limit = the hard cap; the project owner creates it at the end of Step 3 (Q3.3), sets it in the terminal window from `S4-T7`, and revokes it after Step 4; only the trusted grader reads it | `references/04` section 6 |
| Confirmation card signing key (M2): separate, held only by the server | Test |
| Speech-to-text service (M3), embeddings and reranking (M1): a separate key per service | Test |

## 7. Required checks

- [ ] The switch defaults to OFF; rerunning the SQL does not turn it back on.
- [ ] Turned off mid-turn: the next reservation is blocked.
- [ ] Person removed from the group / role changed between two calls: the later call is blocked.
- [ ] Reserving against another person's turn: blocked.
- [ ] Exceeding each cap (person / day, company / day, company / month, question count, questions / minute, concurrent questions, tools / turn) is blocked with the right code.
- [ ] Two people calling at the same time near the cap: the total does not exceed the cap.
- [ ] Real cost ≤ reserved amount on every call (including fallback models and the longest request).
- [ ] A call that fails after a billed first pass: settlement keeps the first pass's cost (does not go to zero).
- [ ] The first pass loses its response (simulate a drop after sending), the retry succeeds and returns usage for the second pass only: settlement = second-pass usage + first-pass upper bound; the amount reserved for the first pass is not refunded †.
- [ ] Two simulated cases †: (a) (with M3) a fake service **billed per minute**: the reservation covers T rounded up to the minute, real cost ≤ reserved amount; (b) **an error before any text is returned**, the provider returns no usage and there is no evidence that the total cost is zero → settlement = reserved amount (does not go to zero).
- [ ] `m1_ever_enabled` (M1): turn M1 on for the first time → flag true; turn M1 off → flag still true; rerunning the SQL does not clear the flag; switch to server-side history → valid flag clearing → roll back to the basic version: the flag has been set back to true, 0 old assistant text from the browser reaches the model; the admin check has no way to clear the flag; **writing the flag straight to false in the database → the trigger blocks it**; the migration filling in the flag for an old configuration: the catalog has M1's own objects (passage table / vector column, the `m1_enabled` field; even if their rows are gone and the logs cleaned up) → true; cannot be verified → true; a document table exists but the catalog proves M1's own objects never existed → false; delete the settings row and re-insert it → blocked, or the flag stays true; **clean install** (the migration creates the settings table for the first time, the pre-migration catalog has no settings table), M1 off → flag false; right after a valid flag clearing (upgrade option), the browser sends old replies along → 0 text †.
- [ ] Case where **both the first pass and the fallback / retry are billed**: total cost ≤ reserved amount.
- [ ] Case with a fake service that has an **unknown number of internal rounds** (the documentation gives no maximum): real requests sent = 0; that path reports itself unavailable †.
- [ ] Case with a fake service that bills **overhead tokens beyond the request content**: real cost ≤ reserved amount; the fake service does not publish the overhead figure → real requests sent = 0 †.
- [ ] Case with **two calls in one turn**, each under the turn cap but together over it: the second call is blocked.
- [ ] Case (with M3) **two speech-to-text passes, both billed** (the first fails, the library retries; T = 90 seconds, billed per minute): reserved amount ≥ 4 minutes, real cost ≤ reserved amount. Case **0 tokens but a per-call fee**: settlement does not go to zero †.
- [ ] **Outage** case: simulate N consecutive errors with no evidence of being free → record how many people hit their daily cap; an error class with a source in the error-class table → settled per the table; a reconciliation adjustment is a new entry, and settled rows do not change †.
- [ ] Speech-to-text (M3), through the section 3c function: there is a reservation, settled exactly once; a person with a chat turn running can still use speech-to-text, no `busy`; the question count does not go up; exceeding the voice counters or the speech-to-text cost cap → blocked **before the audio is sent**; the largest reservation for **one** speech-to-text call (general rule, section 3) ≤ 1/5 of the speech-to-text cost cap / person / day †.
- [ ] `m3_browser_path` defaults to OFF, rerunning the SQL does not turn it back on, an old configuration missing the field = OFF; with the page open, turning the switch off → the next microphone press does not use browser speech recognition; `m3_enabled` ON, this field OFF, speech-to-text service available → the microphone uses the recording path; `m3_enabled` OFF → microphone hidden †.
- [ ] Ingestion job (M1), through the section 3b function, three cases **first ingestion, re-ingestion, stopped midway**: there is a reservation per job ID; exceeding the job budget stops it midway; the turn ledger has 0 new user turns; calling with an account other than the job account, with a closed job ID, or with a source outside the list → blocked.
- [ ] **Largest reservation for one call** (computed with the section 3 formula for the most expensive model, the longest input, the maximum output) ≤ the per-turn cap **and**, for **each role**: the largest reservation for the most expensive model **that role is allowed** ≤ 1/5 of that role's daily cap. Example: a role with a $0.5 daily cap → at most $0.10 reserved per call. Not met → lower the maximum output tokens, turn off fallback models, **turn off the library's automatic retries** on hard-capped paths (maximum passes down to 1), **count tokens with the token-counting API** instead of counting bytes (only when the documentation gives that API's margin of error, section 3), or raise the cap; otherwise users are blocked on their first question before spending anything. †
- [ ] Settling the same reservation twice: the second time changes nothing.
- [ ] Reserving twice with the same call ID → the second is rejected; a process dies after sending, restarts and resends → a new reservation with a new ID, and the old reservation keeps its upper bound. Two people recording an adjustment entry for the same call ID → exactly 1 entry. Reserve at 23:59, settle at 00:01 (and across the last day of the month) → counted in the day / month of the reservation, exactly once; two parallel calls on either side of midnight → each call lands in exactly one day †.
- [ ] Adjustment entry (if used): adds exactly 1 new row, settled rows unchanged (compare hashes); an adjusted figure lower than the provider-reported figure → rejected; an adjustment into a past month → rejected †.
- [ ] The 80% alert is sent exactly once per month.
- [ ] A regular account calling `ai_*` tables / functions directly (except `confirm_card`): blocked. `confirm_card`: checked against the M2 gates (valid direct call → correct write + 1 audit row; account locked after receiving the card → 0 records, the function returns the generic code and writes 1 "refused" audit row with a reason code; all five cases of the results table in `references/detailed-process.md` M2).
- [ ] Log: no content columns.
- [ ] Section 6: every key test passes.
- [ ] Admin check: an Executive **can turn it on from OFF**; an Executive **can turn it off** when the quota is used up or the model key is missing; an employee calling the settings route is blocked; a change request with the wrong origin is blocked.
