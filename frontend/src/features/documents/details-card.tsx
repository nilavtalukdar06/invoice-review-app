import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, NOT_FOUND } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { getFieldsWithErrors } from "./status";

export function DetailsCard({ document }: { document: DocumentReview }) {
  const { normalized } = document;
  const vendorAddress = normalized.vendor_address?.full_text;

  const fields =
    normalized.document_type === "invoice"
      ? [
          {
            key: "vendor_name",
            label: "Supplier",
            value: normalized.vendor_name,
          },
          {
            key: "vendor_vat_id",
            label: "Supplier VAT ID",
            value: normalized.vendor_vat_id,
          },
          {
            key: "customer_name",
            label: "Customer",
            value: normalized.customer_name,
          },
          {
            key: "customer_vat_id",
            label: "Customer VAT ID",
            value: normalized.customer_vat_id,
          },
          {
            key: "invoice_number",
            label: "Invoice number",
            value: normalized.invoice_number,
          },
          {
            key: "purchase_order",
            label: "Purchase order",
            value: normalized.purchase_order,
          },
          {
            key: "invoice_date",
            label: "Invoice date",
            value: formatDate(normalized.invoice_date),
          },
          {
            key: "due_date",
            label: "Due date",
            value: formatDate(normalized.due_date),
          },
        ]
      : [
          {
            key: "vendor_name",
            label: "Merchant",
            value: normalized.vendor_name,
          },
          {
            key: "invoice_date",
            label: "Transaction date",
            value: formatDate(normalized.invoice_date),
          },
        ];
  if (vendorAddress)
    fields.push({
      key: "vendor_address",
      label: "Address",
      value: vendorAddress,
    });

  const fieldsWithErrors = getFieldsWithErrors(document.issues);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="-my-(--card-spacing) divide-y">
          {fields.map(({ key, label, value }) => (
            <div key={key} className="flex justify-between gap-6 py-3">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd
                className={
                  fieldsWithErrors.has(key)
                    ? "text-right wrap-anywhere text-destructive"
                    : "text-right wrap-anywhere"
                }
              >
                {value || NOT_FOUND}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
