"use client";

import { cn } from "cn";

import { CopyButton } from "@/components/ui/copy-button";

interface CopyFieldProps {
  value: string;
  truncateMiddle?: boolean;
  className?: string;
}

export function CopyField({
  value,
  truncateMiddle,
  className,
}: CopyFieldProps) {
  const displayValue =
    truncateMiddle && value
      ? `${value.slice(0, 10)}...${value.slice(-8)}`
      : value;

  return (
    <div
      className={cn(
        "flex w-full items-center gap-2 rounded-md border border-border bg-muted/50 p-2 sm:w-fit",
        className
      )}
    >
      <code
        className={cn(
          "flex-1 truncate font-mono",
          truncateMiddle
            ? "px-4 py-3 text-base font-medium"
            : "p-1.5 px-3 text-xs text-foreground/80"
        )}
      >
        {displayValue}
      </code>
      <CopyButton
        value={value}
        className="mr-1"
        iconClassName={truncateMiddle ? "size-5" : "size-4"}
      />
    </div>
  );
}
