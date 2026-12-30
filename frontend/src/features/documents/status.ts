import type { DocumentReview, Issue, IssueCode } from "@/types/api";

export type DocumentStatus = "errors" | "warnings" | "passed";

export function getStatus({ issues }: DocumentReview): {
  status: DocumentStatus;
  label: string;
} {
  const errors = issues.filter((issue) => issue.severity === "error").length;
  if (errors > 0) return { status: "errors", label: count(errors, "error") };
  if (issues.length > 0)
    return { status: "warnings", label: count(issues.length, "warning") };
  return { status: "passed", label: "Passed" };
}

function count(number: number, noun: string): string {
  return `${number} ${noun}${number === 1 ? "" : "s"}`;
}

export function getFieldsWithErrors(issues: Issue[]): Set<string> {
  return new Set(
    issues
      .filter(({ severity }) => severity === "error")
      .map(({ field }) => field),
  );
}

export function getTitle({ normalized, file_name }: DocumentReview): string {
  return normalized.vendor_name || file_name;
}

export const TYPE_LABELS = { invoice: "Invoice", receipt: "Receipt" } as const;

export const ISSUE_TITLES: Record<IssueCode, string> = {
  vendor_name_required: "Supplier name missing",
  vendor_vat_id_required: "Supplier VAT ID missing",
  vendor_vat_id_invalid: "Supplier VAT ID not valid",
  customer_name_required: "Customer name missing",
  customer_vat_id_required: "Customer VAT ID missing",
  customer_vat_id_invalid: "Customer VAT ID not valid",
  customer_vat_id_mismatch: "Wrong customer VAT ID",
  invoice_number_required: "Invoice number missing",
  invoice_date_required: "Date missing",
  date_order_invalid: "Due date too early",
  purchase_order_missing: "Purchase order missing",
  currency_required: "Currency missing",
  total_tax_required: "VAT total missing",
  invoice_total_required: "Total missing",
  invoice_total_not_positive: "Total not valid",
  invoice_total_mismatch: "Total does not match",
  duplicate_invoice: "Duplicate invoice",
  totals_not_checked: "Total not checked",
  low_confidence: "Low confidence",
};
