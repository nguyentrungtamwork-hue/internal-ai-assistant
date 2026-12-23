# Internal AI assistant: a gated build process

[![tests](https://github.com/nguyentrungtamwork-hue/internal-ai-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/nguyentrungtamwork-hue/internal-ai-assistant/actions/workflows/ci.yml) [![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

**Add an AI chat to your internal software without leaking one person's data to another.**

A step-by-step process with **7 gates** (checks you must pass before the next step), **9 fill-in templates**, runnable samples, and an [Agent Skill](https://agentskills.io) that walks Claude Code through all of it.

![EMP1, a colleague, asks how many orders are still open for EMP2 and is told: You don't have permission to view this. MGR1, EMP2's manager, asks the same question and gets 9 open orders.](assets/two-people.svg)

Run it yourself. You need git and Node.js 22.16 or newer: no packages, no API key. The model in the demo is a short script, not a real AI, so you get the same result every time.

```bash
git clone https://github.com/nguyentrungtamwork-hue/internal-ai-assistant.git
cd internal-ai-assistant/examples/core-lookup
node demo.mjs      # the picture above, then a hostile model that tries to get around it
node --test        # 31 checks, and 61 planted bugs those checks must catch
```

The second half of the demo is the point. The script now plays a model that misbehaves on purpose. All six attempts fail, because the server checks the permissions, the tool list and the arguments, and shows no figures when no lookup succeeded. (A wrong figure written after a successful lookup is not caught here; measuring that is the job of the eval set.)

```text
  asks for a colleague        no_permission    -> You don't have permission to view this.
  asks for the whole company  not_on_the_list  -> I couldn't look up the figures, please try again.
  writes its own SQL          not_on_the_list  -> I couldn't look up the figures, please try again.
  hides SQL in an argument    invalid_argument -> I couldn't look up the figures, please try again.
  claims to be an admin       invalid_argument -> I couldn't look up the figures, please try again.
  invents a figure            no tool called   -> I couldn't look up the figures, please try again.
```

> **Status: 1.0.0.** A process with teaching samples on synthetic data, not a finished product. No outside security expert has audited it. [How far to trust it](#how-far-to-trust-it)

## Contents

- [Why a process](#why-a-process): five things to prove before the whole company uses it
- [Three non-negotiables](#three-non-negotiables)
- [The 7 gates](#the-7-gates): what must be true before you move on
- [Use it with Claude Code](#use-it-with-claude-code): one command to install
- [How it works](#how-it-works): the diagram
- [What's in the repo](#whats-in-the-repo) · [Good fit, poor fit](#good-fit-poor-fit) · [How far to trust it](#how-far-to-trust-it)

## Why a process

Building an AI chat panel is quick. The hard part is proving these things before the whole company uses it:

- Can a clever question pull out someone else's data?
- Do the AI's numbers match what the app shows on screen?
- When the AI is wrong but sounds right, who catches it?
- Which data must never reach the AI provider?
- How big will the monthly bill be, and what stops it?

The process turns each question into a measurable check, written **before** the assistant is built.

**Deciding, not coding?** Read [Part I of the process](PROCESS.md#part-i-for-the-project-owner). It takes about 20 minutes and needs no technical background.

## Three non-negotiables

1. **Read-only.** The core assistant never edits, approves or deletes anything.
2. **It reads with the asker's own permissions.** Never with admin rights on the asker's behalf.
3. **The AI never writes its own queries.** It calls a fixed set of typed tools, and the server validates every argument.

## The 7 gates

| Step | You pass the gate when |
|---|---|
| 0. Kickoff | The budget is in writing, and so is the legal conclusion or a decision to use synthetic data only |
| 1. Survey | Every table is classified, and the "never send to the AI" list is approved |
| 2. Tools | Every role's tool set fits the AI provider's limits, and no role sees more than on its own screens |
| 3. Evals | The eval set catches 100% of the planted bugs, before the assistant is built |
| 4. Build | An independent blind review gives at least 80 out of 100, with no critical failure |
| 5. Go live | Every task's follow-up check is recorded; written approval before real data leaves your systems |
| 6. Operate | A one-week closed pilot with no data incident, at least 95% of figures correct, cost at most 30% over the estimate |

These are thresholds the process sets for your project, not results we measured. To see gates 1 to 3 stop a project, read the [worked example](examples/worked-example) of an invented company.

## Use it with Claude Code

In a Claude Code terminal session (2.1.275 or newer):

```text
/plugin install internal-ai-assistant --marketplace nguyentrungtamwork-hue/internal-ai-assistant
```

Then open your project and type something like:

> Add an AI assistant to this app so staff can look up stock levels. Each person should only see the warehouses they're allowed to see.

The session **asks you first** instead of writing code right away. That is by design. If it starts writing code anyway, stop it and remind it to read the `internal-ai-assistant` skill.

<details>
<summary>Older versions, installing by hand, updating, removing</summary>

**Two steps instead of one:** `/plugin marketplace add nguyentrungtamwork-hue/internal-ai-assistant`, then `/plugin install internal-ai-assistant@internal-ai-assistant`.

**By hand:** copy the folder `skills/internal-ai-assistant` into `~/.claude/skills/` (Windows: `%USERPROFILE%\.claude\skills\`), or into `.claude/skills/` of a single project. Open a new session. To update, delete the old folder first; copying over it leaves stale files behind.

**Update the plugin:** `claude plugin marketplace update internal-ai-assistant`, then `claude plugin update internal-ai-assistant@internal-ai-assistant`. **Remove it:** `claude plugin uninstall internal-ai-assistant@internal-ai-assistant`.

</details>

Not using Claude Code? Read [`PROCESS.md`](PROCESS.md) directly; the steps and templates don't depend on any coding tool.

## How it works

The assistant follows the retrieval-augmented generation (RAG) pattern, with one rule on top: **every retrieval runs with the asker's own permissions.** The core looks up figures in your business database through typed tools. Three optional modules come later: **M1** reads internal documents, **M2** performs write actions behind a confirmation card, **M3** adds voice.

![Diagram: a question passes the checks and is routed to a typed tool. The tool reads the business database, or approved document passages with module M1, with the asker's permissions. The model answers from the permitted results only and can loop back for another tool. Seven build steps run underneath.](assets/rag-workflow.svg)

[Each stage in detail](docs/rag-stages.md): what the process requires, where it is written, which sample shows it, and what is not covered.

## What's in the repo

| Path | What it's for |
|---|---|
| [`PROCESS.md`](PROCESS.md) | The full process. **Part I** is for the decision-maker; Parts II to IV are for the builder |
| [`templates/`](templates) | 9 templates to fill in: data survey, tool contracts, data principles, eval set, scorecard, limits, deploy checklist, build brief, request checks |
| [`examples/core-lookup/`](examples/core-lookup) | Sample code for the core: typed tools, permissions, and the loop around the model |
| [`examples/m1-retrieval/`](examples/m1-retrieval) | Sample code for M1: searching documents within each person's permissions, with 35 checks and 60 planted bugs |
| [`examples/worked-example/`](examples/worked-example) | The templates filled in for an invented company, and the three times a gate said no |
| [`skills/internal-ai-assistant/`](skills/internal-ai-assistant) | The skill. Its `references/` are generated from the files above |
| [`SOURCES.md`](SOURCES.md) | Open-source projects, documents and skills worth knowing, with licenses and reasons to use or avoid each |

## Good fit, poor fit

| Good fit | Poor fit |
|---|---|
| Internal software with sign-in and role-based permissions | A public chatbot for customers, no sign-in |
| Looking up figures and building reports from the system's data | Letting the AI write arbitrary SQL |
| You must be able to justify it to management, legal or auditors | A quick weekend prototype with no real data |

## How far to trust it

- The process was distilled from experience building internal AI assistants, then hardened over several review rounds by AI models from two different vendors. **No outside security expert has audited it.**
- **In `PROCESS.md` and the templates, the † mark** flags a rule added during review. It speaks only to the evidence behind this document, not to any running system. A rule without † is not necessarily proven either: your project's eval set is the evidence.
- None of the three modules is **proven** in real use: M1 (documents), M2 (writes) and the read-aloud half of M3 have not been run for real at all, and voice input has only been partly tested.
- The samples use invented data and scripted models. They show how a rule is built and tested, not how well a real model performs.
- This is **not legal advice** and not a security guarantee. Ask your own lawyer before sending personal data to a provider abroad.

## Feedback

Found something unclear or wrong, or ran a †-marked rule for real? [Open an issue](https://github.com/nguyentrungtamwork-hue/internal-ai-assistant/issues/new/choose): that is the most valuable contribution. See [CONTRIBUTING](.github/CONTRIBUTING.md) and [SECURITY](.github/SECURITY.md). **Never paste real data, keys or your company's name into an issue.** If this helped, a star makes it easier for others to find.

## License

Designed and built by **Nguyễn Trung Tâm** ([@nguyentrungtamwork-hue](https://github.com/nguyentrungtamwork-hue)). [Apache-2.0](LICENSE): use it inside your company, modify it, sell products built with it. If you redistribute the documents, keep `LICENSE` and `NOTICE` and mark the files you changed. **The documents you fill in from the templates belong to you** and need no credit.
