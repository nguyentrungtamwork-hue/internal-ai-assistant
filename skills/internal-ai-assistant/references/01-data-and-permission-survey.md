# Template 01: Data and permission survey (Step 1)

A template to fill in. Goal: know exactly what data exists, how sensitive it is, who can see what, where each figure is computed, and who else is looking at the page.

**Survey rules**
- Read only source code, the database structure and **counts**. Do not read the content of real rows. Do not copy personal data into the document.
- Read the structure from the migration files in the repo. For counts and permissions, the project owner either (a) grants a temporary account that can only view the system catalog and estimated statistics, or (b) runs the count queries / permission-catalog queries the lead session wrote and sends back the **numeric results**.
- Do not read `.env*` files or key files. If you need to know which variables exist, search the code for the variable **names**.
- Examples in the document use only fake codes: `EMP1`, `MGR1`, `DEPT1`.

## 0. Document header

| Item | Fill in |
|---|---|
| Survey date | |
| Code version read (branch + commit hash) | |
| How counts were obtained (a / b) | |
| Surveyor | |
| Commitment | No real personal data copied |

## 1. Read-first summary (at most 12 lines)

Write for someone who has never seen the system: what it does, how many users, how many roles, the main data, the most dangerous spot, and the data it does not store.

## 2. Roles and secondary flags

| Role | Accounts (count) | What it can see on screen | Computed where (database / code) | Secondary flags (e.g. "has direct reports", "view-only") |
|---|---|---|---|---|
| | | | | |

## 3. Sensitivity classification

| Level | Meaning | Common examples | Send to model? |
|---|---|---|---|
| A | Public within the organization | Department names, job titles, catalogs | Allowed |
| B | Internal, by role | Stock levels, sales, order status | Allowed, if the asker can see it on screen |
| C | Private | Full names, credit limits, order cancellation reasons, notes | Restricted: IDs instead of names; no free text |
| D | Highly sensitive | Identity documents, addresses, dates of birth, contact details, passwords (including temporary ones), coordinates, photos, attachments, per-person health data, salaries | **Never** (the system's structured columns) |

The "Send to model?" column applies to data in the system's **structured columns**, read through tools. **Free text that still reaches the AI** (what users type / say, document names / group names) can only be filtered for structured patterns; names, addresses and health details written as free text are not guaranteed to be blocked (`references/03` section A2).

| Table | Column / column group | Level | Who can read it (Path A: per the row rules; Path B: per the service function the screen calls) | Notes |
|---|---|---|---|---|
| | | | | |

**Check:** the number of tables here = the number of business tables counted from the database catalog.

## 4. Column privileges by role

| Level C / D column | Role 1 | Role 2 | Role 3 | Anonymous account | Permission-catalog query used |
|---|---|---|---|---|---|
| | yes / no | | | | |

No cell may be left empty. Path B (permissions enforced in application code, `references/detailed-process.md` Step 1): each row is a field the service function returns; the "Anonymous account" column says "not applicable (Path B)"; the last column names the service function you read.

## 5. Functions that run with elevated privileges

| Function | What it returns | Broader than needed? | Safe schema search path set? | Exposed to anonymous users? | May the assistant call it? |
|---|---|---|---|---|---|
| | | | | | |

## 6. Data the system does NOT store

| Question a user might ask | Why it can't be answered | What the assistant should say |
|---|---|---|
| Example: "What price are other sellers charging for this item?" | The system does not store other sellers' prices | "The system doesn't store this information. Please contact the department in charge." |

## 7. Screen calculation logic

| Figure | Screen | file:line of the calculation function | Pure function? | Can it run on the server? | Work needed |
|---|---|---|---|---|---|
| | | | | | |

## 8. Real questions by role

| Role | Sample questions (at least 3) | Data source | Calculation function | Highest sensitivity level touched |
|---|---|---|---|---|
| | | | | |

## 9. Technical integration points

| Item | Current state (file:line) |
|---|---|
| Existing API route pattern (origin check, session, active account, login lock) | |
| How the database client carrying the user's session is created | |
| Maximum run time of a server function (hosting plan) | UNVERIFIED if not yet checked |
| Middleware, security headers, content security policy | |
| How the login session is refreshed | |
| Existing key variables (names only) | |
| Security migrations waiting to be run | |

## 10. Inventory of third parties that see data

Include scripts loaded into the page (analytics, session recording, support chat, ads), error / performance monitoring tools in the browser and on the server, proxies, and hosting logs.

| Name (type) | Runs in (browser / server / network) | Sees request body? | Sees response? | Sees page content (DOM)? | Receiving domain | How it is excluded from the assistant |
|---|---|---|---|---|---|---|
| | | yes / no / unknown | | | | |

"Unknown" counts as "yes" until checked.

## 11. Risks and UNVERIFIED items

| Risk / unverified item | Level | Impact on the assistant | Proposal |
|---|---|---|---|
| | | | |

## Gate for this template

- [ ] Section 3: 100% of business tables classified.
- [ ] Sections 4 and 10: every cell has a result.
- [ ] Section 7: every figure has a file:line or says "no function yet".
- [ ] The "never send" list (level D + free text taken from data) is approved by the project owner, with the date recorded.
- [ ] Document scan per the `references/05` section 5 procedure: 0 real full names; 0 emails, 0 runs of 9 to 12 digits **outside the locked register of synthetic values** (`references/04` section 1).
