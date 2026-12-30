import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { GLAccountDialog } from "@/features/review/gl-account-dialog";
import { isOpen } from "@/features/review/review-status";
import type { DocumentReview } from "@/types/api";

export function GLAccountCard({ document }: { document: DocumentReview }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { gl_account: account, gl_suggestion: suggestion } = document;
  const isSuggested = account?.code === suggestion.account?.code;

  return (
    <Card>
      <CardHeader>
        <CardTitle>GL account</CardTitle>
        <CardDescription>
          {!account
            ? "Needed for approval"
            : isSuggested
              ? "Suggested automatically"
              : "Chosen by the reviewer"}
        </CardDescription>
        {isOpen(document) && (
          <CardAction>
            <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
              {account ? "Change" : "Choose"}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Item variant="outline">
          <ItemContent>
            <ItemTitle>
              {account ? `${account.code} ${account.name}` : "No suggestion"}
            </ItemTitle>
            {account && (
              <ItemDescription>{account.description}</ItemDescription>
            )}
          </ItemContent>
        </Item>
        <p className="text-muted-foreground">
          {!isSuggested &&
            `Original suggestion: ${
              suggestion.account
                ? `${suggestion.account.code} ${suggestion.account.name}`
                : "none"
            }. `}
          {suggestion.reason}
        </p>
      </CardContent>
      <GLAccountDialog
        document={document}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </Card>
  );
}
