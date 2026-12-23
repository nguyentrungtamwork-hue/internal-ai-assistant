# SOURCES: open-source projects, documents and reference skills

**Checked between 2026-12-09 and 2026-12-23** (each row has its own date in the "Checked" column). Stars, license, last push date and archived status were read from the GitHub API on the check date. Code repositories in group N were rechecked on 2026-12-21; documents and services in group N (N31 to N35, N40, N41, N46, N54 to N56) and group S were captured on 2026-12-09. The licenses of S01, S09, S10, S11 and S16 were rechecked by opening the files on 2026-12-21. N57 to N60 were read on 2026-12-23. This is a snapshot and will go stale.

**Who maintains this catalog:** the project owner using this process. We recommend rechecking every three months, or whenever you change AI provider.

## Scope and search method

- **GitHub:** searched official repositories and repositories by keyword; every star count, license, last push date and archived status was read from the GitHub API on 2026-12-21. Searched 6 groups: chat UI, text-to-SQL / semantic layer / fixed tools, database + LLM, similar internal assistants, LLM security, legal.
- **SkillsMP (skill marketplace, https://skillsmp.com):** searched by keyword, reading only the top results for each keyword, so this catalog is **not exhaustive**.
- **Actually read, or only the description seen:** descriptions on SkillsMP are written by the authors themselves. Only entries marked "read" had their SKILL.md content read (through the GitHub API; nothing downloaded, nothing installed). Stars shown on SkillsMP may belong to an aggregator repository; the tables below use GitHub stars.
- **Link column:** entries found through SkillsMP list the SkillsMP page + the cross-checked source repository. Entries found on GitHub list the source repository.

## How to read this

- **Baseline for comparison:** the assistant reads with the asker's permissions (their logged-in session + row-level security in the database), calls only a fixed set of typed tools, the AI never writes its own SQL, and there is no outbound path.
- **"Fit?" column:** `USE` = usable without breaking the baseline. `LEARN FROM` = read it for the approach; do not put it in the running build. `AVOID` = goes against the baseline, or carries maintenance / license risk.
- **Limits:** the source code inside these repositories was not read; the assessment is based on public descriptions and documentation. Entries marked **UNVERIFIED** had no page opened to confirm them. A `NOASSERTION` license means GitHub could not detect it; where the LICENSE file was opened, that is stated.
- Codes `[Nxx]` and `[Sxx]` are cited by the process files and templates.
- **Licenses:** this process is under Apache-2.0 [N56] and only links to the entries below; it does not copy their code or content. If you bring code or content from any entry into your own project, open the license file **of that exact component** (a monorepo may have different licenses per directory) and meet that license's obligations. A repository with no license, or an entry marked UNVERIFIED / `NOASSERTION`: read for reference only, do not copy.

## Top 5 open-source projects most worth using (clear license, USE entries only; N09: the core part is optional)

| Rank | Code | Name | License | When to use | Why |
|---|---|---|---|---|---|
| 1 | N08 | Anthropic TypeScript SDK (`anthropic-sdk-typescript`) | Apache-2.0 | When you use Claude with TypeScript on the server; for another provider, use that provider's official SDK | Handles the parts that are easiest to get wrong: streaming, typed errors, cancellation, retries; adds no middleware layer. The SDK + a hand-written loop is enough for the core |
| 2 | N25 | promptfoo | MIT | When you do not want to write your own eval-set runner | TypeScript, runs locally in CI, fits "eval set with answers written first"; has red-teaming (details UNVERIFIED) |
| 3 | N01 | assistant-ui | MIT | React chat UI layer | UI only; you still write the server route yourself |
| 4 | N02, N09 | Vercel AI SDK (`vercel/ai`: UI part and core part) | Apache 2.0 (per the LICENSE file; GitHub shows NOASSERTION) | When you want ready-made chat hooks + streaming for React / Next | No provider lock-in; take only the parts you need; you still write the route and tools yourself |
| 5 | N19 | pgvector | PostgreSQL License | **Only when building M1** and the database is Postgres | Vectors live in the same database, so RLS filters by the asker right in the query |

All five are permissive licenses, easy to use in commercial projects. For sub-licenses inside a monorepo you must still open the right file before copying (see "How to read this").

## Two documents worth reading

| Code | Name | Why |
|---|---|---|
| N31 | OWASP Top 10 for LLM Applications 2025 | Standard risk checklist; its item codes are used in Part IV (CC BY-SA 4.0: use only item codes + link + an attribution line; write risk names and descriptions yourself, do not translate item names); adds no dependency |
| N32 | The "lethal trifecta" article | Core design principle: never give one agent all three of private data, untrusted content and an outbound path. A read-only assistant with no outbound path cuts the third leg |

Next in line: Spotlighting (N35) and the Design Patterns article (N33) as a secondary layer against prompt injection; the provider's per-workspace spending limit (N41) as the last safety net.

## Skills worth reading (for the AI coding session)

Only S01 to S03 are **USE**; the remaining rows are **LEARN FROM** (read for reference; do not install until the project owner approves).

| Order | Code | Skill | Why | Used in step |
|---|---|---|---|---|
| 1 | S01 | `claude-api` (official) | Correct model IDs, tool use, caching, token counting, cost | 2, 4, 5 |
| 2 | S02, S03 | `supabase` + `supabase-postgres-best-practices` (official, MIT) | RLS, SQL functions, indexes. Applies only if the database is Postgres / Supabase. Installing must be approved by the project owner | 1, 2, 4 |
| 3 | S04, S05 | `readonly-sql-guard` + `safe-sql-execution` | The principle "read-only enforced by code, run under the asker's database role" | 2, 4 |
| 4 | S19 to S21 | Provider cookbooks: `tool_evaluation`, `text_to_sql`, `usage_cost_api` | Patterns for typed tools, graders, spend tracking and limits | 3, 4, 6 |
| 5 | S16 to S18 | `skill-creator` + `system-prompt-defense-audit` + `eval-harness` | How to write a skill; auditing the system prompt against OWASP; the "eval set first, grade after" mindset | 3, 4, 5 |

## Group 1. Chat UI for React / Next

| Code | Name | What it does | License | Maintenance (stars / last push / archived) | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|
| N01 | assistant-ui | Unstyled React chat components | MIT | 13,706 / 2026-12-21 / no | USE: UI only; you still write the server route yourself | https://github.com/assistant-ui/assistant-ui | 2026-12-21 |
| N02 | Vercel AI SDK (UI) | Chat hooks + streaming for React / Next | LICENSE: Apache 2.0 (GitHub shows NOASSERTION) | 28,667 / 2026-12-21 / no | USE if you take only the UI layer | https://github.com/vercel/ai | 2026-12-21 |
| N03 | AI Elements | Chat components built on shadcn, copied into your repo | LICENSE: Apache 2.0 (GitHub shows NOASSERTION) | 2,554 / 2026-12-16 / no | LEARN FROM: fits if you already use shadcn; if you copy components into your repo, keep the Apache-2.0 notice | https://github.com/vercel/ai-elements | 2026-12-21 |
| N04 | CopilotKit | Embedded in-app "copilot" framework, with agents and UI | MIT | 39,356 / 2026-12-21 / no | AVOID: large, brings its own agent flow, hard to lock down to "fixed tools only" | https://github.com/CopilotKit/CopilotKit | 2026-12-21 |
| N05 | vercel/chatbot | Sample chat application | LICENSE: Apache 2.0 | 21,120 / 2026-11-03 / no | LEARN FROM: structural template | https://github.com/vercel/chatbot | 2026-12-21 |
| N06 | LibreChat | Self-hosted multi-provider chat application | MIT | 48,419 / 2026-12-21 / no | AVOID: separate application, has web search, MCP, sits outside RLS | https://github.com/LibreChat-AI/LibreChat | 2026-12-21 |
| N07 | Open WebUI | Self-hosted chat application | Custom license with restrictions | 161,613 / 2026-12-19 / no | AVOID: separate application, its own license | https://github.com/open-webui/open-webui | 2026-12-21 |

## Group 2. Tool-calling / agent loop

| Code | Name | What it does | License | Maintenance | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|
| N08 | Official TypeScript SDK (with a tool runner) | Model calls, streaming, tools | Apache-2.0 | 2,224 / 2026-12-18 / no | USE: few middleware layers; you must still check the cost cap yourself before every call | https://github.com/anthropics/anthropic-sdk-typescript | 2026-12-21 |
| N09 | Vercel AI SDK (core) | Model + tool calling layer, with a tool-approval mechanism (page UNVERIFIED) | LICENSE: Apache 2.0 | 28,667 / 2026-12-21 / no | USE or LEARN FROM: no provider lock-in, but adds a layer; worth a look for M2 | https://github.com/vercel/ai | 2026-12-21 |
| N10 | Mastra | TypeScript agent framework | Mostly Apache; the `ee/` directory has its own license | 30,308 / 2026-12-21 / no | AVOID: too broad for a read-only tool set | https://github.com/mastra-ai/mastra | 2026-12-21 |
| N11 | LangGraph.js | State graphs for agents | MIT | 3,475 / 2026-12-18 / no | LEARN FROM: useful for multi-step flows | https://github.com/langchain-ai/langgraphjs | 2026-12-21 |
| N12 | OpenAI Agents SDK (JS) | Agent framework | MIT | 4,137 / 2026-12-21 / no | AVOID if you have chosen a different provider | https://github.com/openai/openai-agents-js | 2026-12-21 |

## Group 3. AI-written SQL / semantic layer

| Code | Name | What it does | License | Maintenance | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|
| N13 | Vanna | Generates SQL from questions | MIT | 23,770 / 2026-02-02 / **ARCHIVED** | AVOID: archived; AI-written SQL goes against the baseline | https://github.com/vanna-ai/vanna | 2026-12-21 |
| N14 | WrenAI | Semantic layer + natural-language questions | Multiple licenses by directory | 18,594 / 2026-12-21 / no | LEARN FROM: semantic model; row-level filtering UNVERIFIED | https://github.com/Canner/WrenAI | 2026-12-21 |
| N15 | Cube | Semantic layer with predefined measures | LICENSE: Apache 2.0 by default, with some MIT parts | 21,696 / 2026-12-21 / no | LEARN FROM: "predefined measures" fits "the server builds the table"; but it is a separate service and does not go through RLS | https://github.com/cube-js/cube | 2026-12-21 |
| N16 | DB-GPT | AI framework for data, with text-to-SQL | MIT | 20,428 / 2026-12-16 / no | AVOID: heavy, writes its own SQL | https://github.com/eosphoros-ai/DB-GPT | 2026-12-21 |
| N17 | Dataherald | Enterprise text-to-SQL | Apache-2.0 | 3,652 / 2024-07-24 / no (no updates for over 2 years) | AVOID: effectively abandoned, writes its own SQL | https://github.com/Dataherald/dataherald | 2026-12-21 |
| N18 | Supabase MCP (read-only mode) | MCP server for the database | Apache-2.0 | 3,067 / 2026-12-18 / no | AVOID in the production build: lets the AI run its own SQL and adds an MCP path; use only during development with synthetic data | https://github.com/supabase/mcp | 2026-12-21 |

## Group 4. Reading internal documents (RAG)

| Code | Name | What it does | License | Maintenance | Fit? + reason (permission filtering?) | Link | Checked |
|---|---|---|---|---|---|---|---|
| N19 | pgvector | Vector columns in Postgres | PostgreSQL-style (GitHub shows NOASSERTION) | 24,074 / 2026-12-20 / no | USE: RLS filters by the asker directly on the passage table. Permission filtering: YES | https://github.com/pgvector/pgvector | 2026-12-21 |
| N20 | LlamaIndex.TS | TypeScript RAG framework | MIT | 3,081 / 2026-03-11 / **ARCHIVED** | AVOID: archived | https://github.com/run-llama/LlamaIndexTS | 2026-12-21 |
| N21 | Haystack | RAG framework (Python) | Apache-2.0 | 27,291 / 2026-12-19 / no | AVOID: adds a Python service; permission filtering by metadata, not RLS | https://github.com/deepset-ai/haystack | 2026-12-21 |
| N22 | RAGFlow | Full self-hosted RAG system | Apache-2.0 | 95,736 / 2026-12-21 / no | AVOID: it manages permissions itself and moves data out of the main database | https://github.com/infiniflow/ragflow | 2026-12-21 |
| N23 | Docling | Turns PDF / DOCX into structured text (with OCR) | MIT | 72,230 / 2026-12-20 / no | LEARN FROM / USE as an offline ingestion step; Vietnamese support UNVERIFIED; no permission filtering (not its job) | https://github.com/docling-project/docling | 2026-12-21 |
| N24 | Unstructured | Text extraction from many formats | Apache-2.0 | 16,005 / 2026-12-21 / no | LEARN FROM: similar to Docling; Vietnamese support UNVERIFIED | https://github.com/Unstructured-IO/unstructured | 2026-12-21 |
| N57 | Reciprocal Rank Fusion (Cormack, Clarke, Büttcher, SIGIR 2009) | Formula for merging several ranked lists: the sum of 1 / (k + rank); the authors fixed k = 60 in a pilot and note that the choice is not critical | Not applicable (paper; linked only, not copied) | Not applicable (published 2009-07) | USE: a few lines of code, no library needed; it has nothing to do with permission filtering (each search arm must filter first) | https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf | 2026-12-23 |
| N58 | Anthropic: Contextual Retrieval | An article that measures combining keyword search (BM25) with vectors and then reranking: keyword search catches the exact codes and reference numbers that vectors tend to miss; the metric is the share not found in the top 20; reranking costs extra time and money | Not applicable (article; linked only, not copied) | Not applicable (published 2024-09-19) | LEARN FROM: its figures were measured on the authors' data and do not replace the project's own evals; it does not cover permission filtering | https://www.anthropic.com/news/contextual-retrieval | 2026-12-23 |
| N59 | Microsoft Learn: Hybrid search ranking (RRF) | Documentation of a search service: merges the keyword and vector arms with RRF, k around 60; the raw scores of the two arms are on different scales | Not applicable (web documentation; linked only) | Not applicable (page updated 2026-11-17) | LEARN FROM: confirms merging by rank; you do not need this service | https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking | 2026-12-23 |
| N60 | Microsoft Learn: Chunk documents | Ways to cut documents: by sentence, by heading, adding the document title to passages from the middle, overlap between passages | Not applicable (web documentation; linked only) | Not applicable (page updated 2026-11-17) | LEARN FROM: its starting values differ from this process (longer passages, more overlap); settle them with the project's own evals | https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents | 2026-12-23 |

## Group 5. Scoring / regression testing for LLM applications

| Code | Name | What it does | License | Maintenance | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|
| N25 | promptfoo | YAML eval sets, answer comparison, rule-based or model-based grading, red-teaming | MIT | 28,675 / 2026-12-21 / no | USE: TypeScript, runs locally, the only cost is model calls | https://github.com/promptfoo/promptfoo | 2026-12-21 |
| N26 | Inspect AI | Model / agent evaluation framework, with sandboxing | MIT | 3,593 / 2026-12-21 / no | LEARN FROM: solid, but Python | https://github.com/UKGovernmentBEIS/inspect_ai | 2026-12-21 |
| N27 | autoevals | Library of grading functions | MIT | 1,102 / 2026-12-14 / no | LEARN FROM: use individual grading functions; the accompanying platform is SaaS and not needed | https://github.com/braintrustdata/autoevals | 2026-12-21 |
| N28 | DeepEval | pytest-style grader | Apache-2.0 | 20,364 / 2026-12-20 / no | AVOID: Python, tends to pull you onto a SaaS platform | https://github.com/confident-ai/deepeval | 2026-12-21 |
| N29 | Ragas | Scores RAG systems (faithfulness, relevance) | Apache-2.0 | 16,653 / 2026-11-14 / no | AVOID for the core (not RAG); LEARN FROM its metrics if you build M1 | https://github.com/vibrantlabsai/ragas | 2026-12-21 |
| N30 | OpenAI evals | Evaluation framework and eval sets | MIT | 19,967 / 2026-04-14 / no | AVOID: dated, leans toward one provider | https://github.com/openai/evals | 2026-12-21 |

## Group 6. Prompt-injection defense / guardrails

| Code | Name | Type | What it does | License | Maintenance | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|---|
| N31 | OWASP Top 10 for LLM 2025 | Risk catalog | 10 items, LLM01 to LLM10 | CC BY-SA 4.0 (checked 2026-12-09 through the GitHub API: repository `OWASP/www-project-top-10-for-large-language-model-applications`, file `LICENSE.md`). This process uses only the item codes LLM01 to LLM10; risk names and descriptions are written in-house, item names are not translated; there is an attribution line in `references/detailed-process.md` IV.1; no text is copied | Not applicable (document, 2025 edition) | USE as a checklist | https://genai.owasp.org/llm-top-10/ | 2026-12-09 |
| N32 | Lethal trifecta | Design pattern | Do not combine all three in one agent; filter-based guardrails are not enough | Not applicable (blog post; linked only, not copied) | Not applicable (published 2025-06-16) | USE as a principle | https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ | 2026-12-09 |
| N33 | Design Patterns for Securing LLM Agents (arXiv 2506.08837) | Design pattern | Reasoned design patterns against prompt injection; the name of each pattern UNVERIFIED | Not applicable (arXiv paper; linked only, not copied) | Not applicable (published 2025-06) | USE as the basis for "read-only, keep data separate from instructions" | https://arxiv.org/abs/2506.08837 | 2026-12-09 |
| N34 | CaMeL (arXiv 2503.18813) | Design pattern | Separates control flow from untrusted data; figures are self-reported by the authors | Not applicable (arXiv paper; linked only) | Not applicable (published 2025-03) | LEARN FROM: too heavy to build in full | https://arxiv.org/abs/2503.18813 | 2026-12-09 |
| N35 | Spotlighting (arXiv 2403.14720) | Design pattern | Marks untrusted data so the model can tell it apart from instructions; effectiveness is self-reported by the authors, and an adaptive attacker may still get through (UNVERIFIED) | Not applicable (arXiv paper; linked only) | Not applicable (published 2024-03) | USE as a secondary layer, not the main barrier | https://arxiv.org/abs/2403.14720 | 2026-12-09 |
| N36 | NeMo Guardrails | Library | Input / output guardrails in its own language | Apache-2.0 | 7,735 / 2026-12-18 / no | AVOID: Python, adds one model call per guardrail | https://github.com/NVIDIA-NeMo/Guardrails | 2026-12-21 |
| N37 | LLM Guard | Library | Input / output scanning | MIT | 3,230 / 2026-07-08 / **ARCHIVED** | AVOID: archived | https://github.com/protectai/llm-guard | 2026-12-21 |
| N38 | Rebuff | Library | Prompt-injection detection | Apache-2.0 | 1,535 / 2024-08-07 / **ARCHIVED** | AVOID: archived | https://github.com/protectai/rebuff | 2026-12-21 |
| N39 | PurpleLlama (Prompt Guard / Llama Guard) | Classifier model | Classifies prompt injection / harmful content | Llama Community License (tool code UNVERIFIED) | 4,534 / 2026-12-08 / no | AVOID in the production build: self-hosted, restrictive license, does not solve the architectural problem | https://github.com/meta-llama/PurpleLlama | 2026-12-21 |
| N40 | Prompt Shields | Cloud service | Prompt-injection classification via API | Commercial | Not applicable (service) | AVOID: sends content to a third party (pricing UNVERIFIED) | https://www.microsoft.com/msrc/blog/2025/07/how-microsoft-defends-against-indirect-prompt-injection-attacks | 2026-12-09 |

Group conclusion: classifier libraries only reduce the probability. The main barrier is the design: read-only tools, reading through the asker's session, no outbound path.

## Group 7. Cost limits / observability

| Code | Name | What it does | License | Maintenance | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|
| N41 | Model provider's per-organization / per-workspace spending limits | Sets a monthly cap and separate rate limits per workspace; hitting a cap you set returns 400, hitting the tier cap returns 429 with no retry-after | Commercial service | Not applicable (service) | USE as the last safety net; it does not replace the reservation cap in code (monthly, coarse). You should use a dedicated workspace for the assistant | https://platform.claude.com/docs/en/api/rate-limits | 2026-12-09 |
| N42 | LiteLLM proxy | Proxy gateway with budgets per key / per user | MIT except the enterprise directory | 65,408 / 2026-12-21 / no | AVOID: adds a Python server; every question goes through the proxy | https://github.com/BerriAI/litellm | 2026-12-21 |
| N43 | Langfuse | Tracing, cost, evaluation | MIT core, separate ee directory | 38,862 / 2026-12-21 / no | LEARN FROM: write your own content-free log table; the SaaS version sends question content to a third party | https://github.com/langfuse/langfuse | 2026-12-21 |
| N44 | Helicone | Logging + cost proxy | Apache-2.0 | 6,321 / 2026-12-20 / no | AVOID: content passes through a third party | https://github.com/Helicone/helicone | 2026-12-21 |
| N45 | OpenLLMetry / OpenTelemetry GenAI conventions | Tracing for LLM calls | Apache-2.0 | 7,588 / 2026-12-20 / no | LEARN FROM: borrow field names (model, input / output tokens) for the log table; the flag to turn off content logging UNVERIFIED | https://github.com/traceloop/openllmetry | 2026-12-21 |

## Group 8. Voice (speech recognition and read-aloud), especially Vietnamese

| Code | Name | What it does | License | Maintenance | Fit? + reason | Link | Checked |
|---|---|---|---|---|---|---|---|
| N46 | Web Speech API (speech recognition + read-aloud) | Browser API, free | Web standard | Not applicable (browser API) | USE as the first option. Note from MDN: depending on the browser, audio may be sent to the browser vendor's server-side service; there is an on-device processing mode. Read-aloud: only voices with `localService` = true run on the device; remote voices may send the text out. Browser support table, Vietnamese quality, and whether an on-device Vietnamese voice exists: UNVERIFIED | https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API | 2026-12-09 |
| N47 | whisper | Multilingual speech recognition model | MIT | 115,219 / 2026-08-31 / no | LEARN FROM: the base for the entries below; Vietnamese accuracy UNVERIFIED | https://github.com/openai/whisper | 2026-12-21 |
| N48 | faster-whisper | Runs whisper faster | MIT | 27,664 / 2026-12-19 / no | AVOID on serverless infrastructure: needs a dedicated machine | https://github.com/SYSTRAN/faster-whisper | 2026-12-21 |
| N49 | whisper.cpp | Whisper in C/C++, with a WASM build | MIT | 56,302 / 2026-12-11 / no | LEARN FROM if audio must never leave the device; speed on low-end devices UNVERIFIED | https://github.com/ggml-org/whisper.cpp | 2026-12-21 |
| N50 | PhoWhisper | Whisper fine-tuned for Vietnamese, 5 sizes | BSD-3-Clause | 280 / 2024-11-12 / no | LEARN FROM: candidate for Vietnamese speech recognition if self-hosted. The authors report the word error rate (WER) of the **large** model (the largest of the 5 sizes): 4.67 on the VIVOS dataset, 8.14 on CMV-Vi (Common Voice Vietnamese); this is not a direct comparison with other options. Must be tested on **the project's own set of Vietnamese sentences** before choosing; rarely updated since 2024 | https://github.com/VinAIResearch/PhoWhisper | 2026-12-21 |
| N51 | Vosk | Offline speech recognition, small models | Apache-2.0 | 15,336 / 2026-12-15 / no | LEARN FROM / AVOID: usually weaker than Whisper; Vietnamese support UNVERIFIED | https://github.com/alphacep/vosk-api | 2026-12-21 |
| N52 | react-speech-recognition | Hook wrapping Web Speech | MIT | 840 / 2025-06-06 / no | AVOID: wrap it yourself in a few lines; the library is rarely updated | https://github.com/JamesBrill/react-speech-recognition | 2026-12-21 |

Outside the table (not numbered because no specific page was read): **cloud speech recognition services** (called directly or through a gateway) can serve as a fallback if the project owner accepts audio leaving the system; before choosing one you must read the retention / training terms and test the Vietnamese accuracy of **each provider**, then add a row with a link to the table.

## Model provider documentation read

| Code | Document | Confirmed content | License | Maintenance | Fit? | Link | Checked |
|---|---|---|---|---|---|---|---|
| N54 | Structured outputs, section "Schema complexity limits" | Applies to requests with `strict: true` or a JSON output format: at most 20 strict tools; 24 optional parameters and 16 union-type parameters, summed across all strict schemas in one request; non-strict tools do not count; there is also an internal "Schema is too complex" limit you only discover on a real call; no support for recursion, `oneOf`, `minimum` / `maxLength`...; grammars are cached for 24 hours | Not applicable (provider documentation, linked only) | Living documentation, may change; recheck when changing model | USE as the source for schema limits | https://platform.claude.com/docs/en/build-with-claude/structured-outputs | 2026-12-09 |
| N55 | Features overview | Lists images and PDF as inputs, no audio seen (medium confidence: the reference page for each content block type was not read) | Not applicable (provider documentation) | Living documentation, may change | USE with conditions: the conclusion "does not accept audio" is medium confidence | https://platform.claude.com/docs/en/build-with-claude/overview | 2026-12-09 |

## Skill group (for the AI coding session)

Stars and dates belong to the **repository** containing the skill (captured 2026-12-09), not to the skill alone. "Skill last changed" is the last commit that touched that skill's directory. License `null` = UNVERIFIED.

| Code | Skill | What it does | License | Maintenance (repository stars / skill last changed) | Fit? + reason | Link (repository, path) | Checked |
|---|---|---|---|---|---|---|---|
| S01 | claude-api | Calls the API with correct model IDs, tool use, caching, token counting | Apache-2.0 (the skill's LICENSE.txt) | 205,968 / 2026-12-04 | USE (install for reference) | https://github.com/anthropics/skills (`skills/claude-api`) | 2026-12-21 |
| S02 | supabase | RLS, SQL functions, configuration | MIT | 3,213 / 2026-10-02 | USE if the database is Supabase; installing needs the project owner's approval | https://github.com/supabase/agent-skills (`skills/supabase`) | 2026-12-09 |
| S03 | supabase-postgres-best-practices | Postgres best practices | MIT | 3,213 / 2026-07-30 | USE, same as S02 | https://github.com/supabase/agent-skills | 2026-12-09 |
| S04 | readonly-sql-guard | Enforces read-only | MIT | 34,910 / 2026-11-08 | LEARN FROM: "read-only" must be enforced by code | https://github.com/davila7/claude-code-templates | 2026-12-09 |
| S05 | safe-sql-execution | Safe SQL execution | Apache-2.0 | 116,016 / 2026-12-03 | LEARN FROM: recently changed, reread it if you use it | https://github.com/supabase/supabase (`.agents/skills/`) | 2026-12-09 |
| S06 | supabase-rls-policies | Writing and testing RLS policies | MIT | 41,952 / 2026-11-08 | LEARN FROM: per-role isolation testing | https://github.com/github/awesome-copilot (`skills/`) | 2026-12-09 |
| S07 | people-report | HR report framework | Apache-2.0 | 37,755 / 2026-03-13 | LEARN FROM: report framework for leadership | https://github.com/anthropics/knowledge-work-plugins (`human-resources/skills`) | 2026-12-09 |
| S08 | policy-lookup | Looks up internal policies | Apache-2.0 | 37,755 / 2026-03-13 | LEARN FROM for M1 | https://github.com/anthropics/knowledge-work-plugins | 2026-12-09 |
| S09 | ai-sdk | Using the Vercel AI SDK | Repository LICENSE: Apache 2.0 | 28,454 / 2026-12-04 | LEARN FROM; the SDK is going through a major version change | https://github.com/vercel/ai (`skills/ai-sdk`) | 2026-12-21 |
| S10 | mcp-builder | Building MCP servers | Apache-2.0 (the skill's LICENSE.txt) | 205,968 / 2026-10-28 | LEARN FROM; the assistant's production build does not use MCP | https://github.com/anthropics/skills | 2026-12-21 |
| S11 | discernment-nudge | Prompts users to be careful | Apache-2.0 (the skill's LICENSE.txt) | 205,968 / 2026-08-17 | LEARN FROM, in part | https://github.com/anthropics/skills | 2026-12-21 |
| S12 | llm-evaluation | Building graders | MIT | 43,362 / 2026-07-07 | LEARN FROM | SkillsMP: https://skillsmp.com/creators/wshobson/agents/plugins-llm-application-dev-skills-llm-evaluation. Cross-checked source repository: https://github.com/wshobson/agents (`plugins/llm-application-dev/skills/`) | 2026-12-09 |
| S13 | dashboard-chat-best-practices | Chat UX patterns | None (source repository archived) | 139 / repository last push 2026-08-20, archived | LEARN FROM: optimistic send, composer box. Read for reference only, **do not copy** the content: the source repository has no license; the Apache-2.0 license of the copying repository may not cover the copied part | SkillsMP: https://skillsmp.com/creators/vercel-labs/eve-chat-template/agents-skills-dashboard-chat-best-practices (original); copy: https://skillsmp.com/creators/thedotmack/claude-mem/integrations-eve-template-agents-skills-dashboard-chat-best-practices. Cross-checked source repository: https://github.com/vercel-labs/eve-chat-template (`.agents/skills/dashboard-chat-best-practices`; GitHub API 2026-12-09: archived = true, license = null). Copy: https://github.com/thedotmack/claude-mem (Apache-2.0; `integrations/eve/template/.agents/skills/dashboard-chat-best-practices`) | 2026-12-09 |
| S14 | hr-analytics | HR metrics framework | MIT | 98 / repository 2026-12-07 | LEARN FROM: small repository, little verification | SkillsMP: https://skillsmp.com/creators/tuanductran/hr-skills/skills-hr-analytics. Cross-checked source repository: https://github.com/tuanductran/hr-skills (`skills/hr-analytics`; GitHub API 2026-12-09: MIT, 98 stars, last push 2026-12-07) | 2026-12-09 |
| S15 | vn-pdpl | Summary of Vietnam's personal data protection law | MIT | 1,146 / repository 2026-12-06 | LEARN FROM: does not replace a lawyer | SkillsMP: https://skillsmp.com/creators/sushegaad/claude-skills-governance-risk-and-compliance/plugins-vn-pdpl-skills-vn-pdpl. Cross-checked source repository: https://github.com/Sushegaad/Claude-Skills-Governance-Risk-and-Compliance | 2026-12-09 |
| S16 | skill-creator | Writing and grading skills | Apache-2.0 (the skill's LICENSE.txt) | 205,968 / 2026-04-20 | LEARN FROM; the bundled Python scripts may run only once the project owner approves | SkillsMP: https://skillsmp.com/creators/anthropics/skills/skills-skill-creator. Cross-checked source repository: https://github.com/anthropics/skills (`skills/skill-creator`) | 2026-12-21 |
| S17 | system-prompt-defense-audit | Audits the system prompt against OWASP | MIT | 34,910 / 2026-12-08 | LEARN FROM its defense catalog; do NOT run the external npm package without approval | SkillsMP: https://skillsmp.com/creators/davila7/claude-code-templates/cli-tool-components-skills-security-system-prompt-defense-audit. Cross-checked source repository: https://github.com/davila7/claude-code-templates | 2026-12-09 |
| S18 | eval-harness | Eval set + grading, pass@k | MIT | 319,596 / repository 2026-12-07 | LEARN FROM: separating "capability evals" from "regression evals" | SkillsMP: https://skillsmp.com/creators/affaan-m/ecc/skills-eval-harness. Cross-checked source repository: https://github.com/affaan-m/ECC (`skills/eval-harness`) | 2026-12-09 |
| S19 | tool_evaluation (cookbook) | Measures tools with multiple agents | MIT | 55,855 / repository 2026-12-08 | LEARN FROM; needs a key to run | https://github.com/anthropics/claude-cookbooks (`tool_evaluation`) | 2026-12-09 |
| S20 | text_to_sql (cookbook) | Three-layer text-to-SQL + grader | MIT | same as S19 | LEARN FROM its grader; do NOT follow the AI-writes-SQL approach | https://github.com/anthropics/claude-cookbooks (`capabilities/text_to_sql`) | 2026-12-09 |
| S21 | usage_cost_api (cookbook) | Tracks cost by model / workspace / key | MIT | same as S19 | LEARN FROM for step 6; needs an admin key | https://github.com/anthropics/claude-cookbooks (`observability`) | 2026-12-09 |
| S22 | Other cookbooks: `tool_use/*`, RAG, `CMA_gate_human_in_the_loop`, `CMA_cap_session_spend` | Tool patterns, RAG, human approval, spending limits | MIT | same as S19 | LEARN FROM; content NOT YET READ | https://github.com/anthropics/claude-cookbooks | 2026-12-09 |

## Excluded, and why

| Entry | Reason for exclusion |
|---|---|
| Vanna, LlamaIndex.TS, LLM Guard, Rebuff | Archived |
| Dataherald | No updates for over 2 years |
| Vanna, DB-GPT, Supabase MCP in the production build | The AI writes / runs its own SQL |
| LibreChat, Open WebUI, CopilotKit | Separate applications, or pull in web search / MCP / free-form tools, sitting outside row-level security |
| RAGFlow, Haystack, skills `ragflow-*`, `agentdb-vector-search` | Move data into a separate store, with permissions managed by another system |
| Helicone, LiteLLM, skills `maple-agent-tracing`, `analyzing-expensive-users`, the `llm-cost-observability` bundle | Question content passes through a proxy or a third-party observability service |
| Prompt Shields, PurpleLlama, NeMo Guardrails, skills `defending-llms-with-guardrails`, `securing-agentic-ai-tool-invocation` (the installation part) | Send content out, self-host a model, or pull in third-party tools; they cannot replace the design |
| Skill `injection-defense` (ruflo), attack skill bundles, leaked-prompt repositories | Pull in external tools, attack content, or illegitimate sources |
| Skills `openai-whisper`, `sherpa-onnx-tts` | Install a local CLI and run code on a personal machine |
| Skills `security-guardrails` (lending industry), `bigquery-ai-ml`, `jaeger-sql`, `opencode-qa` | Not relevant |

## License texts

| Code | Name | Used for | Link | Checked |
|---|---|---|---|---|
| N56 | Apache License 2.0 (full text) | License of this process; section 4 "Redistribution" a to d (include the license, mark modified files, keep notices, carry over NOTICE), section 6 "Trademarks" (no rights granted to use names or trademarks) | https://www.apache.org/licenses/LICENSE-2.0 | 2026-12-09 |

## Unverified

- Content of the skills where only the SkillsMP description was seen and SKILL.md was not read (for example the entries under "Excluded"); conclusions rest only on the authors' descriptions.
- Sub-licenses inside monorepos (`vercel/ai`, Mastra, WrenAI, Langfuse, the other skills in `anthropics/skills`).
- Vietnamese speech recognition error rates of Web Speech, Vosk and cloud services.
- Whether a Vietnamese read-aloud voice ships with common browsers / operating systems.
- The name of each pattern in the Design Patterns article (N33); whether an adaptive attacker can get past Spotlighting (N35).
