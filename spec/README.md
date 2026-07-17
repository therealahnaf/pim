# PIM specification

The PIM specification defines a portable agent prompt directory, raw string loading,
stable lookup, and prompt variables. The optional Authoring Profile is implemented by the
browser workbench but is not required for PIM Core conformance.

| Version    | Status | Document          | Schema                                    |
| ---------- | ------ | ----------------- | ----------------------------------------- |
| `pim/v0.1` | Draft  | [v0.1](./v0.1.md) | [JSON Schema](../schemas/pim.schema.json) |

The prose specification is normative. The JSON Schema validates structure and common
constraints but cannot express every semantic rule, such as Python keyword exclusions or
file existence. Conforming implementations must enforce both.

`fixtures/manifest.json` is the portable conformance index. Each case declares whether it
must pass the structural JSON Schema, semantic validation, and which diagnostic codes are
expected. Implementations may consume the fixtures without using workbench source code.

Changes to normative behavior follow the proposal process in
[CONTRIBUTING.md](../CONTRIBUTING.md).
