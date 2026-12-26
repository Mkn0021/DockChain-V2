"use client";

import { cn } from "cn";
import Link from "next/link";
import { useEffect, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { getBundleResult } from "@/lib/verify/store";

import { VerifyResultView } from "./verify-result-view";

import type { VerifyBundleResult } from "@/lib/api/queries/verify";

export function VerifyBundleResultView() {
  const [result, setResult] = useState<VerifyBundleResult | null | undefined>();

  useEffect(() => {
    setResult(getBundleResult() ?? null);
  }, []);

  if (result === undefined) {
    return null;
  }

  if (result === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <p className="text-sm text-muted-foreground">
          This offline result is no longer available. Upload the proof bundle
          again to re-check it.
        </p>
        <Link href="/verify" className={cn(buttonVariants())}>
          Upload a bundle
        </Link>
      </div>
    );
  }

  return (
    <VerifyResultView
      result={result}
      checks={result.checks}
      subtitle="Offline bundle verification result."
    />
  );
}
