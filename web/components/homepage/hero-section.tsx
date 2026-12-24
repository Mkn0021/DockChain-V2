"use client";

import { cn } from "cn";
import { Check } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { useRef } from "react";

import { buttonVariants } from "../ui/button";
import { FramedCard, FramedCardInner } from "../ui/framed-card";
import { GradientBackground } from "../ui/gradient-background";
import { Section } from "../ui/section";

import { DashboardPreview } from "./visuals/dashboard-preview";
import { PhonePreview } from "./visuals/phone-preview";
import { useHeroStory } from "./visuals/use-hero-story";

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
    <Section className="@container relative gap-10 overflow-x-clip pb-10">
      <GradientBackground className="-top-(--spacing-navbar)" />
      <div className="dark z-1 flex w-full max-w-3xl flex-col items-center gap-10">
        <div className="flex flex-col items-center text-center">
          <div className="text-sm font-medium text-foreground sm:text-lg md:text-xl">
            Tamper-proof documents, verified on-chain
          </div>
          <h1 className="mt-2 text-4xl font-medium tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl">
            Issue and verify documents anyone can trust
          </h1>
          <p className="mt-6 text-balance text-muted-foreground md:text-xl">
            Sign batches with your own wallet and anchor them on-chain. Anyone
            can check a document in seconds, without trusting the platform.
          </p>
        </div>

        <div className="flex w-full flex-col items-center justify-center gap-3 *:w-full sm:w-auto sm:flex-row sm:gap-4 *:sm:w-auto">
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

      <HeroShowcase />
    </Section>
  );
}

const EASE = [0.22, 1, 0.36, 1] as const;

function HeroShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const { phase, reached } = useHeroStory(ref);

  return (
    <div
      aria-label="Preview: an issuer signs a batch on the dashboard, and the recipient verifies the document on their phone."
      className="relative mt-4 w-full"
      ref={ref}
      role="img"
    >
      <MotionConfig reducedMotion="user">
        <div inert>
          <div className="w-[210%] perspective-[1800px] sm:pl-16 md:w-auto md:px-16">
            <motion.div
              animate={{ opacity: 1, rotateX: 0, scale: 1, y: 0 }}
              className="origin-top"
              initial={{ opacity: 0, rotateX: 28, scale: 0.92, y: 90 }}
              transition={{ duration: 1.2, ease: EASE }}
            >
              <FramedCard>
                <FramedCardInner>
                  <DashboardPreview phase={phase} reached={reached} />
                </FramedCardInner>
              </FramedCard>
            </motion.div>
          </div>

          <motion.div
            animate={{ opacity: 1, x: 0 }}
            className="absolute bottom-[6%] left-0 z-10 hidden md:block"
            initial={{ opacity: 0, x: -48 }}
            transition={{ delay: 1.1, duration: 0.8, ease: EASE }}
          >
            <KeyFeatures />
          </motion.div>

          <div className="absolute top-1/2 right-0 z-10 mt-0 hidden w-48 -translate-y-1/2 md:block lg:w-56 xl:w-64">
            <motion.div
              animate={{ opacity: 1, rotate: 0, y: 0 }}
              initial={{ opacity: 0, rotate: 6, y: 120 }}
              transition={{ delay: 1.3, duration: 0.9, ease: EASE }}
            >
              <PhonePreview phase={phase} />
            </motion.div>
          </div>
        </div>
      </MotionConfig>
    </div>
  );
}

export function KeyFeatures({ features = KEY_FEATURES }: KeyFeaturesProps) {
  return (
    <div
      className={cn(
        "dark rounded-[24px] p-8",
        "bg-[linear-gradient(135deg,#1e1e1e_0%,#181818_50%,#121212_100%)]",
        "border border-transparent",
        "border-t-white/10 border-r-white/5 border-b-white/5 border-l-white/10",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.08),inset_0_-1px_0_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.06),0_-1px_0_rgba(0,0,0,0.8),-1px_0_0_rgba(255,255,255,0.04),1px_0_0_rgba(0,0,0,0.5),0_2px_4px_rgba(0,0,0,0.3),0_12px_24px_-12px_rgba(0,0,0,0.5),0_32px_64px_-32px_rgba(0,0,0,0.7)]",
        "origin-bottom-left scale-75 xl:scale-100"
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
