import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface PageProps {
  title: string;
  parent?: { label: string; to: string };
  children: ReactNode;
}

/** The top bar with breadcrumbs, and the page content below it. */
export function Page({ title, parent, children }: PageProps) {
  return (
    <>
      <title>{`${title} · Invoice Review`}</title>
      <header className="flex h-12 shrink-0 items-center gap-2 px-4">
        <SidebarTrigger />
        <Breadcrumb>
          <BreadcrumbList>
            {parent && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link to={parent.to} />}>
                    {parent.label}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage>{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>
      <Separator />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">{children}</div>
    </>
  );
}

interface PageHeadingProps {
  title: string;
  description: string;
  badges?: ReactNode;
  actions?: ReactNode;
}

export function PageHeading({
  title,
  description,
  badges,
  actions,
}: PageHeadingProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
            {title}
          </h1>
          {badges}
        </div>
        <p className="text-sm text-muted-foreground wrap-anywhere">
          {description}
        </p>
      </div>
      {actions}
    </div>
  );
}
