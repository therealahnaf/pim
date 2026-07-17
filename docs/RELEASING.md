# Releasing PIM

PIM versions the core package, editor package, local workbench, and explicit specification
identifier. A package or workbench release must state every supported spec identifier.

## Pre-release checklist

1. Confirm the working tree is clean and the release commit is reviewed.
2. Run:

   ```bash
   npm ci
   npm run check
   npm run test:e2e
   ```

3. Perform the manual flow in [WORKBENCH.md](./WORKBENCH.md).
4. Validate every file in `examples/` against `schemas/pim.schema.json` and the semantic
   parser.
5. Confirm specification prose, TypeScript defaults, JSON Schema, examples, and tests use
   the same identifier.
6. Review dependency audit output and investigate reachable findings.
7. Update `CHANGELOG.md`; remove `Unreleased` from the release version and date it.
8. Update `spec/CHANGELOG.md` when normative behavior changed.
9. Version `@pim/core` and `@pim/editor` together until compatibility policy is stable.
10. Build from a clean checkout and inspect the generated app.

## Release notes

Release notes must include:

- supported PIM spec versions;
- user-visible workbench changes;
- specification or schema changes;
- persisted-state and workspace migration notes;
- known limitations;
- security fixes and attribution where disclosure is safe.

## Specification changes

Do not modify an already released specification identifier in a way that changes valid
workspace meaning. Clarifications may update prose when they preserve behavior. Additive
or breaking semantics require the proposal process in `CONTRIBUTING.md` and an explicit
new identifier.

## Rollback

Workbench releases can be rolled back independently because PIM files remain ordinary
source. Never release a migration that destroys unknown config fields or rewrites prompt
files on open. If a regression affects writes, disable the write path first and preserve
read/backup access.
