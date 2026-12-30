import type { DecimalString } from "@/types/api";

const LOCALE = "en-GB";
export const NOT_FOUND = "Not found";

export function formatMoney(
  amount: DecimalString | null,
  currency: string | null,
): string {
  if (amount === null) return NOT_FOUND;
  const digits = { minimumFractionDigits: 2, maximumFractionDigits: 4 };
  if (currency) {
    try {
      return new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
        ...digits,
      }).format(Number(amount));
    } catch {
      return `${amount} ${currency}`;
    }
  }
  return new Intl.NumberFormat(LOCALE, digits).format(Number(amount));
}

/** Format a YYYY-MM-DD date without moving it to another day in the local time zone. */
export function formatDate(date: string | null): string {
  if (date === null) return NOT_FOUND;
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(LOCALE, {
    dateStyle: "medium",
  });
}

export function formatDateTime(timestamp: string): string {
  return new Date(timestamp).toLocaleString(LOCALE, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
