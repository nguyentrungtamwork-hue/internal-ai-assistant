# Template 02: Tool contracts (Step 2)

Each tool is a fixed "lookup button". The AI only picks a button and fills in typed arguments.

## 1. Template for one tool spec

| Field | Fill in | Rule |
|---|---|---|
| Name | `get_<thing>` | snake_case, verb + object; no duplicates |
| Purpose (description for the model) | | 1 to 3 sentences: when to use it, when NOT to use it. No people's names, no real codes |
| Allowed roles | | Per the matrix in section 3 |
| Arguments | | For each argument: name, type, required or not, limits (list of values, numeric range, date format, maximum length). **Forbidden:** arguments that accept SQL, table names, column names, URLs, file paths |
| Server-side argument validation | | **Required for every tool**, strict ones included: type, range, length, list of values (compared case-insensitively). Invalid → error `invalid_argument` |
| Read source | | Which table / read function; always through the shared read layer, with the asker's session (Path B: exactly the service function the screen calls, identity taken from the session) |
| Allowed columns | | Allowlist; state explicitly the columns deliberately NOT requested |
| Reused calculation function | | file:line of the screen's function; writing a new formula is forbidden |
| Second permission check | | Admin-side tools check the role themselves at the top of the function |
| Returned to the model (`data`) | | Only the figures needed to answer; people replaced by codes; no **free text taken from data** (definition: `references/03` section A). Scoped exceptions: (a) document names / group names that passed `references/03` P4; (b) M1 document passages per the M1 appendix |
| Returned to the UI (`view`) | | Table / chart built by the server; the model receives only a `view_id`. The server issues the `view_id`, bound to the asker + the turn; the UI builds a table only for a `view_id` present in the response of **that same turn**; an id from an earlier turn, from another person, or made up by the model → drop it, show no table † |
| ID → name map | | Only the codes present in this turn's results, sent separately to the browser |
| Tool type | | **List** (returns a list of rows) or **aggregate** (returns totals, counts, averages) |
| Resource limits | | Database timeout; honors cancellation signals; number of rows sent to the model. Maximum rows read by the query: a **list** tool that exceeds the cap truncates and reports "truncated"; an **aggregate** tool computes in the database (count / sum inside the query), or, if it exceeds the row cap, returns error `over_limit` and **returns no figure** (a total over a truncated set is a wrong number, which violates P7) |
| Health data | | If touched: follow `references/03` P6 (no per-person breakdown in `data`; group threshold applied after all filters; only one aggregation level for the same metric and period, or complementary suppression; checked across the full set of totals one role can see) |
| Errors | | Error codes: `no_permission`, `no_data_yet`, `over_limit`, `invalid_argument`, `timed_out`. Errors go back to the model as tool errors, not thrown outward |
| Examples | | 2 questions → expected arguments; 1 question for which this tool may NOT be used |

**Short filled-in example (one tool):**

```
Name: get_orders
Purpose: Number of orders received / delivered / still pending for one salesperson in a year. Not for stock levels.
Roles: every role (employee: self only; manager: self + reports; admin side: everyone)
Arguments:
  - user: person code, optional, default = the asker; the server validates the code format
  - year: integer 2020..2100, optional, default = the current year (local time);
    the server checks the range (strict cannot check numeric ranges)
Read source: the order read function through the shared read layer, the asker's session
Allowed columns: person code, year, orders received, orders delivered, orders pending
Columns not requested: customer name, notes, delivery address
Calculation function: <file:line of the screen function>
data: { user: "EMP1", year: 2026, received: 12, delivered: 3, pending: 9 }
view: 1-row table
Limits: read at most 1 row; 10 seconds; honors cancellation signals
Errors: no_permission (asking about someone out of scope), no_data_yet (year has no data yet), invalid_argument (year = 1999)
Examples: "How many of my orders are still undelivered?" → {}; "EMP1's orders in 2025" (asked by EMP1's manager) → {user:"EMP1", year:2025}
Do not use for: "How many ITEM1 are left in stock?"
```

## 2. Tool catalog

| # | Name | Short purpose | Highest sensitivity level | Group (standard / manager / admin) | Strict? |
|---|---|---|---|---|---|
| 1 | | | | | yes / no |

There should be 1 **clarifying-question** tool (for ambiguous questions): at most 3 options; once it is called, the turn stops immediately.

## 3. Tool × role matrix

The tool set is chosen from **flags the server computes on every turn**, not from the role the browser sends. The tool list is the permission scope.

| Tool | Employee | Has direct reports | Admin | Admin (view-only) | Executive | Matching screen |
|---|---|---|---|---|---|---|
| | ✓ / – | | | | | |

**Check:** for each ✓, you can point to the screen where that role sees the same data.

## 4. Schema limit count and API test cases

One row for **each distinct tool set / parameter set** the matrix produces (role × secondary flag × model tier). Every row must have an API test case in `S4-T8`.

| Combination (role, secondary flag, model tier) | Tools | Strict tools | Optional parameters (cumulative across strict schemas) | Union-type parameters (cumulative) | Within limits? | API test case id |
|---|---|---|---|---|---|---|
| | | | | | | |

> **Provider note (Anthropic, checked 2026-12-09) [N54].** Limits for requests that use `strict`: at most 20 strict tools; at most 24 optional parameters and 16 union-type parameters, **cumulative** across all strict schemas; non-strict tools do not count. There is also an internal "schema too complex" limit you only find out about on a real call. Strict does not support `minimum`, `maximum`, `minLength`, `maxLength`. The schema grammar is cached for 24 hours → do not put person codes or people's names in fixed value lists.

**If you exceed the limits:**
1. Merge similar tools, or turn optional parameters into required ones with an "all" value.
2. If still over: drop strict from the **lowest-risk** tool, in a **fixed order** (so the prompt cache does not break).
3. Record which tools are not strict and why.

## 5. API call settings (one constants file)

| Setting | Fast model | Deep model | Notes |
|---|---|---|---|
| Model id | | | Take it from the provider's docs on the day of the work |
| Fallback model | | | If enabled, the reserved amount is computed per `references/06` section 3 (the only formula) |
| Max output tokens | | | |
| Reasoning effort | set explicitly | set explicitly | Do not leave the default |
| Tool choice | auto | auto | Do not force |
| Max model calls / turn | | | |
| Max tools / turn, max in parallel | | | `references/06` section 2 |
| Cost cap / turn | | | |

The system prompt is fixed byte for byte; date and time, role, scope, and the open page (filtered) go in a separate context message. The prompt contains these rules: history is only conversational context, **not a source of figures**; every figure / piece of data in the answer comes from tools called in that turn, under current permissions; if no tool succeeds, reply only "I couldn't look that up" and state no figures; on partial success, state only the supported part (`references/09` section 3) †.

## 6. Model selection rules (free, on the server)

| Condition (compared after stripping diacritics) | Result |
|---|---|
| The role may not use the deep model, or its deep-model turns are used up | Always the fast model, no invitation |
| The user clicks "Deep analysis" (a request from the browser) | Deep model, **after** the server checks the role and the quota |
| Has an analysis word **and** a broad-scope word | The server picks the deep model itself |
| Only one of the two signals | The fast model answers with figures first + offers "Deep analysis" |
| Anything else | Fast model |

Do not switch models mid-turn. The eval set needs at least 40 routing questions, threshold ≥ 90%.

## Gate for this template

- [ ] Every tool has all the fields in section 1.
- [ ] 0 arguments that accept SQL / table names / column names / URLs.
- [ ] Test: call each tool with out-of-range / too-long / wrong-case arguments → rejected or correctly normalized.
- [ ] Section 4: every row is "within limits" and has an API test case id.
- [ ] Section 3: every ✓ has a matching screen; approved by the project owner, with the date recorded.

---

## Appendix M1: document-reading tool contract

**Not yet proven in practice.** Applies in addition to (not instead of) section 1.

| Field | Rule |
|---|---|
| Name | `search_documents` |
| Arguments | `question`: string ≤ 300 characters; this limit applies only to the argument the model fills in (which goes through the data policy, `references/03` P16); by default, the text sent for embedding is the original question after the policy, under the question length limit; `passage_count`: number 1..5 |
| Read source | A search function that **runs with the caller's rights**, filtering permissions inside the query of each search arm; definer-rights functions are forbidden |
| Text allowed to reach the model | Only passages of **approved** documents, current version, sanitized, wrapped in data labels |
| Limits | ≤ 5 passages / call; ≤ 1,200 characters / passage; ≤ 6,000 passage characters / turn (the project owner confirms) |
| Search method | Two arms, keyword + vector, merged by rank, dropping candidates below the relevance floor; when the question contains a code, passages with exactly that code rank first, and if there are none the result is empty; another call in the same turn skips passages already sent; scores are not sent to the model (`references/detailed-process.md` M1 principle 13) † |
| Code patterns | The project declares the prefixes (for example `FORM`, `REF`) and the number format; spaces, dashes, dots, no separator and no diacritics are all accepted. The project also declares which prefixes are ordinary words too (for example `FORM`): followed by a space and not written the way it was declared, it needs a closer look: a number that starts with 0 ("form 07") → a code; a unit after the number ("send the form 3 days before") → not a code, at ingestion as well as in questions; anything else ("form 12") → a code if some passage the asker can read contains it, otherwise plain text. A code written in any other way is not treated as a code. The question and the passages use the same pattern: at ingestion the server extracts the codes from each passage's original text (before separators are removed) and stores them separately, so two table cells "FORM" and "08" do not become the code FORM-08. Changing the patterns means building a new index † |
| Reranking | OFF by default; only changes the order of permission-filtered candidates; receives at most 20 passages, 24,000 characters per call; on an error, the merged order is kept (`references/detailed-process.md` M1 principle 14) † |
| `data` | Wrapped passages + document id + version |
| `view` | Source list: title, version, internal link |
| Cost | Embedding calls **for questions and for document passages** go through cost reservation, with a separate key. Questions: reserved per turn (`references/06` section 3). Documents: the ingestion job uses a **separate reservation function** keyed by job id (`references/06` section 3b): job account, running job, approved source, job budget, company cap; it creates no user turns (`references/detailed-process.md` M1 principle 11) |
| History | Once M1 **has ever been enabled** (flag `m1_ever_enabled`, even if M1 is turned off later), the server **replays no assistant-role answer** from the history the browser sends and keeps only the user's questions; the browser still displays the earlier answers. Upgrade (history stored by the server itself, not taken from the browser): `references/detailed-process.md` M1 principle 5. Document id + version are used only to display sources |
| Turn mode (when M2 is also enabled) | `search_documents` is only in the tool set of read-mode turns; the server fixes the mode before running any tool (`references/detailed-process.md` M1 principle 9) |
| Empty result | `no_results` (the search ran, the documents do not cover it); `nothing_new` (called again in the turn, every candidate already sent): **not errors**, so the line "Some of this couldn't be looked up" is not appended; they also do **not** count as a successful tool when an answer contains numbers (`references/09` section 3) † |
| Errors | `search_failed` (both arms failed, or one failed and the other found nothing; see the exception for codes in principle 13), `over_limit`, `invalid_argument` |
