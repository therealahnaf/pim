# PIM specification changelog

## pim/v0.1 - Explicit `.pim` workspace revision

- Reduced `pim.yaml` to required `spec` and non-empty `agents` fields.
- Replaced `.prompt.md` with plain UTF-8 `.pim` and removed runtime fallback.
- Replaced path discovery with explicit agent-to-file mappings in arbitrary folders.
- Inferred an exact required variable set from portable double-curly placeholders.
- Defined escaped placeholders, one-pass replacement, strict missing/extra values, and
  deterministic JSON conversion for non-string values.
- Required mapped target validation after symlink resolution and fresh file reads on each
  load.
- Added shared language-neutral rendering vectors.
- Removed workspace metadata, authoring settings, compiler configuration, and variable
  declarations from the portable manifest.

The superseded draft had no stable release. Migration is documented in
`docs/MIGRATION.md`.
