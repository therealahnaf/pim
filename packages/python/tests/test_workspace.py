from __future__ import annotations

import os
from pathlib import Path

import pytest

from pim_workspace import (
    ManifestError,
    PromptFileError,
    PromptWorkspace,
    UnknownAgentError,
    VariableMismatchError,
    load_prompt,
)


def write_workspace(
    root: Path,
    *,
    manifest: str = "spec: pim/v0.1\nagents:\n  main: main.pim\n",
    prompt: bytes = b"Hello {{name}}.\n",
) -> Path:
    root.mkdir()
    (root / "pim.yaml").write_bytes(manifest.encode())
    (root / "main.pim").write_bytes(prompt)
    return root


def test_loads_nested_and_aliased_mappings(tmp_path: Path) -> None:
    root = tmp_path / "prompts"
    (root / "research").mkdir(parents=True)
    (root / "pim.yaml").write_text(
        "spec: pim/v0.1\n"
        "agents:\n"
        "  researcher: research/researcher.pim\n"
        "  verifier: research/researcher.pim\n",
        encoding="utf-8",
    )
    (root / "research" / "researcher.pim").write_text(
        "Research {{topic}} with {{context}}.", encoding="utf-8"
    )

    workspace = PromptWorkspace(root)

    assert workspace.agents == ("researcher", "verifier")
    assert workspace.load("researcher", topic="PIM", context={"b": 2, "a": 1}) == (
        'Research PIM with {"a":1,"b":2}.'
    )
    assert load_prompt(root, "verifier", topic="SDK", context=[]) == (
        "Research SDK with []."
    )


def test_reads_prompt_fresh_but_manifest_is_snapshotted(tmp_path: Path) -> None:
    root = write_workspace(tmp_path / "prompts")
    workspace = PromptWorkspace(root)
    assert workspace.load("main", name="first") == "Hello first.\n"

    (root / "main.pim").write_bytes(b"Updated {{name}}.\r\n")
    assert workspace.load("main", name="second") == "Updated second.\r\n"

    (root / "pim.yaml").write_text(
        "spec: pim/v0.1\nagents:\n  replacement: main.pim\n", encoding="utf-8"
    )
    with pytest.raises(UnknownAgentError):
        workspace.load("replacement", name="third")
    assert PromptWorkspace(root).load("replacement", name="third") == (
        "Updated third.\r\n"
    )


@pytest.mark.parametrize(
    ("manifest", "message"),
    [
        ("spec: pim/v0.1\nagents: {}\n", "non-empty"),
        (
            "spec: pim/v0.1\nagents:\n  main: main.pim\nworkspace: old\n",
            "unknown fields",
        ),
        ("spec: pim/v9\nagents:\n  main: main.pim\n", "spec must be"),
        ("spec: pim/v0.1\nagents:\n  Main: main.pim\n", "Invalid agent name"),
        ("spec: pim/v0.1\nagents:\n  main: ../main.pim\n", "safe relative"),
        ("spec: pim/v0.1\nagents:\n  main: main.md\n", "safe relative"),
        ("spec: pim/v0.1\nagents:\n  main: C:/main.pim\n", "safe relative"),
        ("spec: pim/v0.1\nagents:\n  main: folder\\main.pim\n", "safe relative"),
    ],
)
def test_rejects_invalid_manifests(tmp_path: Path, manifest: str, message: str) -> None:
    root = write_workspace(tmp_path / "prompts", manifest=manifest)
    with pytest.raises(ManifestError, match=message):
        PromptWorkspace(root)


def test_rejects_duplicate_yaml_keys(tmp_path: Path) -> None:
    root = write_workspace(
        tmp_path / "prompts",
        manifest=("spec: pim/v0.1\nagents:\n  main: main.pim\n  main: other.pim\n"),
    )
    with pytest.raises(ManifestError, match="duplicate key"):
        PromptWorkspace(root)


def test_rejects_missing_target_and_invalid_utf8(tmp_path: Path) -> None:
    missing = write_workspace(
        tmp_path / "missing",
        manifest="spec: pim/v0.1\nagents:\n  main: absent.pim\n",
    )
    with pytest.raises(PromptFileError, match="does not exist"):
        PromptWorkspace(missing)

    invalid = write_workspace(tmp_path / "invalid", prompt=b"\xff")
    workspace = PromptWorkspace(invalid)
    with pytest.raises(PromptFileError, match="valid UTF-8"):
        workspace.load("main")


def test_rejects_file_that_disappears_after_construction(tmp_path: Path) -> None:
    root = write_workspace(tmp_path / "prompts", prompt=b"Static prompt")
    workspace = PromptWorkspace(root)
    (root / "main.pim").unlink()
    with pytest.raises(PromptFileError, match="does not exist"):
        workspace.load("main")


def test_rejects_symlink_escape_when_supported(tmp_path: Path) -> None:
    outside = tmp_path / "outside.pim"
    outside.write_text("Outside", encoding="utf-8")
    root = write_workspace(
        tmp_path / "prompts",
        manifest="spec: pim/v0.1\nagents:\n  main: linked.pim\n",
    )
    try:
        os.symlink(outside, root / "linked.pim")
    except OSError:
        pytest.skip("Creating symlinks is not permitted on this system.")

    with pytest.raises(PromptFileError, match="escapes the workspace"):
        PromptWorkspace(root)


def test_unknown_agent_and_exact_variable_validation(tmp_path: Path) -> None:
    workspace = PromptWorkspace(write_workspace(tmp_path / "prompts"))
    with pytest.raises(UnknownAgentError) as unknown:
        workspace.load("missing")
    assert unknown.value.agent == "missing"

    with pytest.raises(VariableMismatchError) as mismatch:
        workspace.load("main", extra="value")
    assert mismatch.value.missing == ("name",)
    assert mismatch.value.extra == ("extra",)
