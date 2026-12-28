"use client";

import { cn } from "cn";
import {
  Activity,
  ArrowRight,
  Box,
  CheckCircle2,
  FileText,
  PenLine,
  PenTool,
  Plus,
  RefreshCw,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FaChevronRight, FaWallet } from "react-icons/fa";

import { MaskedDivider } from "@/components/dashboard/detail-item";
import { APP_MENU_ITEMS } from "@/components/dashboard/menu-config";
import { StatCard } from "@/components/dashboard/stat-card";
import { buttonVariants } from "@/components/ui/button";
import Logo from "@/components/ui/logo";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge } from "@/components/ui/status-badge";
import { EASE_OUT_EXPO } from "@/lib/utils";

import type { Phase } from "./use-hero-story";

interface Props {
  phase: Phase;
  reached: (phase: Phase) => boolean;
}

const DOCUMENTS = [64, 52, 72, 58, 66];

export function MacPointingHand() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
      <path
        d="M10.6 6a1.7 1.7 0 0 1 3.4 0v6.6a1.3 1.3 0 0 1 2.6 0v.7a1.3 1.3 0 0 1 2.6 0v.7a1.3 1.3 0 0 1 2.6 0V19c0 3.1-2 5.6-5 5.6h-2.6c-2 0-3.3-.9-4.4-2.4l-3.1-4.1c-.6-.9-.4-2 .5-2.5.8-.4 1.7-.2 2.3.5l1.1 1.4V6Z"
        fill="#fff"
        stroke="#000"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M14 12.6v3.6M16.6 13.3v3M19.2 14v2.6"
        stroke="#000"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

const Line = ({ width }: { width: number }) => (
  <span className="block h-2 rounded-full bg-neutral-200" style={{ width }} />
);

function ScaledSurface({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div
      className="relative w-full overflow-hidden"
      ref={ref}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, height, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

function Rise({
  delay,
  className,
  children,
}: {
  delay: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={className}
      initial={{ opacity: 0, y: 24 }}
      transition={{ delay, duration: 0.6, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
}

function Panel({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof FileText;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/40 bg-card/70 shadow-sm">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2 text-lg tracking-tight">
          <Icon className="size-5 text-primary/40" />
          {title}
        </div>
        <span className="flex items-center gap-1 text-sm font-medium text-primary">
          View all <ArrowRight className="size-4" />
        </span>
      </div>
      {children}
    </div>
  );
}

function Documents({ issued }: { issued: boolean }) {
  return (
    <Panel icon={FileText} title="Recent Documents">
      <div className="mx-4 mb-4 rounded-lg border border-border/70 bg-background shadow-sm">
        <div className="grid grid-cols-[1fr_110px_90px] gap-4 border-b border-border bg-muted/30 px-5 py-3 text-xs tracking-wider text-muted-foreground uppercase">
          <span>Document</span>
          <span>Status</span>
          <span className="text-right">Created</span>
        </div>
        {DOCUMENTS.map((width) => (
          <div
            className="grid grid-cols-[1fr_110px_90px] items-center gap-4 border-b border-border/60 px-5 py-2.5 last:border-0"
            key={width}
          >
            <Line width={width} />
            <span>
              <StatusBadge
                label={issued ? "issued" : "batched"}
                tone={issued ? "success" : "warning"}
              />
            </span>
            <span className="justify-self-end">
              <Line width={44} />
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function ActivityFeed({ reached }: Pick<Props, "reached">) {
  const logs = [
    {
      action: "batch.confirmed",
      icon: CheckCircle2,
      show: reached("confirmed"),
    },
    {
      action: "batch.submitted",
      icon: CheckCircle2,
      show: reached("submitted"),
    },
    { action: "batch.signed", icon: PenTool, show: reached("signed") },
    { action: "batch.sealed", icon: Box, show: true },
  ].filter((log) => log.show);

  return (
    <Panel icon={Activity} title="Recent Activity">
      <ul className="h-78 overflow-hidden border-t border-border/60">
        <AnimatePresence initial={false}>
          {logs.map(({ action, icon: Icon }) => (
            <motion.li
              animate={{ height: 62, opacity: 1 }}
              className="flex items-center gap-4 overflow-hidden border-b border-border/60 px-5"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
              key={action}
              layout
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary shadow-bevel ring-1 ring-border/50">
                <Icon className="size-5" />
              </span>
              <span className="font-mono text-sm font-medium">{action}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {[96, 120].map((width) => (
          <li
            className="flex h-15.5 items-center gap-4 border-b border-border/60 px-5"
            key={width}
          >
            <span className="size-10 rounded-md bg-neutral-100" />
            <Line width={width} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SignRequest({ open }: { open: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="absolute top-1/2 left-1/2 z-10 -mt-32 -ml-40 w-80 rounded-2xl border border-border/60 bg-card p-5 shadow-xl max-md:left-105"
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
        >
          <div className="flex items-center gap-2 font-semibold">
            <FaWallet className="text-primary" /> Signature request
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-neutral-500">Type</dt>
            <dd className="text-right font-medium">Anchor</dd>
            <dt className="text-neutral-500">Merkle root</dt>
            <dd className="text-right font-mono">0x8f3a…c21b</dd>
            <dt className="text-neutral-500">Documents</dt>
            <dd className="text-right font-medium">128</dd>
          </dl>
          <motion.div
            animate={{ scale: [1, 1, 0.95, 1] }}
            className={cn(buttonVariants(), "mt-5 w-full py-3")}
            transition={{ delay: 1, duration: 0.45, times: [0, 0.2, 0.6, 1] }}
          >
            Sign batch
          </motion.div>
          <motion.span
            animate={{ x: 0, y: 0 }}
            className="absolute bottom-3 left-1/2"
            initial={{ x: 130, y: 90 }}
            transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
          >
            <MacPointingHand />
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function DashboardPreview({ phase, reached }: Props) {
  const confirmed = reached("confirmed");

  return (
    <ScaledSurface height={731} width={1280}>
      <div className="flex h-full bg-background text-left text-foreground">
        <aside className="hidden w-64 shrink-0 border-r border-border/60 bg-muted/30 md:block">
          <div className="flex h-36 flex-col items-center justify-center gap-2">
            <Logo className="text-primary" />
            <span className="rounded-2xl bg-primary px-4 text-sm text-background">
              Northstar University
            </span>
          </div>
          <div className="mx-auto w-[90%]">
            {APP_MENU_ITEMS.map((item, i) => (
              <Rise delay={0.5 + i * 0.05} key={item.id}>
                <MenuItem
                  className="py-3.5"
                  icon={item.icon}
                  isActive={item.id === "dashboard"}
                  label={item.label}
                  trailing={
                    item.drillTo ? <FaChevronRight className="size-3" /> : null
                  }
                />
              </Rise>
            ))}
          </div>
        </aside>

        <div className="relative min-w-0 flex-1 dashboard-canvas px-10">
          <div className="flex h-stat-card items-center justify-between">
            <div>
              <div className="text-3xl font-medium tracking-tight">
                Dashboard
              </div>
              <div className="text-sm text-neutral-500">
                Overview of your organization
              </div>
            </div>
            <span className="size-10 rounded-full bg-neutral-200" />
          </div>

          <Rise className="flex justify-end gap-3" delay={0.55}>
            <span className={buttonVariants({ variant: "outline" })}>
              New Template
            </span>
            <span className={buttonVariants()}>
              <Plus className="mr-2 size-4" />
              Issue Document
            </span>
          </Rise>

          <div className="mt-5 grid grid-cols-5 gap-4 md:grid-cols-4">
            <Rise delay={0.65}>
              <StatCard
                className="[&_.absolute]:hidden"
                icon={FileText}
                title="Issued"
                value={confirmed ? 1332 : 1204}
              />
            </Rise>
            <Rise delay={0.73}>
              <StatCard
                className="[&_.absolute]:hidden"
                icon={Box}
                iconClassName="bg-violet-500/10 text-violet-600"
                title="Ready to Batch"
                value={36}
              />
            </Rise>
            <Rise delay={0.81}>
              <StatCard
                className="[&_.absolute]:hidden"
                icon={PenLine}
                iconClassName="bg-emerald-500/10 text-emerald-600"
                title="Awaiting Sign"
                value={reached("signed") ? 0 : 1}
              />
            </Rise>
            <Rise delay={0.89}>
              <StatCard
                className="[&_.absolute]:hidden"
                icon={RefreshCw}
                iconClassName="bg-rose-500/10 text-rose-600"
                title="Revoked"
                value={4}
              />
            </Rise>
          </div>

          <div className="mt-5 grid grid-cols-[1fr_auto_1fr_1fr] gap-8 md:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)]">
            <Rise delay={1}>
              <Documents issued={confirmed} />
            </Rise>
            <MaskedDivider className="block h-full" />
            <Rise delay={1.12}>
              <ActivityFeed reached={reached} />
            </Rise>
          </div>

          <SignRequest open={phase === "request"} />
        </div>
      </div>
    </ScaledSurface>
  );
}
