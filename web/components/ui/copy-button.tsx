"use client";

import { cn } from "cn";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/providers/toast-provider";

export function CopyButton({
  value,
  label = "Copy",
  className,
  iconClassName = "size-4",
}: {
  value: string;
  label?: string;
  className?: string;
  iconClassName?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  const Icon = copied ? Check : Copy;

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : label}
      title={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
        copied && "text-success hover:text-success",
        className
      )}
    >
      <Icon aria-hidden="true" className={iconClassName} />
    </button>
  );
}
