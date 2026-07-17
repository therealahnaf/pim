# PIM workbench

The PIM workbench is the reference graphical authoring environment for the PIM workspace
specification. It is local-first, runs entirely in the browser, and treats the mounted
directory as the source of truth.

## Product contract

The workbench helps a prompt author:

1. open or initialize a PIM directory;
2. navigate `.prompt.md` sources and resolve application-facing aliases;
3. write semantic Markdown segments with structural editing assistance;
4. manage portable variables, shortcuts, and segment suggestions through `pim.yaml`;
5. detect syntax, duplication, variable, and cache-ordering issues;
6. inspect raw source and optionally preview explicit Markdown, XML, or plain transforms;
7. save source changes back to the mounted directory.

It does not run an agent, call a model, manage credentials, or replace application
frameworks.

## Two authoring modes

### PIM workspace mode

Mounting a directory with a valid root `pim.yaml` activates the portable workflow:

- the workspace name and `pim/v0.1` status appear in the explorer;
- `.prompt.md` files remain raw strings while the editor can interpret Markdown headings
  as optional authoring segments;
- declared variables and shortcuts populate editor completions;
- custom segments, shortcuts, variables, and agent aliases update `pim.yaml` directly;
- the selected transform controls Preview and explicit exports without rewriting source;
- primary Copy returns the current editor text exactly as authored;
- `Ctrl+S` writes the active prompt file.

Directories without config can be initialized in place. Invalid configuration is never
overwritten automatically.

### Scratch mode

Without an active PIM prompt file, the workbench preserves the original single-document
workflow. Scratch prompts can use paired HTML, Mustache, bracket, or Markdown boundaries
and can be imported/exported through the compatibility workspace file. This mode exists
for experimentation and migration; new multi-prompt projects should use PIM mode.

## Interface model

| Area     | Responsibility                                                                           |
| -------- | ---------------------------------------------------------------------------------------- |
| Header   | PIM identity, active file, active alias, dirty state, copy, preview/import/export, theme |
| Segments | Built-in, config-declared, and source-discovered segment suggestions plus shortcuts      |
| Editor   | Monaco source editor, folding, movement, locking, completions, markers, Vim mode         |
| Files    | Local directory navigation, save/create, PIM status, initialization, agent aliases       |
| Tools    | Provider/model token context, compile target, variables, source boundary status, issues  |

The interface follows an industrial, editor-like visual direction: compact hierarchy,
monospace source metadata, restrained color, and no decorative panels that compete with
the prompt.

## Authoring behavior

### Segments

- Dragging or selecting a segment inserts a complete boundary with the caret in its body.
- Repeated insertion allocates stable numbered names.
- Valid blocks can be moved, folded, and locked.
- Markdown segments extend until the next heading of the same or higher level; artificial
  closing headings are never generated.
- Manually authored headings are discovered only after a complete heading is committed.

### Variables

- Names follow Python identifier rules and reject Python keywords.
- Scratch mode uses `@name` references.
- In PIM source, typing `@` or `{{` opens declared-variable suggestions and selection
  writes `{{name}}`.
- Compiler issues report undeclared references; runtime rendering reports missing required
  values.

### Source-only comments

Lines beginning with the configured comment prefix are retained in source and excluded
from transformed Preview, transformed exports, token counts, duplicate detection, and
cache-friendly-prefix analysis. Primary Copy remains a raw-source operation and includes
them.

### Optional transformations and tokens

- Markdown output normalizes heading depth to the configured target.
- XML output creates paired, nested tags from heading hierarchy.
- Plain output removes structural boundaries.
- A requested transformation happens before variable values are substituted, so values remain
  inert data.
- Token counts use selected-provider tokenization when supported and visibly identify
  estimates otherwise.

## Safety and data integrity

- Prompt/config input is never evaluated as code or injected as executable HTML.
- A file switch saves the dirty active file first and aborts the switch if saving fails.
- Imports are validated before replacing current scratch state.
- Unsupported PIM versions and invalid config remain visible and untouched.
- Mapping paths are relative, slash-normalized, and prevented from escaping the workspace.
- Config updates are serialized deterministically and validated before writing.

## Accessibility

- Every icon control has an accessible name.
- Drag interactions have keyboard operations where structural movement is available.
- Monaco retains its native completion, folding, navigation, and accessibility semantics.
- Errors use text and labels in addition to color.
- Dark is the default theme; the header toggle persists the selected theme.

## Manual release flow

1. Run `npm run check` and `npm run test:e2e`.
2. Mount `examples/customer-support` in Chromium; `pim.yaml` and `agents/` are at its root.
3. Open `support.prompt.md` and verify the `agent:support` alias.
4. Switch the compile target to XML and confirm Preview has paired tags and no source
   comments.
5. Type `@customer`, select `customer_name`, and confirm `{{customer_name}}` is inserted.
6. Add and remove one segment, shortcut, variable, and agent alias; inspect `pim.yaml`.
7. Edit the prompt, save it, remount the directory, and verify the source round trip.
