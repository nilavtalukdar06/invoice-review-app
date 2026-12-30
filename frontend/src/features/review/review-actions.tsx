import { CheckIcon, MailIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import type { DocumentReview } from "@/types/api";
import { CorrectionDialog } from "./correction-dialog";
import { DecisionDialog } from "./decision-dialog";
import { useReviewAction } from "./queries";
import { isOpen } from "./review-status";

type DialogName = "approve" | "reject" | "correct";

export function ReviewActions({ document }: { document: DocumentReview }) {
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const getDialogProps = (name: DialogName) => ({
    document,
    open: dialog === name,
    onOpenChange: (open: boolean) => setDialog(open ? name : null),
  });

  return (
    <>
      {isOpen(document) ? (
        <>
          <Button onClick={() => setDialog("approve")}>
            <CheckIcon data-icon="inline-start" />
            Approve
          </Button>
          <Button variant="destructive" onClick={() => setDialog("reject")}>
            <XIcon data-icon="inline-start" />
            Reject
          </Button>
          {document.normalized.document_type === "invoice" && (
            <Button variant="outline" onClick={() => setDialog("correct")}>
              <MailIcon data-icon="inline-start" />
              Request correction
            </Button>
          )}
        </>
      ) : (
        <ReopenButton document={document} />
      )}
      <DecisionDialog decision="approved" {...getDialogProps("approve")} />
      <DecisionDialog decision="rejected" {...getDialogProps("reject")} />
      <CorrectionDialog {...getDialogProps("correct")} />
    </>
  );
}

function ReopenButton({ document }: { document: DocumentReview }) {
  const { run, isPending, error } = useReviewAction({
    action: () => api.reopen(document.id),
    successMessage: "Document reopened",
  });

  return (
    <>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error.message}
        </span>
      )}
      <Button variant="outline" disabled={isPending} onClick={() => run()}>
        {isPending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <RotateCcwIcon data-icon="inline-start" />
        )}
        Reopen
      </Button>
    </>
  );
}
