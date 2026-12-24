"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  SiBun,
  SiDrizzle,
  SiEthereum,
  SiNextdotjs,
  SiOpenzeppelin,
  SiPostgresql,
  SiReact,
  SiRedis,
  SiSolidity,
  SiTailwindcss,
  SiTypescript,
  SiWagmi,
} from "react-icons/si";

import { Section } from "../ui/section";

const STACK = [
  { name: "Ethereum", Icon: SiEthereum },
  { name: "Solidity", Icon: SiSolidity },
  { name: "OpenZeppelin", Icon: SiOpenzeppelin },
  { name: "wagmi", Icon: SiWagmi },
  { name: "Next.js", Icon: SiNextdotjs },
  { name: "React", Icon: SiReact },
  { name: "Tailwind CSS", Icon: SiTailwindcss },
  { name: "TypeScript", Icon: SiTypescript },
  { name: "Bun", Icon: SiBun },
  { name: "PostgreSQL", Icon: SiPostgresql },
  { name: "Drizzle", Icon: SiDrizzle },
  { name: "Redis", Icon: SiRedis },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function TechCloud() {
  const reduced = useReducedMotion();

  return (
    <Section aria-labelledby="stack-title" className="z-20">
      <motion.h2
        className="text-center text-sm font-medium text-foreground/60"
        id="stack-title"
        initial={reduced ? false : { opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        Built on open, inspectable technology
      </motion.h2>

      <ul className="mx-auto mt-8 grid max-w-5xl grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-4 lg:grid-cols-6">
        {STACK.map(({ name, Icon }, index) => (
          <motion.li
            className="group flex flex-col items-center gap-2 text-foreground/55 transition-colors duration-200 hover:text-foreground sm:flex-row sm:justify-center"
            key={name}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              delay: reduced ? 0 : index * 0.035,
              duration: 0.45,
              ease: EASE,
            }}
          >
            <motion.span
              className="inline-flex"
              whileHover={reduced ? undefined : { y: -2, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
            >
              <Icon aria-hidden="true" className="size-6 shrink-0" />
            </motion.span>
            <span className="text-sm font-semibold whitespace-nowrap sm:text-base">
              {name}
            </span>
          </motion.li>
        ))}
      </ul>
    </Section>
  );
}
