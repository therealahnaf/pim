# Prompt Editor Implementation Plan

Status: phased implementation blueprint  
Companion: [Product requirements](./PRODUCT_REQUIREMENTS.md)

## 1. Delivery principles

- Build phases in order. Each phase includes all earlier behavior and leaves a runnable application.
- Each phase ends with a short manual script that requires no unfinished later feature.
- Monaco text is the canonical prompt. Visual actions always become text edits and re-enter the same parse path as keyboard edits.
- A phase is complete only when its automated checks pass, its manual script passes in a production build, and previous phase scripts still pass.
- No backend is required for v1.

## 2. Technical architecture

### 2.1 Stack

- React + TypeScript + Vite from the exact requested shadcn command.
- shadcn components for application chrome, forms, menus, dialogs, drawers, progress, feedback, and accessible primitives.
- `monaco-editor` through a thin React adapter owned by the project.
- `@dnd-kit/core` for palette and segment-handle pointer/keyboard drag orchestration.
- Zustand with versioned persistence for workspace state; domain actions remain framework-agnostic pure functions.
- Zod for import and persisted-state validation.
- A dedicated Web Worker and tokenizer adapter interface for token counting.
- Vitest + React Testing Library for unit/component tests.
- Playwright for browser flows and `axe-core` checks at phase gates.

Avoid binding domain logic directly to Zustand, Monaco, dnd-kit, or a tokenizer package. Adapters make parser, serializer, migration, allocation, and token fixtures independently testable.

### 2.2 Canonical data flow

```mermaid
flowchart LR
  UI["Palette / Tools / Menubar"] --> ACT["Workspace actions"]
  MON["Monaco text edits"] --> TXT["Canonical content"]
  ACT --> TX["Monaco text transaction"]
  TX --> TXT
  TXT --> PARSE["Line parser"]
  PARSE --> AST["Segments + diagnostics"]
  AST --> UI
  AST --> MON
  TXT --> TOK["Tokenizer worker"]
  TOK --> UI
  TXT --> SER["Preview / serializers"]
  SER --> UI
```

There is no second editable segment tree. The parsed AST is a projection and can be discarded/rebuilt at any time.

### 2.3 Proposed module boundaries

```text
src/
  app/
    App.tsx
    AppShell.tsx
    providers.tsx
  components/ui/                 # generated shadcn components
  features/prompt-workspace/
    components/
      PromptHeader.tsx
      SegmentPanel.tsx
      SegmentItem.tsx
      PromptEditor.tsx
      ToolsPanel.tsx
      VariableEditor.tsx
      SeparatorEditor.tsx
      PreviewDialog.tsx
      ImportDialog.tsx
    domain/
      types.ts
      built-in-segments.ts
      separator-presets.ts
      parse-prompt.ts
      diagnostics.ts
      allocate-instance-name.ts
      text-transactions.ts
      migrate-separator.ts
      serializers.ts
      import-workspace.ts
    monaco/
      register-language.ts
      completion-provider.ts
      folding-provider.ts
      marker-adapter.ts
      segment-handle-layer.tsx
      editor-adapter.ts
    state/
      workspace-store.ts
      persistence.ts
      selectors.ts
    tokens/
      model-registry.ts
      tokenizer-adapter.ts
      token-counter.worker.ts
      token-worker-client.ts
  test/
    fixtures/
    e2e/
```

### 2.4 Monaco integration decisions

- Register one custom language once per application lifetime and dispose providers during hot reload/tests.
- Use a line state machine for structure; Monarch tokenization is only for colorization.
- Use `registerCompletionItemProvider` for `@` and boundary completions so keyboard and screen-reader behavior stays native to Monaco.
- Use `registerFoldingRangeProvider` for valid parsed blocks.
- Use glyph-margin decorations plus a positioned React overlay for draggable handles. Track line positions with Monaco layout/scroll events.
- Translate pointer coordinates with Monaco hit-testing and snap drops to legal line/block boundaries.
- Apply insertion, movement, and migration with one `executeEdits` operation bracketed by undo stops.
- Keep a fallback command/context-menu path if a browser or accessibility mode cannot use a drag handle.

### 2.5 Domain invariants

1. Import, drop, move, separator migration, and typing all end in the same parser.
2. A valid segment boundary occupies a complete trimmed line.
3. Valid v1 segments cannot overlap or nest.
4. A structural operation is atomic and undoable once.
5. Serializers never mutate workspace content.
6. Token count uses canonical unescaped content.
7. Imported or persisted state is validated before use.
8. No failure path replaces or clears a valid current workspace.

## 3. Phase plan

## Phase 0 — Scaffold and responsive shell

### Outcome

A production-buildable React app matching the mock's information architecture, with placeholder Segments, editor, Tools, and working responsive drawers. No editor behavior is claimed yet.

### Implementation

1. Run from `C:\Ahnaf\prompt-editor`:

   ```bash
   npx shadcn@latest init --preset b7C9rdVrs --template vite --pointer
   ```

2. Commit the generated lockfile and decoded preset configuration.
3. Add required shadcn primitives: Button, Input, Badge, Select, Progress, Dialog, Alert Dialog, Dropdown Menu, Menubar, Sheet, Tooltip, Scroll Area, Separator, and Sonner.
4. Add Vitest, React Testing Library, Playwright, and baseline lint/typecheck scripts.
5. Build the three-column shell and header action strip.
6. Add desktop, narrow desktop, drawer, reduced-motion, focus-visible, empty/loading, and high-contrast styles.
7. Lazy-load a placeholder editor panel so the loading boundary exists before Monaco is added.

### Automated gate

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- Shell render test at desktop and drawer breakpoints.

### Manual test P0

1. Start the production preview and open it at 1440×900.
2. Confirm Segments is left, Prompt Editor is center, Tools is right, and actions are above center/right as in the mock.
3. Resize to 1024px and confirm the editor remains the dominant region.
4. Resize below 900px, open both side drawers, and confirm closing returns focus to the trigger.
5. Tab through every visible control and confirm a clear focus ring and no keyboard trap.

### Exit criterion

The app is visually recognizable as the mock's structure, responsive, keyboard navigable, and production-buildable.

## Phase 1 — Monaco, canonical workspace, parser, and diagnostics

### Outcome

Users can freely edit a persisted prompt in Monaco. Valid HTML-style blocks are parsed, colored, folded, diagnosed, and manually discovered in the Segments panel.

### Implementation

1. Add Monaco with minimap off, glyph margin and folding on, accessible defaults, and responsive layout.
2. Define `PromptWorkspace`, Zod schemas, initial content, and versioned local persistence.
3. Implement the line-state parser with exact ranges, valid AST nodes, partial-prefix recognition, and diagnostics.
4. Register the custom language, structural token colors, folding provider, and Monaco markers.
5. Reconcile complete manually typed opening names into document-origin definitions.
6. Add a compact diagnostic count/status without adding a large panel absent from the mock.
7. Add parser fixtures for LF, CRLF, Unicode, indentation, inline HTML, JSON, blank bodies, invalid names, unmatched/mismatched closing tags, and attempted nesting.
8. Prototype coordinate hit-testing and a non-interactive handle decoration now; this retires the main Monaco feasibility risk before Phase 3.

### Automated gate

- Parser unit tests cover every transition and exact marker range.
- Persistence migration/recovery tests.
- Monaco smoke test verifies model creation/disposal and marker updates.
- Existing Phase 0 gates.

### Manual test P1

1. Type a valid `<audience>` / `</audience>` block and confirm it is highlighted and foldable.
2. Confirm Audience appears in Segments after the complete opening line is typed.
3. Break the close into `</audienc>` and confirm a mismatch marker with a useful hover.
4. Delete the close and confirm an unclosed marker; restore it and confirm the marker clears.
5. Put `<strong>text</strong>` inside a body line and confirm it is treated as content, not a segment.
6. Reload and confirm content, separator, discovered definitions, and safe fold state restore.

### Exit criterion

Direct text editing is trustworthy, structural state is derived from content, and the Monaco customization spike has proven later handle/drop work feasible.

## Phase 2 — Segment library, creation, drag/drop, and counters

### Outcome

The left palette is fully functional. Users can create definitions and insert numbered three-line blocks by pointer or keyboard.

### Implementation

1. Add the complete built-in segment registry and stable grid order.
2. Implement inline `+` creation, label-to-slug preview, validation, duplicate handling, and persistence.
3. Establish a single dnd-kit context spanning palette, editor, and overlay portal.
4. Convert editor pointer coordinates into a legal insertion line and render a visible drop indicator.
5. Implement `{base}_{n}` allocation starting at 1 and the exact three-line text transaction.
6. After drop, restore Monaco focus and place the caret on the blank body line.
7. Add keyboard “Insert segment” action with before/after/caret choices.
8. Reconcile auto-suffixed parsed names to the base definition so the palette does not fill with `role_1`, `role_2`, etc.

### Automated gate

- Allocator tests include gaps, manual collisions, case behavior, undo/redo inputs, and large suffixes.
- Text-transaction tests preserve LF/CRLF and end-of-file newline behavior.
- Component tests cover inline creation validation.
- Playwright covers pointer drop and keyboard insertion.
- Re-run P0 and P1 automated gates.

### Manual test P2

1. Click `+`, add “Audience Profile,” and confirm `audience_profile` before committing.
2. Try an empty and duplicate definition and confirm neither commits.
3. Drag Role between two blocks and confirm `<role_1>`, a blank caret line, and `</role_1>` are inserted.
4. Drag Role twice more and confirm `role_2` and `role_3`.
5. Remove the `role_2` block manually, drop Role, and confirm `role_2` is reused.
6. Press Undo once and confirm the entire last block disappears; Redo restores it.
7. Repeat insertion using only the keyboard.

### Exit criterion

Requirements 1–4 and the insertion half of requirement 9 work without relying on movement, variables, alternate separators, or token counting.

## Phase 3 — Whole-segment move and collapse

### Outcome

Valid segments behave as structural blocks for reordering and folding while still remaining ordinary editable text.

### Implementation

1. Turn the Phase 1 glyph decoration into a positioned drag handle beside every valid opening line.
2. Highlight the full source block while dragging and show legal between-block targets.
3. Implement atomic remove/insert offsets that preserve exact source text and line endings.
4. Restore selection/caret relative to the moved content after the transaction.
5. Add `Alt+ArrowUp/Down` and context-menu alternatives.
6. Finalize folding ranges, folded summaries, and safe fold-state reconciliation.
7. Suppress handles and folding for invalid blocks.

### Automated gate

- Pure move tests cover first/middle/last, up/down, multiline bodies, adjacent blocks, raw text between blocks, CRLF, and no trailing newline.
- Playwright covers handle move, keyboard move, fold/unfold, and Undo.
- Regression suite from Phases 0–2.

### Manual test P3

1. Create three segments with distinct multiline content.
2. Drag the third opening-line handle above the first and confirm the full block moves intact.
3. Undo once and confirm the exact original document and caret position return.
4. Focus the middle block and move it with `Alt+ArrowUp`, then `Alt+ArrowDown`.
5. Fold each segment and confirm only its opening summary remains visible.
6. Break one closing separator and confirm its move handle/fold control is not presented as valid.

### Exit criterion

Requirements 5 and 6 work by pointer and keyboard with lossless atomic edits.

## Phase 4 — Variables and `@` completion

### Outcome

Users can manage Python-compatible variable names and insert them through Monaco completion or Tools-panel chips.

### Implementation

1. Add the Variables chips and inline/dialog creation flow.
2. Implement identifier, Python keyword, duplicate, snake_case, and leading-underscore feedback.
3. Register a Monaco completion provider triggered by `@` and explicit completion.
4. Limit automatic completion to body-token contexts and replace the active partial reference on select.
5. Clicking a chip inserts `@name` at the current caret.
6. Add safe deletion: confirm when references exist and never rewrite content implicitly.

### Automated gate

- Variable validator tests use a fixture derived from Python keyword rules.
- Completion-context tests cover boundary lines, email-like text, start/end of line, Unicode neighbors, and partial replacement.
- Component and Playwright tests cover add, insert, and delete-with-reference.

### Manual test P4

1. Add `birth_date`, `_internal`, `userName`, `2name`, `class`, and a duplicate.
2. Confirm only valid Python identifiers commit; convention hints do not block valid names.
3. In a segment body type `@bi`, choose `birth_date`, and confirm the token becomes `@birth_date`.
4. Type `name@example.com` and confirm no automatic variable popup opens mid-token.

### Exit criterion

Requirements 7 and 13 are complete and accessible without later features.

## Phase 5 — Separator presets, migration, and boundary completion

### Outcome

Users can change separator presets, safely migrate a valid document, receive complete diagnostics, and use contextual boundary suggestions.

### Implementation

1. Add HTML, Mustache, and square-bracket definitions with live examples.
2. Generalize the Phase 1 parser/tokenizer/folder from HTML to the active definition.
3. Implement atomic old-to-new migration using parsed boundary ranges only.
4. Block migration when the AST contains unsafe structural errors and show a clear error.
5. Register contextual segment completion for `openStart`, including multi-character triggers and `Ctrl+Space`.
6. Complete partial-separator diagnostics and tests across all presets.
7. Verify manual discovery works under every preset.

### Automated gate

- Preset parser fixture suite runs once per preset.
- Migration round-trip test A → B → A preserves all non-boundary bytes.
- Completion tests verify line-context suppression.
- Playwright covers selection, blocked migration, successful migration, and boundary completion.

### Manual test P5

1. Start with three valid HTML-style segments and switch to square brackets.
2. Confirm every opening and close changes in one action while bodies remain byte-equivalent.
3. Break a close and attempt a migration; confirm it is blocked with a clear error.
4. At a blank line type the active opening prefix, choose Audience, and confirm the opening boundary completes.
5. Type the same character inside prose and confirm no intrusive dropdown opens.
6. Manually type a valid new segment with the active preset and confirm it appears on the left.

### Exit criterion

Requirements 8–10 and 14 are complete for the supported presets.

## Phase 6 — Model registry and live context usage

### Outcome

Every selectable model has an explicit context window and exact supported tokenizer; token consumption stays live without slowing editing.

### Implementation

1. Define the model-registry schema and record a source/review date for each entry.
2. Populate only provider/model combinations with a verified local tokenizer implementation.
3. Define the tokenizer adapter protocol and move initialization/counting into a Web Worker.
4. Lazy-load tokenizer data on first selection and cancel stale requests by revision ID.
5. Add used/total/remaining/percentage UI, pending state, thresholds, exceeded state, and accessible text.
6. Count canonical content and keep variable references literal.
7. Add caching by `(model tokenizer revision, content hash)` where profiling shows value.
8. Add fixtures whose expected token IDs/counts are generated and checked against the provider's reference implementation.

### Automated gate

- Registry schema and uniqueness tests.
- Token count golden fixtures for every selectable tokenizer.
- Worker cancellation, model-switch race, worker failure, and oversize tests.
- Performance check for 100,000 characters while continuing to type.
- Playwright verifies UI thresholds and model changes.

### Manual test P6

1. Select each model and confirm its total context window is shown immediately.
2. Paste a known fixture and compare the displayed count with its checked-in expected count.
3. Continue typing and confirm used and remaining values update without editor lag.
4. Switch models quickly and confirm a stale worker response never overwrites the latest selection.
5. Paste enough text to cross 80%, 95%, and 100%; confirm label, value, and visual state all change.
6. Fold a segment and confirm folding does not change the token count.

### Exit criterion

Requirements 11 and 12 are exact for the supported registry and remain responsive.

## Phase 7 — Preview, copy, export, and import

### Outcome

The top actions are fully functional and every output format has deterministic escaping and recovery behavior.

### Implementation

1. Add Preview dialog with exact content, model/token metadata, and structural warning state.
2. Implement the top JSON/JavaScript escaped-string Copy with format-specific toast and permission fallback.
3. Implement pure Markdown, JSON string, Python f-string, and Python docstring serializers.
4. Convert known `@variables` to f-string expressions while escaping literal braces in a placeholder-safe two-pass transform.
5. Add Markdown download with hidden versioned workspace metadata for lossless round trips.
6. Add validated import for app-generated Markdown and plain Markdown/text.
7. Rebuild discoverable segments for content-only import and fail safely without state mutation.
8. Add fixtures containing braces, JSON, nested quotes, backslashes, Unicode, CRLF, triple quotes, trailing backslashes, and variable-like unknown references.

### Automated gate

- Serializer syntax/round-trip fixtures execute generated Python formats with a test interpreter in CI when available.
- Workspace Markdown export → import deep-equality test, excluding intentionally ephemeral UI fields.
- Invalid/oversized/future-schema import tests cover safe fallback behavior.
- Playwright covers menu actions, download events, preview, and workspace restoration.

### Manual test P7

1. Create a prompt containing JSON, `{literal}`, backslashes, quotes, Unicode, triple quotes, and known/unknown `@` names.
2. Open Preview and confirm it exactly matches Monaco and reports diagnostics/tokens.
3. Use top Copy, paste into a JSON/JavaScript string context, decode it, and compare the result with Monaco.
4. Copy the f-string and docstring; paste each into its target context and verify it parses to the intended prompt.
5. Save Markdown and confirm it contains workspace metadata followed by the exact prompt text.
6. Import that Markdown and confirm text, custom definitions, variables, separator, and model return.
7. Import malformed metadata and confirm the existing workspace is unchanged.
8. Import plain Markdown and confirm content and discoverable segments return.

### Exit criterion

Requirements 15 and 16 are complete, including the lossless Markdown metadata required to make “import everything” possible.

## Phase 8 — Release hardening

### Outcome

The complete cumulative product is accessible, resilient, performant, and ready for release.

### Implementation

1. Run full keyboard and screen-reader passes, axe checks, forced-colors, zoom, and reduced motion.
2. Test latest stable Chrome, Edge, and Firefox; document Safari limitations if Monaco behavior differs.
3. Profile Monaco overlays, parser debounce, persistence, and worker lifecycle on large documents.
4. Add crash boundaries and actionable recovery for Monaco, worker, storage, clipboard, import, and download failures.
5. Verify every destructive or bulk rewrite has confirmation/Undo and never silently loses text.
6. Add a first-run example plus concise inline help for drag, folding, `@`, boundary completion, and keyboard move.
7. Freeze workspace schema v1, model-registry revision, and import migration policy.
8. Execute the complete requirements traceability suite below.

### Automated gate

- All unit, component, end-to-end, accessibility, type, lint, and build checks pass.
- Production bundle inspection confirms Monaco and tokenizer chunks are lazy.
- No high-severity axe failures.
- No known P0/P1 data-loss or accessibility defect remains.

### Manual test P8

1. Complete the full journey once with pointer input and once keyboard-only.
2. Repeat at 200% zoom and in forced-colors mode.
3. Use a 100,000-character prompt for edit, move, fold, token count, preview, export, reload, and import.
4. Disable clipboard permission and confirm the copy fallback works.
5. Corrupt persisted storage and confirm startup recovers without a blank/crashed app.
6. Run every P0–P7 manual script against the same release candidate.

### Exit criterion

All release acceptance criteria in the PRD and every original requirement have evidence.

## 4. Requirements traceability

| Original requirement                   | First complete phase | Manual evidence                        |
| -------------------------------------- | -------------------- | -------------------------------------- |
| 1. Prewritten segments                 | Phase 2              | P2 steps 1–2 and fresh workspace check |
| 2. Add segments with `+`               | Phase 2              | P2 steps 1–2                           |
| 3. Drag to insert three lines          | Phase 2              | P2 step 3                              |
| 4. Repeated segment counter            | Phase 2              | P2 steps 4–5                           |
| 5. Move a segment by opening-line icon | Phase 3              | P3 steps 1–4                           |
| 6. Collapse a segment                  | Phase 3              | P3 steps 5–6                           |
| 7. `@` variable dropdown               | Phase 4              | P4 steps 3–4                           |
| 8. Partial separator errors            | Phase 5              | P1 steps 3–4; P5 steps 4–5             |
| 9. Manual segment adds palette entry   | Phase 2              | P1 step 2; P5 step 8                   |
| 10. Separator-start segment dropdown   | Phase 5              | P5 steps 6–7                           |
| 11. Model shows context size           | Phase 6              | P6 step 1                              |
| 12. Live token consumption             | Phase 6              | P6 steps 2–6                           |
| 13. Python-compatible variables        | Phase 4              | P4 steps 1–2                           |
| 14. Four-part separator behavior       | Phase 5              | P5 steps 1–5                           |
| 15. Safe copy                          | Phase 7              | P7 steps 1–4                           |
| 16. Preview, Export, Import            | Phase 7              | P7 steps 1 and 4–8                     |

## 5. Test strategy

### Unit tests

- Parser/diagnostic state transitions and exact ranges.
- Separator escaping and migration.
- Instance-name allocation.
- Variable and segment-name validation.
- Atomic text transactions and selection restoration calculations.
- Serializers and import schema migrations.
- Token registry and golden counts.

### Component tests

- Inline add/edit validation.
- Tools controls and accessible names.
- Dialog/menu confirmation paths.
- Store selectors and persistence failure states.
- Monaco adapter lifecycle through a narrow mock boundary; do not mock domain behavior.

### End-to-end tests

- Real Monaco typing and suggestions.
- Pointer and keyboard insertion/movement.
- Folding and diagnostic navigation.
- Model/token races.
- Clipboard/download/import flows.
- Responsive drawers and keyboard focus.

### Manual exploratory focus

- Caret/selection behavior after bulk edits.
- Drag accuracy while the editor is scrolled or zoomed.
- Unusual line endings and final-newline cases.
- Separator text that also appears in prompt prose/code.
- Recovery from browser permission and storage failures.

## 6. Risks and mitigations

| Risk                                                                    | Mitigation / earliest proof                                                                                                                                             |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monaco gutter handles drift when scrolled, resized, zoomed, or folded.  | Coordinate/overlay spike in Phase 1; listen to layout, scroll, model decoration, and font changes; retain keyboard fallback.                                            |
| Moving ranges corrupts offsets or Undo history.                         | Pure offset planner, one Monaco edit, exhaustive fixtures, and Phase 3 data-loss gate.                                                                                  |
| Separator syntax collides with normal prompt content.                   | Full-line-only grammar, named presets, preview, and blocked structurally invalid migrations.                                                                            |
| Parser and visual library drift.                                        | Canonical-text architecture; all projections rebuilt from the parser.                                                                                                   |
| Tokenizer blocks typing or returns stale counts.                        | Lazy Web Worker, revision IDs, cancellation, golden fixtures, and threshold performance checks.                                                                         |
| Model context metadata becomes stale.                                   | Versioned registry with source/review date; no silent runtime guessing.                                                                                                 |
| “Universal escaping” changes prompt meaning.                            | Name the top action as JSON/JavaScript escaped copy, escape only what that grammar requires, and keep raw/Python serializers explicitly separate with round-trip tests. |
| Markdown cannot round-trip all settings from visible prompt text alone. | Store versioned workspace metadata in a hidden HTML comment and validate it before replacing current state.                                                             |
| Folding identity is unstable after edits.                               | Reconcile by decoration-tracked ranges/name occurrence; safely unfold when identity is uncertain.                                                                       |
| Import or persistence causes data loss.                                 | Parse/validate workspace metadata before replacement, import visible content as the safe fallback, and cap file size.                                                   |

## 7. Phase handoff checklist

At the end of every phase, record:

- Git revision and production preview command.
- Automated gate output.
- Browser and viewport used for the manual script.
- Passed/failed manual step IDs.
- Screenshots for new visible states.
- Known defects, with an explicit statement that none can cause text loss before proceeding.
- Updated traceability rows if scope changed.

This keeps each cumulative checkpoint independently demonstrable and prevents later features from becoming prerequisites for testing earlier work.
