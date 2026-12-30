import type {
  DocumentLink,
  DocumentReview,
  GLAccount,
  MediaType,
  UploadTicket,
} from "@/types/api";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  readonly status: number | null;

  /** A null status means that the server could not be reached. */
  constructor(message: string, status: number | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, init);
  } catch {
    throw new ApiError("The server could not be reached.", null);
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const detail =
      typeof body === "object" && body !== null && "detail" in body
        ? body.detail
        : null;
    throw new ApiError(
      typeof detail === "string"
        ? detail
        : `The request failed (${response.status}).`,
      response.status,
    );
  }
  return response;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  return (await send(path, { signal })).json();
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await send(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
}

export const api = {
  listDocuments: (signal?: AbortSignal) =>
    getJson<DocumentReview[]>("/api/invoices", signal),
  getDocumentLink: (id: string, signal?: AbortSignal) =>
    getJson<DocumentLink>(`/api/invoices/${id}/file`, signal),
  deleteDocument: async (id: string) => {
    await send(`/api/invoices/${id}`, { method: "DELETE" });
  },
  createUpload: (mediaType: MediaType, size: number) =>
    postJson<UploadTicket>("/api/invoices/uploads", {
      media_type: mediaType,
      size,
    }),
  createDocument: (uploadId: string, fileName: string) =>
    postJson<DocumentReview>("/api/invoices", {
      upload_id: uploadId,
      file_name: fileName,
    }),
  listAccounts: (signal?: AbortSignal) =>
    getJson<GLAccount[]>("/api/accounting/gl-accounts", signal),
};
