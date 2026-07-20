# Contributing to PIM

PIM welcomes specification, implementation, documentation, design, and testing
contributions. The standard stays useful only when changes remain portable,
deterministic, and understandable without a hosted service.

## Before opening a change

1. Search existing issues and pull requests.
2. Open a proposal issue before changing normative behavior in `spec/` or the public
   shape in `schemas/`.
3. Keep a pull request focused on one independently reviewable outcome.
4. Add tests or conformance fixtures for behavior changes.

Typographical fixes, tests for documented behavior, and implementation fixes that do not
alter the specification do not need a proposal first.

## Local development

Use Node.js 22 or newer. Python SDK changes also require Python 3.10 or newer.

```bash
npm install
npm run dev
```

Before submitting:

```bash
npm run check
npm run test:e2e
python -m pip install -e "packages/python[dev]"
python -m ruff check packages/python
python -m ruff format --check packages/python
python -m mypy packages/python/src
python -m pytest packages/python
```

## Specification changes

A specification proposal must describe:

- the user problem and a concrete workspace example;
- the new or changed normative rule;
- backwards-compatibility and migration impact;
- parser, SDK, schema, fixture, and workbench impact;
- alternatives considered.

Normative requirements use **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY**
as described by RFC 2119. A spec change is incomplete until the prose, JSON Schema,
examples, conformance fixtures, tests, and implementation agree.

## Code style

- Keep domain logic framework-agnostic and deterministic.
- Treat prompt source as user data. Never execute it while parsing, compiling, previewing,
  or testing it.
- Prefer pure transformations with exact input/output tests.
- Keep accessible keyboard alternatives for drag and pointer interactions.
- Do not add a required network dependency to core workspace behavior.

By contributing, you agree that your contribution is licensed under Apache-2.0 and that
you will follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

Maintainers preparing a version should use [docs/RELEASING.md](./docs/RELEASING.md).
