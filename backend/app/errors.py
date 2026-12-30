class DocumentRejectedError(ValueError):
    """The file cannot be processed as one invoice or receipt. The message is safe to show."""


class UploadNotFoundError(LookupError):
    """The file was never uploaded, or it has expired. The message is safe to show."""


class ReviewExistsError(ValueError):
    """The upload already has a review. The message is safe to show."""


class ProviderError(RuntimeError):
    """An external service failed. The message is safe to show; the cause holds the details."""
