import type { DocumentReview } from "@/types/api";

export interface ReviewDialogProps {
  document: DocumentReview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The form is a separate component, so that its fields start fresh each time it opens. */
export interface ReviewFormProps {
  document: DocumentReview;
  onClose: () => void;
}
