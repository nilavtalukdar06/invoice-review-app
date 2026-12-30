import { FileTextIcon } from "lucide-react";

import { Page, PageHeading } from "@/components/layout/page";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { REVIEW_STATUS_LABELS } from "@/features/review/review-status";
import { UploadDialog } from "@/features/upload/upload-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import type { DocumentReview } from "@/types/api";
import { DocumentsList } from "./documents-list";
import { DocumentsTable } from "./documents-table";
import { useDocuments } from "./queries";
import { useDocumentFilters } from "./use-document-filters";

const REVIEW_TABS = [
  ...Object.entries(REVIEW_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
  { value: "all", label: "All" },
];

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

  return (
    <Page title="Documents">
      <PageHeading
        title="Documents"
        description="Invoices and receipts, newest first."
        actions={<UploadDialog />}
      />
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="max-w-full overflow-x-auto">
          <Tabs
            value={filters.review}
            onValueChange={(value) => filters.set("review", value)}
          >
            <TabsList aria-label="Filter by review status">
              {REVIEW_TABS.map(({ value, label }) => (
                <TabsTrigger key={value} value={value}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <div className="flex w-full flex-wrap gap-2 md:w-auto">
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
      </div>
      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {filters.isNarrowed ? "No matching documents" : "Nothing here"}
            </EmptyTitle>
            <EmptyDescription>
              {filters.isNarrowed
                ? "No document in this tab fits these filters."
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
        <Card className="gap-0 pt-0">
          <DocumentsTable documents={visible} />
          <CardFooter className="justify-between">{pager}</CardFooter>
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
      <SelectTrigger aria-label={label}>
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
