# Migrating to a PIM prompt directory

## From application string literals

1. Create a `prompts/` directory in the application repository.
2. Move each addressable prompt string into a UTF-8 `.pim` file without changing its
   natural-language structure.
3. Add `prompts/pim.yaml` with an explicit agent name for each file.
4. Replace dynamic application substitutions with `{{variable_name}}`.
5. Load the prompt through the PIM SDK and pass the returned string to application code.

```text
prompts/
|-- pim.yaml
`-- support.pim
```

```yaml
spec: pim/v0.1
agents:
  support: support.pim
```

```text
You are a support specialist.

Help with this request:
{{customer_message}}
```

```python
from pim_workspace import PromptWorkspace

prompts = PromptWorkspace("./prompts")
text = prompts.load("support", customer_message=message)
```

## From the superseded `.prompt.md` draft

The earlier draft was replaced before a stable release and has no runtime fallback.

1. Rename addressable `*.prompt.md` files to `*.pim`.
2. Keep files in any folders that suit the repository; no `agents/` folder is required.
3. Map every application-facing name explicitly under `agents`.
4. Delete `workspace`, `source`, `variables`, `segments`, `shortcuts`, `compiler`, and
   `policies` from `pim.yaml`.
5. Supply every variable inferred from the selected prompt. Defaults now belong in
   application code when the application wants them.

Editor preferences persist in browser-local workbench state. Prompt text itself is not
rewritten during migration or mounting.

## Review checklist

- `pim.yaml` is at the prompt-directory root.
- Only `spec` and a non-empty `agents` map are present.
- Each mapping uses a safe relative `/` path ending in `.pim`.
- Every variable name is a portable ASCII Python identifier and not a Python keyword.
- Application code handles typed load errors and receives a plain string.
