"use client";

import { cn } from "cn";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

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
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayValue =
    truncateMiddle && value
      ? `${value.slice(0, 10)}...${value.slice(-8)}`
      : value;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-md border p-2 transition-colors",
        copied
          ? "border-green-500/50 bg-green-500/10"
          : "border-border bg-muted/50",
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
      <button
        type="button"
        onClick={handleCopy}
        className={cn(
          "mr-2 p-1 text-muted-foreground transition-colors hover:text-foreground",
          copied && "text-green-600 hover:text-green-700"
        )}
        title="Copy"
      >
        {copied ? (
          <Check className={truncateMiddle ? "size-5" : "size-4"} />
        ) : (
          <Copy className={truncateMiddle ? "size-5" : "size-4"} />
        )}
      </button>
    </div>
  );
}
