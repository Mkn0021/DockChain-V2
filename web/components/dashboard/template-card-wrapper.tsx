"use client";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

const EASE = [0.32, 0.72, 0, 1] as const;

interface TemplateCardWrapperProps {
  layout: string | null;
  selected: boolean;
  loading?: boolean;
  className?: string;
  children?: ReactNode;
}

export function TemplateCardWrapper({
  layout,
  selected,
  loading = false,
  className,
  children,
}: TemplateCardWrapperProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [noHover, setNoHover] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setNoHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const showOverlay =
    (hovered || ((focused || noHover) && !selected)) &&
    Boolean(children) &&
    !loading;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      className={cn(
        "group relative h-auto w-full rounded-lg p-2",
        "bg-white/55 shadow-bevel-card backdrop-blur-md dark:bg-white/10",
        "border border-black/9 dark:border-white/15",
        "transition-colors duration-200",
        selected && "border-primary/80 bg-primary/4",
        className
      )}
    >
      <div
        className={cn(
          "relative h-auto w-full overflow-hidden rounded-lg",
          "bg-background shadow-card dark:bg-white",
          "border border-black/10 dark:border-white/20",
          "transition-shadow duration-200",
          "group-hover:shadow-[0_1px_2px_rgba(0,0,0,0.07),0_5px_12px_-2px_rgba(0,0,0,0.18)]",
          "dark:shadow-[0_1px_1px_rgba(0,0,0,0.3),0_3px_8px_-1px_rgba(0,0,0,0.4)]"
        )}
      >
        {loading ? (
          <Skeleton className="aspect-4/3 h-auto w-full rounded-lg" />
        ) : (
          <motion.div
            animate={{
              filter: showOverlay ? "blur(6px)" : "blur(0px)",
              opacity: showOverlay ? 0.35 : 1,
            }}
            transition={{ duration: 0.25, ease: EASE }}
            style={{ willChange: "filter, opacity" }}
            className="block h-auto w-full [&_svg]:h-auto [&_svg]:w-full [&_svg]:object-contain"
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={
              layout ? { __html: layout } : { __html: "" }
            }
          />
        )}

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
