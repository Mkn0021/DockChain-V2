"use client";

import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";
import { FramedCard, FramedCardInner } from "@/components/ui/framed-card";
import { Skeleton } from "@/components/ui/skeleton";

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
}: {
  title: string;
  subtitle?: string;
  onReset: () => void;
}) {
  return (
    <div className="flex w-full items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-medium tracking-tight text-foreground">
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
          buttonVariants({ variant: "default" }),
          "shrink-0 rounded-full"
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
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-10 w-28 rounded-full" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
        {SKELETON_ROWS.map((key) => (
          <div key={key} className="flex items-center gap-3 p-3">
            <Skeleton className="size-14 shrink-0 rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-5 w-40" />
            </div>
          </div>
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
