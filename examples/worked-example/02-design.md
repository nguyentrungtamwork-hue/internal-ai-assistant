# 02. Tool design

> **Illustrative.** An invented wholesaler, not a real rollout; the approvals and attempts are part of the story. Follows [`templates/02`](../../templates/02-tool-contracts.md), shortened.

## 1. One tool contract in full

| Field | Filled in |
|---|---|
| Name | `get_orders` |
| Purpose | Number of orders received, delivered, cancelled and still open for ONE person in one year. Not for stock levels |
| Allowed roles | Every role. What each may see is decided by the function it calls |
| Arguments | `person`: code matching `EMP`, `MGR`, `WHS` or `ADM` plus 1 to 3 digits, optional, default = the asker. `year`: integer 2020 to 2100, optional, default = the current year on the server's clock |
| Server-side validation | Type, pattern, range; case and spaces around a code are cleaned; an unknown argument is refused. Invalid → `invalid_argument` |
| Read source | `orderSummary` in `app.mjs`, the function behind the "My team" screen, with the asker's session |
| Allowed columns | Counts by `status` |
| Columns NOT requested | `customer`, `note`, `phone` |
| Reused calculation function | `orderSummary`. No new formula |
| Returned to the model (`data`) | `{ person: "EMP2", year: 2026, received: 23, delivered: 12, cancelled: 2, open: 9 }` |
| Returned to the screen (`view`) | A table with one row. The server issues its id, valid in this response only |
| Tool type | Aggregate, computed in the database |
| Errors | `no_permission` (also for a code that does not exist), `no_data_yet`, `invalid_argument`, `timed_out`, `failed` (anything else, with no details) |
| Second permission check | Not an admin tool. `orderSummary` itself decides whether the asker may see this person |
| ID → name map | The one person code in the result; the server adds the name only if the asker may see that person (`displayNames`) |
| Resource limits | 10 seconds; one row, counted in the database. The sample cannot cancel a query that is already running |
| Health data | None |
| Examples | "How many of my orders are still open?" → `{}`; "EMP2's orders in 2025", asked by the manager → `{ person: "EMP2", year: 2025 }` |
| Do not use for | "How many ITEM1 are left?" |

**A decision worth copying.** A code that does not exist gets the same answer as a person the asker may not see. Otherwise anyone could find out which codes are in use by trying them.

## 3. Tool × role matrix

| Tool | Employee | Has direct reports | Warehouse | Admin | Matching screen |
|---|---|---|---|---|---|
| `get_orders` | ✓ self | ✓ self and reports | ✓ self | ✓ everyone | My team |
| `get_stock` | – | – | ✓ own warehouses | ✓ all | Stock |
| `get_company_orders` | – | – | ~~✓~~ **–** | ✓ | Company |
| `ask_user` | ✓ | ✓ | ✓ | ✓ | none: reads no data |

**Changed at the gate:** the tick for warehouse staff on `get_company_orders` had no matching screen.

## Limits

| Limit | Value | Why |
|---|---|---|
| Model calls per question | 5 | |
| Tools per reply / per question | 3 / 6 | |
| Stock rows sent to the model | 20 | `total` is computed in the database over every line, and `cut: true` says the list is shorter |
| Stock rows in the table on screen | 200 | |
| Time per tool / per question | 10 s / 60 s | |

Values for illustration, in [`config.mjs`](../core-lookup/config.mjs).

## Gate 2

- [x] Every tool has a contract; 0 arguments accept SQL, table names, column names or URLs.
- [x] Every tick has a matching screen. **Second attempt.**
- [x] Calling each tool with arguments that are out of range, too long or of the wrong type is refused.
- [x] The project owner approved the matrix.
- Not shown here: the count of schema limits for each role (section 4), API call settings (5), choosing between a fast and a deep model (6), the independent plan review (`S2-T16`), the 40 routing questions, the list of operations that use admin privileges.
