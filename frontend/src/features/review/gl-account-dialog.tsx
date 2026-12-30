import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { QueryError } from "@/components/query-error";
import { Button } from "@/components/ui/button";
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { accountsQuery } from "@/features/accounts/queries";
import { api } from "@/lib/api";
import type { ReviewDialogProps, ReviewFormProps } from "./dialog-props";
import { useReviewAction } from "./queries";

export function GLAccountDialog({
  document,
  open,
  onOpenChange,
}: ReviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <GLAccountForm
          document={document}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function GLAccountForm({ document, onClose }: ReviewFormProps) {
  const accountId = useId();
  const reasonId = useId();
  const accounts = useQuery(accountsQuery);
  const current = document.gl_account?.code ?? null;
  const [code, setCode] = useState(current);
  const [reason, setReason] = useState("");
  const selected = accounts.data?.find((account) => account.code === code);

  const { run, isPending, error } = useReviewAction({
    action: (accountCode: string) =>
      api.changeGLAccount(document.id, accountCode, reason),
    successMessage: "GL account changed",
    onClose,
  });

  return (
    <form
      className="grid min-w-0 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (code) run(code);
      }}
    >
      <DialogHeader>
        <DialogTitle>Change GL account</DialogTitle>
        <DialogDescription>
          The original suggestion stays visible on the document.
        </DialogDescription>
      </DialogHeader>
      {accounts.error ? (
        <QueryError
          title="GL accounts could not be loaded"
          error={accounts.error}
          onRetry={() => void accounts.refetch()}
        />
      ) : (
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={accountId}>GL account</FieldLabel>
            <Select
              items={accounts.data?.map((account) => ({
                value: account.code,
                label: `${account.code} ${account.name}`,
              }))}
              value={code}
              onValueChange={setCode}
            >
              <SelectTrigger id={accountId} className="w-full">
                <SelectValue placeholder="Choose an account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.data?.map((account) => (
                  <SelectItem key={account.code} value={account.code}>
                    {account.code} {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected && (
              <FieldDescription>{selected.description}</FieldDescription>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor={reasonId}>Reason (optional)</FieldLabel>
            <Textarea
              id={reasonId}
              value={reason}
              maxLength={1000}
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
          {error && <FieldError>{error.message}</FieldError>}
        </FieldGroup>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isPending || code === null || code === current}
        >
          {isPending && <Spinner data-icon="inline-start" />}
          Change account
        </Button>
      </DialogFooter>
    </form>
  );
}
