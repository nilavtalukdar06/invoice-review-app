import { cn } from "cn";
import { ExternalLinkIcon } from "lucide-react";
import { useState } from "react";

import { QueryError } from "@/components/query-error";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { useDocumentLink } from "./queries";

export function DocumentPreview({ document }: { document: DocumentReview }) {
  const { data, error, refetch } = useDocumentLink(document.id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Original file</CardTitle>
        <CardDescription className="wrap-anywhere">
          {document.file_name}, uploaded {formatDateTime(document.created_at)}
        </CardDescription>
        {data && (
          <CardAction>
            <a
              href={data.url}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <ExternalLinkIcon data-icon="inline-start" />
              Open
            </a>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {data ? (
          <PreviewFrame key={document.id} document={document} url={data.url} />
        ) : error ? (
          <QueryError
            title="The file could not be loaded"
            error={error}
            onRetry={() => void refetch()}
          />
        ) : (
          <Skeleton className="h-[75vh] w-full" />
        )}
      </CardContent>
    </Card>
  );
}

/** Keeps the first link, because a renewed one would reload the file while it is being read. */
function PreviewFrame({
  document,
  url,
}: {
  document: DocumentReview;
  url: string;
}) {
  const [initialUrl] = useState(url);
  const label = `Preview of ${document.file_name}`;
  return document.media_type === "application/pdf" ? (
    <iframe src={initialUrl} title={label} className="h-[75vh] w-full" />
  ) : (
    <img src={initialUrl} alt={label} className="w-full" />
  );
}
