"use client";

import { useParams, useSearchParams } from "next/navigation";

import { FormAlert } from "@/components/auth/form-alert";
import { ApiError } from "@/lib/api/client";
import { useVerifyLeaf } from "@/lib/api/queries/verify";
import { parseVerifyLink } from "@/lib/verify/link";

import { VerifyResultView } from "./verify-result-view";
import {
  CenteredMessage,
  VerifyErrorPanel,
  VerifyFrame,
  VerifySkeleton,
} from "./verify-shell";

const sameHex = (a: string | undefined, b: string): boolean =>
  a !== undefined && a.toLowerCase() === b.toLowerCase();

export function VerifyLeafResult() {
  const params = useParams<{ leaf: string }>();
  const searchParams = useSearchParams();
  const leaf = params.leaf?.toLowerCase() ?? null;
  const linkParams = parseVerifyLink(searchParams, "");
  const query = useVerifyLeaf(leaf, true);

  if (query.isPending) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <VerifySkeleton />
      </div>
    );
  }

  if (query.isError || !query.data) {
    const status = query.error instanceof ApiError ? query.error.status : null;

    if (status === 404) {
      return (
        <div className="mx-auto w-full max-w-5xl">
          <VerifyFrame>
            <CenteredMessage message="No record was found for this document." />
          </VerifyFrame>
        </div>
      );
    }

    if (status === 429) {
      return (
        <div className="mx-auto w-full max-w-5xl">
          <VerifyFrame>
            <VerifyErrorPanel
              message="Too many requests. Wait a moment and try again."
              onRetry={() => query.refetch()}
            />
          </VerifyFrame>
        </div>
      );
    }

    return (
      <div className="mx-auto w-full max-w-5xl">
        <VerifyFrame>
          <VerifyErrorPanel
            message="The verification service is unavailable."
            onRetry={() => query.refetch()}
          />
        </VerifyFrame>
      </div>
    );
  }

  const result = query.data;
  const { anchor } = result;
  const mismatches: string[] = [];

  if (
    linkParams.chainId !== undefined &&
    anchor &&
    linkParams.chainId !== anchor.chainId
  ) {
    mismatches.push("chain");
  }
  if (
    anchor &&
    linkParams.registry &&
    !sameHex(linkParams.registry, anchor.registry)
  ) {
    mismatches.push("registry");
  }
  if (linkParams.issuer && !sameHex(linkParams.issuer, result.issuer.address)) {
    mismatches.push("issuer");
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {mismatches.length > 0 && (
        <FormAlert
          message={`The link's ${mismatches.join(", ")} does not match the on-chain record. Treat this result with caution.`}
        />
      )}
      <VerifyResultView result={result} />
    </div>
  );
}
