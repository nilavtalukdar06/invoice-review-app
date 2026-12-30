import { cn } from "cn";
import { SearchIcon } from "lucide-react";
import { useEffect, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useDocuments } from "@/features/documents/queries";
import { getTitle } from "@/features/documents/status";
import { NAV_SECTIONS } from "./navigation";

const MAX_RESULTS = 8;

export function JumpTo() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey))
        return;
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label="Jump to a page or document"
        className="flex h-8 cursor-pointer items-center gap-2 border px-2 text-muted-foreground outline-none hover:text-foreground focus-visible:border-ring md:w-56"
      >
        <SearchIcon className="size-4" />
        <span className="hidden md:inline">Jump to…</span>
        <kbd className="ml-auto hidden bg-secondary px-1.5 font-sans text-xs leading-5 md:inline">
          ⌘K
        </kbd>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-[15vh] translate-y-0 gap-0 p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">
          Jump to a page or document
        </DialogTitle>
        <Results onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function Results({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const documents = useDocuments().data ?? [];
  const [term, setTerm] = useState("");
  const [active, setActive] = useState(0);
  const query = term.trim().toLowerCase();

  const pages = NAV_SECTIONS.flatMap(({ items }) => items).map(
    ({ label, to }) => ({ to, label, detail: "Page" }),
  );
  const files = documents.map((document) => ({
    to: `/documents/${document.id}`,
    label: getTitle(document),
    detail: document.normalized.invoice_number ?? document.file_name,
  }));
  const results = [...pages, ...files]
    .filter(({ label, detail }) =>
      `${label} ${detail}`.toLowerCase().includes(query),
    )
    .slice(0, MAX_RESULTS);

  function open(to: string) {
    onClose();
    void navigate(to);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (results.length === 0) return;
    if (event.key === "ArrowDown") setActive((active + 1) % results.length);
    else if (event.key === "ArrowUp")
      setActive((active - 1 + results.length) % results.length);
    else if (event.key === "Enter") open(results[active].to);
    else return;
    event.preventDefault();
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          role="combobox"
          aria-label="Search pages and documents"
          aria-expanded="true"
          aria-controls="jump-results"
          aria-activedescendant={
            results.length > 0 ? `jump-result-${active}` : undefined
          }
          placeholder="Search pages and documents"
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
      </div>
      <ul id="jump-results" role="listbox" className="p-2">
        {results.map(({ to, label, detail }, index) => (
          <li
            key={to}
            id={`jump-result-${index}`}
            role="option"
            aria-selected={index === active}
            onMouseMove={() => setActive(index)}
            onClick={() => open(to)}
            className={cn(
              "flex h-9 cursor-pointer items-center justify-between gap-4 px-2",
              index === active && "bg-accent",
            )}
          >
            <span className="truncate">{label}</span>
            <span className="max-w-1/2 shrink-0 truncate font-mono text-xs text-muted-foreground">
              {detail}
            </span>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p className="px-4 pb-4 text-muted-foreground">Nothing found</p>
      )}
    </>
  );
}
