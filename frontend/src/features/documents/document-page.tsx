import { useNavigate, useParams } from "react-router";

import { Page, PageHeading } from "@/components/layout/page";
import { NotFound } from "@/components/not-found";
import { QueryError } from "@/components/query-error";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { HistoryCard } from "@/features/review/history-card";
import { ReviewActions } from "@/features/review/review-actions";
import { ReviewStatusBadge } from "@/features/review/review-status-badge";
import type { DocumentReview } from "@/types/api";
import { DetailsCard } from "./details-card";
import { DocumentActions } from "./document-actions";
import { DocumentPreview } from "./document-preview";
import { GLAccountCard } from "./gl-account-card";
import { IssueAlerts } from "./issue-alerts";
import { LineItemsCard } from "./line-items-card";
import { useDocuments } from "./queries";
import { getTitle, TYPE_LABELS } from "./status";
import { StatusBadge } from "./status-badge";

const PARENT = { label: "Documents", to: "/" };

export function DocumentPage() {
  const { id } = useParams();
  const { data, error, isFetching, refetch } = useDocuments();
  const document = data?.find((candidate) => candidate.id === id);

  if (document)
    return <DocumentDetails key={document.id} document={document} />;
  if (data && !isFetching) {
    return (
      <Page title="Not found" parent={PARENT}>
        <NotFound
          title="Document not found"
          description="It may have been deleted, or the link may be wrong."
        />
      </Page>
    );
  }
  return (
    <Page title="Document" parent={PARENT}>
      {error ? (
        <QueryError
          title="The document could not be loaded"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <div
          role="status"
          aria-label="Loading document"
          className="flex flex-col gap-4"
        >
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        </div>
      )}
    </Page>
  );
}

function DocumentDetails({ document }: { document: DocumentReview }) {
  const navigate = useNavigate();
  const { normalized } = document;
  const type = TYPE_LABELS[normalized.document_type];

  return (
    <Page
      title={normalized.invoice_number ?? document.file_name}
      parent={PARENT}
    >
      <PageHeading
        title={getTitle(document)}
        description={
          normalized.invoice_number
            ? `${type} ${normalized.invoice_number}`
            : document.file_name
        }
        badges={
          <>
            <Badge variant="outline">{type}</Badge>
            <StatusBadge document={document} />
            <ReviewStatusBadge status={document.status} />
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ReviewActions document={document} />
            <DocumentActions
              document={document}
              showView={false}
              onDeleted={() => void navigate("/", { replace: true })}
            />
          </div>
        }
      />
      <IssueAlerts issues={document.issues} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DocumentPreview document={document} />
        <div className="flex min-w-0 flex-col gap-4">
          <DetailsCard document={document} />
          <LineItemsCard document={document} />
          <GLAccountCard document={document} />
          <HistoryCard document={document} />
        </div>
      </div>
    </Page>
  );
}
