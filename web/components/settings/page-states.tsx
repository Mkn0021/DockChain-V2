"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface PageErrorProps {
  title?: string;
  message?: string;
}

export function PageError({
  title = "Something went wrong",
  message,
}: PageErrorProps) {
  return (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {message ??
          "Try reloading the page. If it keeps happening, contact support."}
      </AlertDescription>
    </Alert>
  );
}
