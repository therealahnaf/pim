# Migrating to a PIM prompt directory

## From embedded prompt strings

1. Create `prompts/` inside the application repository.
2. Add `prompts/pim.yaml`.
3. Create `prompts/agents/`.
4. Move each agent's prompt string into `<agent-id>.prompt.md`.
5. Declare variables and replace application substitutions with `{{variable_name}}`.
6. Update application code to load the agent prompt by its derived identifier or alias.

```text
my-application/
|-- src/
`-- prompts/
    |-- pim.yaml
    `-- agents/
        `-- support.prompt.md
```

```yaml
spec: pim/v0.1
workspace:
  name: support

variables:
  customer_message:
    description: Current customer request
    required: true
```

```md
You are a support specialist.

Help with the following request:

{{customer_message}}
```

The application can load `support` by convention. Add an alias only when the public name
must be independent of the path:

```yaml
agents:
  primary-support: agents/support.prompt.md
```

No heading conversion or alternate output transformation is required. Existing prompt
text can move into the file unchanged.

## From the PIM scratch workbench

1. Export or copy the current prompt source as a backup.
2. Mount the application's `prompts/` directory in Chromium.
3. Choose **Initialize PIM**; the workbench creates `pim.yaml` and `agents/`.
4. Create an `.prompt.md` file beneath `agents/`.
5. Paste the source without changing its natural-language structure.
6. Recreate variables and any optional authoring preferences.
7. Add an alias only when application code needs a stable name that differs from the
   path-derived identifier.

## Review checklist

- `pim.yaml` and `agents/` are inside the same portable prompt directory.
- Agent IDs derived from paths are lowercase and stable enough for application use.
- Optional aliases resolve inside the workspace.
- Every referenced variable is declared.
- Only variables used by the selected prompt are required during rendering.
- Raw loading returns the original prompt string without authoring transformations.
