# Prompt Editor

A structured prompt workspace built with React, Vite, shadcn/ui, and Monaco Editor.

It supports draggable and movable prompt segments, structural diagnostics and folding,
segment and variable completions, exact token counting in a worker, model context limits,
separator migration, escaped copies, Python exports, preview, and lossless Markdown
workspace import/export.

## Run locally

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The feature is organized under `src/features/prompt-workspace`: pure domain operations,
the persisted Zustand store, isolated hooks/workers, Monaco integration, and focused UI
components. Product decisions and phased delivery criteria live in `docs/`.
