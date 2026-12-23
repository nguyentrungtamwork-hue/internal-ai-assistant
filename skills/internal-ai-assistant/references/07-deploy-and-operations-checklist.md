# Template 07: Go-live and operations checklist (Steps 5, 6)

Check each box and record the time and who did it in `05-go-live.md`. Any box fails → stop, roll back at the lightest level that is enough (section E, "Rollback levels" table), and tell the project owner.

## A. Before merging

- [ ] Record the **safe version ID** currently running (before the whole round).
- [ ] The winning branch has fixed exactly the bugs the reviewers raised and has been brought onto the latest base of the main branch.
- [ ] All existing tests + the free checks + type checks + build: 0 errors; the set of test names run = the test catalog, 0 skipped.
- [ ] The paid suite rerun after the fixes: meets the threshold in `references/04` section 3.
- [ ] Key-check script: number of bundle files read = the manifest; 0 files contain the fake key.
- [ ] **Pre-deploy scan:** run exactly the scan in section D step 4 (keys, real names, emails, numbers, images) on the **local build output** of the exact commit about to be merged / deployed: the **publicly served** part is scanned in full (including key variable names); the server-only part is scanned for key-like values and real data, and key variable **names** in the model gateway file are allowed. If the hosting rebuilds on its own, this scan is only an early block, and the final evidence is the post-deploy scan; a hit outside the exclusion list → do not merge, do not deploy.
- [ ] **Does merging trigger a deploy?** Read the repo's CI / hosting configuration: does merging into the main branch deploy automatically or run any job? If yes → **recommendation: the project owner temporarily turns off auto-deploy before merging**, to keep the order SQL → permission check → deploy. If it cannot be turned off → ask for **"merge" and "deploy" at the same time**; merge only when the test "the web app works correctly when this round's tables / columns are missing, treating them as off" has passed on that exact commit (the deploy it triggers must follow section C: AI OFF), then run the SQL tasks right after; right after this deploy, check only "the assistant is safely off"; the boxes in section C that need the tables (settings route check, `S5-T6`) are done after the SQL. Record the result.
- [ ] The project owner has said **"merge"** (record it verbatim, with date and time).

## B. SQL (first core install)

Adding a module to a running core: use section B2, not the boxes that apply only to the first install.

- [ ] The SQL file is additive only, has a removal statement, and has a schema version check.
- [ ] The project owner approves the **target environment identity** (project name / database server), recorded in `05-go-live.md`.
- [ ] SQL rehearsal (only if the project owner allows it): all 7 conditions in `references/detailed-process.md` `S5-T3`:
  - [ ] The target database supports schema changes inside a transaction (otherwise rehearse on a schema-only copy)
  - [ ] Additive-only file, no statements outside the transaction, no side effects that cannot be undone
  - [ ] Short lock timeout; outside peak hours
  - [ ] A connection the project owner grants temporarily for this run; revoked afterward
  - [ ] The environment identity matches the approved value before running
  - [ ] After the rehearsal: compare the catalog before / after, 0 new objects exist (first install: 0 `ai_*` tables / functions)
  - [ ] One connection, one transaction; the tool does not auto-commit each statement; the file has no commit statement; always end with a rollback, even on error
- [ ] **The project owner runs the real SQL personally.** The AI session does not run it.
- [ ] After running: `ai_*` tables have RLS enabled (Path B: the server passes the identity verified from the session; table privileges per the Path B framework in `references/detailed-process.md` Step 1), 0 permissive policies, 0 privileges for regular and anonymous accounts; functions callable only by the server (except `confirm_card` when M2 is present); switch OFF; caps correct; log has 0 rows.
- [ ] Check storage permissions **per source** (`S5-T5`, right after the SQL; **never accept passwords**). **Path A sources:** the three database API calls with the Executive role in the table below; expected result: a database permission error. **Path B sources:** if the app does not expose a database API to users, do **not** call one; instead read the privilege catalog: only the app server account has privileges on `ai_*` tables / functions, every other account has 0 privileges; the low-role test against the new internal endpoint is done in section C, right after the AI-OFF deploy (`S5-T6`). **On production, only checks that do not change state**: read requests, or write calls inside a transaction that is always rolled back: this is method (b). Do **not** use "write back the existing value": a successful write still changes the updated-by / updated-at fields. A write test that could succeed runs only on a copy †. A "blocked" row counts only when the error code is a permission error.

| Call | As | Method | Result must be |
|---|---|---|---|
| Read the `ai_*` settings table through the direct database API | Executive session | (a) or (b) | Blocked |
| Write the settings table through the direct database API | Executive session | **(b) only** (transaction always rolled back) or on a copy | Blocked with a permission error; settings table unchanged |
| Call the reservation / settlement function directly | Executive session | **(b) only** (transaction always rolled back) or on a copy | Blocked; reservation table unchanged |

## B2. SQL and deploy when adding a module to a running core †

- [ ] Before running the SQL: save the **database catalog** (tables, functions, privileges, policies, triggers) and the **configuration** (master switch, caps, groups, `ai_*` settings). This copy is for restoring and for reference; the baseline for "0 changes" is the snapshot taken in step 2, after switching off and setting the flag.
- [ ] **Freeze, then compare existing data** (5 steps, in this exact order). No legitimate change happens while the SQL runs, so no exceptions table is needed:
  1. **Freeze.** In **one transaction** (SQL statement drafted by the lead session, run by the project owner): lock the configuration row, record the master switch state, **turn off the master switch and set the `frozen` flag**. Record the state of each scheduled job, then pause the retention-based deletion schedule; wait until there are **0 open turns, 0 open reservations, 0 running ingestion jobs, 0 running out-of-turn calls** (speech-to-text, embeddings). Maximum wait = the "stale turn" threshold (`references/06` section 2, longer than a maximum turn). When the wait runs out: run, **once**, the task that marks chat turns, ingestion jobs and out-of-turn calls (speech-to-text, embeddings) **stuck past their age** (each type by its own limit) for **everyone** (statement drafted by the lead session, run by the project owner); their reservations **keep their upper bound and original period**, are not settled and not deleted; record their count in the deployment record, and do **not** count them as "open". If a turn or reservation **not yet past its age** remains → things are not quiet yet: stop, do not run the SQL. `ai_*` write requests that started **before** the switch-off (card confirmation, "seen" writes, admin check): wait for their transactions to finish before taking the baseline. Pending cards (M2): cancel them all before the snapshot (the cancellation happens **before** the baseline). The read query that checks "quiet" is drafted by the lead session and run by the project owner. **Block every `ai_*` write path** during the freeze: the chat route and the confirmation route stop at the switch check; `confirm_card` with the master switch off returns the generic code and **writes nothing**, not even an audit row (`references/detailed-process.md` M2); admin check: while the `frozen` flag (`references/06` section 1) is on, the server rejects every change request (`references/09` section 1b, Q6), without relying on telling people; notifying everyone with access in advance is an extra measure. A running core that does not have this flag yet: the recommendation is to add the flag with a small patch first; if it is not added, record the flag test case as "not applicable" and notify everyone with access in advance; if the comparison finds a difference in the configuration or in adjustment entries recorded by an administrator, still stop, find who wrote it and when, then decide whether to roll back or redo from step 1; the deletion schedule and every scheduled job that writes to `ai_*` (80% alert, marking cards expired) are paused †.
  2. **Take the baseline:** save the **column list** of each `ai_*` table; for every row of every `ai_*` table: the row key + a hash of **all current fields** (no content), stored on the project's own server and never sent outside. Cards (M2): recompute the hash from the normalized arguments; do not use the stored hash column.
  3. **Run the SQL** (the project owner runs it personally).
  4. **Compare:** every existing row is still there, and its hash, computed over **exactly the columns captured in step 2**, is **unchanged**; new columns the migration adds to existing tables: every existing row holds **exactly the initial value listed in advance** (for example the M1 flag per `references/06` section 1); **0 new rows** in existing tables; the module's new tables contain only the initial rows listed in advance; catalog and configuration before / after: only the module's objects, **0 changes outside the module's scope**; privileges on the new objects match section 5 of `references/06`. Any difference is a **failure** → stop, roll back.
  5. Clear the `frozen` flag, then **restore exactly the state recorded in step 1** for the master switch, the deletion schedule and **every** scheduled job (anything that was off stays off); check each item against the record. Whichever step the process stopped at, this step must still be done after rolling back. Record in the deployment record how long the assistant was off (usually a few minutes).
- [ ] **A rehearsal of all 5 steps on a copy is mandatory**, with four planted cases: (a) a migration that changes a field of an existing row → **caught**; (b) a migration that adds a row to an existing table → **caught**; (c) a migration that adds a column to an existing table, with an initial value on the list → **passes**; (d) a new column holding a value not on the list → **caught**. Freeze check: with the `frozen` flag on, saving quotas and recording an adjustment entry through the admin check → both rejected, 0 rows changed; plant a stale turn past its age with a reservation → step 1 can proceed, and the reservation keeps its full amount; hold a write request in progress when the switch is turned off → the baseline is taken only after it finishes; after turning off the master switch, send a chat question and call `confirm_card` directly (cancelled card, nonexistent card ID; **only if M2 already existed** before this addition; if not, record "not applicable": a function that does not exist does not count as a rejection) → rejected, 0 new rows in every `ai_*` table (including the audit table).
- [ ] SQL rehearsal on the real database (only if the project owner allows it): all 7 conditions in section B; after the rehearsal, compare the catalog before / after: 0 new objects.
- [ ] **On the real database:** follow the 5 steps above exactly; the project owner allows it and picks a low-usage time.
- [ ] The **module's own switch** is OFF after the SQL and after the deploy (M3: both `m3_enabled` and `m3_browser_path`); the master switch is back to its exact pre-freeze state at step 5; caps and groups stay as in the approved configuration.
- [ ] (M3, browser path) **Before turning on** `m3_browser_path` (checked by checklist, not by an automated test): there is verbal acceptance, #14, from **this project**; each allowed browser family has a row in the recipient register (`S5-T8`: vendor, policy link, check date); the browser family list in the configuration matches the register.
- [ ] After the deploy: the core still runs per the approved configuration (if it was on: the pilot group can ask questions; if it was off: it is still off and the button does not show; the post-deploy checks pass); users see nothing of the module.
- [ ] The monthly estimate is redone to include the module's cost (`references/detailed-process.md` `S4-T17`) before turning on the module switch.
- [ ] (M1) Only once these are done: the permission checks in sections B and C for the new objects, the written approval `S5-T8` with M1's recipients, the key and the spending limit. The master switch must already be on under the approved configuration; if it is off, stop and ask the project owner (while it is off, every reservation is refused). Then turn on `m1_enabled` and **keep `m1_open_to_users` OFF**: ingest the real store and run the retrieval evals on it; open to the trial group only after all four thresholds are met (`references/detailed-process.md` M1 principle 15) †.
- [ ] (M1) After M1 is turned on for the first time: record as the **safe version ID** a version that reads the `m1_ever_enabled` flag (the pre-M1 version is no longer a safe version; section E "Rollback levels", level 3). If there is no other target version yet and the web app must be rolled back for a bug **outside** the assistant: ask the project owner; roll back to the pre-M1 version only while the master switch is OFF, revoke the model key first so the old version cannot turn the assistant back on, and keep it that way until a version that reads the flag is deployed again †.
- [ ] The permission checks in sections B and C apply to the module's **new** tables / functions / routes, under the same rule: read-only, or a transaction that is always rolled back.

## C. Deploy (first deploy: AI OFF)

- [ ] The project owner says **"deploy"**. Record the deployment ID.
- [ ] Deploy with **AI OFF** (no key yet, switch off).
- [ ] **Check the settings route** (`S5-T6`, right after this deploy, **before** adding the key and turning on the group; method (a); **GET only**):

| Call | As | Result must be |
|---|---|---|
| The app's settings route, GET (read the summary) | Executive session | Readable even with AI OFF and no key yet (the route is live; `references/09` section 1b) |
| The app's settings route, GET | Employee session | Blocked |
| (Path B) The assistant's new internal endpoint, called directly, state-preserving requests only | Low-role session | Blocked with the app's permission error (for example 403); 0 new rows in `ai_*` tables |

The settings route POST cases (Executive turns on / off, employee POST, wrong origin) run on a copy / synthetic-data environment before Step 5 (`references/09` section 4), never on production.

- [ ] **Post-deploy checks** (run after EVERY deploy, including the one that adds the key):
  - [ ] The login page returns 200; the assistant API is blocked when signed out; the status route returns "unavailable" while AI is still OFF (first core install; running core: exactly as in the approved configuration).
  - [ ] Smoke / e2e tests for existing features pass; users see nothing new (adding a module: nothing of the module is visible).
  - [ ] Public asset scan (section D) passes.
  - [ ] Rolling back to the safe version still works (the version ID is still on the hosting).
- [ ] **Written approval for real data** (`S5-T8`): data types, each recipient (including the browser vendor when the browser speech recognition path is on; this recipient table is M3's recipient register), processing location, retention period; dated. None → stop at the synthetic-data environment.
- [ ] The project owner **enters the production key personally** into the hosting environment variables (`S5-T9`, the **only time** the production key is entered; Step 0 only decides the variable name, workspace and spending limit); redeploy; record the deployment ID; rerun the post-deploy checks.
- [ ] The project owner sets a spending limit at the provider, in a separate workspace, higher than the monthly cap [N41].
- [ ] Maximum server function duration on the real hosting plan ≥ turn timeout + margin.

## D. Public asset scan (after EVERY deploy)

1. Get the **asset inventory** of the exact build / deploy: every JS file (including the assistant's **lazy-loaded** parts), CSS, source maps (if served), images, fonts, static files. Inventory source: the build tool's manifest file, or a listing of the build output folder.
2. Download each file **as a signed-out visitor** (static assets are usually served publicly even when the page requires sign-in).
3. Record: expected file count, files downloaded / read successfully, download errors. Each downloaded file must match the **size or hash** in the build manifest (the server returning an HTML page in place of a missing JS / CSS file → counts as a download error). **A missing file or any download error → the gate has not passed.**
4. Scan with a script that reads UTF-8 and normalizes to NFC:

| Search for | Result must be |
|---|---|
| The key prefix of each provider in use; the key variable names; the fake key string used in the check build | 0 |
| Real names, per the procedure in `references/05` section 5 | 0, except the approved exclusion list |
| Emails, phone numbers, real people's IDs | 0 |
| Guide images / static files with real people's names / photos | 0 |

## E. Turning on and opening up gradually

- [ ] The project owner turns on the pilot group on the Settings page.
- [ ] Only people in the group see the button; people outside the group see nothing.
- [ ] The log has rows, with no content.
- [ ] Open and use the chat panel with the canary string: 0 network requests to domains outside the `S2-T12` list; 0 occurrences of the canary string in logs / third-party tools (success path and error path).
- [ ] Hand over the monitoring plan (`S5-T12`): Step 5 ends here. The 1-week closed pilot and the criteria for opening up to the next group belong to `references/detailed-process.md` Step 6.
- [ ] Pending security migrations have run before opening up to the whole company.

**Rollback levels (light → heavy)**

| Level | Do | Time |
|---|---|---|
| 1 | Turn off the switch | A few seconds |
| 2 | Revoke the API key | A few minutes |
| 3 | Go back to the **safe version** recorded in section A (not "the version just before" if there have been several deploys). When M1 **has ever been on**: the target version must be one that reads the `m1_ever_enabled` flag (does not replay assistant-role replies). If the flag was validly cleared after the history upgrade option and the target is the basic version → **set the flag back to true before rolling back**. No such version → do not use level 3 (except the exception for a bug outside the assistant in section B2); keep the assistant off (level 1); if a key leak is suspected, still revoke the key (level 2) † | A few minutes |
| 4 | The SQL is additive only, so leave it in place; never drop tables during an incident | |

## F. Routine operations

| Cycle | Task |
|---|---|
| Daily (first week) | Errors by status; number of turns that hit a quota |
| Weekly | Cost per day / person (figures only) against the updated monthly estimate; 80% alert; spot-check 5 random questions against the screen |
| Monthly | Rerun the paid suite (small cap, new eval key); check the price list and update the upper bounds; review the allowed groups; check the spending limit at the provider |
| When the data schema changes | Update the project's filled-in `references/01`, the column allowlist and the forbidden-column scanner; rerun the eval set |
| When changing model / provider / adding a recipient | Recheck the "Provider notes" box; test the API with every combination; rerun the paid suite; redo the written approval for real data |
| After every deploy | Post-deploy checks (section C) |

## G. Incident handling

| Incident | Do immediately | Then |
|---|---|---|
| Someone sees data outside their permissions | Rollback level 1 (turn off) | Find the cause; add an eval question; fix; rerun everything; the project owner decides whether to turn it back on |
| Suspected key leak | Rollback level 2 (revoke the key) | Scan assets, logs, history; the project owner creates a new key |
| Unusual cost spike | Lower the daily cap or turn off | Review the log by person / model tier; adjust quotas |
| Wrong numbers in answers | Record the question, time and role (no sensitive content) | Add an eval question; fix; rerun |
| Prolonged provider outage | The assistant reports the error on its own | Watch the provider's status page |
