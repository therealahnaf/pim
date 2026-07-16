# PIM specification

The PIM specification defines the portable files and semantics of an open prompt
workspace. It is independent of the browser workbench in this repository.

| Version    | Status | Document          | Schema                                    |
| ---------- | ------ | ----------------- | ----------------------------------------- |
| `pim/v0.1` | Draft  | [v0.1](./v0.1.md) | [JSON Schema](../schemas/pim.schema.json) |

The prose specification is normative. The JSON Schema validates structure and common
constraints but cannot express every semantic rule, such as Python keyword exclusions or
file existence. Conforming implementations must enforce both.

Changes to normative behavior follow the proposal process in
[CONTRIBUTING.md](../CONTRIBUTING.md).
