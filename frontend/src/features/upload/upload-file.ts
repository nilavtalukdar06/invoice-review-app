import type { MediaType, UploadTicket } from "@/types/api";

const MAX_BYTES = 4 * 1024 * 1024;
const MEDIA_TYPES: readonly string[] = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] satisfies MediaType[];

export const ACCEPT = MEDIA_TYPES.join(",");

function isMediaType(type: string): type is MediaType {
  return MEDIA_TYPES.includes(type);
}

/** Return why the API would refuse the file, or null if it can be uploaded. */
export function findProblem(file: File): string | null {
  if (!isMediaType(file.type))
    return "Only PDF, PNG and JPEG files can be uploaded.";
  if (file.size === 0) return "The file is empty.";
  if (file.size > MAX_BYTES) return "The file is larger than 4 MB.";
  return null;
}

export function getMediaType(file: File): MediaType {
  if (!isMediaType(file.type))
    throw new Error(`Unsupported file type: ${file.type}`);
  return file.type;
}

/** PUT the file to S3. Uses XMLHttpRequest because fetch does not report upload progress. */
export function putFile(
  file: File,
  ticket: UploadTicket,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const fail = () =>
      reject(new Error("The file could not be sent to storage."));
    request.open("PUT", ticket.url);
    for (const [name, value] of Object.entries(ticket.headers)) {
      request.setRequestHeader(name, value);
    }
    request.upload.onprogress = ({ loaded, total, lengthComputable }) => {
      if (lengthComputable) onProgress(Math.round((loaded / total) * 100));
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300 ? resolve() : fail();
    request.onerror = fail;
    request.onabort = fail;
    request.send(file);
  });
}
