import type { DocumentReview } from "@/types/api";

export interface ReviewDialogProps {
  document: DocumentReview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ReviewFormProps {
  document: DocumentReview;
  onClose: () => void;
}
