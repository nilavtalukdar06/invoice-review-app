import { cn } from "cn";
import { ArrowLeftToLineIcon, ArrowRightToLineIcon } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";
import { useDocuments } from "@/features/documents/queries";
import { NAV_SECTIONS } from "./navigation";

export function AppSidebar() {
  const { open, isMobile, openMobile, setOpenMobile, toggleSidebar } =
    useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent side="left" className="bg-background pt-12">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Navigation isExpanded onNavigate={() => setOpenMobile(false)} />
        </SheetContent>
      </Sheet>
    );
  }

  const label = open ? "Collapse menu" : "Expand menu";
  const ToggleIcon = open ? ArrowLeftToLineIcon : ArrowRightToLineIcon;
  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-r",
        open ? "w-[232px]" : "w-[61px]",
      )}
    >
      <Navigation isExpanded={open} />
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={toggleSidebar}
        className="m-3 flex size-9 shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
      >
        <ToggleIcon className="size-4" />
      </button>
    </aside>
  );
}

interface NavigationProps {
  isExpanded: boolean;
  onNavigate?: () => void;
}

function Navigation({ isExpanded, onNavigate }: NavigationProps) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const documents = useDocuments().data;
  const currentReview =
    pathname === "/" ? (params.get("review") ?? "pending") : null;

  function countDocuments(review: string | undefined) {
    if (!review || !documents) return null;
    if (review === "all") return documents.length;
    return documents.filter(({ status }) => status === review).length;
  }

  function getLink(to: string, review: string | undefined) {
    if (!review || currentReview === null) return to;
    const next = new URLSearchParams(params);
    next.delete("page");
    if (review === "pending") next.delete("review");
    else next.set("review", review);
    return { pathname: "/", search: next.toString() };
  }

  return (
    <nav
      aria-label="Main"
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-3"
    >
      {NAV_SECTIONS.map(({ title, items }) => (
        <section key={title}>
          {isExpanded && (
            <h2 className="flex h-9 items-center px-2 font-mono text-xs tracking-wide text-muted-foreground uppercase">
              {title}
            </h2>
          )}
          <ul>
            {items.map(({ label, Icon, to, review }) => {
              const isActive = review
                ? review === currentReview
                : pathname === to;
              return (
                <li key={to}>
                  <Link
                    to={getLink(to, review)}
                    title={isExpanded ? undefined : label}
                    aria-label={isExpanded ? undefined : label}
                    aria-current={isActive ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex h-9 items-center gap-2.5 px-2.5 outline-none focus-visible:ring-1 focus-visible:ring-ring",
                      isActive
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {isExpanded && (
                      <>
                        <span className="truncate">{label}</span>
                        <span className="ml-auto font-mono text-xs">
                          {countDocuments(review)}
                        </span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
