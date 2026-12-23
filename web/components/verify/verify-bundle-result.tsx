"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getBundleResult } from "@/lib/verify/store";

import { VerifyResultView } from "./verify-result-view";

import type { VerifyBundleResult } from "@/lib/api/queries/verify";

export function VerifyBundleResultView() {
  const router = useRouter();
  const [result, setResult] = useState<VerifyBundleResult | null | undefined>();

  useEffect(() => {
    const stored = getBundleResult();
    if (stored) {
      setResult(stored);
    } else {
      router.replace("/verify");
      setResult(null);
    }
  }, [router]);

  if (!result) {
    return null;
  }

  return (
    <VerifyResultView
      result={result}
      checks={result.checks}
      subtitle="Offline bundle verification result."
    />
  );
}
