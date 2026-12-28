"use client";

import { cn } from "cn";

export type BadgeTone = "default" | "success" | "warning" | "danger" | "info";

const TONE_STYLES: Record<BadgeTone, string> = {
  default: "bg-muted text-foreground",
  success: "bg-success text-primary-foreground",
  warning: "bg-warning text-primary-foreground",
  danger: "bg-destructive text-destructive-foreground",
  info: "bg-info text-primary-foreground",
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
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium capitalize shadow-bevel",
        TONE_STYLES[tone],
        className
      )}
    >
      {label}
    </span>
  );
}
