from __future__ import annotations

import json
from pathlib import Path
from typing import Any, cast

import pytest

from pim_workspace import (
    TemplateSyntaxError,
    VariableMismatchError,
    VariableSerializationError,
)
from pim_workspace.template import referenced_variables, render_template

ROOT = Path(__file__).resolve().parents[3]
VECTORS = json.loads((ROOT / "spec" / "fixtures" / "rendering.json").read_text())


@pytest.mark.parametrize("case", VECTORS["cases"], ids=lambda case: case["name"])
def test_language_neutral_rendering_vectors(case: dict[str, Any]) -> None:
    error = case.get("error")
    if error is None:
        assert render_template(case["source"], case["values"]) == case["expected"]
        return

    if error["type"] == "variable_mismatch":
        with pytest.raises(VariableMismatchError) as captured:
            render_template(case["source"], case["values"])
        assert list(captured.value.missing) == error["missing"]
        assert list(captured.value.extra) == error["extra"]
    else:
        with pytest.raises(TemplateSyntaxError) as captured:
            render_template(case["source"], case["values"])
        assert captured.value.line == error["line"]
        assert captured.value.column == error["column"]


def test_referenced_variables_are_inferred_sorted_and_distinct() -> None:
    assert referenced_variables("{{ zebra }} \\{{ignored}} {{alpha}} {{zebra}}") == (
        "alpha",
        "zebra",
    )


@pytest.mark.parametrize("value", [float("nan"), float("inf"), float("-inf")])
def test_non_finite_values_are_rejected(value: float) -> None:
    with pytest.raises(VariableSerializationError, match="NaN and infinity"):
        render_template("{{value}}", {"value": value})


def test_non_string_dictionary_keys_are_rejected() -> None:
    invalid = cast(Any, {1: "not portable"})
    with pytest.raises(VariableSerializationError, match="keys must be strings"):
        render_template("{{value}}", {"value": invalid})


def test_unsupported_and_cyclic_values_are_rejected() -> None:
    cyclic: list[Any] = []
    cyclic.append(cyclic)
    with pytest.raises(VariableSerializationError, match="Cyclic lists"):
        render_template("{{value}}", {"value": cast(Any, cyclic)})
    with pytest.raises(VariableSerializationError, match="Unsupported value type"):
        render_template("{{value}}", {"value": cast(Any, object())})


def test_mismatch_names_and_message_are_sorted() -> None:
    with pytest.raises(VariableMismatchError) as captured:
        render_template("{{z}} {{a}}", {"y": 1, "b": 2})
    assert captured.value.missing == ("a", "z")
    assert captured.value.extra == ("b", "y")
    assert str(captured.value) == (
        "Variable mismatch (missing: a, z; unexpected: b, y)."
    )
