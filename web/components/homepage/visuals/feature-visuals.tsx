"use client";

import { motion, type Transition } from "motion/react";
import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FaWallet } from "react-icons/fa";

import { EASE_OUT_EXPO } from "@/lib/utils";

import "./visuals.css";
import { PhoneBody } from "./phone-preview";

const EASE = [0.25, 0.1, 0.25, 1] as const;

const BADGE_TONE = {
  success: "#4ade80",
  warning: "#fbbf24",
  info: "#60a5fa",
} as const;

const tween = (duration: number, delay = 0): Transition => ({
  duration,
  delay,
  ease: EASE,
});

interface Act<S> {
  set(patch: Partial<S>): Promise<void>;
  wait(ms: number): Promise<void>;
  click(target: string): Promise<void>;
}

interface StageProps<S extends object> {
  width: number;
  height: number;
  initial: S;
  poster?: S;
  script?: (act: Act<S>) => Promise<void>;
  cursor?: { at: { x: number; y: number }; ripple?: boolean };
  className?: string;
  children: (state: S, reducedMotion: boolean, visible: boolean) => ReactNode;
}

function Stage<S extends object>({
  width,
  height,
  initial,
  poster,
  script,
  cursor,
  className,
  children,
}: StageProps<S>) {
  const [state, setState] = useState(initial);
  const [scale, setScale] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(false);
  const fitRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const fit = fitRef.current;
    if (!fit) {
      return;
    }

    const measure = () => setScale(fit.clientWidth / width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(fit);
    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const root = sceneRef.current;
    if (!root || !script || reducedMotion) {
      setState(poster ?? initial);
      setVisible(false);
      return;
    }

    let controller: AbortController | null = null;
    const reset = () => {
      setState(initial);
      if (cursor && cursorRef.current) {
        cursorRef.current.style.transform = `translate(${cursor.at.x - 4}px, ${cursor.at.y - 3}px)`;
      }
    };

    const run = async (signal: AbortSignal) => {
      const wait = (ms: number) => {
        const { promise, resolve, reject } = Promise.withResolvers<void>();
        if (signal.aborted) {
          reject(new DOMException("Stage stopped", "AbortError"));
          return promise;
        }

        const timeout = window.setTimeout(() => {
          signal.removeEventListener("abort", stop);
          resolve();
        }, ms);
        const stop = () => {
          window.clearTimeout(timeout);
          signal.removeEventListener("abort", stop);
          reject(new DOMException("Stage stopped", "AbortError"));
        };
        signal.addEventListener("abort", stop, { once: true });
        return promise;
      };

      const act: Act<S> = {
        set: (patch) => {
          if (signal.aborted) {
            return Promise.reject(
              new DOMException("Stage stopped", "AbortError")
            );
          }
          setState((current) => ({ ...current, ...patch }));
          return Promise.resolve();
        },
        wait,
        click: async (target) => {
          const element = [
            ...root.querySelectorAll<HTMLElement>("[data-target]"),
          ].find((item) => item.dataset.target === target);
          if (!element) {
            throw new Error(`Stage target "${target}" was not found`);
          }

          const bounds = element.getBoundingClientRect();
          const stageBounds = root.getBoundingClientRect();
          const x = (bounds.left + bounds.width / 2 - stageBounds.left) / scale;
          const y = (bounds.top + bounds.height / 2 - stageBounds.top) / scale;
          if (cursorRef.current) {
            cursorRef.current.style.transform = `translate(${x - 4}px, ${y - 3}px)`;
          }
          await wait(520);
          element.dataset.hover = "";
          element.dataset.pressed = "true";
          if (cursorRef.current) {
            cursorRef.current.dataset.pressed = "true";
          }
          try {
            if (cursor?.ripple) {
              const ring = document.createElement("span");
              ring.className = "fv-ripple";
              ring.style.left = `${x}px`;
              ring.style.top = `${y}px`;
              ring.addEventListener("animationend", () => ring.remove());
              root.append(ring);
            }
            await wait(100);
          } finally {
            delete element.dataset.pressed;
            delete element.dataset.hover;
            if (cursorRef.current) {
              delete cursorRef.current.dataset.pressed;
            }
          }
        },
      };

      while (!signal.aborted) {
        reset();
        try {
          await script(act);
        } catch (error) {
          if (!signal.aborted) {
            console.error("[feature-visuals] script error", error);
          }
          return;
        }
      }
    };

    const start = async () => {
      if (controller) {
        return;
      }
      controller = new AbortController();
      try {
        await run(controller.signal);
      } catch (error) {
        console.error("[feature-visuals] stage error", error);
      }
    };
    const stop = () => {
      controller?.abort();
      controller = null;
    };
    const observer = new IntersectionObserver(async ([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) {
        await start();
      } else {
        stop();
      }
    });
    observer.observe(root);

    return () => {
      observer.disconnect();
      stop();
    };
  }, [cursor, initial, poster, reducedMotion, scale, script]);

  return (
    <div
      className="fv-stage-fit"
      ref={fitRef}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <div
        className={`fv-stage${className ? ` ${className}` : ""}`}
        ref={sceneRef}
        style={{
          width,
          height,
          transform: `scale(${scale})`,
        }}
      >
        {children(state, reducedMotion, visible)}
        {cursor && !reducedMotion && (
          <div
            aria-hidden
            className="fv-cursor"
            ref={cursorRef}
            style={{
              transform: `translate(${cursor.at.x - 4}px, ${cursor.at.y - 3}px)`,
            }}
          >
            <svg viewBox="0 0 22 22">
              <path d="M4 3 18.5 9.6 11.8 11.8 9.6 18.5Z" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

function Badge({
  tone,
  children,
  reducedMotion,
}: {
  tone: "success" | "warning" | "info";
  children: string;
  reducedMotion: boolean;
}) {
  return (
    <motion.span
      animate={{
        backgroundColor: BADGE_TONE[tone],
      }}
      className="dc-badge"
      initial={false}
      transition={tween(reducedMotion ? 0 : 0.3)}
    >
      {children}
    </motion.span>
  );
}

function Button({
  off,
  className,
  reducedMotion,
  ...props
}: {
  off?: boolean;
  className?: string;
  reducedMotion: boolean;
  children: ReactNode;
  "data-target"?: string;
}) {
  return (
    <motion.span
      {...props}
      animate={{ opacity: off ? 0.4 : 1 }}
      className={`dc-button${className ? ` ${className}` : ""}`}
      data-off={off || undefined}
      initial={false}
      transition={tween(reducedMotion ? 0 : 0.3)}
    />
  );
}

interface SignState {
  signed: boolean;
  asking: boolean;
}

const signScript = async (a: Act<SignState>) => {
  await a.wait(1200);
  await a.click("open");
  await a.set({ asking: true });
  await a.wait(900);
  await a.click("approve");
  await a.set({ asking: false, signed: true });
  await a.wait(2600);
};

export function SignVisual() {
  return (
    <Stage<SignState>
      cursor={{ at: { x: 290, y: 300 }, ripple: true }}
      height={340}
      initial={{ signed: false, asking: false }}
      poster={{ signed: true, asking: false }}
      script={signScript}
      width={340}
    >
      {({ signed, asking }, reducedMotion) => (
        <>
          <div className="fv-card fv-card--sign">
            <div className="fv-strong">Spring 2026 cohort</div>
            <div className="fv-muted">128 documents</div>
            <div className="fv-foot">
              <Badge
                reducedMotion={reducedMotion}
                tone={signed ? "info" : "warning"}
              >
                {signed ? "Signed" : "Awaiting signature"}
              </Badge>
              <Button
                data-target="open"
                off={signed}
                reducedMotion={reducedMotion}
              >
                Sign batch
              </Button>
            </div>
          </div>
          <motion.div
            animate={{ opacity: asking ? 1 : 0, y: asking ? 0 : 20 }}
            className="fv-card fv-card--wallet"
            initial={false}
            transition={{
              opacity: tween(0.25),
              y: {
                duration: reducedMotion ? 0 : 0.4,
                ease: EASE_OUT_EXPO,
              },
            }}
          >
            <div className="fv-strong">
              <FaWallet /> Your wallet
            </div>
            <div className="fv-muted">
              Anchor · <span className="dc-mono">0x8f3a…c21b</span>
            </div>
            <Button
              className="dc-button--stacked"
              data-target="approve"
              reducedMotion={reducedMotion}
            >
              Sign
            </Button>
          </motion.div>
        </>
      )}
    </Stage>
  );
}

interface AnchorState {
  level: number;
}

const anchorScript = async (a: Act<AnchorState>) => {
  await a.wait(600);
  for (const level of [1, 2, 3]) {
    await a.set({ level });
    await a.wait(900);
  }
  await a.wait(2400);
};

const LINKS = [
  ["M50 72V92H90V112", 1],
  ["M130 72V92H90V112", 1],
  ["M210 72V92H250V112", 1],
  ["M290 72V92H250V112", 1],
  ["M90 148V168H170V188", 2],
  ["M250 148V168H170V188", 2],
  ["M170 224V252", 3],
] as const;

function Node({
  on,
  root,
  children,
  left,
  top,
  width,
  reducedMotion,
}: {
  on: boolean;
  root?: boolean;
  children: ReactNode;
  left: number;
  top: number;
  width: number;
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      animate={{
        borderColor: on ? "rgba(147,197,253,0.85)" : "rgba(255,255,255,0.22)",
        color: on ? "#fff" : "#8b90a0",
        backgroundColor: on && root ? "#0063f7" : "#121216",
        fontWeight: on && root ? 600 : 400,
      }}
      className="fv-node"
      initial={false}
      style={{ left, top, width }}
      transition={tween(reducedMotion ? 0 : 0.3, reducedMotion ? 0 : 0.3)}
    >
      {children}
    </motion.div>
  );
}

export function AnchorVisual() {
  return (
    <Stage<AnchorState>
      height={340}
      initial={{ level: 0 }}
      poster={{ level: 3 }}
      script={anchorScript}
      width={340}
    >
      {({ level }, reducedMotion) => (
        <>
          <svg
            className="fv-lines"
            height="340"
            viewBox="0 0 340 340"
            width="340"
          >
            {LINKS.map(([d, at]) => (
              <motion.path
                animate={{ pathLength: level >= at ? 1 : 0 }}
                d={d}
                initial={false}
                key={d}
                transition={tween(reducedMotion ? 0 : 0.6)}
              />
            ))}
          </svg>
          {[20, 100, 180, 260].map((left, i) => (
            <Node
              key={left}
              left={left}
              on
              top={36}
              width={60}
              reducedMotion={reducedMotion}
            >
              Doc {i + 1}
            </Node>
          ))}
          {[60, 220].map((left) => (
            <Node
              key={left}
              left={left}
              on={level >= 1}
              top={112}
              width={60}
              reducedMotion={reducedMotion}
            >
              Hash
            </Node>
          ))}
          <Node
            left={110}
            on={level >= 2}
            root
            top={188}
            width={120}
            reducedMotion={reducedMotion}
          >
            Merkle root
          </Node>
          <motion.div
            animate={{ opacity: level >= 3 ? 1 : 0.45 }}
            className="fv-chain"
            initial={false}
            transition={tween(reducedMotion ? 0 : 0.4, reducedMotion ? 0 : 0.4)}
          >
            <div>
              <div className="fv-strong">DocumentRegistry</div>
              <div className="fv-muted">Anchored on-chain</div>
            </div>
            <Badge reducedMotion={reducedMotion} tone="success">
              Confirmed
            </Badge>
          </motion.div>
        </>
      )}
    </Stage>
  );
}

interface VerifyState {
  step: "scan" | "valid";
}

const verifyScript = async (a: Act<VerifyState>) => {
  await a.wait(2200);
  await a.set({ step: "valid" });
  await a.wait(3400);
};

export function VerifyVisual() {
  return (
    <Stage<VerifyState>
      className="fv-stage--verify"
      height={340}
      initial={{ step: "scan" }}
      poster={{ step: "valid" }}
      script={verifyScript}
      width={340}
    >
      {({ step }, reducedMotion, visible) => (
        <PhoneBody className="fv-phone">
          <motion.div
            animate={{ opacity: step === "valid" ? 0 : 1 }}
            className="fv-screen fv-scan"
            initial={false}
            transition={tween(reducedMotion ? 0 : 0.35)}
          >
            <div className="fv-qr">
              <Image
                alt=""
                className="fv-qr-image"
                height={116}
                src="/verify-qr.svg"
                width={116}
              />
              <motion.b
                animate={{ top: !visible || reducedMotion ? 8 : 121 }}
                className="fv-scanline"
                initial={{ top: 8 }}
                transition={{
                  duration: reducedMotion || !visible ? 0 : 1.4,
                  ease: "easeInOut",
                  repeat: reducedMotion || !visible ? 0 : Infinity,
                  repeatType: "reverse",
                }}
              />
            </div>
            <div>Scan to verify</div>
          </motion.div>
          <motion.div
            animate={{ opacity: step === "valid" ? 1 : 0 }}
            className="fv-screen fv-result"
            initial={false}
            transition={tween(reducedMotion ? 0 : 0.35)}
          >
            <div className="fv-shield">✓</div>
            <div className="fv-title">Verified</div>
            <dl>
              <dt>Issuer</dt>
              <dd>Northstar University</dd>
              <dt>Revocation</dt>
              <dd>Not revoked</dd>
            </dl>
          </motion.div>
        </PhoneBody>
      )}
    </Stage>
  );
}
