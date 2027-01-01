export { cn } from "cn";

export function formatDate(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value).toLocaleDateString();
  }
  return "—";
}

export function formatDateTime(value: unknown): string {
  if (!value) {
    return "—";
  }
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export function truncateMiddle(value: string, head = 8, tail = 6): string {
  return value.length <= head + tail + 1
    ? value
    : `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export const EASE_STANDARD = [0.4, 0, 0.2, 1] as const;
export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;
