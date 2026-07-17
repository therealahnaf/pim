# Architecture

## System shape

```text
prompts/pim.yaml + prompts/agents/**/*.prompt.md
                         |
                         v
                    @pim/core
          discovery -> raw load -> variables
                 /                     \
                v                       v
     application integration       @pim/editor
                                    local workbench
```

Prompt files remain authoritative. Loading an agent returns its authored UTF-8 string;
rendering variables is a separate explicit operation.

## Repository layers

### Specification

`spec/`, `schemas/`, and `examples/` define portable behavior. They do not depend on
React, Monaco, browser APIs, or cloud services.

### Core package

`packages/core/` owns configuration validation, safe agent resolution, path-derived
identifiers, variable rendering, and optional pure authoring utilities. It has no UI or
storage dependency.

### Editor package

`packages/editor/` owns the reusable React and Monaco interface, browser filesystem
adapter, application state, token worker, and optional authoring features. It imports
public behavior from `@pim/core` rather than duplicating it.

### Local workbench

`apps/workbench/` is a minimal Vite host for `@pim/editor`. It provides the static open
application and contains no prompt-domain implementation.

### Hosted consumers

Hosted products consume a pinned PIM revision or published `@pim/core` and `@pim/editor`
packages. Authentication, storage, and hosted services remain outside this repository.

## Invariants

1. Raw prompt loading preserves source text and whitespace.
2. Prompt source is treated as data and is never evaluated.
3. Agent resolution cannot escape the prompt workspace.
4. Only variables referenced by the selected prompt are validated during rendering.
5. Editor-only features cannot become PIM Core conformance requirements accidentally.
6. The schema, TypeScript model, examples, fixtures, and prose specification evolve
   together.
7. Unsupported versions fail visibly and preserve user data.
8. Cloud clients reuse the public packages instead of copying implementation files.
