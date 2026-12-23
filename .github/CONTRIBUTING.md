# Contributing

The most useful contribution is a report from the field: you ran a rule on a real project, and it held, failed or could not be understood.

**Never include real data, keys, or the name of your company or its customers.** Use codes such as `EMP1` and invented figures.

## What fits

- A rule that is wrong, unclear or impossible to check.
- A planted bug that the samples' checks do not catch.
- Corrections to `SOURCES.md`: a dead link, a changed license, an archived project.

## What does not fit

- New modules. The scope is frozen at the core plus M1, M2 and M3 until those have been proven in real use.
- Text-to-SQL, or anything that lets the AI write its own queries. The process exists to avoid it.
- Packages in the samples. They run on Node.js alone.

If you are not sure, open an issue before writing anything.

## Making a change

1. Edit `PROCESS.md`, `SOURCES.md` or `templates/`. Never edit `skills/internal-ai-assistant/references/` by hand: run `node scripts/sync-skill.mjs`.
2. Run what the pipeline runs:

   ```bash
   (cd examples/core-lookup && node --test)
   (cd examples/m1-retrieval && node --test)
   node scripts/check-docs.mjs
   node scripts/sync-skill.mjs --check
   ```

3. A change to a sample's behavior needs a check, and a planted bug that this check catches.

Contributions are licensed under [Apache-2.0](../LICENSE), as section 5 of the license says. Expect a first answer within 7 days.
