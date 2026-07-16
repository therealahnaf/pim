# Architecture

## System shape

```text
pim.yaml + .prompt.md files
             |
             v
       schema validation
             |
             v
       semantic workspace model
        /          |          \
       v           v           v
 Monaco editor  diagnostics  deterministic compiler
       |           |           |
       `-----------+-----------'
                   v
             files remain source
```

The browser workbench is an adapter around the PIM domain. It is not the source of truth.

## Layers

### Specification

`spec/`, `schemas/`, and `examples/` define portable behavior. They must not depend on
React, Monaco, browser APIs, or Zustand.

### Domain

`src/features/prompt-workspace/domain/` contains parsing, validation, issue detection,
compilation, serialization, and workspace configuration. Domain transformations should be
pure and accept explicit inputs.

### Application state

`src/features/prompt-workspace/state/` coordinates the active workspace and provides
transactional actions. Persisted browser state is a recovery convenience, not a competing
workspace format.

### Adapters

Monaco, the File System Access API, token workers, clipboard, and downloads live behind
focused adapters and hooks. Failing or unsupported adapters must not corrupt source.

### Interface

React components expose semantic operations while Monaco remains the canonical text
surface. Dragging, clicking, and keyboard commands all produce the same text transactions
and re-enter the same parser.

## Invariants

1. Prompt source is never evaluated.
2. A UI operation is deterministic and undoable where Monaco owns the edit.
3. Imports are validated before replacing current state.
4. Compilation excludes source comments but never mutates the source.
5. Mapping resolution cannot escape the configured prompt directory.
6. The JSON Schema, TypeScript model, examples, and conformance tests describe the same
   PIM version.
7. Unsupported versions fail visibly and preserve user data.

## Evolution strategy

The immediate refactor introduces a PIM workspace model beside the existing single-file
editor, then routes persistence and mounted-directory behavior through that model. Legacy
embedded Markdown workspaces remain importable during the transition. Once conformance
tests cover the new path, PIM project files become the primary format and legacy metadata
becomes an explicit compatibility adapter.
