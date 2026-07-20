"""Public exception hierarchy for PIM workspaces."""

from __future__ import annotations

from collections.abc import Iterable
from pathlib import Path


class PimError(Exception):
    """Base class for every expected PIM error."""


class ManifestError(PimError):
    """Raised when the workspace root or pim.yaml is invalid."""

    def __init__(self, message: str, *, path: Path | None = None) -> None:
        self.path = path
        super().__init__(message)


class UnknownAgentError(PimError):
    """Raised when an agent is not mapped by pim.yaml."""

    def __init__(self, agent: str) -> None:
        self.agent = agent
        super().__init__(f'Unknown PIM agent "{agent}".')


class PromptFileError(PimError):
    """Raised when a mapped prompt file cannot be safely read."""

    def __init__(self, message: str, *, path: Path | None = None) -> None:
        self.path = path
        super().__init__(message)


class TemplateSyntaxError(PimError):
    """Raised when a .pim placeholder is malformed."""

    def __init__(self, message: str, *, line: int, column: int) -> None:
        self.line = line
        self.column = column
        super().__init__(f"{message} (line {line}, column {column})")


class VariableMismatchError(PimError):
    """Raised when supplied variables do not exactly match the template."""

    def __init__(
        self,
        *,
        missing: Iterable[str] = (),
        extra: Iterable[str] = (),
    ) -> None:
        self.missing = tuple(sorted(missing))
        self.extra = tuple(sorted(extra))
        details: list[str] = []
        if self.missing:
            details.append(f"missing: {', '.join(self.missing)}")
        if self.extra:
            details.append(f"unexpected: {', '.join(self.extra)}")
        super().__init__("Variable mismatch (" + "; ".join(details) + ").")


class VariableSerializationError(PimError):
    """Raised when a supplied variable is outside PIM's JSON value model."""

    def __init__(self, variable: str, message: str) -> None:
        self.variable = variable
        super().__init__(f'Cannot serialize variable "{variable}": {message}')
