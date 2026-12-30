from pydantic import BaseModel, Field
from pydantic_ai import Agent, NativeOutput
from pydantic_ai.exceptions import AgentRunError
from pydantic_ai.models.openai import OpenAIResponsesModel
from pydantic_ai.providers.openai import OpenAIProvider

from app.accounting.catalog import GL_CATALOG, GLAccountCode
from app.config import Settings
from app.constants.prompts import GL_SUGGESTION_INSTRUCTIONS
from app.errors import ProviderError
from app.schemas import GLSuggestion, NormalizedDocument

EVIDENCE_FIELDS = {
    "document_type": True,
    "vendor_name": True,
    "currency": True,
    "subtotal": True,
    "invoice_total": True,
    "line_items": {"__all__": {"description", "quantity", "unit", "unit_price", "amount"}},
}


class GLSelection(BaseModel):
    reason: str = Field(description="One short English sentence naming the evidence used")
    account_code: GLAccountCode | None = Field(description="Null if no account is supported")


def suggest_gl_account(document: NormalizedDocument, settings: Settings) -> GLSuggestion:
    model = OpenAIResponsesModel(
        settings.model,
        provider=OpenAIProvider(api_key=settings.openai_api_key.get_secret_value()),
    )
    catalog = "\n".join(
        f"- {account.code}: {account.name}. {account.description}."
        for account in GL_CATALOG.values()
    )
    agent = Agent(
        model,
        output_type=NativeOutput(GLSelection, strict=True),
        instructions=f"{GL_SUGGESTION_INSTRUCTIONS}\nAccounts:\n{catalog}\n",
    )
    evidence = document.model_dump_json(include=EVIDENCE_FIELDS, exclude_none=True)
    try:
        selection = agent.run_sync(evidence).output
    except AgentRunError as error:
        raise ProviderError("OpenAI could not suggest a GL account") from error
    return GLSuggestion(
        account=GL_CATALOG[selection.account_code] if selection.account_code else None,
        reason=selection.reason,
    )
