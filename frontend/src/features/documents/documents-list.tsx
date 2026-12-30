import { Link } from "react-router";

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { formatDate, formatMoney } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { getTitle, TYPE_LABELS } from "./status";
import { StatusBadge } from "./status-badge";

/** The documents on a narrow screen, where the table does not fit. */
export function DocumentsList({ documents }: { documents: DocumentReview[] }) {
  return (
    <ItemGroup>
      {documents.map((document) => {
        const { normalized } = document;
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
            </ItemContent>
            <ItemActions className="flex-col items-end gap-1">
              <span className="font-medium tabular-nums">
                {normalized.invoice_total
                  ? formatMoney(normalized.invoice_total, normalized.currency)
                  : "No total"}
              </span>
              <StatusBadge document={document} />
            </ItemActions>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
