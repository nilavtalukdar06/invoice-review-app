import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import type { DocumentReview } from "@/types/api";
import { getFieldsWithErrors } from "./status";

export function LineItemsCard({ document }: { document: DocumentReview }) {
  const { normalized, issues } = document;
  const { line_items, currency } = normalized;
  const totals = [
    { field: "subtotal", label: "Subtotal", amount: normalized.subtotal },
    { field: "total_tax", label: "VAT", amount: normalized.total_tax },
    {
      field: "invoice_total",
      label: "Total",
      amount: normalized.invoice_total,
    },
  ];
  const fieldsWithErrors = getFieldsWithErrors(issues);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Line items</CardTitle>
      </CardHeader>
      <CardContent>
        <Table className="max-sm:text-xs max-sm:[&_td]:px-1 max-sm:[&_th]:px-1">
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Unit price</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {line_items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  No line items found
                </TableCell>
              </TableRow>
            )}
            {line_items.map((item, index) => (
              <TableRow key={index}>
                <TableCell className="whitespace-normal">
                  {item.description ?? item.product_code ?? "–"}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {[item.quantity, item.unit].filter(Boolean).join(" ") || "–"}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.unit_price
                    ? formatMoney(item.unit_price, currency)
                    : "–"}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.amount ? formatMoney(item.amount, currency) : "–"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            {totals.map(({ field, label, amount }) => (
              <TableRow
                key={field}
                className={
                  fieldsWithErrors.has(field) ? "text-destructive" : undefined
                }
              >
                <TableCell colSpan={3}>{label}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney(amount, currency)}
                </TableCell>
              </TableRow>
            ))}
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  );
}
