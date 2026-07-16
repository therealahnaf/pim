# Changelog

All notable changes to PIM are documented here. The project follows Keep a Changelog and
uses semantic versioning for the workbench while the specification has its own explicit
version identifier.

## [Unreleased]

### Added

- PIM project identity and open prompt workspace positioning.
- Draft `pim/v0.1` specification, JSON Schema, and customer-support example.
- Open-source contribution, governance, conduct, security, and CI foundations.
- Typed PIM YAML parsing, portable defaults, diagnostics, deterministic serialization,
  safe mapping resolution, and example-backed tests.
- PIM-aware local directory mounting with config diagnostics, active file aliases,
  config-backed variables, shortcuts, comment syntax, and canonical Markdown source.
- PIM workbench identity and compact workspace/file status in the existing editor chrome.
- Deterministic Markdown, XML, and plain compilation with nested boundaries, source-only
  comments, variable validation/rendering, target-aware token counts, and unified issues.
- PIM variable completions: `@` and `{{` suggestions insert portable
  `{{variable_name}}` references.
- Workspace-wide segment suggestions and config-backed create/remove actions for custom
  segments, shortcuts, and variables, persisted directly to `pim.yaml`.
- JSON Schema conformance tests against the committed example.
- One-click initialization for mounted folders and editable agent-name-to-prompt-file
  aliases in the local workspace explorer.

## [0.1.0] - Unreleased

Initial PIM preview. This release will support the `pim/v0.1` workspace format and the
local browser workbench.
