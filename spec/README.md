# PIM specification

PIM standardizes a directory of plain UTF-8 `.pim` templates, an explicit mapping from
application agent names to those files, and deterministic `{{variable}}` rendering to a
string. It does not standardize agent tools, orchestration, models, or editor features.

| Version    | Status | Document          | Schema                                    |
| ---------- | ------ | ----------------- | ----------------------------------------- |
| `pim/v0.1` | Draft  | [v0.1](./v0.1.md) | [JSON Schema](../schemas/pim.schema.json) |

The prose specification is normative. The schema covers manifest structure and portable
path spelling. Implementations must also validate duplicate YAML keys, mapped file
existence, symlink containment, UTF-8, placeholders, keyword exclusions, and rendering.

- `fixtures/manifest.json` indexes portable workspace cases.
- `fixtures/rendering.json` contains language-neutral rendering vectors shared by all
  SDKs.

Changes to normative behavior follow the proposal process in
[CONTRIBUTING.md](../CONTRIBUTING.md).
