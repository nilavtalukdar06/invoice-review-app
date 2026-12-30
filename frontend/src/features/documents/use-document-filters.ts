import { useSearchParams } from "react-router";

import type { DocumentReview } from "@/types/api";
import { getStatus } from "./status";

const PAGE_SIZE = 10;
const DEFAULTS = {
  review: "pending",
  checks: "all",
  type: "all",
  q: "",
  page: "1",
};
type FilterName = keyof typeof DEFAULTS;

/** Filters live in the URL, so that Back returns to the same view. */
export function useDocumentFilters(documents: DocumentReview[]) {
  const [params, setParams] = useSearchParams();
  const get = (name: FilterName) => params.get(name) ?? DEFAULTS[name];

  function set(name: FilterName, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (name !== "page") next.delete("page");
        if (value === DEFAULTS[name]) next.delete(name);
        else next.set(name, value);
        return next;
      },
      { replace: name === "q" },
    );
  }

  const review = get("review");
  const checks = get("checks");
  const type = get("type");
  const search = get("q");
  const term = search.trim().toLowerCase();

  const matches = documents.filter((document) => {
    const { normalized, file_name } = document;
    const text = [
      normalized.vendor_name,
      normalized.invoice_number,
      file_name,
    ].join("\n");
    return (
      (review === "all" || document.status === review) &&
      (checks === "all" || getStatus(document).status === checks) &&
      (type === "all" || normalized.document_type === type) &&
      text.toLowerCase().includes(term)
    );
  });

  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(
    Math.max(1, Math.trunc(Number(get("page"))) || 1),
    pageCount,
  );
  const start = (page - 1) * PAGE_SIZE;

  return {
    review,
    checks,
    type,
    search,
    set,
    isNarrowed: checks !== "all" || type !== "all" || term !== "",
    /** Clear everything except the selected tab. */
    clear: () => setParams(review === DEFAULTS.review ? {} : { review }),
    page,
    pageCount,
    start,
    total: matches.length,
    visible: matches.slice(start, start + PAGE_SIZE),
  };
}
