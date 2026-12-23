# Sample code: document retrieval (module M1)

Runnable reference for the M1 part of the diagram in the [main README](../../README.md). It needs Node.js 22.16 or newer (tested on 24.15) and nothing else: no packages, no keys, no network.

```bash
node demo.mjs       # a few questions, one of them asked by two roles, then the retrieval evals for each search arm
node --test         # 35 checks, plus 60 planted bugs that those checks must catch
```

| File | Diagram block | What it shows | Rule in [`PROCESS.md`](../../PROCESS.md), M1 |
|---|---|---|---|
| `chunk.mjs` | Indexing | Chunking by headings and articles: mask identifiers, keep the heading path, repeat table headers (or warn when a header is too wide), never lose text | principles 6, 12 |
| `store.mjs` | Indexing | Approved content only, hash checked before every embedding call and again when the version switches; version switch and index switch are one transaction each; WAL mode, so a search keeps one consistent view | principles 2, 4, 11, 12 |
| `search.mjs` | Query construction, Retrieval | Hybrid search: a keyword arm and a vector arm in one read transaction, each with the permission filter, the relevance floor and the exact-code rule inside its query, merged by rank (RRF) | principles 2, 8, 13 |
| `rerank.mjs` | Retrieval | Off by default; own size cap; may reorder, never add; falls back to the merged order | principle 14 |
| `evals.mjs` | Evals | Found in the candidates, found in the top 5, "no answer", leaks, and what to fix first | principle 15 |
| `text.mjs`, `config.mjs` | shared | Masking, cleaning, normalizing; every constant and threshold in one place | principles 6, 8, 13 |
| `vietnamese.mjs`, `vietnamese-samples.mjs` | shared | A second language, to show search in a language with accents: a question typed without accents finds the accented text. All of the language data and its test texts are in these two files, explained in English; swap them for your own language | principle 13 |
| `checks.mjs`, `test.mjs` | Evals | The checks, and the planted bugs run against a broken copy of the code | "Extra gates" |

**This is a teaching sample, not a drop-in library.** Not included: the 12 request checks of the route, sign-in (the role is taken from the session as given; `core-lookup` shows how to read it again on every call), a real cost ledger (only a `reserve` hook before each paid call), reusing the question's vector within a turn, conversation history, the answering model call, and scan caps for large stores (it scans everything, which suits small stores only). The embedding function is a toy that knows a few word groups, the documents are invented, and the evaluation set has 14 questions instead of the required 50, so **its scores say nothing about real quality**. Module M1 has not been run for real yet.
