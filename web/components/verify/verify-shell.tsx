"use client";

import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";
import { FramedCard, FramedCardInner } from "@/components/ui/framed-card";
import {
  SkeletonButton,
  SkeletonDetailItem,
  SkeletonText,
} from "@/components/ui/skeleton";

import type { BadgeTone } from "@/components/ui/status-badge";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const SKELETON_ROWS = [
  "row-1",
  "row-2",
  "row-3",
  "row-4",
  "row-5",
  "row-6",
  "row-7",
  "row-8",
];

const TONE_CLASS: Record<BadgeTone, string> = {
  default: "bg-muted text-muted-foreground",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
};

export function VerifyFrame({ children }: { children: ReactNode }) {
  return (
    <FramedCard>
      <FramedCardInner>{children}</FramedCardInner>
    </FramedCard>
  );
}

export function VerifyResultHeader({
  title,
  subtitle,
  onReset,
  icon: Icon,
  tone = "default",
}: {
  icon?: LucideIcon;
  tone?: BadgeTone;
  title: string;
  subtitle?: string;
  onReset: () => void;
}) {
  return (
    <div className="grid w-full grid-cols-[auto_1fr] items-start gap-4 sm:flex">
      {Icon ? (
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-full",
            TONE_CLASS[tone]
          )}
        >
          <Icon aria-hidden="true" className="size-6" />
        </span>
      ) : null}
      <div className="flex flex-1 flex-col gap-1">
        <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onReset}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "col-span-full shrink-0 rounded-full"
        )}
      >
        Verify again
      </button>
    </div>
  );
}

export function CenteredMessage({ message }: { message: string }) {
  return (
    <div className="p-8 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

export function VerifySkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-8"
      role="status"
      aria-label="Verifying document"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <SkeletonText className="h-9 w-64" />
          <SkeletonText className="h-4 w-80" />
        </div>
        <div className="flex items-center justify-between gap-4">
          <SkeletonButton size="lg" className="w-28" />
          <SkeletonButton size="lg" className="w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
        {SKELETON_ROWS.map((key) => (
          <SkeletonDetailItem key={key} />
        ))}
      </div>
    </div>
  );
}

export function VerifyErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "rounded-full px-5"
          )}
        >
          Try again
        </button>
      )}
    </div>
  );
}
