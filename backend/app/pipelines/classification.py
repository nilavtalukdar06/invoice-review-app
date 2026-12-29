from pydantic import BaseModel
from pydantic_ai import Agent, BinaryContent, NativeOutput
from pydantic_ai.models.openai import OpenAIResponsesModel
from pydantic_ai.providers.openai import OpenAIProvider

from app.config import Settings
from app.constants.prompts import CLASSIFICATION_INSTRUCTIONS
from app.schemas import DocumentType, MediaType


class Classification(BaseModel):
    document_type: DocumentType


def classify_document(content: bytes, media_type: MediaType, settings: Settings) -> DocumentType:
    model = OpenAIResponsesModel(
        settings.model,
        provider=OpenAIProvider(api_key=settings.openai_api_key.get_secret_value()),
    )
    agent = Agent(
        model,
        output_type=NativeOutput(Classification, strict=True),
        instructions=CLASSIFICATION_INSTRUCTIONS,
    )
    result = agent.run_sync([BinaryContent(data=content, media_type=media_type)])
    return result.output.document_type
