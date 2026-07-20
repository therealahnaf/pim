# Changelog

All notable changes to PIM are documented here. The project follows Keep a Changelog and
uses semantic versioning for the workbench while the specification has its own explicit
version identifier.

## [Unreleased]

### Added

- Plain UTF-8 `.pim` workspaces with strict explicit agent mappings and shared
  language-neutral rendering conformance vectors.
- Framework-neutral `pim-workspace` Python SDK with typed errors, safe path/UTF-8
  validation, fresh reads, exact inferred variables, and deterministic JSON values.
- Python 3.10–3.14 test, lint, type, wheel, and clean-install release gates.

- PIM project identity and open prompt workspace positioning.
- Draft `pim/v0.1` specification, JSON Schema, and customer-support example.
- Open-source contribution, governance, conduct, security, and CI foundations.
- Typed minimal PIM YAML parsing, diagnostics, deterministic serialization, safe mapping
  resolution, and example-backed tests.
- PIM-aware local directory mounting with config diagnostics, active aliases, arbitrary
  nested `.pim` sources, and locally persisted authoring preferences.
- PIM workbench identity and compact workspace/file status in the existing editor chrome.
- Deterministic Markdown, XML, and plain compilation with nested boundaries, source-only
  comments, variable validation/rendering, target-aware token counts, and unified issues.
- PIM variable completions: `@` and `{{` suggestions insert portable
  `{{variable_name}}` references.
- Workspace-wide segment suggestions and create/remove actions for custom segments,
  shortcuts, and variables, persisted in browser-local workbench state.
- JSON Schema conformance tests against the committed example.
- One-click initialization for mounted folders and editable agent-name-to-prompt-file
  aliases in the local workspace explorer.
