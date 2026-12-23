# The RAG stages in detail

What the process requires at each stage of the [diagram](../README.md#how-it-works), where the rule is written, and which sample shows it. Codes such as `S2-T9` are task labels in [`PROCESS.md`](../PROCESS.md); "M1 principle 13" is in its section on module M1.

| RAG stage | What this process requires | Where | Sample code |
|---|---|---|---|
| Question policy | 12 checks in a fixed order; identifier patterns masked or blocked; cost reserved before each model call | `S2-T9`, [`templates/09`](../templates/09-gates-and-stop-conditions.md) section 1 | [`turn.mjs`](../examples/core-lookup/turn.mjs) (masking and reservation only, not the 12 checks) |
| Routing | The server picks the tool set by role and the model tier; the model only chooses among the tools it was given | `S2-T4`, `S2-T7` | [`tools.mjs`](../examples/core-lookup/tools.mjs) (tool set only, not the model tier) |
| Query construction | Figures: typed arguments validated on the server; no SQL, table names, column names or URLs. Documents (M1): the masked question, as keywords and as a vector | `S2-T3`, `S2-T6`, [`templates/02`](../templates/02-tool-contracts.md); M1 principles 8, 13 | [`tools.mjs`](../examples/core-lookup/tools.mjs); [`search.mjs`](../examples/m1-retrieval/search.mjs) (documents) |
| Retrieval | Runs as the asker, with allowed columns and row and time caps. Documents (M1): hybrid search with a keyword arm and a vector arm, each filtering permissions inside its own query, merged by rank (RRF); reranking is off until the evals show a need | [`templates/02`](../templates/02-tool-contracts.md); M1 principles 1 to 3, 13, 14 | [`app.mjs`](../examples/core-lookup/app.mjs) (permissions, columns), [`tools.mjs`](../examples/core-lookup/tools.mjs) (row and time caps); [`search.mjs`](../examples/m1-retrieval/search.mjs), [`rerank.mjs`](../examples/m1-retrieval/rerank.mjs) (documents) |
| Generation | Figures only from tools run in the same turn; if a question needs figures and no tool succeeds, a fixed message with no figures ("I couldn't look that up", no permission, or no data yet) | `S2-T10`, [`templates/09`](../templates/09-gates-and-stop-conditions.md) section 3 | [`turn.mjs`](../examples/core-lookup/turn.mjs) |
| Indexing (M1) | Approved documents only; chunking along headings, each passage keeps its heading path; a hidden document's passages disappear on the next question | M1 principles 4, 10 to 12 | [`chunk.mjs`](../examples/m1-retrieval/chunk.mjs), [`store.mjs`](../examples/m1-retrieval/store.mjs) |
| Evals | Answers taken from the app's own screens, permission and injection attacks, planted bugs that must be caught. Documents (M1): finding the right passage is measured separately from answering | Step 3, [`templates/04`](../templates/04-eval-set.md); M1 principle 15 | [`checks.mjs`](../examples/core-lookup/checks.mjs); [`evals.mjs`](../examples/m1-retrieval/evals.mjs) (documents) |

## Not covered in this version

Query rewriting (multi-query, HyDE, decomposition), semantic routing, semantic chunking, multi-representation and hierarchical indexing (RAPTOR), token-level embeddings (ColBERT) and graph databases. M1 itself has not yet been run for real.
