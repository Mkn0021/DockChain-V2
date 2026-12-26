"use client";

import { CircleCheck, CircleX, Info, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { EASE_STANDARD } from "@/lib/utils";

export type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_DURATION = 5000;

const TOAST_STYLES: Record<
  ToastType,
  {
    container: string;
    icon: string;
    iconComponent: LucideIcon;
    progressBg: string;
  }
> = {
  success: {
    container: "bg-success/10 text-success border-success/30",
    icon: "text-success",
    iconComponent: CircleCheck,
    progressBg: "bg-success",
  },
  error: {
    container: "bg-destructive/10 text-destructive border-destructive/30",
    icon: "text-destructive",
    iconComponent: CircleX,
    progressBg: "bg-destructive",
  },
  info: {
    container: "bg-info/10 text-info border-info/30",
    icon: "text-info",
    iconComponent: Info,
    progressBg: "bg-info",
  },
};

const toastVariants = {
  enter: {
    opacity: 0,
    x: 24,
    scale: 0.98,
    transition: { duration: 0.2, ease: EASE_STANDARD },
  },
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.22, ease: EASE_STANDARD },
  },
  exit: {
    opacity: 0,
    x: 24,
    scale: 0.98,
    transition: { duration: 0.15, ease: EASE_STANDARD },
  },
};

function useToastTimer({
  paused,
  onExpire,
}: {
  paused: boolean;
  onExpire: () => void;
}) {
  const [progress, setProgress] = useState(100);
  const startedAt = useRef<number>(Date.now());
  const remainingRef = useRef<number>(TOAST_DURATION);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const tick = () => {
      if (!paused) {
        const elapsed = Date.now() - startedAt.current;
        const remaining = Math.max(remainingRef.current - elapsed, 0);
        setProgress((remaining / TOAST_DURATION) * 100);
        if (remaining <= 0) {
          onExpire();
          return;
        }
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [paused, onExpire]);

  const pause = useCallback(() => {
    remainingRef.current = Math.max(
      remainingRef.current - (Date.now() - startedAt.current),
      0
    );
  }, []);

  const resume = useCallback(() => {
    startedAt.current = Date.now();
  }, []);

  return { pause, progress, resume };
}

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [paused, setPaused] = useState(false);
  const styles = TOAST_STYLES[toast.type];
  const Icon = styles.iconComponent;
  const persistent = toast.type === "error";

  const handleExpire = useCallback(() => {
    onDismiss(toast.id);
  }, [onDismiss, toast.id]);

  const timer = useToastTimer({
    onExpire: handleExpire,
    paused: paused || persistent,
  });

  const handlePause = () => {
    timer.pause();
    setPaused(true);
  };

  const handleResume = () => {
    timer.resume();
    setPaused(false);
  };

  return (
    <motion.div
      layout
      variants={toastVariants}
      initial="enter"
      animate="center"
      exit="exit"
      style={{ willChange: "transform, opacity" }}
      className={`relative flex items-center gap-3 overflow-hidden rounded-lg border bg-background px-6 py-4 font-sans text-base shadow-[0_2px_4px_rgba(0,0,0,0.1)] ${styles.container}`}
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocus={handlePause}
      onBlur={handleResume}
      role={persistent ? "alert" : "status"}
      aria-live={persistent ? "assertive" : "polite"}
    >
      <Icon className={`size-8 shrink-0 ${styles.icon}`} strokeWidth={2} />
      <p className="min-w-0 flex-1 leading-tight whitespace-pre-line">
        {toast.message}
      </p>
      <button
        aria-label="Dismiss"
        className="grid size-8 shrink-0 place-items-center rounded-md text-xl leading-none font-semibold opacity-70 hover:bg-muted hover:opacity-100 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:outline-none"
        onClick={() => onDismiss(toast.id)}
        type="button"
      >
        ×
      </button>
      {!persistent && (
        <div className="absolute right-0 bottom-0 left-0 h-1 overflow-hidden rounded-b-lg bg-muted">
          <div
            className={`h-full ${styles.progressBg}`}
            style={{ width: `${timer.progress}%` }}
          />
        </div>
      )}
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, type: ToastType) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      const { detail } = event as CustomEvent<{
        message: string;
        type: ToastType;
      }>;
      if (detail?.message) {
        push(detail.message, detail.type);
      }
    };
    window.addEventListener("app-toast", handler);
    return () => window.removeEventListener("app-toast", handler);
  }, [push]);

  const value = useMemo<ToastContextValue>(
    () => ({
      error: (message) => push(message, "error"),
      info: (message) => push(message, "info"),
      success: (message) => push(message, "success"),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed top-8 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {toasts.map((toast) => (
            <div key={toast.id} className="pointer-events-auto">
              <ToastItem toast={toast} onDismiss={dismiss} />
            </div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("toast must be used within <ToastProvider>");
  }
  return ctx;
}

export function useToast() {
  return useToastContext();
}

const emit = (message: string, type: ToastType) => {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(
    new CustomEvent("app-toast", { detail: { message, type } })
  );
};

export const toast = {
  error: (message: string) => emit(message, "error"),
  info: (message: string) => emit(message, "info"),
  success: (message: string) => emit(message, "success"),
};
