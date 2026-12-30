import { useSearchParams } from "react-router";

import type { DocumentReview } from "@/types/api";
import { getStatus, getTitle, type DocumentStatus } from "./status";

const PAGE_SIZE = 10;
const DEFAULTS = {
  review: "pending",
  checks: "all",
  type: "all",
  q: "",
  page: "1",
  sort: "",
};
type FilterName = keyof typeof DEFAULTS;

const CHECKS_RANK: Record<DocumentStatus, number> = {
  errors: 0,
  warnings: 1,
  passed: 2,
};

const SORT_VALUES = {
  supplier: (document) => getTitle(document).toLowerCase(),
  type: ({ normalized }) => normalized.document_type,
  number: ({ normalized }) => normalized.invoice_number,
  date: ({ normalized }) => normalized.invoice_date,
  total: ({ normalized }) =>
    normalized.invoice_total === null ? null : Number(normalized.invoice_total),
  checks: (document) => CHECKS_RANK[getStatus(document).status],
  review: ({ status }) => status,
  account: ({ gl_account }) => gl_account?.code ?? null,
} satisfies Record<
  string,
  (document: DocumentReview) => string | number | null
>;

export type SortKey = keyof typeof SORT_VALUES;

function isSortKey(key: string): key is SortKey {
  return Object.hasOwn(SORT_VALUES, key);
}

function sortDocuments(
  documents: DocumentReview[],
  key: SortKey,
  isDescending: boolean,
): DocumentReview[] {
  const getValue = SORT_VALUES[key];
  return documents.toSorted((left, right) => {
    const a = getValue(left);
    const b = getValue(right);
    if (a === b) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return (a < b ? -1 : 1) * (isDescending ? -1 : 1);
  });
}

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

  const sort = get("sort");
  const isDescending = sort.startsWith("-");
  const sortName = isDescending ? sort.slice(1) : sort;
  const sortKey = isSortKey(sortName) ? sortName : null;

  function toggleSort(key: SortKey) {
    if (key !== sortKey) set("sort", key);
    else set("sort", isDescending ? "" : `-${key}`);
  }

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
  const sorted = sortKey
    ? sortDocuments(matches, sortKey, isDescending)
    : matches;

  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(
    Math.max(1, Math.trunc(Number(get("page"))) || 1),
    pageCount,
  );
  const start = (page - 1) * PAGE_SIZE;

  return {
    checks,
    type,
    search,
    set,
    sortKey,
    isDescending,
    toggleSort,
    isNarrowed: checks !== "all" || type !== "all" || term !== "",
    clear: () => setParams(review === DEFAULTS.review ? {} : { review }),
    page,
    pageCount,
    start,
    total: matches.length,
    visible: sorted.slice(start, start + PAGE_SIZE),
  };
}
