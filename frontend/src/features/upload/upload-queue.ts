import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import { documentsQuery } from "@/features/documents/queries";
import { getStatus } from "@/features/documents/status";
import { api, ApiError } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import type { DocumentReview } from "@/types/api";
import { findProblem, getMediaType, putFile } from "./upload-file";

const MAX_ACTIVE = 2;
const MAX_NAME_LENGTH = 255;

export type UploadState =
  | { status: "queued" }
  | { status: "uploading"; progress: number }
  | { status: "processing" }
  | { status: "done"; review: DocumentReview }
  | { status: "failed"; message: string; canRetry: boolean };

export interface Upload {
  id: string;
  file: File;
  /** Set once the file is in storage, so that a retry does not send it again. */
  uploadId: string | null;
  state: UploadState;
}

// Kept outside React, so uploads continue while the dialog is closed or the page changes.
let uploads: Upload[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function publish(next: Upload[]) {
  uploads = next;
  for (const listener of listeners) listener();
}

function update(id: string, change: Partial<Upload>) {
  publish(
    uploads.map((upload) =>
      upload.id === id ? { ...upload, ...change } : upload,
    ),
  );
}

export function useUploads(): Upload[] {
  return useSyncExternalStore(subscribe, () => uploads);
}

export function isActive({ state }: Upload): boolean {
  return state.status !== "done" && state.status !== "failed";
}

export function addFiles(files: Iterable<File>) {
  const added = Array.from(files, (file): Upload => {
    const problem = findProblem(file);
    return {
      id: crypto.randomUUID(),
      file,
      uploadId: null,
      state: problem
        ? { status: "failed", message: problem, canRetry: false }
        : { status: "queued" },
    };
  });
  publish([...uploads, ...added]);
  startNext();
}

export function retryUpload(id: string) {
  update(id, { state: { status: "queued" } });
  startNext();
}

export function removeUpload(id: string) {
  publish(uploads.filter((upload) => upload.id !== id));
}

export function clearFinished() {
  publish(uploads.filter(isActive));
}

function startNext() {
  const running = uploads.filter(
    ({ state }) =>
      state.status === "uploading" || state.status === "processing",
  ).length;
  const next = uploads.filter(({ state }) => state.status === "queued");
  for (const upload of next.slice(0, Math.max(0, MAX_ACTIVE - running)))
    void run(upload);
}

async function run({ id, file, uploadId }: Upload) {
  try {
    if (uploadId === null) {
      update(id, { state: { status: "uploading", progress: 0 } });
      const ticket = await api.createUpload(getMediaType(file), file.size);
      await putFile(file, ticket, (progress) =>
        update(id, { state: { status: "uploading", progress } }),
      );
      uploadId = ticket.upload_id;
    }
    update(id, { uploadId, state: { status: "processing" } });
    const review = await createReview(
      uploadId,
      file.name.slice(-MAX_NAME_LENGTH),
    );
    update(id, { state: { status: "done", review } });
    toast.success(`${file.name} is ready`, {
      description: getStatus(review).label,
    });
    void queryClient.invalidateQueries({ queryKey: documentsQuery.queryKey });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The upload failed.";
    const status = error instanceof ApiError ? error.status : null;
    update(id, {
      // The server no longer has the file after a 404, so a retry must send it again.
      ...(status === 404 && { uploadId: null }),
      state: { status: "failed", message, canRetry: status !== 422 },
    });
    toast.error(`${file.name} was not added`, { description: message });
  } finally {
    startNext();
  }
}

async function createReview(
  uploadId: string,
  fileName: string,
): Promise<DocumentReview> {
  try {
    return await api.createDocument(uploadId, fileName);
  } catch (error) {
    // An earlier attempt finished on the server, but its response was lost.
    if (error instanceof ApiError && error.status === 409) {
      const documents = await queryClient.fetchQuery({
        ...documentsQuery,
        staleTime: 0,
      });
      const review = documents.find((document) => document.id === uploadId);
      if (review) return review;
    }
    throw error;
  }
}
