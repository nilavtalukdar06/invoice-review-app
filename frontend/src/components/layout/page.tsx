import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { currentUserQuery } from "@/features/auth/queries";
import { api } from "@/lib/api";

interface PageProps {
  title: string;
  description?: string;
  parent?: { label: string; to: string };
  badges?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function Page({
  title,
  description,
  parent,
  badges,
  actions,
  children,
}: PageProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <title>{`${title} · Invoice Review`}</title>
      <header className="flex min-h-[73px] shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {parent && (
            <Link
              to={parent.to}
              aria-label={`Back to ${parent.label}`}
              title={`Back to ${parent.label}`}
              className="flex size-8 shrink-0 items-center justify-center border text-muted-foreground outline-none hover:text-foreground focus-visible:border-ring"
            >
              <ArrowLeftIcon className="size-4" />
            </Link>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-lg leading-6 font-medium wrap-anywhere">
                {title}
              </h1>
              {badges}
            </div>
            {description && (
              <p className="text-sm text-muted-foreground wrap-anywhere">
                {description}
              </p>
            )}
          </div>
        </div>
        {actions}
      </header>
      <main className="@container min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 p-4 md:p-6">{children}</div>
      </main>
      <StatusBar title={title} />
    </div>
  );
}

const HEALTH_CHECK_MS = 60_000;

function StatusBar({ title }: { title: string }) {
  const email = useQuery(currentUserQuery).data?.email;
  const { isSuccess, isError } = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => api.checkHealth(signal),
    refetchInterval: HEALTH_CHECK_MS,
    retry: false,
    networkMode: "always",
    refetchOnReconnect: "always",
  });

  return (
    <footer className="flex h-9 shrink-0 items-center justify-between gap-4 border-t px-4 font-mono text-xs text-muted-foreground md:px-6">
      <span className="truncate">
        &gt;_{email}:{title}
      </span>
      {(isSuccess || isError) && (
        <span
          role="status"
          className="flex shrink-0 items-center gap-2 uppercase"
        >
          <span
            className={cn(
              "size-2",
              isError ? "bg-destructive" : "bg-[#3b8658]",
            )}
          />
          {isError ? "API offline" : "API online"}
        </span>
      )}
    </footer>
  );
}
