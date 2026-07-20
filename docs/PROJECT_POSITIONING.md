# Project positioning

PIM is **prompt workspace infrastructure**: the open convention for keeping all prompt
templates required by an AI application in one portable, visible directory.

The durable object is the directory in Git. A `.pim` template is natural-language text
with optional `{{variable}}` placeholders. The application loads a mapped prompt,
supplies its values, receives a string, and remains responsible for every runtime choice.

## Product principles

1. **Prompts are strings.** No compilation is required.
2. **The directory is authoritative.** It is understandable without PIM UI or cloud.
3. **Lookup is explicit.** Agent names map directly to files; folders imply nothing.
4. **Variables are inferred.** The prompt shows its complete data contract in place.
5. **Application neutral.** PIM does not model tools, orchestration, providers, or roles.
6. **Local first and portable.** Core loading requires no account or network.
7. **Authoring is optional.** Helpful editor features never become runtime syntax.

| Portable core                     | Optional open workbench       | Hosted product later |
| --------------------------------- | ----------------------------- | -------------------- |
| Prompt directory and manifest     | Segments and shortcuts        | Accounts and access  |
| Explicit agent-to-file lookup     | Diagnostics and token views   | Cloud storage        |
| UTF-8 `.pim` templates            | Comments and provider advice  | Version history      |
| Exact one-pass variable rendering | Alternate previews and export | AI completion        |
| Python and TypeScript runtimes    | Local directory editing       | Collaboration        |

Individual editor features are reproducible. PIM’s durable value is compatibility and
trust: a deliberately small format, strict paths, shared conformance vectors, predictable
errors, byte-stable source handling, and SDKs that always return ordinary strings.
