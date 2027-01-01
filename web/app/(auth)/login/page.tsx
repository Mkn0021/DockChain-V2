import { CheckCircle2 } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthPanel } from "@/components/auth/auth-panel";
import { GradientBackground } from "@/components/ui/gradient-background";
import { Navbar } from "@/components/ui/navbar";
import { Section, SectionHeader } from "@/components/ui/section";
import { getHomePath } from "@/lib/auth/server";
import { safeRedirect } from "@/lib/auth/utils";

const FEATURES = [
  "Issue certificates, degrees, and IDs from templates.",
  "Verify issuer ownership through DNS records.",
  "Sign batches directly with issuer wallets.",
  "Anchor document proofs on the blockchain.",
  "Protect personal data with encryption.",
  "Verify documents with QR codes and proofs.",
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const home = await getHomePath();
  if (home) {
    const { redirect: target } = await searchParams;
    redirect(safeRedirect(target) ?? home);
  }

  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      <GradientBackground />
      <Navbar className="absolute top-0 left-0 z-20 w-full" />

      <main className="relative z-10 mx-auto grid min-h-dvh w-full max-w-7xl grid-cols-1 pt-28 pb-12 lg:grid-cols-2">
        <Section className="dark hidden h-full items-start justify-center py-0 lg:flex lg:px-12 xl:px-20">
          <SectionHeader>Secure Document Verification</SectionHeader>

          <ul className="space-y-4">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <CheckCircle2
                  size={24}
                  className="shrink-0 text-foreground/90"
                />
                <span className="text-left text-sm leading-relaxed text-foreground/90 sm:text-base">
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section className="h-full items-center justify-center px-4 py-0 sm:px-6 lg:px-12 xl:px-20">
          <Suspense>
            <AuthPanel />
          </Suspense>
        </Section>
      </main>
    </div>
  );
}
