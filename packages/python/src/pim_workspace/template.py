"""Strict, one-pass rendering for .pim source strings."""

from __future__ import annotations

import json
import keyword
import math
import re
from dataclasses import dataclass
from decimal import Decimal

from .errors import (
    TemplateSyntaxError,
    VariableMismatchError,
    VariableSerializationError,
)
from .types import JsonValue

_VARIABLE_NAME = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
_ASCII_WHITESPACE = " \t\n\r\f\v"


@dataclass(frozen=True, slots=True)
class _Placeholder:
    start: int
    end: int
    name: str
    escaped: bool
    literal: str


def _line_column(source: str, offset: int) -> tuple[int, int]:
    line = 1
    column = 1
    index = 0
    while index < offset:
        character = source[index]
        if character == "\r":
            line += 1
            column = 1
            if index + 1 < offset and source[index + 1] == "\n":
                index += 1
        elif character == "\n":
            line += 1
            column = 1
        else:
            column += 1
        index += 1
    return line, column


def _syntax_error(source: str, offset: int, message: str) -> TemplateSyntaxError:
    line, column = _line_column(source, offset)
    return TemplateSyntaxError(message, line=line, column=column)


def _parse_placeholders(source: str) -> list[_Placeholder]:
    placeholders: list[_Placeholder] = []
    index = 0
    while index < len(source):
        escaped = source.startswith(r"\{{", index)
        opening_length = 3 if escaped else 2
        if not escaped and not source.startswith("{{", index):
            index += 1
            continue

        opening_offset = index + (1 if escaped else 0)
        closing = source.find("}}", index + opening_length)
        if closing == -1:
            raise _syntax_error(source, opening_offset, "Unclosed placeholder.")

        body = source[index + opening_length : closing]
        name = body.strip(_ASCII_WHITESPACE)
        if (
            not name
            or _VARIABLE_NAME.fullmatch(name) is None
            or keyword.iskeyword(name)
        ):
            raise _syntax_error(
                source,
                opening_offset,
                f'Invalid portable variable name "{name}".',
            )

        end = closing + 2
        placeholders.append(
            _Placeholder(
                start=index,
                end=end,
                name=name,
                escaped=escaped,
                literal=source[opening_offset:end],
            )
        )
        index = end
    return placeholders


def referenced_variables(source: str) -> tuple[str, ...]:
    """Return sorted, distinct unescaped variables from a valid source string."""

    return tuple(
        sorted(
            {
                placeholder.name
                for placeholder in _parse_placeholders(source)
                if not placeholder.escaped
            }
        )
    )


def _validate_json_value(value: object, *, active_containers: set[int]) -> None:
    if value is None or isinstance(value, (str, bool, int)):
        return
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError("NaN and infinity are not supported.")
        return
    if isinstance(value, list):
        identity = id(value)
        if identity in active_containers:
            raise ValueError("Cyclic lists are not supported.")
        active_containers.add(identity)
        try:
            for item in value:
                _validate_json_value(item, active_containers=active_containers)
        finally:
            active_containers.remove(identity)
        return
    if isinstance(value, dict):
        identity = id(value)
        if identity in active_containers:
            raise ValueError("Cyclic dictionaries are not supported.")
        if any(not isinstance(key, str) for key in value):
            raise ValueError("Dictionary keys must be strings.")
        active_containers.add(identity)
        try:
            for item in value.values():
                _validate_json_value(item, active_containers=active_containers)
        finally:
            active_containers.remove(identity)
        return
    raise ValueError(f"Unsupported value type {type(value).__name__}.")


def _serialize_value(name: str, value: JsonValue) -> str:
    if isinstance(value, str):
        return value
    try:
        _validate_json_value(value, active_containers=set())
        return _canonical_json(value)
    except (TypeError, ValueError, RecursionError) as error:
        raise VariableSerializationError(name, str(error)) from error


def _canonical_number(value: int | float) -> str:
    if isinstance(value, int):
        return str(value)
    if value == 0:
        return "0"
    absolute = abs(value)
    representation = repr(value)
    if 1e-6 <= absolute < 1e21:
        if "e" in representation.lower():
            return format(Decimal(representation), "f")
        if value.is_integer():
            return str(int(value))
        return representation
    mantissa, exponent = representation.lower().split("e")
    sign = "+" if not exponent.startswith("-") else "-"
    digits = exponent.lstrip("+-0") or "0"
    return f"{mantissa}e{sign}{digits}"


def _canonical_json(value: JsonValue) -> str:
    if value is None:
        return "null"
    if value is True:
        return "true"
    if value is False:
        return "false"
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, (int, float)):
        return _canonical_number(value)
    if isinstance(value, list):
        return "[" + ",".join(_canonical_json(item) for item in value) + "]"
    return (
        "{"
        + ",".join(
            f"{json.dumps(key, ensure_ascii=False)}:{_canonical_json(value[key])}"
            for key in sorted(value)
        )
        + "}"
    )


def render_template(source: str, values: dict[str, JsonValue]) -> str:
    """Validate and render source once, returning no partial result on failure."""

    placeholders = _parse_placeholders(source)
    required = {
        placeholder.name for placeholder in placeholders if not placeholder.escaped
    }
    supplied = set(values)
    missing = required - supplied
    extra = supplied - required
    if missing or extra:
        raise VariableMismatchError(missing=missing, extra=extra)

    serialized = {name: _serialize_value(name, values[name]) for name in required}
    output: list[str] = []
    cursor = 0
    for placeholder in placeholders:
        output.append(source[cursor : placeholder.start])
        output.append(
            placeholder.literal if placeholder.escaped else serialized[placeholder.name]
        )
        cursor = placeholder.end
    output.append(source[cursor:])
    return "".join(output)
