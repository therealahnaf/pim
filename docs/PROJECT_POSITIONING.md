# Project positioning

## The category

PIM is **prompt workspace infrastructure**: a specification and local workbench for
prompts-as-source-code.

Its clearest one-line position is:

> PIM is the open workspace format for organizing, editing, validating, and compiling the
> prompts in an AI application.

PIM is not another prompt dashboard and not an agent framework. The durable object is the
directory in Git. The workbench is the best interface for that directory, while the
specification makes the content understandable outside this application.

## The user problem

Teams with many prompts need more than string storage. They need a shared answer to:

- where prompt source belongs;
- which file an application-facing name resolves to;
- which variables and reusable authoring phrases exist;
- how prompt sections are represented and compiled;
- how changes can be reviewed, moved, linted, and reproduced.

PIM makes those choices explicit without owning inference or application architecture.

## Product principles

1. **Files are authoritative.** Opening PIM must never be required to understand or edit a
   workspace.
2. **Structure remains readable.** Prompt source is Markdown, not an opaque editor payload.
3. **Compilation is deterministic.** The same inputs produce the same prompt.
4. **Runtime neutral.** PIM resolves prompt source; application frameworks run it.
5. **Local first.** Core authoring and validation require no account or network.
6. **Safe by default.** Prompt source is always treated as data, never executed.
7. **Semantic operations.** Moving a segment or renaming a variable should be structural,
   not brittle text manipulation.

## Current product boundary

| PIM owns now                      | Integrates with later      | Explicitly does not own          |
| --------------------------------- | -------------------------- | -------------------------------- |
| Workspace config and schema       | Runtime SDK adapters       | Agent loops and orchestration    |
| Prompt source conventions         | Additional editor surfaces | Tool definitions and schemas     |
| Agent/prompt name-to-file maps    | Repository automation      | Provider credentials and routing |
| Segments, variables, shortcuts    | Hosted collaboration       | Tracing and evaluation platforms |
| Parsing, diagnostics, compilation | Language-specific loaders  | Application deployment           |
| Local browser workbench           |                            |                                  |

## Defensibility

Segments, variables, and shortcuts are individually useful but reproducible. PIM becomes
durable when these features share a documented semantic model across files, config,
compiler behavior, diagnostics, and Git history. The moat is compatibility and trust:
conformance fixtures, deterministic behavior, stable evolution, and an editor that makes
the standard substantially easier to use.
