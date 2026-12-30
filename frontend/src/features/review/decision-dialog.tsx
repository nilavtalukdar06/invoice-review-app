import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { IssueAlerts } from "@/features/documents/issue-alerts";
import { api } from "@/lib/api";
import type { Decision } from "@/types/api";
import type { ReviewDialogProps, ReviewFormProps } from "./dialog-props";
import { useReviewAction } from "./queries";

const TEXT = {
  approved: {
    title: "Approve this document?",
    submit: "Approve",
    success: "Document approved",
    variant: "default",
  },
  rejected: {
    title: "Reject this document?",
    submit: "Reject",
    success: "Document rejected",
    variant: "destructive",
  },
} as const;

export function DecisionDialog({
  document,
  decision,
  open,
  onOpenChange,
}: ReviewDialogProps & { decision: Decision }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DecisionForm
          document={document}
          decision={decision}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function DecisionForm({
  document,
  decision,
  onClose,
}: ReviewFormProps & { decision: Decision }) {
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const text = TEXT[decision];
  const errors = document.issues.filter(({ severity }) => severity === "error");
  const isApproval = decision === "approved";
  const needsReason = !isApproval || errors.length > 0;
  const account = document.gl_account;

  const { run, isPending, error } = useReviewAction({
    action: () => api.decide(document.id, decision, reason),
    successMessage: text.success,
    onClose,
  });

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run();
      }}
    >
      <DialogHeader>
        <DialogTitle>{text.title}</DialogTitle>
        <DialogDescription>
          {isApproval && account
            ? `It will be booked to ${account.code} ${account.name}. `
            : ""}
          You can reopen it later.
        </DialogDescription>
      </DialogHeader>
      {isApproval && <IssueAlerts issues={errors} />}
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor={reasonId}>
          {needsReason || error ? "Reason" : "Reason (optional)"}
        </FieldLabel>
        <Textarea
          id={reasonId}
          value={reason}
          required={needsReason}
          maxLength={1000}
          aria-invalid={error ? true : undefined}
          onChange={(event) => setReason(event.target.value)}
        />
        {error && <FieldError>{error.message}</FieldError>}
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant={text.variant} disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          {text.submit}
        </Button>
      </DialogFooter>
    </form>
  );
}
