# PIM landing page

Landing page for **PIM — the online prompt editor and workspace manager built on an open
prompt workspace specification**.

## Development

```bash
npm install
npm run dev -- --host 0.0.0.0 --port 5174
```

The landing page opens the editor at `http://localhost:5173` in development. Override the
destination with `VITE_EDITOR_URL`; production defaults to `/editor/`.

## Checks

```bash
npm run lint
npm run build
```

The visual direction follows `landing-page-style-and-structure.png` and uses the shadcn
`b7C9rdVrs` preset tokens.
