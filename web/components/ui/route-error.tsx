"use client";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: { reset: () => void }) {
  return (
    <div
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center"
    >
      <h2 className="text-lg font-medium">Something went wrong</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        This page could not be shown. Your data has not been changed by this
        error.
      </p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
