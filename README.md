# pim

**An Open Prompt Workspace Specification.**

PIM is a Git-native way to organize, write, validate, and compile prompts as source
code. A PIM workspace is an ordinary directory: `pim.yaml` describes the workspace,
`.prompt.md` files hold the prompts, and stable names map application-facing agents and
prompts to those files.

The repository contains two things:

- the open PIM workspace specification and its machine-readable JSON Schema;
- a local-first browser workbench for authoring PIM prompts with a structured Monaco
  editor.

PIM does not define an agent runtime, tools, model routing, or orchestration. Libraries
such as the Vercel AI SDK, LangChain, and LangGraph remain responsible for running an
application. PIM gives those applications a portable prompt source tree.

## Why PIM

Prompts in a growing application tend to become anonymous strings spread across source
files, dashboards, and framework-specific registries. PIM makes the prompt workspace a
first-class, reviewable part of the repository:

- human-readable `.prompt.md` sources;
- one root config for prompt and agent-name mappings;
- declared variables and reusable writing shortcuts;
- semantic segments that can be moved, locked, folded, linted, and compiled;
- deterministic output that keeps Git diffs meaningful;
- no required service, database, or vendor account.

## Workspace in 30 seconds

```text
customer-support/
|-- pim.yaml
`-- prompts/
    |-- agents/
    |   `-- support.prompt.md
    `-- shared/
        `-- writing-style.prompt.md
```

```yaml
spec: pim/v0.1
workspace:
  name: customer-support
  promptDirectory: prompts

agents:
  support: agents/support.prompt.md

segments:
  request:
    label: Request
    requestSpecific: true

variables:
  customer_name:
    description: Name of the current customer
    required: true
  customer_message:
    description: Current customer request
    required: true
    requestSpecific: true
```

```md
// This note remains in the source file but is not compiled.

## Role

You are a careful customer support specialist.

## Request

Help {{customer_name}} with the following request:
{{customer_message}}
```

See the [PIM v0.1 specification](./spec/v0.1.md), the
[JSON Schema](./schemas/pim.schema.json), and the
[complete example](./examples/customer-support/) for the normative shape.

## Workbench

The browser workbench is a React, Vite, shadcn/ui, and Monaco application. It supports
structural segments, drag-to-insert and move, variables and shortcuts, diagnostics,
provider presets, model-aware token counts, cache-friendly-prefix guidance, comments,
locking, preview, and deterministic exports.

```bash
npm install
npm run dev
```

The app opens at `http://localhost:5173` by default.

The product landing page is a separate Vite app. Run it in a second terminal:

```bash
cd landing
npm install
npm run dev -- --port 5174
```

In development, the landing page opens the editor at `http://localhost:5173`, and the PIM
brand in the editor returns to `http://localhost:5174`. Deployments can override those
destinations with `VITE_EDITOR_URL` and `VITE_LANDING_URL`.

## Quality gates

```bash
npm run check
npm run test:e2e
```

`check` runs formatting verification, linting, type checking, unit tests, and the
production build. Browser tests are kept separate because they require Playwright's
Chromium binary.

## Project status

PIM is pre-1.0. The `pim/v0.1` format is intentionally small and changes will follow the
compatibility rules in the specification. Current work is focused on the specification,
conformance behavior, and the local browser workbench. Cloud sync, a CLI, and dedicated
IDE extensions are outside the current milestone.

Read [Project positioning](./docs/PROJECT_POSITIONING.md),
[Architecture](./docs/ARCHITECTURE.md), [Workbench](./docs/WORKBENCH.md), and
[Roadmap](./docs/ROADMAP.md) for the product boundary and delivery direction.

Moving an existing prompt collection? Follow [Migration](./docs/MIGRATION.md).

## Contributing and security

Contributions are welcome. Start with [CONTRIBUTING.md](./CONTRIBUTING.md), follow the
[Code of Conduct](./CODE_OF_CONDUCT.md), and report vulnerabilities as described in
[SECURITY.md](./SECURITY.md). Project decisions follow [GOVERNANCE.md](./GOVERNANCE.md).

Licensed under [Apache-2.0](./LICENSE).
