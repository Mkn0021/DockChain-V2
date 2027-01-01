"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { BsCheck } from "react-icons/bs";
import { MdNavigateNext } from "react-icons/md";

import { Button } from "@/components/ui/button";
import { EASE_STANDARD } from "@/lib/utils";

interface Step {
  title: string;
  description: string;
  nextButtonText?: string;
}

type OnNext = (() => Promise<boolean>) | null;

interface StepperContextValue {
  onNext: OnNext;
  setOnNext: (handler: OnNext) => void;
  headerContent: ReactNode;
  setHeaderContent: (content: ReactNode) => void;
  middleContent: ReactNode;
  setMiddleContent: (content: ReactNode) => void;
}

const StepperContext = createContext<StepperContextValue | undefined>(
  undefined
);

export const useStepper = () => {
  const context = useContext(StepperContext);
  if (!context) {
    throw new Error("useStepper must be used within StepperProvider");
  }
  return context;
};

export const StepperProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [onNext, setOnNextState] = useState<OnNext>(null);
  const setOnNext = useCallback(
    (handler: OnNext) => setOnNextState(() => handler),
    []
  );
  const [headerContent, setHeaderContent] = useState<ReactNode>(null);
  const [middleContent, setMiddleContent] = useState<ReactNode>(null);

  const value = useMemo<StepperContextValue>(
    () => ({
      onNext,
      setOnNext,
      headerContent,
      setHeaderContent,
      middleContent,
      setMiddleContent,
    }),
    [onNext, setOnNext, headerContent, middleContent]
  );

  return (
    <StepperContext.Provider value={value}>{children}</StepperContext.Provider>
  );
};

interface StepperProps {
  steps: Step[];
  current: number;
  setCurrent: (step: number) => void;
  children: ReactNode;
  onFinalNext?: () => Promise<boolean>;
  headerAction?: ReactNode;
}

export function StepIndicator({
  step,
  index,
  current,
  isLast,
  isFailed,
}: {
  step: Step;
  index: number;
  current: number;
  isLast: boolean;
  isFailed?: boolean;
}) {
  const isCompleted = index < current;
  const isActive = index === current;
  const isError = isFailed && isActive;

  let circleClass = "border-2 bg-muted text-muted-foreground";
  if (isError) {
    circleClass =
      "border-0 bg-destructive text-primary-foreground shadow-bevel";
  } else if (isCompleted || isActive) {
    circleClass = "border-0 bg-primary text-primary-foreground shadow-bevel";
  }

  let iconContent = <span>{index + 1}</span>;
  let iconKey = "num";
  if (isError) {
    iconKey = "error";
    iconContent = <span className="font-bold">!</span>;
  } else if (isCompleted) {
    iconKey = "check";
    iconContent = <BsCheck size={24} />;
  }

  return (
    <div
      className={`flex items-center border-b border-border pb-4 ${
        isLast ? "" : "flex-1 max-sm:min-w-0"
      }`}
    >
      <div
        className={`relative flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${circleClass}`}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={iconKey}
            initial={{ opacity: 0, filter: "blur(8px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.22, ease: EASE_STANDARD }}
            className="absolute inset-0 flex items-center justify-center"
          >
            {iconContent}
          </motion.span>
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {!isCompleted && (
          <motion.span
            key="label"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: 0.2, ease: EASE_STANDARD }}
            className={`ml-2 hidden whitespace-nowrap sm:block ${
              isActive ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {step.title}
          </motion.span>
        )}
      </AnimatePresence>

      {!isLast && (
        <div className="relative mx-1 flex-1 border-t border-border sm:mx-2">
          <motion.div
            initial={false}
            animate={{ scaleX: isCompleted ? 1 : 0 }}
            transition={{ duration: 0.45, ease: EASE_STANDARD }}
            style={{ transformOrigin: "left", willChange: "transform" }}
            className="absolute -top-px right-0 left-0 h-px bg-primary"
          />
        </div>
      )}
    </div>
  );
}

export const StepperLayout: FC<StepperProps> = ({
  steps,
  current,
  setCurrent,
  children,
  onFinalNext,
  headerAction,
}) => {
  const { onNext, setOnNext, headerContent, middleContent } = useStepper();
  const [isLoading, setIsLoading] = useState(false);
  const isSubmitting = useRef(false);

  const isFinal = current === steps.length - 1;

  const handleNext = async () => {
    if (isSubmitting.current) {
      return;
    }
    isSubmitting.current = true;
    setIsLoading(true);
    try {
      let ok = true;
      if (isFinal) {
        if (onFinalNext) {
          ok = await onFinalNext();
        } else if (typeof onNext === "function") {
          ok = await onNext();
        }
      } else if (typeof onNext === "function") {
        ok = await onNext();
      }
      if (ok) {
        if (isFinal) {
          setOnNext(null);
        } else {
          setOnNext(null);
          setCurrent(Math.min(current + 1, steps.length - 1));
        }
      }
    } finally {
      isSubmitting.current = false;
      setIsLoading(false);
    }
  };

  let nextLabel: string;
  if (isLoading) {
    nextLabel = "Processing..";
  } else {
    nextLabel = steps[current].nextButtonText ?? "Next";
  }

  return (
    <div className="flex min-h-dashboard-content flex-col">
      <div className="flex h-stepper-header w-full shrink-0 items-center justify-between">
        {steps.map((step, i) => (
          <StepIndicator
            key={step.title}
            step={step}
            index={i}
            current={current}
            isLast={i === steps.length - 1}
          />
        ))}
      </div>

      <div className="flex min-h-stepper-title shrink-0 items-start justify-between gap-4 py-6">
        <div>
          <h3 className="text-left text-lg md:text-xl">
            {steps[current].title}
          </h3>
          <p className="text-muted-foreground">{steps[current].description}</p>
        </div>
        {(headerAction ?? headerContent) ? (
          <div className="shrink-0">{headerAction ?? headerContent}</div>
        ) : null}
      </div>

      <div className="flex-1 pb-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_STANDARD }}
            className="flex w-full flex-col items-center justify-start"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="sticky bottom-0 z-30 -mb-6 shrink-0 border-t border-border bg-background/90 py-4 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-y-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCurrent(Math.max(current - 1, 0))}
            disabled={current === 0 || isLoading}
          >
            <MdNavigateNext size={24} className="rotate-180" />
          </Button>
          {middleContent ? (
            <div className="flex justify-center max-sm:order-first max-sm:w-full">
              {middleContent}
            </div>
          ) : null}
          <Button
            type="button"
            onClick={handleNext}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            {nextLabel}
            {isFinal || <MdNavigateNext size={24} />}
          </Button>
        </div>
      </div>
    </div>
  );
};
