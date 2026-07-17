# Roadmap

PIM is developed in independently testable layers. Each milestone leaves the browser
workbench usable and keeps prompt files authoritative.

## Milestone 1 - Name and contract

- Publish the `pim/v0.1` draft, schema, examples, scope, governance, and compatibility
  policy.
- Rebrand the workbench and repository as PIM.
- Add automated repository quality gates.

Manual proof: clone the repository, inspect the example without running code, validate the
schema artifact, and run the existing workbench.

## Milestone 2 - Workspace domain

- Add typed PIM config parsing and semantic validation.
- Discover agent prompts and resolve optional aliases safely within the prompt directory.
- Model core variables separately from optional authoring preferences.
- Add valid and invalid conformance fixtures.

Status: implemented in `@pim/core`, including schema-backed examples, path-derived agent
identifiers, variable rendering, and direct `pim.yaml` persistence for optional authoring
registries and aliases.

Manual proof: import the example directory and see its name, mappings, variables,
shortcuts, and active prompt represented without data loss.

## Milestone 3 - PIM-native workbench

- Make `pim.yaml` plus `.prompt.md` the primary mounted-directory experience.
- Add file switching with unsaved-change protection and mapping visibility.
- Keep legacy single-file Markdown import as a compatibility path.
- Keep raw source as the default while offering explicit Markdown, XML, and plain exports.

Status: implemented for the local `0.1.0` preview. Local mounting, file switching and
saving, deterministic targets, workspace initialization, mapping editing, and legacy
compatibility adapters are covered by browser tests.

Manual proof: mount the example, edit two prompt files, switch between them safely, inspect
the mapping for each, save, reopen, and compile deterministic output.

## Milestone 4 - Mature local release

- Complete conformance, unit, component, and browser coverage for release-critical paths.
- Document accessibility expectations and the manual release workflow.
- Document migration, release, and maintainer workflows.
- Publish a reproducible `0.1.0` release supporting `pim/v0.1`.

Status: release candidate implemented. Conformance fixtures, repository automation,
migration guidance, release documentation, and persisted-state compatibility are in
place. Tagging and publishing remain explicit maintainer actions.

Manual proof: a new contributor can follow the documentation from clone through a passing
change and a user can complete the example workflow without undocumented setup.

## Deferred

Cloud product features, a standalone CLI, language SDKs, and dedicated IDE extensions are
deferred. The cloud shell consumes the same `@pim/core` and `@pim/editor` implementation;
future hosted capabilities must not create a second prompt model.

Large-workspace profiling and enforceable performance budgets will follow real repository
fixtures rather than speculative thresholds.
