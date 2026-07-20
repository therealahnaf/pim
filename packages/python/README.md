# pim-workspace

`pim-workspace` is the framework-neutral Python SDK for the PIM Open Prompt Workspace
Specification. It validates a prompt directory, loads a mapped `.pim` template, injects
its exact `{{variable}}` set, and returns a native `str`.

```python
from pim_workspace import PromptWorkspace

prompts = PromptWorkspace("./prompts")
system_prompt = prompts.load(
    "researcher",
    topic="prompt portability",
    context={"audience": "Python developers", "priority": 1},
)
```

The package has no LangChain or model-provider dependency. See the repository
[specification](../../spec/v0.1.md) for the portable directory contract and
[examples](../../examples/python) for framework-neutral and LangChain usage.
