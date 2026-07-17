# PIM

**The open prompt directory specification.**

Public website: [therealahnaf/pim-site](https://github.com/therealahnaf/pim-site).

PIM standardizes a portable directory of agent prompt strings inside an AI-integrated
application. A workspace contains `pim.yaml`, an `agents/` directory, ordinary UTF-8
`.prompt.md` files, and optional variable declarations.

PIM Core discovers agent prompts, loads their raw text, resolves optional stable aliases,
and renders declared variables when requested. It does not require compilation or impose
runtime behavior on the application.

## Workspace in 30 seconds

```text
my-application/
|-- src/
`-- prompts/
    |-- pim.yaml
    `-- agents/
        |-- supervisor.prompt.md
        `-- researcher.prompt.md
```

```yaml
spec: pim/v0.1
workspace:
  name: my-application

variables:
  user_request:
    description: Current request from the user
    required: true
```

```md
You are the supervisor agent.

Handle the following request:

{{user_request}}
```

The path `agents/supervisor.prompt.md` produces the default agent identifier
`supervisor`. An optional `agents` map in `pim.yaml` can provide stable aliases when a
file may move.

## Repository layout

```text
apps/workbench/     Local Vite workbench that consumes @pim/editor
packages/core/      Portable discovery, config, aliases, variables, and authoring helpers
packages/editor/    Reusable React and Monaco editor implementation
spec/               Normative specification and conformance fixtures
schemas/            Machine-readable workspace schema
examples/           Example prompt directories
```

`@pim/core` and `@pim/editor` are the reuse boundary for hosted or alternative clients.
The local workbench does not maintain a second implementation.

## Core and authoring

PIM Core is intentionally small:

- locate and validate `pim.yaml`;
- discover `agents/**/*.prompt.md`;
- load raw prompt strings without rewriting them;
- resolve optional agent aliases safely;
- validate and substitute referenced variables.

The open workbench additionally provides optional authoring capabilities including
segments, shortcuts, diagnostics, token analysis, provider guidance, comments, and
explicit alternate output transformations. These are not requirements for a PIM Core
loader.

See the [PIM v0.1 specification](./spec/v0.1.md), the
[JSON Schema](./schemas/pim.schema.json), and the
[complete example](./examples/customer-support/).

## Run the workbench

```bash
npm install
npm run dev
```

The app opens at `http://localhost:5173` by default.

## Quality gates

```bash
npm run check
npm run test:e2e
```

`check` verifies formatting, linting, types, unit and conformance tests, and the production
build. Browser tests are separate because they require Playwright Chromium.

## Project boundary

PIM manages prompt source and portability. Application code decides how loaded strings
are used. Directory nesting and aliases do not define supervisor relationships or
orchestration.

Read [Project positioning](./docs/PROJECT_POSITIONING.md),
[Architecture](./docs/ARCHITECTURE.md), [Workbench](./docs/WORKBENCH.md), and
[Migration](./docs/MIGRATION.md) for more detail.

Contributions are welcome. Start with [CONTRIBUTING.md](./CONTRIBUTING.md), follow the
[Code of Conduct](./CODE_OF_CONDUCT.md), and report vulnerabilities through
[SECURITY.md](./SECURITY.md).

Licensed under [Apache-2.0](./LICENSE).
