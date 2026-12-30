import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatMoney } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { DocumentActions } from "./document-actions";
import { getTitle, TYPE_LABELS } from "./status";
import { StatusBadge } from "./status-badge";

export function DocumentsTable({ documents }: { documents: DocumentReview[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Supplier</TableHead>
          <TableHead>Number</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Date</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Suggested GL account</TableHead>
          <TableHead>Checks</TableHead>
          <TableHead className="pr-4">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((document) => {
          const { normalized, gl_suggestion } = document;
          return (
            <TableRow key={document.id}>
              <TableCell className="max-w-64 pl-4">
                <Link
                  to={`/documents/${document.id}`}
                  className="flex flex-col"
                >
                  <span className="truncate font-medium">
                    {getTitle(document)}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {document.file_name}
                  </span>
                </Link>
              </TableCell>
              <TableCell>{normalized.invoice_number ?? <Missing />}</TableCell>
              <TableCell>
                <Badge variant="outline">
                  {TYPE_LABELS[normalized.document_type]}
                </Badge>
              </TableCell>
              <TableCell>
                {normalized.invoice_date ? (
                  formatDate(normalized.invoice_date)
                ) : (
                  <Missing />
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {normalized.invoice_total ? (
                  formatMoney(normalized.invoice_total, normalized.currency)
                ) : (
                  <Missing />
                )}
              </TableCell>
              <TableCell className="max-w-56 truncate">
                {gl_suggestion.account ? (
                  `${gl_suggestion.account.code} ${gl_suggestion.account.name}`
                ) : (
                  <Missing />
                )}
              </TableCell>
              <TableCell>
                <StatusBadge document={document} />
              </TableCell>
              <TableCell className="pr-4 text-right">
                <DocumentActions document={document} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function Missing() {
  return <span className="text-muted-foreground">None</span>;
}
