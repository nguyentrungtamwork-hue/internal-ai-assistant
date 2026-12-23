import { VIETNAMESE } from './vietnamese.mjs';

// Every number the retrieval path depends on, in one place.
// Starting values: tune them on a tuning set, then accept them on a locked set (M1 principle 15).
export const CONFIG = {
  passageMax: 1200,        // characters per passage, heading path included
  prefixMax: 300,          // characters of the heading path kept in front of each passage
  overlapMax: 150,         // characters repeated between neighbors in the same section
  candidatesPerArm: 20,    // passages each search arm may return
  rrfK: 60,                // rank-fusion constant
  minSimilarity: 0.45,     // vector arm: drop anything less similar than this
  minCoverage: 0.6,        // keyword arm: share of the question's meaningful words that must match
  codeFirst: 2,            // passages with the exact code that go first; the others compete like any passage
  passagesPerCall: 5,
  charsPerTurn: 6000,
  rerankMax: 20,           // passages one reranking call may receive, and the characters below:
  rerankCharsMax: 24000,   // caps of their own, approved separately from the answering model's
  rerankTimeoutMs: 1500,
  codePrefixes: ['FORM', ...VIETNAMESE.codePrefixes],   // the project lists its own form and reference codes,
  wordPrefixes: ['FORM'],                               // and which of them are ordinary words too: "send the form 3 days before"
};

// Acceptance thresholds of the retrieval evals. The project owner confirms them.
export const THRESHOLDS = {
  minAnswerable: 40, minUnanswerable: 10,   // a smaller set proves nothing
  candidateDepth: 20,                       // "found among the candidates" looks at this many, whatever CONFIG says
  candidateRecall: 0.97, recall: 0.97,      // with 40 questions: at most one miss
  noAnswer: 0.9, leaks: 0,
};
