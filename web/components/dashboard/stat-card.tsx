import { cn } from "cn";
import { ArrowUp, Minus, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  href?: string;
  className?: string;
  iconClassName?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  href,
  className,
  iconClassName,
}: StatCardProps) {
  const content = (
    <Card
      className={cn(
        "relative h-28 rounded-2xl border border-border/40 bg-card shadow-sm ring-0 transition-all",
        href && "hover:border-border/80 hover:shadow-md",
        className
      )}
    >
      <CardContent className="flex h-full flex-row items-center gap-5 p-5">
        {/* Icon */}
        <div
          className={cn(
            "flex size-16 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-600",
            iconClassName
          )}
        >
          <Icon className="size-7" strokeWidth={2.2} />
        </div>

        {/* Title and value */}
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>

          <p className="mt-1 text-3xl leading-none font-semibold tracking-tight tabular-nums">
            {value}
          </p>
        </div>

        {/* Decorative indicator */}
        <div className="absolute right-5 bottom-5 flex items-center gap-1">
          <ArrowUp className="size-4 text-emerald-600" strokeWidth={2.5} />
          <Minus className="size-4 text-muted-foreground/50" />
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {content}
      </Link>
    );
  }

  return content;
}
