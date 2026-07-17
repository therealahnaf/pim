# Project positioning

## The category

PIM is **prompt directory infrastructure**.

> PIM is the open standard for keeping an application's agent prompt strings in one
> portable, visible directory.

The durable object is the directory in Git. An application loads prompt strings from it
and remains responsible for all application behavior.

## The user problem

Prompts are frequently hidden as unrelated string literals or stored in a
provider-specific dashboard. Teams need a shared answer to:

- where agent prompts live;
- how a prompt is identified and loaded;
- which variables a prompt expects;
- how the directory moves between repositories, editors, and hosted storage;
- how prompt changes remain visible and reviewable.

## Product principles

1. **Prompts are strings.** Raw loading returns what the author wrote.
2. **The directory is authoritative.** The workspace can be understood without PIM UI.
3. **Variables are explicit.** Referenced placeholders have portable declarations.
4. **Structure is optional.** Segments and shortcuts help authors but do not define core
   compatibility.
5. **Application neutral.** PIM does not describe supervisor relationships or execution.
6. **Local first.** Core loading and editing require no account or network.
7. **Portable by default.** Paths are safe, relative, deterministic, and Git-friendly.

## Product boundary

| PIM Core owns                 | Optional open authoring      | Hosted product owns later |
| ----------------------------- | ---------------------------- | ------------------------- |
| Prompt workspace and manifest | Segments and shortcuts       | Accounts and access       |
| Agent prompt discovery        | Diagnostics and token views  | Cloud storage             |
| Raw string loading            | Comments and provider advice | Hosted version history    |
| Stable aliases                | Explicit transformations     | AI completion             |
| Variable rendering            | Local browser workbench      | Collaboration             |

## Defensibility

Individual editing features are reproducible. The durable value is compatibility and
trust: a small specification, conformance fixtures, predictable identifiers, exact raw
loading, portable variables, and one reusable implementation shared by local and hosted
interfaces.
