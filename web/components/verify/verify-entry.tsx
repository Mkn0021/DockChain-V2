"use client";

import { useRouter } from "next/navigation";

import { FramedCard, FramedCardInner } from "@/components/ui/framed-card";
import { setBundleResult } from "@/lib/verify/store";

import { VerifyPasteLink } from "./verify-paste-link";
import { VerifyUploadBundle } from "./verify-upload-bundle";

import type { VerifyLinkQuery } from "@/lib/verify/link";

export function VerifyEntry() {
  const router = useRouter();

  function handlePaste(parsed: VerifyLinkQuery) {
    if (!parsed.leaf) {
      return;
    }
    const params = new URLSearchParams();
    if (parsed.chainId !== undefined) {
      params.set("c", String(parsed.chainId));
    }
    if (parsed.registry) {
      params.set("r", parsed.registry);
    }
    if (parsed.issuer) {
      params.set("i", parsed.issuer);
    }
    const hash = parsed.holderKey
      ? `#k=${encodeURIComponent(parsed.holderKey)}`
      : "";
    router.push(`/verify/${parsed.leaf}?${params.toString()}${hash}`);
  }

  return (
    <div className="grid w-full grid-cols-1 items-center gap-12 md:grid-cols-2 md:gap-16">
      <div className="dark flex w-full max-w-xl flex-col gap-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-medium tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl">
            Verify a document
          </h1>
          <p className="max-w-md text-base text-muted-foreground md:text-lg">
            Scan the QR code on a document or open the link you received from
            the issuer. Verification runs against the issuer&apos;s record on
            the blockchain.
          </p>
        </div>
        <div className="w-full">
          <VerifyPasteLink onSubmit={handlePaste} />
        </div>
      </div>

      <div className="flex w-full justify-center md:justify-end">
        <div className="w-full max-w-xl">
          <FramedCard>
            <FramedCardInner>
              <VerifyUploadBundle
                onResult={(result) => {
                  setBundleResult(result);
                  router.push("/verify/bundle");
                }}
              />
            </FramedCardInner>
          </FramedCard>
        </div>
      </div>
    </div>
  );
}
