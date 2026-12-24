"use client";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useState } from "react";
import { FaBars, FaTimes } from "react-icons/fa";

import Logo from "../ui/logo";

import { Section } from "./section";

interface NavbarProps {
  className?: string;
  children?: React.ReactNode;
}

export const Navbar: React.FC<NavbarProps> = ({ className, children }) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <Section
      as="nav"
      className={cn(
        "relative flex h-navbar w-full flex-row items-center justify-between py-8 text-white",
        className
      )}
    >
      <Logo />
      {children && (
        <>
          <div className="hidden gap-4 md:flex">{children}</div>
          <button
            aria-controls="mobile-menu"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-11 cursor-pointer place-items-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            {open ? (
              <FaTimes className="size-8" />
            ) : (
              <FaBars className="size-8" />
            )}
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="absolute inset-x-0 top-full z-50 flex flex-col gap-3 border-b border-white/10 bg-black px-6 pt-2 pb-6 md:hidden"
                exit={{ opacity: 0, y: -8 }}
                id="mobile-menu"
                initial={{ opacity: 0, y: -8 }}
                onClick={() => setOpen(false)}
                transition={{ duration: 0.2 }}
              >
                {children}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </Section>
  );
};
