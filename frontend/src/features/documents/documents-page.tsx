import { FileTextIcon } from "lucide-react";
import { useSearchParams } from "react-router";

import { Page } from "@/components/layout/page";
import { QueryError } from "@/components/query-error";
import { SearchInput } from "@/components/search-input";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardFooter } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { REVIEW_STATUS_LABELS } from "@/features/review/review-status";
import { UploadDialog } from "@/features/upload/upload-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import type { DocumentReview } from "@/types/api";
import { DocumentsList } from "./documents-list";
import { DocumentsTable } from "./documents-table";
import { useDocuments } from "./queries";
import { useDocumentFilters } from "./use-document-filters";

const CHECK_OPTIONS = [
  { value: "all", label: "All checks" },
  { value: "errors", label: "Errors" },
  { value: "warnings", label: "Warnings" },
  { value: "passed", label: "Passed" },
];

const TYPE_OPTIONS = [
  { value: "all", label: "All types" },
  { value: "invoice", label: "Invoices" },
  { value: "receipt", label: "Receipts" },
];

export function DocumentsPage() {
  const { data, error, refetch } = useDocuments();
  const [params] = useSearchParams();
  const labels: Record<string, string> = REVIEW_STATUS_LABELS;
  const title = labels[params.get("review") ?? "pending"] ?? "All documents";

  return (
    <Page title={title} actions={<UploadDialog />}>
      {data ? (
        data.length > 0 ? (
          <DocumentBrowser documents={data} />
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileTextIcon />
              </EmptyMedia>
              <EmptyTitle>No documents yet</EmptyTitle>
              <EmptyDescription>
                Upload an invoice or receipt to read its details, check it for
                errors and get a suggested GL account.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )
      ) : error ? (
        <QueryError
          title="Documents could not be loaded"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <TableSkeleton label="Loading documents" />
      )}
    </Page>
  );
}

function DocumentBrowser({ documents }: { documents: DocumentReview[] }) {
  const filters = useDocumentFilters(documents);
  const isMobile = useIsMobile();
  const { visible, start, total, page, pageCount } = filters;

  const pager = (
    <>
      <span className="text-sm text-muted-foreground">
        {start + 1}–{start + visible.length} of {total}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={page === 1}
          onClick={() => filters.set("page", String(page - 1))}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={page === pageCount}
          onClick={() => filters.set("page", String(page + 1))}
        >
          Next
        </Button>
      </div>
    </>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <SearchInput
          label="Search supplier or number"
          value={filters.search}
          onChange={(value) => filters.set("q", value)}
        />
        <FilterSelect
          label="Filter by check result"
          options={CHECK_OPTIONS}
          value={filters.checks}
          onChange={(value) => filters.set("checks", value)}
        />
        <FilterSelect
          label="Filter by document type"
          options={TYPE_OPTIONS}
          value={filters.type}
          onChange={(value) => filters.set("type", value)}
        />
      </div>
      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {filters.isNarrowed ? "No matching documents" : "Nothing here"}
            </EmptyTitle>
            <EmptyDescription>
              {filters.isNarrowed
                ? "No document in this view fits these filters."
                : "No document has this review status."}
            </EmptyDescription>
          </EmptyHeader>
          {filters.isNarrowed && (
            <EmptyContent>
              <Button variant="outline" onClick={filters.clear}>
                Clear filters
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : isMobile ? (
        <>
          <DocumentsList documents={visible} />
          <div className="flex items-center justify-between">{pager}</div>
        </>
      ) : (
        <Card>
          <DocumentsTable
            documents={visible}
            sortKey={filters.sortKey}
            isDescending={filters.isDescending}
            onSort={filters.toggleSort}
          />
          <CardFooter className="-mt-px justify-between">{pager}</CardFooter>
        </Card>
      )}
    </>
  );
}

interface FilterSelectProps {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

function FilterSelect({ label, options, value, onChange }: FilterSelectProps) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => onChange(next ?? "all")}
    >
      <SelectTrigger aria-label={label} className="flex-1 md:flex-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
