# Prompt Editor Product Requirements

Status: implementation-ready plan  
Date: 2026-07-15  
Frontend: React + TypeScript + Vite, scaffolded with the required shadcn preset

```bash
npx shadcn@latest init --preset b7C9rdVrs --template vite --pointer
```

The supplied preset currently resolves to Lyra, mist/cyan, Lucide icons, Roboto, default radius, and subtle/default menu styling. The attached mock is the source of truth for information architecture and relative visual hierarchy, but not for exact pixel dimensions or its hand-drawn treatment.

## 1. Product summary

Prompt Editor is a local-first, structured prompt authoring tool. Users compose prompts as named text segments, insert variables, switch separator syntax, inspect model context usage, reorganize or collapse segments, and safely preview, copy, export, and import their work.

The editor must support two equally important workflows:

1. Visual construction from the segment palette.
2. Direct text authoring in a Monaco-style editor.

The text in Monaco is the canonical document. All visual state derived from the document—segment instances, diagnostics, folding ranges, token usage, and discovered segment definitions—must be reparsed from that text so direct editing never drifts out of sync with the side panels.

## 2. Goals

- Make a long structured prompt easier to assemble, scan, and reorganize.
- Preserve the speed and familiarity of a code editor.
- Keep visual actions and manual text editing bidirectionally synchronized.
- Make invalid separator structure visible without blocking ordinary writing.
- Give an accurate token count and context-window consumption for every selectable model.
- Provide deterministic, tested output formats for raw text, Markdown, Python f-strings, Python docstrings, and a complete workspace backup.
- Keep the first release entirely usable without a backend or account.

## 3. Non-goals for the first release

- Calling an LLM or evaluating prompt quality.
- Storing values for variables or rendering a prompt with runtime variable values.
- Real-time collaboration, accounts, or cloud sync.
- Nested segments. Segments are top-level blocks in v1.
- Rich-text or WYSIWYG editing.
- Automatically downloading model metadata from a provider.
- Mobile-first authoring. Small screens remain usable through drawers, but desktop is primary.

## 4. Primary user journey

1. The app opens with built-in segment definitions and an editable prompt.
2. The user adds or drags segment definitions into the editor.
3. The user writes content directly and inserts known variables with `@` completion.
4. Monaco highlights structural errors while the user types.
5. The user moves and folds entire segment blocks without manually cutting text.
6. The user chooses a model and sees used, remaining, and total context tokens.
7. The user previews the canonical prompt and copies or exports it in a target-specific format.
8. The local workspace is automatically restored on reload and can be explicitly exported/imported.

## 5. Layout and visual behavior

### 5.1 Desktop composition

Use a three-column application shell matching the mock's hierarchy:

- Left: `Segments` panel.
- Center: title/action strip and the prompt editor.
- Right: menubar/action strip and `Tools` panel.

Recommended grid behavior:

- Left column: `clamp(13rem, 18vw, 16rem)`.
- Center column: `minmax(30rem, 1fr)`.
- Right column: `clamp(15rem, 20vw, 18rem)`.
- The center editor receives all remaining width and height.
- Side panels remain visually quieter than the editor.

The header contains `Prompt Editor` and a copy action above the center. The right header contains the Preview, Export, and Import menubar. Unlike the sketch's generic “menubar” label, the implementation exposes the real action labels or an accessible overflow menu.

### 5.2 Responsive behavior

- At narrower desktop widths, side columns shrink before the editor.
- Below approximately 900px, Segments and Tools become shadcn Sheet drawers opened from the header.
- The editor never becomes narrower than its practical editing width without horizontal page scrolling.
- All core actions remain keyboard reachable at every breakpoint.

### 5.3 Visual direction

- Use the required preset's mist/cyan tokens and Roboto typography.
- Use Monaco's configured monospace stack only for document text, line numbers, diagnostics, and serialized previews.
- Use restrained cyan for focus, active drop targets, token thresholds, and selected controls—not as a decorative gradient.
- Preserve the mock's rounded panel grouping but normalize spacing, alignment, borders, and hit targets.
- Motion is functional: drag lift/drop, drawer transitions, progress changes, and success/error feedback. Respect reduced-motion preferences.

## 6. Core concepts and data model

### 6.1 Segment definition

A reusable entry in the left panel.

```ts
type SegmentDefinition = {
  id: string
  name: string
  label: string
  origin: "built-in" | "custom" | "document"
}
```

- `name` is the serialized delimiter name.
- `label` is the human-readable palette label.
- Built-in definitions initially include: `role`, `personality`, `example`, `guardrails`, `main_task`, `sub_task`, `tool_use`, `output_schema`, `skill_use`, `pre_task`, `post_task`, and `sub_agent`.
- Labels may contain spaces and title casing; serialized names use a stable slug.
- Segment names must match `^[A-Za-z][A-Za-z0-9_-]*$` in v1.

### 6.2 Segment instance

A parsed block in the editor with an opening boundary, a body, and a matching closing boundary.

```ts
type SegmentInstance = {
  key: string
  name: string
  openingRange: TextRange
  bodyRange: TextRange
  closingRange: TextRange
  fullRange: TextRange
}
```

Instance keys are derived from the name and occurrence and reconciled with Monaco decorations after edits. They are UI identities, not hidden text embedded in the prompt.

### 6.3 Variable

```ts
type PromptVariable = {
  id: string
  name: string
}
```

- Valid names follow Python identifiers: `^[A-Za-z_][A-Za-z0-9_]*$`.
- Python reserved keywords are rejected.
- Duplicate names are rejected case-sensitively.
- `snake_case` is recommended with a non-blocking convention hint.
- Leading underscores are valid but receive a “usually internal” hint.
- Variables are references only in v1; no value or type is stored.

### 6.4 Separator preset

```ts
type SeparatorDefinition = {
  id: string
  label: string
  openStart: string
  openEnd: string
  closeStart: string
  closeEnd: string
}
```

For a segment named `role`, the serialized block is:

```text
{openStart}role{openEnd}
BODY
{closeStart}role{closeEnd}
```

The canonical HTML-style preset is:

```ts
{
  openStart: "<",
  openEnd: ">",
  closeStart: "</",
  closeEnd: ">"
}
```

and produces:

```html
<role> BODY </role>
```

The initial named presets are HTML, Mustache (`{{#role}}…{{/role}}`), and square brackets (`[[role]]…[[/role]]`).

### 6.5 Workspace document

```ts
type PromptWorkspace = {
  schemaVersion: 1
  content: string
  segmentLibrary: SegmentDefinition[]
  variables: PromptVariable[]
  separator: SeparatorDefinition
  selectedModelId: string
  collapsedSegmentKeys: string[]
}
```

`content` is authoritative. The remaining fields are workspace configuration. Imported data is schema-validated and size-limited before it reaches the editor.

## 7. Functional requirements

### 7.1 Segments

#### SEG-01: Built-in definitions

- The left panel displays the built-in segment definitions as compact, draggable controls.
- The order is stable and suitable for scanning.
- A built-in definition is not automatically inserted into the document.

Acceptance:

- On a fresh workspace all specified built-ins are visible.
- Reloading does not duplicate them.

#### SEG-02: Add a definition

- A visible `+` action creates an inline input in the segment grid.
- Enter or blur with a valid value commits the definition; Escape cancels.
- The UI derives a safe serialized slug and shows it before commit when it differs from the label.
- Invalid or duplicate names remain editable with a concise inline message.

Acceptance:

- A valid custom definition persists across reload.
- An empty, malformed, or duplicate name cannot be committed.

#### SEG-03: Drag a definition into the editor

- Palette definitions can be dragged to a line boundary in Monaco.
- The editor shows a target line or between-block insertion indicator.
- A successful drop performs one undoable text transaction.
- Insertion creates exactly an opening line, one blank body line, and a closing line using the current separator.
- The caret lands on the blank body line and Monaco regains focus.
- Keyboard users can focus a palette item, invoke “Insert segment,” choose before/after/current caret, and receive equivalent behavior.

Acceptance:

- Dragging Role with the HTML preset inserts three physical lines and places the caret in the middle.
- One Undo removes the complete insertion.

#### SEG-04: Repeated insertion naming

- Palette drops allocate a unique editor instance name using `{base}_{n}`, starting at 1.
- Repeated Role drops therefore create `role_1`, `role_2`, and `role_3`.
- The allocator chooses the lowest unused positive suffix and never renames existing text.
- Manually authored unnumbered blocks such as `<role>` remain valid.

Acceptance:

- Removing `role_2` and dropping Role again reuses `role_2`.
- Undo and redo preserve the allocated text.

#### SEG-05: Manual discovery

- When a complete, valid opening boundary is manually typed, its segment name is reconciled into the left library.
- If the name matches an existing base plus an auto suffix, it links to the base definition rather than adding a redundant palette item.
- A malformed partial boundary never creates a definition.
- Automatically discovered definitions remain in the custom library until explicitly removed, even if their last document instance is later deleted.

Acceptance:

- Typing a valid `<audience>` opening line adds Audience to the left panel without reload.
- Typing `<` or `<audience` alone does not.

### 7.2 Prompt editor

#### EDT-01: Monaco foundation

- Use Monaco Editor with a custom `prompt-segments` language.
- Enable line numbers, folding, glyph margin, find/replace, undo/redo, accessibility help, and standard selections.
- Disable or visually minimize unrelated IDE features such as minimap and overview clutter.
- The editor fills the available center panel and relayouts when drawers or sidebars change.

#### EDT-02: Move complete segments

- A drag handle appears in the glyph margin beside a valid opening boundary.
- Dragging it previews the full block and only allows valid top-level drop positions.
- Drop moves opening line, complete body, and closing line as one undoable transaction.
- `Alt+ArrowUp` and `Alt+ArrowDown` move the focused segment by one block for accessibility and speed.
- Raw text outside segments remains in place unless it is part of the selected block.

Acceptance:

- Moving a multiline segment never loses or duplicates text.
- One Undo returns the block and caret to the previous position.

#### EDT-03: Collapse complete segments

- Monaco's folding gutter can collapse the body and closing boundary of a valid segment.
- The opening boundary remains visible with a folded-line summary.
- Fold state is preserved when safe to reconcile after unrelated edits and across local reloads.
- Invalid/unclosed segments do not expose misleading fold ranges.

#### EDT-04: Variable completion

- Typing `@` in body text opens Monaco's suggestion widget with variable names.
- Matching filters as the user continues typing.
- Selecting an option inserts `@variable_name` and replaces the active partial token.
- The trigger is suppressed inside separator boundary lines and in the middle of a word/email-like token.
- `Ctrl+Space` can explicitly reopen suggestions.

#### EDT-05: Structural diagnostics

The parser runs after each content change with a short debounce and produces Monaco markers for:

- Incomplete opening boundary.
- Empty or invalid segment name.
- Closing boundary without an opener.
- Mismatched closing name.
- Opening boundary without a close.
- Nested segment opening in v1.
- Ambiguous or invalid custom separator configuration.

Rules:

- Boundaries are recognized only when they occupy a complete line after optional surrounding whitespace. This prevents ordinary inline HTML or JSON from being mistaken for structure.
- A blank body is allowed because every new drag intentionally creates one. It may receive a non-blocking “empty body” hint, but it is not an error.
- Diagnostics update without stealing focus or blocking edits.
- Hover text states the problem and the expected closing text when applicable.

#### EDT-06: Separator completion

- Typing the current `openStart` at the start of a potential boundary line opens segment suggestions.
- Selecting a segment completes only the opening boundary on that line; it does not insert a whole block.
- Suggestions include palette definitions and names already present in the document.
- The behavior works with multi-character `openStart` values and can be invoked with `Ctrl+Space`.
- Normal uses of the same character inside body prose do not open the dropdown.

### 7.3 Tools

#### TOL-01: Model and context window

- The model select is driven by a versioned local registry.
- Every selectable model record has a display name, provider, context-window token limit, tokenizer adapter, and registry revision.
- Selecting a model immediately displays its total context window and triggers recounting with the correct tokenizer.
- Models without a supported tokenizer are not selectable in v1; the UI must not present an estimate as exact.
- The mock's `gpt-4-nano` is treated as placeholder copy, not a required model ID.

#### TOL-02: Token consumption

- Count the canonical, unescaped prompt content; UI and embedded workspace metadata are excluded.
- Known variable references remain literal `@name` because v1 has no runtime values.
- Counting runs in a Web Worker and is debounced/cancelable so typing stays responsive.
- The Tools panel shows `used / total`, percentage, and remaining tokens—not only a progress bar.
- Thresholds are visually and textually communicated: normal, warning at 80%, critical at 95%, exceeded above 100%.
- While a recount is running, retain the last result and show a subtle pending state.

Acceptance:

- Changing either prompt text or model updates the count.
- Large documents do not visibly block typing.

#### TOL-03: Variables

- The Variables section shows existing names as chips and includes a `+` action.
- Adding uses the Python-compatible rules in section 6.3.

#### TOL-04: Separator selection

- The separator select shows the supported named presets.
- Changing separators migrates every currently valid boundary atomically while preserving names, bodies, line endings, and raw text.
- Migration is blocked when structural errors make a safe rewrite impossible; the user receives a clear error.
- The complete migration is applied atomically.

### 7.4 System actions

#### SYS-01: Copy

- The top copy button is explicitly labeled by tooltip as `Copy escaped string` and copies a quoted JSON/JavaScript string literal produced from the canonical prompt.
- Quotes, backslashes, newlines, tabs, and control characters are escaped. Brackets and braces remain literal when JSON does not require escaping, because changing them would change the prompt after decoding.
- The copied value must decode through `JSON.parse` to the exact canonical prompt.
- A success toast reports the format, characters, and tokens copied. Clipboard failure exposes a select-and-copy fallback.
- Raw copy remains available from Preview and Export; Python-specific escaped copies live under Export.

#### SYS-02: Preview

- Preview opens a modal containing the exact canonical prompt in a read-only, selectable monospace view.
- It displays selected model, used/total tokens, and diagnostic count.
- When errors exist, preview remains available but shows a prominent warning that export may be structurally invalid.
- Workspace metadata and folding state are not shown in the final prompt.

#### SYS-03: Export

The Export menu contains:

1. Save prompt as Markdown (`.md`): a hidden versioned metadata comment followed by the canonical prompt text.
2. Copy submenu:
   - Copy as Python f-string: known `@name` references become `{name}`; all literal braces, backslashes, and triple quotes are escaped deterministically.
   - Copy as Python docstring: a valid triple-quoted Python string with backslashes and embedded triple quotes escaped; `@name` remains literal.

All serializers are pure functions with fixture and round-trip tests. No export uses `eval`.

#### SYS-04: Import

- Import accepts `.md`/`.txt`. Markdown created by the app restores the complete workspace from its hidden metadata; plain files import content and discover segments.
- Embedded workspace metadata is validated by schema version, types, supported separator, and size.
- Invalid files show a useful error and leave the current workspace unchanged.

#### SYS-05: Local persistence

- Autosave the workspace locally after changes using a versioned storage key.
- Restore on reload.
- Corrupt persisted data falls back safely and offers the invalid payload for download rather than crashing startup.

## 8. Parser and editing rules

The parser is a line-based state machine, not a single regular expression.

1. Escape all separator tokens as literals.
2. Scan complete lines while retaining original offsets and line endings.
3. Recognize a boundary only when the entire trimmed line matches an opening or closing form.
4. Track at most one active top-level segment in v1.
5. Produce an AST for valid ranges and diagnostics for invalid transitions.
6. Separately recognize partial prefixes near the caret for completion and helpful incomplete markers.

All structural UI actions compile to Monaco text edits. After the edit, the same parser reparses the document. No panel directly mutates a separate segment tree.

## 9. Accessibility requirements

- Meet WCAG 2.2 AA for application controls outside Monaco.
- Every icon button has an accessible name and tooltip.
- Drag-only actions have keyboard and menu alternatives.
- Focus order follows header, Segments, editor, Tools; drawers return focus to their trigger.
- Errors use markers, text, and icons rather than color alone.
- Token thresholds have readable labels and screen-reader announcements that are throttled to avoid noise.
- Respect Monaco's accessibility mode and do not replace its native suggestion semantics with an inaccessible custom popup.

## 10. Performance and limits

- First usable shell target: under 2 seconds on a typical modern desktop after cached assets.
- Monaco and tokenizer code are lazy-loaded in separate chunks.
- Typing target: no visible dropped input for a 100,000-character prompt.
- Parser target: under 50ms for 100,000 characters on the main thread; move to a worker if profiling disproves this.
- Token counting always runs off the main thread.
- Default import limit: 2MB, with a clear error if exceeded.
- Local state writes are debounced and flushed on page hide.

## 11. Resolved inconsistencies and assumptions

The plan proceeds with these explicit decisions so implementation is not blocked:

| Topic                                         | Conflict or ambiguity                                                                  | Decision used by this PRD                                                                                                                                                                |
| --------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTML closing separator                        | The written four-part example yields `<role>…<role/>`, while the mock shows `</role>`. | Use conventional `<role>…</role>`: `closeStart = "</"`, `closeEnd = ">"`. A custom preset can reproduce `<role/>` if deliberately wanted.                                                |
| Three-line insertion vs “empty segment” error | A new drop intentionally has a blank middle line.                                      | Empty or invalid **name** is an error; an empty body is allowed and may be a hint.                                                                                                       |
| Duplicate counters                            | Whether the first occurrence is unnumbered was unspecified.                            | Every palette drop uses `_1`, `_2`, `_3`, starting at 1. Manual unnumbered blocks remain valid.                                                                                          |
| Segment naming characters                     | Built-in mock labels use spaces/hyphens, while serialized rules were not defined.      | Separate display labels from serialized names; names allow letters, digits, `_`, and `-`, but start with a letter.                                                                       |
| Top copy escaping                             | No single escaping scheme is correct for JSON, Markdown, and Python.                   | Follow the written requirement with an explicit JSON/JavaScript escaped-string top action. Raw, f-string, and docstring copies remain separately named so their behavior is predictable. |
| “Import everything” vs Markdown-only export   | Markdown prompt text alone cannot restore unused variables, model, or library.         | Embed validated, versioned workspace metadata in an HTML comment at the top of the `.md`; the visible prompt remains ordinary Markdown text.                                             |
| Variable output                               | Variable values and preview substitution were not specified.                           | Store names and insert literal `@name`; no value substitution in v1.                                                                                                                     |
| Separator matching                            | Inline prompt content may legitimately contain HTML-like text.                         | Only full delimiter lines are structural.                                                                                                                                                |
| Segment nesting                               | Moving and folding nested blocks was not specified.                                    | Top-level segments only in v1; nesting produces a diagnostic.                                                                                                                            |
| Model source                                  | Provider and model list were not specified; the mock value appears illustrative.       | Use a versioned local registry containing only models with supported exact tokenizers.                                                                                                   |

## 12. Release acceptance

The release is ready when:

- All 16 requested capabilities pass the traceability tests in the implementation plan.
- A prompt can be built entirely with pointer interactions and entirely with keyboard/text interactions.
- Escaped top copy, raw copy, and all export serializers pass round-trip fixtures containing quotes, backslashes, braces, JSON, Unicode, CRLF/LF, and embedded triple quotes.
- Lossless workspace export/import reproduces editor text and all configuration.
- No known action can silently discard document text.
- The app passes the agreed browser, responsive, accessibility, parser, and token-count smoke suites.

## 13. Technical references

- [shadcn Vite installation](https://ui.shadcn.com/docs/installation/vite)
- [shadcn CLI options](https://ui.shadcn.com/docs/cli)
- [Monaco Editor API](https://microsoft.github.io/monaco-editor/typedoc/modules/editor.html)
- [Monaco completion provider](https://microsoft.github.io/monaco-editor/typedoc/functions/editor_editor_api.languages.registerCompletionItemProvider.html)
- [Monaco editor construction options](https://microsoft.github.io/monaco-editor/typedoc/interfaces/editor_editor_api.editor.IEditorConstructionOptions.html)
