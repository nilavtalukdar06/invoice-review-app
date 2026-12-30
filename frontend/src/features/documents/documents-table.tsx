import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReviewStatusBadge } from "@/features/review/review-status-badge";
import { formatDate, formatMoney } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { DocumentActions } from "./document-actions";
import { getTitle, TYPE_LABELS } from "./status";
import { StatusBadge } from "./status-badge";
import type { SortKey } from "./use-document-filters";

const COLUMNS: {
  key: SortKey;
  label: string;
  className?: string;
  render: (document: DocumentReview) => ReactNode;
}[] = [
  {
    key: "supplier",
    label: "Supplier",
    className: "w-full max-w-0",
    render: (document) => (
      <Link to={`/documents/${document.id}`} className="group flex flex-col">
        <span className="truncate font-medium group-hover:underline">
          {getTitle(document)}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {document.file_name}
        </span>
      </Link>
    ),
  },
  {
    key: "number",
    label: "Number",
    className: "hidden font-mono text-xs @2xl:table-cell",
    render: ({ normalized }) => normalized.invoice_number,
  },
  {
    key: "type",
    label: "Type",
    className: "hidden @5xl:table-cell",
    render: ({ normalized }) => TYPE_LABELS[normalized.document_type],
  },
  {
    key: "date",
    label: "Date",
    className: "hidden @3xl:table-cell",
    render: ({ normalized: { invoice_date } }) =>
      invoice_date && formatDate(invoice_date),
  },
  {
    key: "total",
    label: "Total",
    className: "text-right tabular-nums",
    render: ({ normalized: { invoice_total, currency } }) =>
      invoice_total && formatMoney(invoice_total, currency),
  },
  {
    key: "account",
    label: "GL account",
    className: "hidden @6xl:table-cell",
    render: ({ gl_account }) =>
      gl_account && `${gl_account.code} ${gl_account.name}`,
  },
  {
    key: "checks",
    label: "Checks",
    render: (document) => <StatusBadge document={document} />,
  },
  {
    key: "review",
    label: "Review",
    className: "hidden @4xl:table-cell",
    render: ({ status }) => <ReviewStatusBadge status={status} />,
  },
];

interface DocumentsTableProps {
  documents: DocumentReview[];
  sortKey: SortKey | null;
  isDescending: boolean;
  onSort: (key: SortKey) => void;
}

export function DocumentsTable({
  documents,
  sortKey,
  isDescending,
  onSort,
}: DocumentsTableProps) {
  const direction = isDescending ? "descending" : "ascending";
  const SortIcon = isDescending ? ArrowDownIcon : ArrowUpIcon;

  return (
    <Table>
      <TableHeader className="bg-card-header">
        <TableRow className="hover:bg-transparent">
          {COLUMNS.map(({ key, label, className }) => (
            <TableHead
              key={key}
              aria-sort={key === sortKey ? direction : undefined}
              className={cn("px-3 first:pl-4", className, "font-sans text-sm")}
            >
              <button
                type="button"
                onClick={() => onSort(key)}
                className="inline-flex cursor-pointer items-center gap-1 font-normal text-muted-foreground outline-none hover:text-foreground focus-visible:underline"
              >
                {label}
                {key === sortKey && <SortIcon className="size-3.5" />}
              </button>
            </TableHead>
          ))}
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((document) => (
          <TableRow key={document.id} className="h-14">
            {COLUMNS.map(({ key, className, render }) => (
              <TableCell key={key} className={cn("px-3 first:pl-4", className)}>
                {render(document) ?? (
                  <span className="text-muted-foreground">None</span>
                )}
              </TableCell>
            ))}
            <TableCell>
              <DocumentActions document={document} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
