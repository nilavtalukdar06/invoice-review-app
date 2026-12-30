class DocumentRejectedError(ValueError):
    pass


class UploadNotFoundError(LookupError):
    pass


class ReviewExistsError(ValueError):
    pass


class ReviewStateError(ValueError):
    pass


class ReviewInputError(ValueError):
    pass


class EmailTakenError(ValueError):
    pass


class InvalidCredentialsError(ValueError):
    pass


class InvalidTokenError(ValueError):
    pass


class ProviderError(RuntimeError):
    pass
