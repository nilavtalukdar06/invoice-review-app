import { Badge } from "@/components/ui/badge";
import type { ReviewStatus } from "@/types/api";
import { REVIEW_STATUS_LABELS } from "./review-status";

const VARIANTS = {
  pending: "outline",
  correction_requested: "secondary",
  approved: "default",
  rejected: "destructive",
} as const;

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <Badge variant={VARIANTS[status]}>{REVIEW_STATUS_LABELS[status]}</Badge>
  );
}
