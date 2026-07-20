# PIM workbench

The PIM workbench is the local-first graphical editor for PIM prompt directories. It
runs in the browser and treats mounted files as the source of truth.

## Workspace behavior

- Mount a directory containing root `pim.yaml` and arbitrary nested `.pim` files.
- Open, edit, save, create, and reopen prompt files without rewriting them on open.
- See and edit application-facing agent mappings for the active `.pim` file.
- Initialize a directory with `pim.yaml` and an empty mapped `main.pim`, preserving an
  existing `main.pim` if present.
- Edit `pim.yaml` outside the workbench and remount to pick up manifest changes.

The portable manifest contains only `spec` and `agents`. Segments, shortcuts, variable
suggestions, locks, provider/model selection, separators, and token preferences are
browser-local authoring state.

## Optional authoring behavior

- Segment insertion, movement, folding, and locking operate on source text.
- Markdown headings can act as editor boundaries without artificial closing headings.
- `@` and `{{` completions insert double-curly placeholders in `.pim` mode.
- Primary Copy returns the current editor source exactly.
- Preview and explicit Markdown/XML/plain exports may apply optional local authoring
  transformations; they do not alter package loading behavior.
- Source-only comment handling, duplicate detection, cache guidance, and token counts are
  workbench features, not `.pim` grammar.

## Safety and data integrity

- Prompt/config input is never evaluated as code or executable HTML.
- Switching files saves a dirty active file first and aborts on a failed save.
- Invalid configurations remain visible and are not overwritten automatically.
- Mapping edits are validated and serialized deterministically.
- Opening a `.pim` file performs no write.

## Manual verification

1. Run `npm run dev` in a Chromium-based browser.
2. Mount `examples/customer-support`.
3. Open `support.pim` and confirm `agent:support` appears.
4. Edit and save it, switch to `review/quality-review.pim`, then reopen the first file.
5. Add an alias and confirm only the `agents` map changes in `pim.yaml`.
6. Add/remove a segment, shortcut, and variable and confirm `pim.yaml` is unchanged.
7. Remount and confirm saved source text is intact.
