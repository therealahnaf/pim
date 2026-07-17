# PIM specification changelog

This changelog tracks normative workspace-format changes separately from workbench
releases.

## pim/v0.1 - Core boundary revision

- Made the prompt directory the portable workspace root.
- Standardized recursive discovery beneath `agents/`.
- Defined raw string loading and variable rendering as PIM Core.
- Made stable agent aliases optional and directory-derived identifiers the default.
- Moved segments, shortcuts, comments, diagnostics, and alternate transformations into
  the optional PIM Authoring Profile.
- Removed prompt-task mappings and orchestration implications from the core model.

## pim/v0.1 - Draft

Initial open prompt workspace draft:

- root `pim.yaml` configuration;
- relative prompt and agent-name mappings;
- Markdown-heading segment source;
- workspace segment suggestions;
- Python-compatible variables with double-curly references;
- source-only comments and authoring shortcuts;
- deterministic Markdown, XML, and plain compiler targets;
- portable diagnostic policies and conformance requirements.
- a machine-readable valid, invalid, and warning conformance fixture manifest.

The identifier remains draft until the repository publishes the first tagged workbench
release and freezes the associated conformance fixtures.
