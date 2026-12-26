export { cn } from "cn";

export function formatDate(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value).toLocaleDateString();
  }
  return "—";
}

export const EASE_STANDARD = [0.4, 0, 0.2, 1] as const;
export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;
