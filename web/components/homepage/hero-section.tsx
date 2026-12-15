import { cn } from "cn";
import { Check } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "../ui/button";
import { GradientBackground } from "../ui/gradient-background";
import { Section } from "../ui/section";

export const KEY_FEATURES = [
  "Create Organization",
  "Design Document Templates",
  "Sign Batches With Wallet",
  "Anchor Proofs On-Chain",
  "Verify Any Document",
];

interface KeyFeaturesProps {
  features?: string[];
}

export function HeroSection() {
  return (
    <Section className="relative gap-10">
      <GradientBackground />
      <div className="dark z-1 flex w-full max-w-3xl flex-col items-center gap-10">
        <div className="flex flex-col items-center text-center">
          <div className="text-lg font-medium text-foreground md:text-xl">
            Tamper-proof documents, verified on-chain
          </div>
          <h1 className="mt-2 text-6xl font-medium tracking-tight text-balance text-foreground">
            Issue and verify documents anyone can trust
          </h1>
          <p className="mt-6 text-xl text-balance text-muted-foreground">
            Sign batches with your own wallet and anchor them on-chain. Anyone
            can check a document in seconds, without trusting the platform.
          </p>
        </div>

        <div className="flex w-full flex-col items-center justify-center gap-3 *:w-[80%] sm:w-auto sm:flex-row sm:gap-4 *:sm:w-auto">
          <Link
            className={buttonVariants({ variant: "default" })}
            href="/login"
          >
            Issue Document
          </Link>
          <Link
            className={cn(
              buttonVariants({ variant: "outline" }),
              "bg-transparent"
            )}
            href="/verify"
          >
            Verify Document
          </Link>
        </div>
      </div>

      <div className="dark relative mt-4 w-full">
        <KeyFeatures />
        <DashboardVisual />
        <HeroMobileVisual />
      </div>
    </Section>
  );
}

export const DashboardVisual = () => (
  <div className="mx-16 aspect-7/4 rounded-4xl border border-border bg-muted p-4 shadow-sm dark:border-[#ccc] dark:bg-white">
    <div className="h-full w-full rounded-2xl border border-border bg-background dark:border-[#ccc] dark:bg-white">
      {/* Dashboard content */}
    </div>
  </div>
);

export const HeroMobileVisual = () => (
  <div
    className={cn(
      "absolute top-1/2 right-0 hidden w-64 -translate-y-1/2 md:block",
      "aspect-1/2 rounded-[36px] p-1",
      "bg-[linear-gradient(135deg,#2a2a2a_0%,#1e1e1e_45%,#121212_100%)]",
      "border border-transparent",
      "border-t-white/25 border-r-white/15 border-b-white/10 border-l-white/15",
      "shadow-[inset_0_1px_0_rgba(255,255,255,0.2),inset_0_-1px_0_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.06),0_-1px_0_rgba(0,0,0,0.9),0_2px_4px_rgba(0,0,0,0.35),0_16px_32px_-16px_rgba(0,0,0,0.55),0_48px_96px_-48px_rgba(0,0,0,0.75)]"
    )}
  >
    <div
      className={cn(
        "relative h-full w-full overflow-hidden rounded-[32px]",
        "bg-[linear-gradient(135deg,#141414_0%,#060606_100%)]",
        "shadow-[inset_0_2px_6px_rgba(0,0,0,0.7),inset_0_-1px_0_rgba(255,255,255,0.04)]"
      )}
    >
      <div className="absolute top-3 left-1/2 h-6.5 w-22 -translate-x-1/2 rounded-full bg-black shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.6)]" />
    </div>
  </div>
);

export function KeyFeatures({ features = KEY_FEATURES }: KeyFeaturesProps) {
  return (
    <div
      className={cn(
        "rounded-[24px] p-8",
        "bg-[linear-gradient(135deg,#1e1e1e_0%,#181818_50%,#121212_100%)]",
        "border border-transparent",
        "border-t-white/10 border-r-white/5 border-b-white/5 border-l-white/10",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.08),inset_0_-1px_0_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.06),0_-1px_0_rgba(0,0,0,0.8),-1px_0_0_rgba(255,255,255,0.04),1px_0_0_rgba(0,0,0,0.5),0_2px_4px_rgba(0,0,0,0.3),0_12px_24px_-12px_rgba(0,0,0,0.5),0_32px_64px_-32px_rgba(0,0,0,0.7)]",
        "absolute bottom-[10%] left-0 hidden md:block"
      )}
    >
      <h3 className="mb-8 text-2xl font-medium text-foreground">
        Key Features
      </h3>
      <ul className="flex flex-col gap-6">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-4">
            <div
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full",
                "bg-primary text-primary-foreground",
                "shadow-[inset_0_2px_0_rgba(255,255,255,0.3),inset_0_-2px_0_rgba(0,0,0,0.25)]"
              )}
            >
              <Check className="size-5" strokeWidth={3} />
            </div>
            <span className="text-lg text-foreground">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
