"use client";

import { cn } from "cn";
import { Check, Lock } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import type { Phase } from "./use-hero-story";

const Line = ({ className }: { className: string }) => (
  <div className={cn("h-1.5 rounded-full bg-white/12", className)} />
);

const DETAILS = [
  ["Issuer", "Northstar University"],
  ["Revocation", "Not revoked"],
];

export function PhoneBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "aspect-1/2 rounded-[36px] p-1",
        "bg-[linear-gradient(135deg,#2a2a2a_0%,#1e1e1e_45%,#121212_100%)]",
        "border border-transparent",
        "border-t-white/25 border-r-white/15 border-b-white/10 border-l-white/15",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.2),inset_0_-1px_0_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.06),0_-1px_0_rgba(0,0,0,0.9),0_2px_4px_rgba(0,0,0,0.35),0_16px_32px_-16px_rgba(0,0,0,0.55),0_48px_96px_-48px_rgba(0,0,0,0.75)]",
        className
      )}
    >
      <div
        className={cn(
          "relative h-full w-full overflow-hidden rounded-[32px] text-left text-white",
          "bg-[linear-gradient(135deg,#141414_0%,#060606_100%)]",
          "shadow-[inset_0_2px_6px_rgba(0,0,0,0.7),inset_0_-1px_0_rgba(255,255,255,0.04)]"
        )}
      >
        <div className="absolute top-3 left-1/2 z-10 flex aspect-[3.4/1] w-[32%] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-[3%] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_1px_2px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
          <span className="aspect-square w-[13%] rounded-full bg-neutral-900 ring-1 ring-white/20">
            <span className="block size-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#1a2b4d_0%,#080c16_70%)]" />
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PhonePreview({ phase }: { phase: Phase }) {
  const delivered = phase === "delivered";
  const verified = phase === "verified";
  const [dateLabel, setDateLabel] = useState("");
  const layer =
    "absolute inset-0 px-4 pt-14 transition-opacity duration-500 motion-reduce:transition-none";

  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString("en-US", {
        day: "numeric",
        month: "long",
        weekday: "long",
      })
    );
  }, []);

  return (
    <PhoneBody>
      <div
        className={cn(
          "absolute inset-0 flex flex-col items-center pt-14 transition-opacity duration-700 motion-reduce:transition-none",
          "bg-[radial-gradient(130%_80%_at_50%_108%,#a9d4ff_0%,#4f8dff_24%,#1d45c4_48%,#0a1550_72%,#05070f_100%)]",
          verified && "opacity-0"
        )}
      >
        <Lock className="size-4 text-white/80" />
        <div className="mt-3 text-[10px] font-medium text-white/70 md:text-xs">
          {dateLabel}
        </div>
        <div className="text-5xl font-semibold tracking-tight tabular-nums md:text-6xl">
          9:41
        </div>
      </div>

      <div
        className={cn(
          "absolute inset-x-2.5 top-[46%] rounded-2xl border border-white/20 bg-white/15 p-3 shadow-lg backdrop-blur-xl",
          "transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          delivered
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-95 opacity-0"
        )}
      >
        <div className="flex justify-between text-[9px] text-white/70 md:text-[10px]">
          <span>Dock</span>
          <span>now</span>
        </div>
        <div className="mt-1 text-xs font-semibold md:text-sm">
          Your document is ready
        </div>
        <div className="text-[10px] text-white/70 md:text-xs">
          Northstar University
        </div>
      </div>

      <div
        className={cn(
          layer,
          "flex flex-col items-center text-center",
          !verified && "pointer-events-none opacity-0"
        )}
      >
        <div className="mt-6 flex size-12 items-center justify-center rounded-full bg-emerald-400 text-neutral-950">
          <Check className="size-6" strokeWidth={3} />
        </div>
        <div className="mt-3 text-lg font-semibold tracking-tight md:text-xl">
          Verified
        </div>
        <dl className="mt-5 w-full divide-y divide-white/10 border-y border-white/10 text-left">
          {DETAILS.map(([label, value]) => (
            <div className="py-3" key={label}>
              <dt className="text-[10px] text-neutral-400 md:text-xs">
                {label}
              </dt>
              <dd className="mt-0.5 text-xs font-medium md:text-sm">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 w-full text-left">
          <Line className="w-1/3" />
          <Line className="mt-2.5 w-2/3" />
        </div>
      </div>
    </PhoneBody>
  );
}
