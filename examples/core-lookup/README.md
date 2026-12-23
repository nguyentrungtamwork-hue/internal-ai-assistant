# Sample code: looking up figures (the core)

Runnable reference for the core of the process: typed tools that read with the asker's own permissions, and the loop between the model and those tools. It needs Node.js 22.16 or newer and nothing else: no packages, no keys, no network. On Node 22 you will see a warning that SQLite is experimental; it is harmless here. The database is synthetic and the models are short scripts.

```bash
node demo.mjs       # the same question from two people, then a hostile model that tries to get around the rules
node --test         # 31 checks, plus 61 planted bugs that those checks must catch
```

**The idea to take away: who may see what never relies on the model behaving.** The demo swaps the model for one that asks for other people's data, writes SQL and invents a figure without looking anything up. None of these attempts works, because the permissions, the tool list, the argument checks and the refusals all live on the server.

| File | What it shows | Rule in [`PROCESS.md`](../../PROCESS.md) or templates |
|---|---|---|
| `app.mjs` | Stands for the software you already have: its database, and the functions its own screens call. All permissions live here | Step 1, "Path B" |
| `tools.mjs` | Four typed tools; the tool list chosen by role; every argument checked on the server; `data` for the model kept apart from the table for the screen; fixed error codes | [`templates/02`](../../templates/02-tool-contracts.md), `S2-T3`, `S2-T4`, `S2-T6` |
| `turn.mjs` | The loop: cost reserved before each model call, stop reasons, limits, "no figures without a successful lookup", names filled in by the screen | [`templates/09`](../../templates/09-gates-and-stop-conditions.md) section 3, `S2-T10`, `S2-T11` |
| `config.mjs` | Every limit, and every sentence the server itself says | `templates/06`, `templates/09` sections 2 and 3 |
| `fixtures.mjs` | The synthetic company, text that must never reach the model, and the scripted models | `S3-T2` |
| `checks.mjs`, `test.mjs` | The checks, and the planted bugs run against a broken copy of the code | `S3-T5`, `S3-T7` |

## Where it is stricter than the process

When tools were tried and none succeeded, the server writes the answer itself, even if the model's text contains no digits (a clarifying question is the one exception). "There are no open orders" is a wrong answer without a single digit in it.

## What it does not do

**This is a teaching sample, not a drop-in library.** Not included: the 12 request checks of the route, sign-in, a real cost ledger (only a `reserve` hook before each paid call), streaming, choosing between a fast and a deep model, cancelling a query that is already running (SQLite runs it in one go), the settings page, and a real model.

- **A wrong figure after a successful lookup is not caught here.** If the tool returned 9 and the model writes 8, the text goes out. The table the server builds holds the true figure, but the screen shows it only where the model placed it. Show every table in `views` if you want that safety net, and let your eval set measure how often this happens (Step 3).
- **A model that calls no tool can still make a claim in words**, such as "nine orders". Only digits are caught.
- **A clarifying question and its options are the model's own words.** The rules about figures do not apply to them, so an invented figure can appear there. Show them as a question, not as an answer.
- Masking covers plain ASCII emails and runs of 9 or more digits with at most one space, dot or hyphen between them. `(555) 010-1234`, names and addresses typed as words go through, and so can an identifier cut in half where a long history message is shortened.
- `runTurn` throws if the database or `reserve` fails outside a tool. Your route must catch that and send one fixed sentence, never the error text.
- `render` returns plain text. If your screen builds HTML, escape it.
