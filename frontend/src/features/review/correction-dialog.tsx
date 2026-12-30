import { cn } from "cn";
import { CopyIcon, MailIcon } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { QueryError } from "@/components/query-error";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import type { CorrectionDraft, CorrectionEmail } from "@/types/api";
import type { ReviewDialogProps, ReviewFormProps } from "./dialog-props";
import { useCorrectionDraft, useReviewAction } from "./queries";

export function CorrectionDialog({
  document,
  open,
  onOpenChange,
}: ReviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Request a correction</DialogTitle>
          <DialogDescription>
            Send this email to the supplier from your own mail app and attach{" "}
            {document.file_name}. Then mark it as sent.
          </DialogDescription>
        </DialogHeader>
        <CorrectionContent
          document={document}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function CorrectionContent({ document, onClose }: ReviewFormProps) {
  const { data, error, refetch } = useCorrectionDraft(document.id);
  if (data) {
    return (
      <CorrectionForm document={document} draft={data} onClose={onClose} />
    );
  }
  if (error) {
    return (
      <QueryError
        title="The email could not be drafted"
        error={error}
        onRetry={() => void refetch()}
      />
    );
  }
  return <Skeleton role="status" aria-label="Loading draft" className="h-96" />;
}

function CorrectionForm({
  document,
  draft,
  onClose,
}: ReviewFormProps & { draft: CorrectionDraft }) {
  const toId = useId();
  const subjectId = useId();
  const bodyId = useId();
  const [email, setEmail] = useState<CorrectionEmail>({ to: "", ...draft });
  const change = (part: Partial<CorrectionEmail>) =>
    setEmail((current) => ({ ...current, ...part }));

  const { run, isPending, error } = useReviewAction({
    action: () =>
      api.recordCorrectionEmail(document.id, { ...email, to: email.to.trim() }),
    successMessage: "Correction request saved",
    onClose,
  });

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(email.body);
      toast.success("Message copied");
    } catch {
      toast.error("The message could not be copied");
    }
  }

  return (
    <form
      className="grid min-w-0 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run();
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={toId}>To</FieldLabel>
          <Input
            id={toId}
            type="email"
            required
            maxLength={254}
            placeholder="The supplier’s email address"
            value={email.to}
            onChange={(event) => change({ to: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={subjectId}>Subject</FieldLabel>
          <Input
            id={subjectId}
            required
            maxLength={200}
            value={email.subject}
            onChange={(event) => change({ subject: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={bodyId}>Message</FieldLabel>
          <Textarea
            id={bodyId}
            required
            maxLength={10_000}
            value={email.body}
            onChange={(event) => change({ body: event.target.value })}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void copyMessage()}
          >
            <CopyIcon data-icon="inline-start" />
            Copy message
          </Button>
          <a
            href={getMailLink(email)}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <MailIcon data-icon="inline-start" />
            Open in mail app
          </a>
        </div>
        {error && <FieldError>{error.message}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          Mark as sent
        </Button>
      </DialogFooter>
    </form>
  );
}

function getMailLink({ to, subject, body }: CorrectionEmail): string {
  // Mail links need CRLF line breaks.
  const text = body.replace(/\r?\n/g, "\r\n");
  return `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}
