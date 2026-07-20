"""PIM returns a string; LangChain receives it without a PIM adapter."""

from langchain.agents import create_agent
from pim_workspace import PromptWorkspace

prompts = PromptWorkspace("examples/customer-support")
system_prompt = prompts.load(
    "support",
    customer_name="Ahnaf",
    locale="en-US",
    customer_message="How can I update my billing address?",
)

agent = create_agent(model="your-model", tools=[], system_prompt=system_prompt)
