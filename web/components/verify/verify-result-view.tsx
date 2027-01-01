"use client";

import { useRouter } from "next/navigation";

import { VERIFICATION_STATUS_CONTENT } from "@/components/verify/status-content";
import { setBundleResult } from "@/lib/verify/store";

import { VerifyResultCard } from "./verify-result-card";
import { VerifyFrame, VerifyResultHeader } from "./verify-shell";

import type {
  VerifyBundleResult,
  VerifyResult,
} from "@/lib/api/queries/verify";

export function VerifyResultView({
  result,
  checks,
  subtitle,
}: {
  result: VerifyResult | VerifyBundleResult;
  checks?: VerifyBundleResult["checks"];
  subtitle?: string;
}) {
  const router = useRouter();
  const content = VERIFICATION_STATUS_CONTENT[result.status];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <VerifyResultHeader
        icon={content.icon}
        tone={content.tone}
        title={content.title}
        subtitle={subtitle ?? content.explanation}
        onReset={() => {
          setBundleResult(null);
          router.push("/verify");
        }}
      />
      <VerifyFrame>
        <VerifyResultCard result={result} checks={checks} />
      </VerifyFrame>
    </div>
  );
}
