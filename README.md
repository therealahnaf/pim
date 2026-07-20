# PIM

**The open prompt workspace specification.**

PIM standardizes a portable directory of plain UTF-8 `.pim` templates for an AI
application. Application code loads a prompt by its stable agent name, supplies the
variables present in that file, and receives a native string.

```text
my-application/
|-- src/
`-- prompts/
    |-- pim.yaml
    |-- supervisor.pim
    `-- research/
        `-- researcher.pim
```

```yaml
spec: pim/v0.1

agents:
  supervisor: supervisor.pim
  researcher: research/researcher.pim
```

```text
You are helping {{customer_name}}.

Use this context:
{{context}}
```

PIM does not define tools, orchestration, providers, models, or agent relationships.
Folders organize files; only the explicit `agents` map determines application lookup.

## Python

The framework-neutral SDK is published as `pim-workspace` and imported as
`pim_workspace`:

```python
from pim_workspace import PromptWorkspace

prompts = PromptWorkspace("./prompts")
system_prompt: str = prompts.load(
    "researcher",
    customer_name="Ahnaf",
    context={"audience": "Python developers", "priority": 1},
)
```

Strings are inserted verbatim. Other JSON-compatible values use compact, sorted-key JSON.
Missing or unexpected values fail before rendering, and injected text is never evaluated
as another template pass.

Install the package from this checkout while it is pre-release:

```bash
python -m pip install -e "packages/python"
```

## Repository layout

```text
apps/workbench/     Local Vite host for the reusable editor
packages/core/      TypeScript manifest, rendering, and optional authoring utilities
packages/editor/    Reusable React and Monaco workbench
packages/python/    Framework-neutral Python SDK
spec/               Normative specification and shared conformance vectors
schemas/            Machine-readable manifest schema
examples/           Portable workspace and Python usage examples
```

The local workbench mounts a prompt directory directly in Chromium. Segments, shortcuts,
token analysis, comments, provider advice, and alternate previews are optional authoring
features stored locally; they are not portable `pim.yaml` fields and are never required
to load a `.pim` string.

## Run and verify

```bash
npm install
npm run dev
```

```bash
npm run check
npm run test:e2e
python -m pip install -e "packages/python[dev]"
python -m pytest packages/python
python -m ruff check packages/python
python -m ruff format --check packages/python
python -m mypy packages/python/src
```

See the [PIM v0.1 specification](./spec/v0.1.md),
[JSON Schema](./schemas/pim.schema.json), [customer-support workspace](./examples/customer-support/),
[project positioning](./docs/PROJECT_POSITIONING.md), and
[migration guide](./docs/MIGRATION.md).

Public website: [therealahnaf/pim-site](https://github.com/therealahnaf/pim-site).
Licensed under [Apache-2.0](./LICENSE).
