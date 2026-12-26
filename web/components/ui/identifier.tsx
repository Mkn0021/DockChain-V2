import { cn } from "cn";

import { CopyButton } from "@/components/ui/copy-button";
import { truncateMiddle } from "@/lib/utils";

export function Identifier({
  value,
  label = "identifier",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="font-mono" title={value}>
        {truncateMiddle(value)}
      </span>
      <CopyButton
        value={value}
        label={`Copy ${label}`}
        className="size-7"
        iconClassName="size-3.5"
      />
    </span>
  );
}
