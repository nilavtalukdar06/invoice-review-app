from app.config import NORTHSTAR_POLICY, Settings
from app.invoices.validation import validate_document
from app.pipelines.classification import classify_document
from app.providers.azure_document_intelligence import AzureDocumentExtractor, map_result
from app.providers.openai_gl_suggestion import suggest_gl_account
from app.schemas import MediaType, ProcessedDocument


def process_document(
    content: bytes, media_type: MediaType, settings: Settings
) -> ProcessedDocument:
    document_type = classify_document(content, media_type, settings)
    raw = AzureDocumentExtractor(settings).analyze(content, document_type)
    extracted = map_result(raw, document_type)
    normalized = extracted.to_normalized()
    issues = validate_document(normalized, NORTHSTAR_POLICY)
    return ProcessedDocument(
        extracted=extracted,
        normalized=normalized,
        issues=issues,
        gl_suggestion=suggest_gl_account(normalized, settings),
    )
