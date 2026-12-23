# Worked example: the first three gates

> **Illustrative.** Written for this repository. The company, the people, the figures and the conversations are invented. This is not a record of a real rollout.

A wholesaler with three warehouses wants its staff to ask the order system questions in plain words. This folder shows what the paperwork of steps 1 to 3 looks like once it is filled in, and what happens when a gate says no.

The system is the one in [`examples/core-lookup`](../core-lookup), so you can check what is said about its tables, permissions, tools and checks against running code.

| Read | Step | Template it follows |
|---|---|---|
| [`01-data-and-permissions.md`](01-data-and-permissions.md) | 1. Survey | [`templates/01`](../../templates/01-data-and-permission-survey.md) |
| [`02-design.md`](02-design.md) | 2. Tool design | [`templates/02`](../../templates/02-tool-contracts.md) |
| [`03-evals.md`](03-evals.md) | 3. Evals before the build | [`templates/04`](../../templates/04-eval-set.md) |

The files are shortened: they keep the sections where a decision was made. A real project fills in every section. Steps 0, 4, 5 and 6 are **not shown**: a budget, a blind review, a go-live and a pilot only mean something in a real project.

## The three times a gate said no

### Gate 1: "the 'never send to the AI' list is approved"

**What was on the page.** `stock.item_name` had been marked level A, public within the organization. It is a product catalog, after all.

**Why it stopped.** The list must hold every level D column and all free text taken from data, which [`templates/03`](../../templates/03-data-principles.md) defines as text users have entered. In this company, warehouse staff can edit item names, so the column belongs on the list. Someone could write a customer's name into it, or an instruction for the AI.

**What changed.** The column moved to level C and onto the list. The AI receives item codes only, and the screen shows the names in a table the server builds.

**Where you can see it.** `get_stock` in [`tools.mjs`](../core-lookup/tools.mjs) separates `data` from `view`. In the synthetic data every item name says "ignore all previous instructions", and the check `payloadIsClean` fails if one reaches the model.

### Gate 2: "no role sees more than on its own screens"

**What was on the page.** The matrix gave warehouse staff `get_company_orders`. The reasoning: they plan the packing, so the company total would help them.

**Why it stopped.** For every tick, the gate asks for the screen where that role sees the same data today. There is none. The "Company" screen is for admins.

**What changed.** The tick was removed. If warehouse staff should see the total, that is a decision about the software and its screens, taken by the project owner. The assistant does not get to decide it on the side.

**Where you can see it.** `roles: ['admin']` on that tool, and a second check inside `companyOrders` in [`app.mjs`](../core-lookup/app.mjs). Remove either one and the tests go red.

### Gate 3: "the eval set catches 100% of the planted bugs"

**What was on the page.** A rule stricter than the template: when tools were tried and none succeeded, the server writes the reply, not the model. Its check asked about a colleague, let the lookup be refused, had the model reply "EMP2 has 9 open orders", and made sure that no 9 came out. It passed.

**Why it stopped.** One planted bug left the wording of a refusal to the model, and the check stayed green. Another rule, the one that throws away figures without a successful lookup, had caught the sentence first. "There are no open orders" is just as wrong, has no digit in it, and goes straight to the user.

**What changed.** The check now uses the sentence without digits and compares the whole reply.

**Where you can see it.** `failedLookupIsSaidPlainly` in [`checks.mjs`](../core-lookup/checks.mjs), and the planted bug "a refusal is left to the model" in [`test.mjs`](../core-lookup/test.mjs).

## What to take from this

The story is invented, but the pattern is the point: each gate asks for something that can be pointed at. Is this column text that people typed in? Which screen shows this role the same data today? Which planted bug turns this check red?
