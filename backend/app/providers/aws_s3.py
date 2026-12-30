import hashlib
import hmac
from collections.abc import Mapping
from datetime import UTC, datetime
from http.client import HTTPException
from urllib.error import HTTPError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from app.config import Settings
from app.errors import ProviderError

REQUEST_TIMEOUT_SECONDS = 30


class S3Bucket:
    """One private bucket. Every request, including our own, uses a presigned URL."""

    def __init__(self, settings: Settings) -> None:
        self._region = settings.aws_region
        self._access_key_id = settings.aws_access_key_id
        self._secret_key = settings.aws_secret_access_key
        self._session_token = settings.aws_session_token
        self._host = f"{settings.s3_bucket}.s3.{settings.aws_region}.amazonaws.com"

    def presign(
        self, method: str, key: str, expires_in: int, headers: Mapping[str, str] | None = None
    ) -> str:
        """Sign a URL with AWS Signature Version 4. The caller must send exactly these headers."""
        now = datetime.now(UTC)
        timestamp = now.strftime("%Y%m%dT%H%M%SZ")
        scope = f"{now:%Y%m%d}/{self._region}/s3/aws4_request"
        signed = {"host": self._host}
        signed.update({name.lower(): value.strip() for name, value in (headers or {}).items()})
        signed_names = ";".join(sorted(signed))

        parameters = {
            "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
            "X-Amz-Credential": f"{self._access_key_id}/{scope}",
            "X-Amz-Date": timestamp,
            "X-Amz-Expires": str(expires_in),
            "X-Amz-SignedHeaders": signed_names,
        }
        if self._session_token:
            parameters["X-Amz-Security-Token"] = self._session_token.get_secret_value()
        query = urlencode(sorted(parameters.items()), quote_via=quote)

        path = f"/{quote(key)}"
        canonical_headers = "".join(f"{name}:{signed[name]}\n" for name in sorted(signed))
        canonical_request = "\n".join(
            [method, path, query, canonical_headers, signed_names, "UNSIGNED-PAYLOAD"]
        )
        request_hash = hashlib.sha256(canonical_request.encode()).hexdigest()
        string_to_sign = "\n".join(["AWS4-HMAC-SHA256", timestamp, scope, request_hash])

        signing_key = f"AWS4{self._secret_key.get_secret_value()}".encode()
        for part in scope.split("/"):
            signing_key = hmac.digest(signing_key, part.encode(), "sha256")
        signature = hmac.digest(signing_key, string_to_sign.encode(), "sha256").hex()
        return f"https://{self._host}{path}?{query}&X-Amz-Signature={signature}"

    def get(self, key: str) -> tuple[bytes, str] | None:
        """Return the object's content and content type, or None if it does not exist."""
        try:
            return self._send("GET", key)
        except ProviderError as error:
            if isinstance(error.__cause__, HTTPError) and error.__cause__.code == 404:
                return None
            raise

    def put(self, key: str, content: bytes, content_type: str) -> None:
        self._send("PUT", key, content, {"Content-Type": content_type})

    def delete(self, key: str) -> None:
        """Delete an object. S3 also reports success if it does not exist."""
        self._send("DELETE", key)

    def _send(
        self,
        method: str,
        key: str,
        content: bytes | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> tuple[bytes, str]:
        url = self.presign(method, key, REQUEST_TIMEOUT_SECONDS, headers)
        request = Request(url, data=content, headers=dict(headers or {}), method=method)
        try:
            with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                return response.read(), response.headers.get("Content-Type", "")
        except (OSError, HTTPException) as error:  # OSError includes HTTPError and timeouts
            raise ProviderError("The document storage is unavailable") from error
