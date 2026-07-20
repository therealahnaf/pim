"""Filesystem-backed PIM workspace loading."""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any

import yaml
from yaml.constructor import ConstructorError
from yaml.nodes import MappingNode

from .errors import ManifestError, PromptFileError, UnknownAgentError
from .template import render_template
from .types import JsonValue

_SPEC_VERSION = "pim/v0.1"
_AGENT_NAME = re.compile(r"^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$")


class _UniqueKeySafeLoader(yaml.SafeLoader):
    pass


def _construct_unique_mapping(
    loader: _UniqueKeySafeLoader,
    node: MappingNode,
    deep: bool = False,
) -> dict[object, object]:
    mapping: dict[object, object] = {}
    for key_node, value_node in node.value:
        if key_node.tag == "tag:yaml.org,2002:merge":
            raise ConstructorError(
                "while constructing a mapping",
                node.start_mark,
                "YAML merge keys are not supported",
                key_node.start_mark,
            )
        key = loader.construct_object(key_node, deep=deep)
        try:
            duplicate = key in mapping
        except TypeError as error:
            raise ConstructorError(
                "while constructing a mapping",
                node.start_mark,
                "found an unhashable mapping key",
                key_node.start_mark,
            ) from error
        if duplicate:
            raise ConstructorError(
                "while constructing a mapping",
                node.start_mark,
                f"found duplicate key ({key!r})",
                key_node.start_mark,
            )
        mapping[key] = loader.construct_object(value_node, deep=deep)
    return mapping


_UniqueKeySafeLoader.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG,
    _construct_unique_mapping,
)


def _read_utf8(path: Path, *, manifest: bool) -> str:
    error_type = ManifestError if manifest else PromptFileError
    try:
        data = path.read_bytes()
    except OSError as error:
        raise error_type(f"Cannot read {path}: {error}", path=path) from error
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError as error:
        raise error_type(f"File is not valid UTF-8: {path}", path=path) from error


def _is_portable_prompt_path(value: str) -> bool:
    if (
        not value
        or not value.endswith(".pim")
        or value.startswith("/")
        or "\\" in value
        or "\0" in value
        or re.match(r"^[A-Za-z]:", value)
    ):
        return False
    return all(part not in {"", ".", ".."} for part in value.split("/"))


class PromptWorkspace:
    """A validated prompt directory whose mapped files are read fresh on load."""

    def __init__(self, directory: str | os.PathLike[str]) -> None:
        supplied_root = Path(directory).expanduser()
        try:
            self.directory = supplied_root.resolve(strict=True)
        except OSError as error:
            raise ManifestError(
                f"Prompt workspace does not exist: {supplied_root}",
                path=supplied_root,
            ) from error
        if not self.directory.is_dir():
            raise ManifestError(
                f"Prompt workspace is not a directory: {self.directory}",
                path=self.directory,
            )

        manifest_path = self.directory / "pim.yaml"
        source = _read_utf8(manifest_path, manifest=True)
        try:
            manifest = yaml.load(source, Loader=_UniqueKeySafeLoader)
        except yaml.YAMLError as error:
            raise ManifestError(
                f"Invalid pim.yaml: {error}", path=manifest_path
            ) from error

        self._agents = self._validate_manifest(manifest, manifest_path)
        for agent, configured_path in self._agents.items():
            self._resolve_target(agent, configured_path)

    @staticmethod
    def _validate_manifest(manifest: Any, path: Path) -> dict[str, str]:
        if not isinstance(manifest, dict):
            raise ManifestError("pim.yaml must contain a YAML mapping.", path=path)
        keys = set(manifest)
        expected = {"spec", "agents"}
        unknown = sorted(str(key) for key in keys - expected)
        missing = sorted(expected - keys)
        if unknown:
            raise ManifestError(
                f"pim.yaml contains unknown fields: {', '.join(unknown)}.", path=path
            )
        if missing:
            raise ManifestError(
                f"pim.yaml is missing required fields: {', '.join(missing)}.", path=path
            )
        if manifest["spec"] != _SPEC_VERSION:
            raise ManifestError(f'pim.yaml spec must be "{_SPEC_VERSION}".', path=path)
        agents = manifest["agents"]
        if not isinstance(agents, dict) or not agents:
            raise ManifestError(
                "pim.yaml agents must be a non-empty mapping.", path=path
            )

        validated: dict[str, str] = {}
        for agent, configured_path in agents.items():
            if not isinstance(agent, str) or _AGENT_NAME.fullmatch(agent) is None:
                raise ManifestError(f"Invalid agent name: {agent!r}.", path=path)
            if not isinstance(configured_path, str) or not _is_portable_prompt_path(
                configured_path
            ):
                raise ManifestError(
                    f'Agent "{agent}" must map to a safe relative .pim path.', path=path
                )
            validated[agent] = configured_path
        return validated

    def _resolve_target(self, agent: str, configured_path: str) -> Path:
        candidate = self.directory.joinpath(*configured_path.split("/"))
        try:
            resolved = candidate.resolve(strict=True)
        except OSError as error:
            raise PromptFileError(
                f'Mapped prompt for agent "{agent}" does not exist: {configured_path}',
                path=candidate,
            ) from error
        try:
            resolved.relative_to(self.directory)
        except ValueError as error:
            raise PromptFileError(
                f'Mapped prompt for agent "{agent}" escapes the workspace: '
                f"{configured_path}",
                path=candidate,
            ) from error
        if not resolved.is_file():
            raise PromptFileError(
                f'Mapped prompt for agent "{agent}" is not a regular file: '
                f"{configured_path}",
                path=candidate,
            )
        return resolved

    @property
    def agents(self) -> tuple[str, ...]:
        """Return mapped agent names in deterministic order."""

        return tuple(sorted(self._agents))

    def load(self, agent: str, /, **values: JsonValue) -> str:
        """Read and render one mapped prompt as a native string."""

        configured_path = self._agents.get(agent)
        if configured_path is None:
            raise UnknownAgentError(agent)
        prompt_path = self._resolve_target(agent, configured_path)
        source = _read_utf8(prompt_path, manifest=False)
        return render_template(source, values)


def load_prompt(
    directory: str | os.PathLike[str],
    agent: str,
    /,
    **values: JsonValue,
) -> str:
    """Construct a workspace and load one prompt."""

    return PromptWorkspace(directory).load(agent, **values)
