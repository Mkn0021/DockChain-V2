import { cn } from "cn";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

import type { LucideIcon } from "lucide-react";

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
        "relative h-stat-card rounded-2xl border border-border/40 bg-card shadow-sm ring-0 transition-all",
        href && "hover:border-border/80 hover:shadow-md",
        className
      )}
    >
      <CardContent className="flex h-full flex-row items-center gap-5 p-5">
        <div
          className={cn(
            "flex size-16 shrink-0 items-center justify-center rounded-full bg-info/10 text-info",
            iconClassName
          )}
        >
          <Icon className="size-7" strokeWidth={2.2} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>

          <p className="mt-1 text-3xl leading-none font-semibold tracking-tight tabular-nums">
            {value}
          </p>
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
