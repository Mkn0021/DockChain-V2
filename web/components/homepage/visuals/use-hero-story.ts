"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useState, type RefObject } from "react";

const TIMELINE = [
  { phase: "idle", ms: 2800 },
  { phase: "request", ms: 1700 },
  { phase: "signed", ms: 900 },
  { phase: "submitted", ms: 1300 },
  { phase: "confirmed", ms: 1600 },
  { phase: "delivered", ms: 2200 },
  { phase: "verified", ms: 3800 },
] as const;

export type Phase = (typeof TIMELINE)[number]["phase"];

export function useHeroStory(ref: RefObject<HTMLElement | null>) {
  const [step, setStep] = useState(0);
  const inView = useInView(ref, { amount: 0.25 });
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!inView || reduced) {
      return;
    }
    const id = setTimeout(
      () => setStep((s) => (s + 1) % TIMELINE.length),
      TIMELINE[step].ms
    );
    return () => clearTimeout(id);
  }, [step, inView, reduced]);

  const index = reduced ? TIMELINE.length - 1 : step;
  const reached = (phase: Phase) =>
    index >= TIMELINE.findIndex((t) => t.phase === phase);

  return { phase: TIMELINE[index].phase, reached };
}
