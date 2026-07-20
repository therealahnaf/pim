# Releasing PIM

The specification, Python SDK, TypeScript core, examples, and workbench move together
while `pim/v0.1` is draft.

## Pre-release checks

```bash
npm ci
npm run check
npm run test:e2e

python -m pip install -e "packages/python[dev]"
python -m ruff check packages/python
python -m ruff format --check packages/python
python -m mypy packages/python/src
python -m pytest packages/python
python -m build packages/python
```

Then install the built wheel into a new virtual environment and run:

```bash
python examples/python/framework_neutral.py
```

Also complete the mounted-directory flow in [WORKBENCH.md](./WORKBENCH.md) and confirm
Python and TypeScript pass `spec/fixtures/rendering.json` unchanged.

## Publishing `pim-workspace`

1. Confirm the distribution name and version in `packages/python/pyproject.toml`.
2. Inspect wheel and sdist contents under `packages/python/dist/`.
3. Publish to TestPyPI and run a clean install smoke test.
4. Publish `pim-workspace==0.1.0` to PyPI with maintainer credentials.
5. Tag the reviewed public repository commit and publish release notes.
6. Advance the public site examples and the cloud repository’s pinned PIM commit.

Publication, tagging, and downstream pinning happen only from a reviewed, green commit;
they are not side effects of a local build.

Release notes must list the supported spec identifier, Python versions, workspace
migration from the superseded `.prompt.md` draft, user-visible workbench changes, known
limitations, and security fixes.
