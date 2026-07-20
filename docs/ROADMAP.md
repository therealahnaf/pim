# Roadmap

## v0.1 foundation

- Freeze the minimal `spec + agents` manifest and `.pim` template behavior.
- Maintain language-neutral workspace and rendering fixtures.
- Ship the framework-neutral `pim-workspace` Python SDK.
- Keep `@pim/core` byte-compatible with the same rendering vectors.
- Mount, edit, and save `.pim` directories in the local workbench without source loss.

## Release readiness

- Test Python 3.10–3.14, TypeScript, browser behavior, wheels, and clean installation in
  CI.
- Dogfood the SDK in a Python AI application by passing its returned string directly to
  that application’s framework.
- Publish `pim-workspace==0.1.0`, tag the repository, and record that the old
  `.prompt.md` draft was superseded before stable release.

## After adoption evidence

- Add SDKs for other application languages only when their users can share the same
  conformance vectors.
- Explore directory synchronization, Git-oriented history, and hosted storage without
  expanding the portable manifest.
- Keep a CLI optional; the v0.1 runtime contract remains directory + lookup + string
  rendering.
