# Governance

PIM uses a maintainer-led, proposal-driven model during its pre-1.0 stage.

## Roles

- **Contributors** participate through issues, discussions, pull requests, design review,
  tests, and documentation.
- **Maintainers** review changes, manage releases, enforce community policies, and protect
  compatibility of the specification.

Maintainers are added based on sustained, constructive contributions, sound judgment,
and demonstrated stewardship across both the specification and implementation.

## Decisions

Routine implementation decisions use pull-request consensus. A normative specification
change requires a public proposal and approval from at least one maintainer who did not
author the change. Maintainers prefer consensus; when consensus cannot be reached, the
project lead makes the final documented decision.

## Compatibility

Patch releases may clarify prose and fix implementation defects without changing valid
workspace meaning. Minor pre-1.0 releases may add capabilities and must document migration
impact. Breaking syntax or semantic changes require a new specification version.

## Releases

Every release must have a changelog entry, pass the repository quality gates, and state
which PIM specification versions the workbench supports. Security releases may use a
private review before coordinated publication.
