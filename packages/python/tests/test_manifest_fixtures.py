from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from pim_workspace import ManifestError, PimError, PromptWorkspace

ROOT = Path(__file__).resolve().parents[3]
FIXTURES = ROOT / "spec" / "fixtures"
MANIFEST = json.loads((FIXTURES / "manifest.json").read_text())


@pytest.mark.parametrize("case", MANIFEST["cases"], ids=lambda case: case["path"])
def test_manifest_conformance_fixtures(case: dict[str, Any]) -> None:
    workspace_root = (FIXTURES / case["path"]).parent
    if case["semanticValid"]:
        assert PromptWorkspace(workspace_root).agents
    else:
        with pytest.raises((ManifestError, PimError)):
            PromptWorkspace(workspace_root)
