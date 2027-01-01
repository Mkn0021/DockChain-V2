"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { GradientBackground } from "@/components/ui/gradient-background";
import { Navbar } from "@/components/ui/navbar";
import { VerifyEntry } from "@/components/verify/verify-entry";
import { parseVerifyLink } from "@/lib/verify/link";

function VerifyPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const parsed = parseVerifyLink(
      new URLSearchParams(searchParams.toString()),
      window.location.hash
    );
    if (parsed.leaf) {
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
      router.replace(`/verify/${parsed.leaf}?${params.toString()}${hash}`);
    }
  }, [router, searchParams]);

  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      <GradientBackground />
      <Navbar className="absolute top-0 left-0 z-20 w-full" />
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-7xl flex-col justify-center gap-12 px-6 pt-28 pb-12 md:px-12 lg:px-20">
        <VerifyEntry />
      </main>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyPageInner />
    </Suspense>
  );
}
