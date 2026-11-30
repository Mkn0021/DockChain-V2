"use client";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";

const EASE = [0.32, 0.72, 0, 1] as const;

interface TemplateCardWrapperProps {
  layout: string | null;
  selected: boolean;
  className?: string;
  children?: ReactNode;
}

export function TemplateCardWrapper({
  layout,
  selected,
  className,
  children,
}: TemplateCardWrapperProps) {
  const [hovered, setHovered] = useState(false);
  const showOverlay = hovered && Boolean(children);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "group relative h-auto w-full rounded-lg border bg-muted p-2",
        "dark:border-[#ccc] dark:bg-white",
        selected ? "border-2 border-primary" : "border-border",
        className
      )}
    >
      <div
        className={cn(
          "relative h-full w-full overflow-hidden rounded-lg border border-border bg-background",
          "dark:border-[#ccc] dark:bg-white",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_1px_0_0_rgba(255,255,255,0.6),inset_0_-1px_0_rgba(0,0,0,0.08),inset_-1px_0_0_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.06),0_2px_4px_-1px_rgba(0,0,0,0.08)]",
          "dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.6),inset_1px_0_0_rgba(255,255,255,0.3),inset_0_-1px_0_rgba(0,0,0,0.3),inset_-1px_0_0_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.2),0_2px_4px_-1px_rgba(0,0,0,0.25)]"
        )}
      >
        <motion.div
          animate={{
            filter: showOverlay ? "blur(6px)" : "blur(0px)",
            opacity: showOverlay ? 0.35 : 1,
          }}
          transition={{ duration: 0.25, ease: EASE }}
          style={{ willChange: "filter, opacity" }}
          className="block h-full w-full [&_svg]:h-full [&_svg]:w-full [&_svg]:rounded-lg [&_svg]:object-contain"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={layout ? { __html: layout } : { __html: "" }}
        />

        <AnimatePresence>
          {showOverlay ? (
            <motion.div
              key="overlay"
              initial={{ opacity: 0, filter: "blur(6px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(6px)" }}
              transition={{ duration: 0.25, ease: EASE }}
              style={{ willChange: "filter, opacity" }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background px-4 text-center dark:bg-white"
            >
              {children}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
