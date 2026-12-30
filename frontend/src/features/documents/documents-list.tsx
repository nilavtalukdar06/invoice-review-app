import { Link } from "react-router";

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { ReviewStatusBadge } from "@/features/review/review-status-badge";
import { formatDate, formatMoney } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { getTitle, TYPE_LABELS } from "./status";
import { StatusBadge } from "./status-badge";

/** The documents on a narrow screen, where the table does not fit. */
export function DocumentsList({ documents }: { documents: DocumentReview[] }) {
  return (
    <ItemGroup>
      {documents.map((document) => {
        const { normalized, gl_account } = document;
        const details = [
          normalized.invoice_number ?? TYPE_LABELS[normalized.document_type],
          normalized.invoice_date && formatDate(normalized.invoice_date),
        ];
        return (
          <Item
            key={document.id}
            variant="outline"
            render={<Link to={`/documents/${document.id}`} />}
          >
            <ItemContent>
              <ItemTitle>{getTitle(document)}</ItemTitle>
              <ItemDescription>
                {details.filter(Boolean).join(", ")}
              </ItemDescription>
              {gl_account && (
                <ItemDescription>
                  {gl_account.code} {gl_account.name}
                </ItemDescription>
              )}
            </ItemContent>
            <ItemActions>
              <span className="font-medium tabular-nums">
                {normalized.invoice_total
                  ? formatMoney(normalized.invoice_total, normalized.currency)
                  : "No total"}
              </span>
            </ItemActions>
            <ItemFooter>
              <ReviewStatusBadge status={document.status} />
              <StatusBadge document={document} />
            </ItemFooter>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
