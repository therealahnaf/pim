# Migrating to a PIM workspace

PIM keeps legacy scratch workspaces importable, but a directory-backed workspace is the
recommended source format for projects with more than one prompt.

## From embedded prompt strings

1. Create a directory and add `pim.yaml` plus `prompts/`.
2. Move each prompt string into a descriptive `.prompt.md` file.
3. Convert structural wrappers to Markdown headings.
4. Declare application-facing names in `agents` or `prompts`.
5. Declare variables once and replace application-specific placeholders with
   `{{variable_name}}`.
6. Move source-only notes to lines beginning with `//`.
7. Validate and review compiled output before replacing the embedded string.

Example:

```ts
const supportPrompt = `<role>
You are a support specialist.
</role>`
```

becomes:

```yaml
# pim.yaml
spec: pim/v0.1
workspace:
  name: support
agents:
  support: agents/support.prompt.md
```

```md
## Role

You are a support specialist.
```

The application may continue using any runtime. Only prompt source ownership changes.

## From the PIM scratch workbench

Scratch export files contain a hidden compatibility marker and remain importable.

1. Export or copy the current source as a safety backup.
2. Mount an empty project directory in Chromium.
3. Choose **Initialize PIM**.
4. Create a file beneath `prompts/` with the `.prompt.md` suffix.
5. Paste the source and select **Markdown headings** before migration if the scratch prompt
   uses paired boundaries.
6. Recreate custom variables, shortcuts, and segment suggestions; the workbench writes
   them to `pim.yaml`.
7. Add an agent alias from the active-file footer when the application needs a stable
   lookup name.

## Compatibility guarantees

- The workbench reads the legacy `prompt-editor-workspace:v1` Markdown marker.
- Browser state under `prompt-editor-workspace-v1` is copied to `pim-workbench-v1` on first
  load when the PIM key is absent.
- Migration does not delete the legacy browser key or rewrite imported files in place.
- Paired separator scratch prompts remain supported outside PIM workspace mode.

## Review checklist

- Every mapping resolves beneath `workspace.promptDirectory`.
- All required variables are declared and spelled consistently.
- Comments are source-only intentionally.
- Static instructions precede request-specific content where practical.
- Markdown, XML, and plain outputs preserve the intended instruction order.
- The application loads compiled output from the expected alias or file.
