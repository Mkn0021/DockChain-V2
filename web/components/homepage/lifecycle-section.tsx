"use client";

import { cn } from "cn";
import {
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

import { EASE_OUT_EXPO } from "@/lib/utils";

import { Section, SectionHeader } from "../ui/section";
import { StatusBadge, type BadgeTone } from "../ui/status-badge";

interface DocStage {
  status: string;
  tone: BadgeTone;
  title: string;
  description: string;
  actor: string;
  onChain: string;
}

const STAGES: DocStage[] = [
  {
    status: "draft",
    tone: "default",
    title: "Fill in a template",
    description:
      "Create one document, many at once, or import recipients from a CSV. Drafts can still be edited, and the data is stored encrypted.",
    actor: "Issuer team",
    onChain: "Nothing yet",
  },
  {
    status: "ready",
    tone: "info",
    title: "Finalise the details",
    description:
      "A finalised document waits for the next batch, where it is grouped with others under a single proof.",
    actor: "Issuer team",
    onChain: "Nothing yet",
  },
  {
    status: "batched",
    tone: "warning",
    title: "Seal and sign the batch",
    description:
      "Sealing builds a Merkle tree over the documents. The issuer wallet signs its root and a relayer submits it to the registry.",
    actor: "Issuer wallet and relayer",
    onChain: "Root and signature being submitted",
  },
  {
    status: "issued",
    tone: "success",
    title: "Confirmed and delivered",
    description:
      "Once the indexer sees the anchor event, the document is issued. The recipient can be sent a PDF with a QR code and proof bundle.",
    actor: "Indexer and email worker",
    onChain: "Anchor recorded",
  },
  {
    status: "revoked",
    tone: "danger",
    title: "Revoke if needed",
    description:
      "The issuer can revoke an issued document. The revocation is recorded on-chain, so every later check shows it.",
    actor: "Issuer",
    onChain: "Revocation recorded",
  },
];

const LINE_MS = 1400;
const HOLD_MS = 800;
const WRAP_MS = 800;
const LAST_HOLD_MS = 2500;
const SLOW = 1.6;
const INTENT_MS = 400;

export function LifecycleSection() {
  const [active, setActive] = useState(0);
  const [lineTarget, setLineTarget] = useState(0);
  const [wrapping, setWrapping] = useState(false);
  const [hoverSlow, setHoverSlow] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const intentRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mouseInsideRef = useRef(false);
  const inView = useInView(track, { amount: 0.3 });
  const reduced = useReducedMotion();
  const slow = hoverSlow ? SLOW : 1;

  useEffect(() => {
    if (!inView || reduced || wrapping) {
      return;
    }
    if (lineTarget === active) {
      return;
    }
    const id = setTimeout(() => setActive(lineTarget), LINE_MS * slow);
    return () => clearTimeout(id);
  }, [inView, reduced, active, lineTarget, wrapping, slow]);

  useEffect(() => {
    if (!inView || reduced || wrapping) {
      return;
    }
    if (lineTarget !== active) {
      return;
    }
    if (active === STAGES.length - 1) {
      const id = setTimeout(() => {
        setWrapping(true);
        setLineTarget(0);
      }, LAST_HOLD_MS * slow);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setLineTarget(active + 1), HOLD_MS * slow);
    return () => clearTimeout(id);
  }, [inView, reduced, active, lineTarget, wrapping, slow]);

  useEffect(() => {
    if (!inView || reduced || !wrapping) {
      return;
    }
    const id = setTimeout(() => {
      setWrapping(false);
      setActive(0);
    }, WRAP_MS * slow);
    return () => clearTimeout(id);
  }, [inView, reduced, wrapping, slow]);

  const cancelIntent = () => {
    if (intentRef.current !== null) {
      clearTimeout(intentRef.current);
      intentRef.current = null;
    }
    setHoverSlow(false);
  };

  const startIntent = () => {
    if (intentRef.current !== null) {
      clearTimeout(intentRef.current);
    }
    intentRef.current = setTimeout(() => setHoverSlow(true), INTENT_MS);
  };

  const onMouseEnter = () => {
    mouseInsideRef.current = true;
    startIntent();
  };

  const onMouseLeave = () => {
    mouseInsideRef.current = false;
    cancelIntent();
  };

  useEffect(() => {
    const onScroll = () => {
      cancelIntent();
      if (mouseInsideRef.current) {
        startIntent();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (index: number) => {
    cancelIntent();
    if (mouseInsideRef.current) {
      startIntent();
    }
    setWrapping(false);
    setActive(index);
    setLineTarget(index);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="w-full"
        ref={track}
        id="lifecycle-section"
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <Section className="justify-center py-10">
          <SectionHeader>Lifecycle of a document</SectionHeader>
          <div className="w-full">
            <ol className="relative grid grid-cols-5 gap-1">
              <span
                aria-hidden="true"
                className="absolute top-3.5 right-[10%] left-[10%] h-1 overflow-hidden rounded-full bg-border"
              >
                <motion.span
                  animate={{
                    scaleX: lineTarget / (STAGES.length - 1),
                  }}
                  className="block h-full origin-left rounded-full bg-[linear-gradient(to_right,#0a2a8c,#0063f7,#64afff)]"
                  initial={false}
                  transition={{
                    duration: reduced
                      ? 0
                      : ((wrapping ? WRAP_MS : LINE_MS) / 1000) * slow,
                    ease: wrapping ? "easeInOut" : "linear",
                  }}
                />
              </span>
              {STAGES.map((stage, i) => (
                <li className="relative" key={stage.status}>
                  <button
                    aria-current={i === active ? "step" : undefined}
                    className="flex w-full cursor-pointer flex-col items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => goTo(i)}
                    type="button"
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-full border-2 text-xs font-bold transition-all duration-300",
                        i <= active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground/50",
                        i === active && "scale-110 ring-4 ring-primary/15"
                      )}
                    >
                      {i + 1}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium capitalize transition-colors duration-300 sm:text-base",
                        i === active ? "text-foreground" : "text-foreground/50"
                      )}
                    >
                      {stage.status}
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="mt-8 grid overflow-hidden rounded-3xl border border-border/40 bg-muted/40">
              {STAGES.map((stage, i) => {
                const current = i === active;
                return (
                  <motion.div
                    animate={{
                      opacity: current ? 1 : 0,
                      filter: current ? "blur(0px)" : "blur(14px)",
                      scale: current ? 1 : 0.97,
                    }}
                    aria-hidden={!current}
                    className={cn(
                      "col-start-1 row-start-1 grid gap-6 p-6 sm:p-10 md:grid-cols-2 md:items-center md:gap-8",
                      !current && "pointer-events-none"
                    )}
                    initial={false}
                    key={stage.status}
                    transition={{
                      duration: current ? 0.55 : 0.3,
                      delay: current ? 0.1 : 0,
                      ease: EASE_OUT_EXPO,
                    }}
                  >
                    <div>
                      <h3 className="text-2xl font-medium text-foreground">
                        {stage.title}
                      </h3>
                      <p className="mt-3 text-foreground/70">
                        {stage.description}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-border/40 bg-card p-6 shadow-sm">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-semibold text-foreground">
                          Spring 2026 certificate
                        </span>
                        <StatusBadge label={stage.status} tone={stage.tone} />
                      </div>
                      <dl className="mt-6 grid gap-4 border-t border-border/40 pt-4 text-sm">
                        <div>
                          <dt className="text-foreground/50">Who acts</dt>
                          <dd className="font-medium text-foreground">
                            {stage.actor}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-foreground/50">On-chain</dt>
                          <dd className="font-medium text-foreground">
                            {stage.onChain}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </Section>
      </div>
    </MotionConfig>
  );
}
