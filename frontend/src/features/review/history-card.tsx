import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { formatDateTime } from "@/lib/format";
import type { DocumentReview, ReviewEvent } from "@/types/api";

export function HistoryCard({ document }: { document: DocumentReview }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent>
        <ItemGroup className="gap-2">
          {document.history.toReversed().map((event) => (
            <HistoryItem key={event.created_at} event={event} />
          ))}
          <Item role="listitem" variant="outline">
            <ItemContent>
              <ItemTitle>Uploaded and checked</ItemTitle>
              <ItemDescription>
                {formatDateTime(document.created_at)}
              </ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </CardContent>
    </Card>
  );
}

function HistoryItem({ event }: { event: ReviewEvent }) {
  const { reason, email } = event;
  return (
    <Item role="listitem" variant="outline">
      <ItemContent className="min-w-0">
        <ItemTitle className="line-clamp-none wrap-anywhere">
          {describe(event)}
        </ItemTitle>
        <ItemDescription>{formatDateTime(event.created_at)}</ItemDescription>
        {reason && (
          <p className="wrap-anywhere whitespace-pre-wrap">{reason}</p>
        )}
        {email && (
          <details>
            <summary>Show email</summary>
            <p className="wrap-anywhere whitespace-pre-wrap text-muted-foreground">
              {`${email.subject}\n\n${email.body}`}
            </p>
          </details>
        )}
      </ItemContent>
    </Item>
  );
}

function describe({ type, gl_account, email }: ReviewEvent): string {
  const account = gl_account && `${gl_account.code} ${gl_account.name}`;
  switch (type) {
    case "approved":
      return `Approved for ${account}`;
    case "rejected":
      return "Rejected";
    case "reopened":
      return "Reopened";
    case "gl_account_changed":
      return `GL account changed to ${account}`;
    case "correction_requested":
      return `Correction requested from ${email?.to}`;
  }
}
