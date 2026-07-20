"""Run from the repository root after installing packages/python."""

from pim_workspace import PromptWorkspace

prompts = PromptWorkspace("examples/customer-support")

system_prompt: str = prompts.load(
    "support",
    customer_name="Ahnaf",
    locale="en-US",
    customer_message="How can I update my billing address?",
)

print(system_prompt)
