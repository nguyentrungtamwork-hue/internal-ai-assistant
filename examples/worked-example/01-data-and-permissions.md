# 01. Data and permissions

> **Illustrative.** An invented wholesaler, not a real rollout; the approvals and attempts are part of the story. Follows [`templates/01`](../../templates/01-data-and-permission-survey.md), shortened.

| Item | Filled in |
|---|---|
| Code version read | The sample in `examples/core-lookup` |
| How counts were obtained | (b): the project owner ran the count queries and sent back the numbers |
| Where row-level permissions are enforced | **Path B**, in application code (`app.mjs`). The database uses one shared account |
| Commitment | No real personal data copied |

## 1. Read-first summary

An order system with 7 active accounts. Salespeople see their own orders, managers also see their direct reports, warehouse staff see the stock of their warehouses, admins see everything. The most dangerous spot is `orders.note`: free text that often contains customer details. The system does not store prices of competitors or delivery times.

## 2. Roles and secondary flags

| Role | Accounts | What it can see on screen | Computed where | Secondary flags |
|---|---|---|---|---|
| Employee | 5 | Own orders | Code: `orderSummary` | "Has direct reports": also the orders of direct reports |
| Warehouse | 1 | Own orders; stock of the warehouses assigned to them | Code: `stockList`, table `warehouse_access` | none |
| Admin | 1 | All orders, all stock, company totals | Code: `companyOrders` checks the role itself | none |

An eighth account belongs to someone who left. It must be refused everywhere.

## 3. Sensitivity classification

| Table | Column | Level | Who can read it | Notes |
|---|---|---|---|---|
| `person` | `id`, `role` | B | The person, their manager, admin | The assistant uses codes only; the asker's own role is sent with the question |
| | `manager_id`, `active` | B | Admin | Used for permission checks, never sent |
| | `name` | C | The person, their manager, admin | The screen fills it in; never sent to the model |
| | `phone` | D | Admin | **Never** |
| `period` | `year` | A | Everyone signed in | A year without a row has no data yet; that is not zero |
| `orders` | `id`, `person_id`, `year`, `status` | B | Per `orderSummary` | Sent as counts per person code and year; the order id is never sent |
| | `customer` | C | No function here returns it | Not requested by any tool |
| | `note` | D | No function here returns it | Free text with customer details. **Never** |
| `stock` | `item`, `warehouse`, `quantity` | B | Per `stockList` | |
| | `item_name` | ~~A~~ **C** | Per `stockList` | **Changed at the gate:** staff can edit it, so it is free text. Table on screen only |
| | `cost` | D | Admin | **Never** |
| `warehouse_access` | all | B | Admin | Used for permission checks, never sent |

**Check:** 5 tables here, 5 business tables in the database catalog.

## 6. Data the system does not store

| Question a user might ask | What the assistant should say |
|---|---|
| "When will this order arrive?" | "The system doesn't store delivery times. Please contact the warehouse." |
| "What do other sellers charge for this item?" | "The system doesn't store this information." |

## 7. Screen calculation logic

| Figure | Screen | Function | Can it run on the server? |
|---|---|---|---|
| Orders received, delivered, cancelled, open for one person | My team | `orderSummary` in `app.mjs` | Yes |
| The same for the company | Company | `companyOrders` in `app.mjs` | Yes |
| Stock lines and total quantity | Stock | `stockList` in `app.mjs` | Yes |

## 8. Real questions by role

| Role | Sample question | Function | Highest level touched |
|---|---|---|---|
| Employee | "How many of my orders are still open?" | `orderSummary` | B |
| Manager | "How many orders are still open for EMP2?" | `orderSummary` | B |
| Warehouse | "How many ITEM1 do we have?" | `stockList` | B |
| Admin | "How many orders did the company receive this year?" | `companyOrders` | B |

## Gate 1

- [x] Every table is classified (5 of 5).
- [x] The "never send" list holds every level D column (`person.phone`, `orders.note`, `stock.cost`) and the other free text (`person.name`, `orders.customer`, `stock.item_name`). **Second attempt.** The first one had `stock.item_name` at level A, so it was missing from the list.
- [x] Every figure in the sample questions points to its screen function.
- [x] The project owner approved the "never send" list and the "data not stored" list.
- Not shown here: field privileges per role (section 4), functions with elevated privileges (5), integration points (9), third parties that see data (10), risks (11), the document scan for real names and numbers.
