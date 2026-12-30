class DocumentRejectedError(ValueError):
    """The file cannot be processed as one invoice or receipt. The message is safe to show."""


class ProviderError(RuntimeError):
    """An external AI service failed. The message is safe to show; the cause holds the details."""
