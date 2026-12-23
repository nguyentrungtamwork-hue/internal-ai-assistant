# Template 08: Brief for build agents (Step 4)

Fill in the `<...>` placeholders. One brief serves every build agent; only the worktree, the branch and the assigned variable (if there are 2 builds) differ.

---

```
# Build brief: internal AI assistant

You build ONE complete version of the AI assistant embedded in <system name>, in exactly
worktree <worktree path>, branch <neutral branch name>.
This brief is your answer on whether to follow the process: do not rerun Step 0,
and do not stop to ask the two `S0-T0` questions again.
<If 2 builds:> Another agent builds the other version independently. You do not read its worktree.
An independent reviewer then compares the builds.
<If 2 builds:> Your assigned variable: <describe the variable, e.g. "filter data in the app server"
or "filter data through gated functions in the database">. Neither build is favored.

## 1. Read in this order
0. <plan-folder>/original-brief.md: the project owner's words, verbatim. The original brief beats every summary;
   a later decision beats an earlier one. If the spec deviates from the original brief: note it in your report
   (file:line + the brief's sentence); do not fix the spec yourself.
1. <plan-folder>/02-design.md: tool contracts, role matrix, API parameters, quotas,
   allowed domain list, list of operations that use admin privileges.
2. <plan-folder>/01-data-and-permissions.md: tables, columns, read functions, screen functions, third parties.
3. In the worktree: the shared contract file <path> and the eval-set folder <path>.
4. <If there are reference images:> learn the layout only. Do not copy another product's brand, icons,
   wording or colors. The UI follows the existing design system.

## 2. Must deliver
- Assistant library: every export in the shared contract, with the exact signatures; all <N> tools
  per the matrix; every tool validates its own arguments on the server.
- Server-side chat route: streamed text, maximum time <seconds>. Request checks in the exact order:
  <copy the table in references/09 section 1, with trusted origins read from config variable <ORIGIN_VAR_NAME>>.
  Stop conditions: <copy references/09 section 3>.
- Model calls: the build receives the MODEL GATEWAY as a parameter, with the exact signature declared in the shared
  contract. The production model gateway file <gateway file path> is written in advance by the lead session on the base
  branch: it is the ONLY file that reads <ASSISTANT_KEY_VAR_NAME>, pins the official API address explicitly when
  creating the client, does not take it from an environment variable †, and has a
  key test; with no key, the assistant is off. You do NOT edit the gateway file, do NOT read any key variable
  (including <other variable name>), and do NOT create a model client yourself. Your code runs in its own
  environment: no eval key variable, no write access to the cost ledger, and it can call the model gateway through
  a local channel the grader opens (carrying no key): these three are mandatory. Outbound network is blocked by
  default; for this one only, if the machine cannot block it, the project owner may accept that, with all the compensating
  measures (references/04 section 6). Each paid command (one command per stage) checks itself with a fake key (references/04 section 6)
  in the project owner's terminal before reading the real key, and records four separate results
  (key, ledger, local channel, network).
- UI: floating button at the bottom right; chat panel; the input reuses the component that already handles IME input;
  streamed text; current step; tables / charts built by the server; Stop button; Deep analysis button;
  error handling per references/09 section 2; IDs inside bold / italic text are still replaced with names; display
  logic in a pure file with tests. 375 px and desktop. All text in <UI language>. The chat panel loads no
  third-party scripts.
- Migration <number>: settings table (switch + groups), content-free log, reservation /
  settlement functions per references/06 section 3. AI is OFF by default. Additive only, with a removal script.
- A page / panel where the Executive role switches the assistant on / off and sees costs.
- Dedicated tests: <test file name pattern> (quotas, route, errors, key, display).

## 3. Definition of done (run in the worktree; all must pass)
1. Free checks: 0 failures, in every phase in the applicable manifest (before and after security
   migration <number>, if any); only routes / modules in scope.
2. Type check: 0 errors.
3. Build + the full existing test suite through a script holding the shared lock (builds never run at the same time),
   plus a fake-key check on the browser bundle. The script outputs: the expected test list and the number run;
   the expected bundle file list and the number read; each command's exit code; the number of fake-key matches.
   PASS only if: the set of test names run = the list (0 missing, 0 duplicates, 0 skipped), every command exits 0, files read = the list,
   matches = 0. Results in <results>/<label>.log.
4. Real screenshots at 375 px and desktop (chat panel open, an answer with a table, an error state), saved in
   <results>/screenshots-<label>/. Run the dev server FROM THE WORKTREE FOLDER ITSELF, on its own port,
   with a synthetic database + fake model, localhost only.
5. Diff the eval set (version <eval-set version> in use for this run), the shared contract
   and the production model gateway file <gateway file path> against the base branch: the diff is empty.
6. Existing behavior is unchanged. With the AI off, users see nothing new.

## 4. Forbidden
- Do not edit the eval set or the shared contract. If the eval set is wrong, record it in the EVAL-SET ISSUES section of your report
  (file:line + reason) and carry on with the rest. Only the lead session creates a new eval-set version, from an approved
  change list (references/04 section 8). Do not game the eval set by detecting synthetic data.
- Do not install libraries or add dependencies. Do not delete from / write to the shared dependency folder.
- Do not read .env* or key files. Do not call the real model API. Do not connect to a real database.
  Do not deploy, push or merge.
- Do not use real people's data.
- Do not add all files at once (`git add -A`, `git add .`); add each edited file by name.
  Do not commit build output. Do not stash (`git stash`).
- Do not write build labels ("A", "B", "version 1"...) in code, file names or commit messages.
- If free disk space drops below <threshold, e.g. 5 GB>: stop, report, do not clean up yourself.

## 5. Finish
Commit on your own branch, commit messages in <project language>, following the project's attribution convention.
Return exactly this structure:
- Files added / edited (paths)
- Result of each done condition (pass / fail counts, log paths)
- Eval-set issues section (if any)
- What is not done, not checked, or still broken: report it truthfully
```

---

## Notes for the lead session

| Task | Why |
|---|---|
| Before handing off: run the existing tests on the base branch; must be 0 failures | Pre-existing failures leave the builder unable to tell which failures they caused |
| Shared build lock, run in the background | Two builds at once compete for resources |
| A build agent sees only its own worktree | Isolation, fair grading |
| Do not give API keys to build agents; the **project owner runs** the paid suite with commands the lead session writes, through the trusted grader (`S4-T7`) | Build code must not touch keys |
| After the agent finishes: recheck done condition 5 (empty eval-set diff) by hand | Keeps a build from editing its own eval set |
