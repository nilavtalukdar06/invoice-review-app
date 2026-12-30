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
import { UploadDialog } from "@/features/upload/upload-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import type { DocumentReview } from "@/types/api";
import { DocumentsList } from "./documents-list";
import { DocumentsTable } from "./documents-table";
import { useDocuments } from "./queries";
import { useDocumentFilters } from "./use-document-filters";

const STATUS_TABS = [
  { value: "all", label: "All" },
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
        <Tabs
          value={filters.status}
          onValueChange={(value) => filters.set("status", value)}
        >
          <TabsList aria-label="Filter by check result">
            {STATUS_TABS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex w-full gap-2 md:w-auto">
          <SearchInput
            label="Search supplier or number"
            value={filters.search}
            onChange={(value) => filters.set("q", value)}
          />
          <Select
            items={TYPE_OPTIONS}
            value={filters.type}
            onValueChange={(value) => filters.set("type", value ?? "all")}
          >
            <SelectTrigger aria-label="Filter by document type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPE_OPTIONS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No matching documents</EmptyTitle>
            <EmptyDescription>No document fits these filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={filters.clear}>
              Clear filters
            </Button>
          </EmptyContent>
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
