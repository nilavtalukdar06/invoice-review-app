import type { DocumentReview, ReviewStatus } from "@/types/api";

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: "To review",
  correction_requested: "Awaiting correction",
  approved: "Approved",
  rejected: "Rejected",
};

export function isOpen({ status }: DocumentReview): boolean {
  return status === "pending" || status === "correction_requested";
}
