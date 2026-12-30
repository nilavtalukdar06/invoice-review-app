import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import type { DocumentReview } from "@/types/api";
import { useDeleteDocument } from "./queries";

interface DeleteDocumentDialogProps {
  document: DocumentReview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function DeleteDocumentDialog({
  document,
  open,
  onOpenChange,
  onDeleted,
}: DeleteDocumentDialogProps) {
  const { mutateAsync, isPending } = useDeleteDocument();

  async function handleDelete() {
    try {
      await mutateAsync(document.id);
    } catch (error) {
      toast.error(`${document.file_name} was not deleted`, {
        description: error instanceof Error ? error.message : undefined,
      });
      return;
    }
    toast.success(`${document.file_name} deleted`);
    onOpenChange(false);
    onDeleted?.();
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !isPending && onOpenChange(next)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this document?</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            This permanently deletes {document.file_name}, everything read from
            it and its review history. You can’t undo this.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={() => void handleDelete()}
          >
            {isPending && <Spinner data-icon="inline-start" />}
            Delete document
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
