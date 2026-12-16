"use client";

import { cn } from "cn";

export type BadgeTone = "default" | "success" | "warning" | "danger" | "info";

const TONE_STYLES: Record<BadgeTone, string> = {
  default: "bg-neutral-200 text-foreground dark:bg-neutral-700",
  success: "bg-green-600 dark:bg-green-400",
  warning: "bg-amber-600 dark:bg-amber-400",
  danger: "bg-red-600 dark:bg-red-400",
  info: "bg-blue-600 dark:bg-blue-400",
};

interface StatusBadgeProps {
  label: string;
  tone: BadgeTone;
  className?: string;
}

export function StatusBadge({ label, tone, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-4 py-2 text-xs font-medium text-background capitalize shadow-bevel",
        TONE_STYLES[tone],
        className
      )}
    >
      {label}
    </span>
  );
}
