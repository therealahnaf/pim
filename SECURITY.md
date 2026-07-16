# Security policy

## Supported versions

PIM is pre-1.0. Security fixes are applied to the latest release and the default branch.
Older pre-release versions are not guaranteed to receive backports.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use the repository host's
private vulnerability-reporting feature. If that is unavailable, contact the repository
owner privately through their hosting-platform profile.

Include the affected version or commit, reproduction steps, impact, and any suggested
mitigation. Please allow maintainers time to confirm and remediate the issue before public
disclosure.

## Security model

- Prompt files, imported workspace files, and config values are untrusted data.
- The parser and compiler must never evaluate prompt content as JavaScript, Python, HTML,
  or template code.
- Preview output is rendered as text, not injected as executable markup.
- Local directory access is user initiated and limited to the selected browser handle.
- PIM has no required backend, account, telemetry, or network connection.

Dependency vulnerabilities should include evidence that the vulnerable path is reachable
from this project; automated scanner output alone may be closed as non-actionable.
