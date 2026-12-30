import { cn } from "cn";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  ClockIcon,
  FileUpIcon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { Link } from "react-router";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { getStatus } from "@/features/documents/status";
import { ACCEPT } from "./upload-file";
import {
  addFiles,
  clearFinished,
  isActive,
  removeUpload,
  retryUpload,
  useUploads,
  type Upload,
  type UploadState,
} from "./upload-queue";

export function UploadDialog() {
  const uploads = useUploads();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <UploadIcon data-icon="inline-start" />
        Upload documents
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Upload documents</DialogTitle>
          <DialogDescription>
            Each file must hold one invoice or receipt. Uploads continue if you
            close this window.
          </DialogDescription>
        </DialogHeader>
        <DropZone />
        {uploads.length > 0 && (
          <ItemGroup className="max-h-[40vh] gap-2 overflow-y-auto">
            {uploads.map((upload) => (
              <UploadItem key={upload.id} upload={upload} />
            ))}
          </ItemGroup>
        )}
        <DialogFooter showCloseButton>
          {uploads.some((upload) => !isActive(upload)) && (
            <Button variant="ghost" onClick={clearFinished}>
              Clear finished
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DropZone() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  }

  return (
    <Empty
      className="border"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileUpIcon />
        </EmptyMedia>
        <EmptyTitle>Drop files here</EmptyTitle>
        <EmptyDescription>PDF, PNG or JPEG, up to 4 MB each.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={ACCEPT}
          aria-label="Files to upload"
          onChange={(event) => {
            addFiles(event.target.files ?? []);
            event.target.value = "";
          }}
        />
        <Button variant="outline" onClick={() => inputRef.current?.click()}>
          Choose files
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function UploadItem({ upload }: { upload: Upload }) {
  const { id, file, state } = upload;
  return (
    <Item variant="outline" role="listitem">
      <ItemMedia variant="icon">
        <StateIcon state={state} />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="wrap-anywhere">{file.name}</ItemTitle>
        <ItemDescription
          className={state.status === "failed" ? "text-destructive" : undefined}
        >
          {describe(state)}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        {state.status === "done" && (
          <Link
            to={`/documents/${state.review.id}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            View
          </Link>
        )}
        {state.status === "failed" && state.canRetry && (
          <Button variant="outline" onClick={() => retryUpload(id)}>
            Try again
          </Button>
        )}
        {(state.status === "failed" || state.status === "queued") && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${file.name}`}
            onClick={() => removeUpload(id)}
          >
            <XIcon />
          </Button>
        )}
      </ItemActions>
      {state.status === "uploading" && (
        <ItemFooter>
          <Progress
            value={state.progress}
            aria-label={`Upload progress of ${file.name}`}
            className="w-full"
          />
        </ItemFooter>
      )}
    </Item>
  );
}

function StateIcon({ state }: { state: UploadState }) {
  switch (state.status) {
    case "queued":
      return <ClockIcon />;
    case "uploading":
      return <UploadIcon />;
    case "processing":
      return <Spinner />;
    case "done":
      return <CircleCheckIcon />;
    case "failed":
      return <CircleAlertIcon />;
  }
}

function describe(state: UploadState): string {
  switch (state.status) {
    case "queued":
      return "Waiting";
    case "uploading":
      return `Uploading, ${state.progress}%`;
    case "processing":
      return "Reading and checking the document";
    case "done":
      return `Ready: ${getStatus(state.review).label.toLowerCase()}`;
    case "failed":
      return state.message;
  }
}
