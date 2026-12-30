import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";

import { Page, PageHeading } from "@/components/layout/page";
import { NotFound } from "@/components/not-found";
import { QueryError } from "@/components/query-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DocumentReview } from "@/types/api";
import { DeleteDocumentDialog } from "./delete-document-dialog";
import { DetailsCard } from "./details-card";
import { DocumentPreview } from "./document-preview";
import { GLSuggestionCard } from "./gl-suggestion-card";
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
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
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
          </>
        }
        actions={
          <Button variant="destructive" onClick={() => setIsDeleteOpen(true)}>
            <Trash2Icon data-icon="inline-start" />
            Delete
          </Button>
        }
      />
      <IssueAlerts issues={document.issues} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DocumentPreview document={document} />
        <div className="flex min-w-0 flex-col gap-4">
          <DetailsCard document={document} />
          <LineItemsCard document={document} />
          <GLSuggestionCard suggestion={document.gl_suggestion} />
        </div>
      </div>
      <DeleteDocumentDialog
        document={document}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onDeleted={() => void navigate("/", { replace: true })}
      />
    </Page>
  );
}
