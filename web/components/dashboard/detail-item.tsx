import { cn } from "cn";

import type { LucideIcon } from "lucide-react";
import type { ReactNode, HTMLAttributes } from "react";

interface DetailItemProps extends HTMLAttributes<HTMLDivElement> {
  icon: LucideIcon | React.FC<{ className?: string }>;
  label: ReactNode;
  value: ReactNode;
  className?: string;
  wrap?: boolean;
}

export function DetailItem({
  icon: Icon,
  label,
  value,
  className,
  wrap = false,
  ...props
}: DetailItemProps) {
  return (
    <div
      className={cn(
        "group flex min-w-0 items-center gap-3 rounded-xl p-3 transition-colors",
        props.onClick && "cursor-pointer select-none hover:bg-muted/70",
        className
      )}
      {...props}
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary shadow-bevel ring-2 ring-border/40 sm:size-14">
        <Icon className="size-6 sm:size-8" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <dt className="text-sm leading-tight text-muted-foreground transition-colors group-hover:text-foreground">
          {label}
        </dt>
        <dd
          className={cn("text-lg", wrap ? "wrap-anywhere" : "truncate")}
          title={typeof value === "string" ? value : undefined}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

export function MaskedDivider({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "mx-auto my-auto hidden h-[calc(100%-3rem)] w-px border-l-2 border-dashed border-border/90 mask-[linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)] md:block",
        className
      )}
    />
  );
}
