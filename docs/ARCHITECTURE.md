# Architecture

## System shape

```text
prompts/pim.yaml + mapped .pim files
                  |
          +-------+-------+
          |               |
     pim_workspace     @pim/core
       Python             TypeScript
          |               |
          +-------+-------+
                  |
          application receives str/string
```

The directory and prompt files are authoritative. Both runtimes validate the same
manifest and rendering vectors. A loader reads the selected `.pim` file fresh, injects
the exact inferred variable set once, and returns a string.

## Repository layers

- `spec/`, `schemas/`, and `examples/` define language-neutral behavior.
- `packages/python/` is the primary Python application SDK. It has no framework or model
  provider dependency.
- `packages/core/` provides matching TypeScript parsing/rendering plus pure, optional
  authoring utilities.
- `packages/editor/` owns React, Monaco, browser filesystem access, local authoring state,
  and token/diagnostic features.
- `apps/workbench/` is a minimal Vite host and contains no second prompt model.

## Invariants

1. `pim.yaml` contains only `spec` and a non-empty explicit `agents` map.
2. Mapped paths resolve inside the workspace and end in `.pim`.
3. Prompt source is UTF-8 data and is never executed or rewritten on open.
4. Every unescaped placeholder is required and every supplied value must be used.
5. Rendering is one-pass and returns no partial string on failure.
6. Python and TypeScript consume the same conformance vectors.
7. Editor-only features remain local and cannot become core requirements accidentally.
8. Hosted clients reuse the public packages instead of copying their implementations.
