import { cn } from "cn";

import type { HTMLAttributes } from "react";

export function FramedCard({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "w-full rounded-[24px] border border-border bg-muted p-2 shadow-sm",
        className
      )}
      {...props}
    />
  );
}

export function FramedCardInner({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "h-full w-full overflow-hidden rounded-2xl border border-border bg-background",
        className
      )}
      {...props}
    />
  );
}
