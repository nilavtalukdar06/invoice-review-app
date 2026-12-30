export interface Credentials {
  email: string;
  password: string;
}

export interface AccessToken {
  access_token: string;
  token_type: "bearer";
}

export interface User {
  id: string;
  email: string;
}

export type DocumentType = "invoice" | "receipt";
export type MediaType = "application/pdf" | "image/png" | "image/jpeg";
export type Severity = "error" | "warning";

export type IssueCode =
  | "vendor_name_required"
  | "vendor_vat_id_required"
  | "vendor_vat_id_invalid"
  | "customer_name_required"
  | "customer_vat_id_required"
  | "customer_vat_id_invalid"
  | "customer_vat_id_mismatch"
  | "invoice_number_required"
  | "invoice_date_required"
  | "date_order_invalid"
  | "purchase_order_missing"
  | "currency_required"
  | "total_tax_required"
  | "invoice_total_required"
  | "invoice_total_not_positive"
  | "invoice_total_mismatch"
  | "duplicate_invoice"
  | "totals_not_checked"
  | "low_confidence";

export type DecimalString = string;

export interface Address {
  full_text: string | null;
}

export interface LineItem {
  description: string | null;
  product_code: string | null;
  quantity: DecimalString | null;
  unit: string | null;
  unit_price: DecimalString | null;
  tax_rate: string | null;
  amount: DecimalString | null;
}

export interface NormalizedDocument {
  document_type: DocumentType;
  vendor_name: string | null;
  vendor_vat_id: string | null;
  vendor_address: Address | null;
  customer_name: string | null;
  customer_vat_id: string | null;
  customer_address: Address | null;
  invoice_number: string | null;
  invoice_date: string | null;
  due_date: string | null;
  purchase_order: string | null;
  currency: string | null;
  subtotal: DecimalString | null;
  total_tax: DecimalString | null;
  invoice_total: DecimalString | null;
  line_items: LineItem[];
  confidence: number | null;
}

export interface Issue {
  code: IssueCode;
  severity: Severity;
  field: string;
  message: string;
}

export interface GLAccount {
  code: string;
  name: string;
  description: string;
}

export interface GLSuggestion {
  account: GLAccount | null;
  reason: string;
}

export type Decision = "approved" | "rejected";

export type ReviewStatus = "pending" | "correction_requested" | Decision;

export interface CorrectionDraft {
  subject: string;
  body: string;
}

export interface CorrectionEmail extends CorrectionDraft {
  to: string;
}

export interface ReviewEvent {
  type: Decision | "reopened" | "gl_account_changed" | "correction_requested";
  created_at: string;
  reason: string | null;
  gl_account: GLAccount | null;
  email: CorrectionEmail | null;
}

export interface DocumentReview {
  id: string;
  file_name: string;
  media_type: MediaType;
  created_at: string;
  normalized: NormalizedDocument;
  issues: Issue[];
  gl_suggestion: GLSuggestion;
  status: ReviewStatus;
  gl_account: GLAccount | null;
  history: ReviewEvent[];
}

export interface UploadTicket {
  upload_id: string;
  url: string;
  headers: Record<string, string>;
  expires_at: string;
}

export interface DocumentLink {
  url: string;
  expires_at: string;
}
