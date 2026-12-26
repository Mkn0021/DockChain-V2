"use client";

import { motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { FaArrowLeft } from "react-icons/fa";

import { confirmLeave } from "@/lib/use-unsaved-changes";
import { cn, EASE_STANDARD } from "@/lib/utils";

import Logo from "../ui/logo";
import { MenuItem } from "../ui/menu-item";
import { Separator } from "../ui/separator";

import {
  getPanelFromPath,
  PANEL_KEYS,
  PANELS,
  type NavKey,
} from "./menu-config";
import { useOrg } from "./org-provider";
import { SidebarPanel } from "./sidebar-panel";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  isMobile: boolean;
}

const panelTransition = {
  duration: 0.3,
  ease: EASE_STANDARD,
};

const getPanelX = (isActive: boolean, isRoot: boolean): number | string => {
  if (isActive) {
    return 0;
  }
  if (isRoot) {
    return "-100%";
  }
  return "100%";
};

export function Sidebar({ open, onClose, isMobile }: SidebarProps) {
  const drawerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { organization } = useOrg();
  const panel = getPanelFromPath(pathname, organization.slug);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onClose();
    }
  }, [pathname, onClose]);

  // Below lg the sidebar is a drawer: move focus in, close on Escape, and
  // hand focus back to whatever opened it.
  useEffect(() => {
    if (!(open && isMobile)) {
      return;
    }
    const opener = document.activeElement as HTMLElement | null;
    drawerRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      // Wait for the page behind to stop being inert.
      requestAnimationFrame(() => opener?.focus());
    };
  }, [open, isMobile, onClose]);

  const navigate = useCallback(
    (path: string) => {
      const href = `/${organization.slug}${path}`;
      if (href === window.location.pathname) {
        router.push(href);
        return;
      }
      confirmLeave(() => router.push(href));
    },
    [router, organization.slug]
  );

  return (
    <>
      <aside
        ref={drawerRef}
        tabIndex={-1}
        aria-label="Sidebar"
        inert={isMobile && !open}
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 shrink-0 transform border border-border bg-muted transition-transform duration-300 ease-in-out lg:static lg:transform-none lg:bg-muted/30 xl:w-72",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="mx-auto flex h-full max-h-full w-[90%] flex-col">
          <div className="flex h-dashboard-header w-full flex-col items-center justify-center gap-2">
            <Logo className="text-primary" />
            <span className="max-w-full truncate rounded-2xl bg-primary px-4 text-sm text-background">
              {organization.name}
            </span>
          </div>

          <div className="relative flex-1 overflow-hidden">
            {PANEL_KEYS.map((panelKey) => (
              <SidebarPanelContent
                key={panelKey}
                panelKey={panelKey}
                activePanel={panel}
                pathname={pathname}
                slug={organization.slug}
                onNavigate={navigate}
              />
            ))}
          </div>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
    </>
  );
}

interface SidebarPanelContentProps {
  panelKey: NavKey;
  activePanel: NavKey;
  pathname: string;
  slug: string;
  onNavigate: (path: string) => void;
}

function SidebarPanelContent({
  panelKey,
  activePanel,
  pathname,
  slug,
  onNavigate,
}: SidebarPanelContentProps) {
  const config = PANELS[panelKey];
  const isActive = activePanel === panelKey;
  const isRoot = panelKey === "app";
  const x = getPanelX(isActive, isRoot);

  return (
    <motion.div
      initial={false}
      inert={!isActive}
      aria-hidden={!isActive}
      animate={{ x }}
      transition={panelTransition}
      className="absolute inset-0 flex flex-col"
    >
      <nav aria-label={config.label} className="flex-1">
        <SidebarPanel
          items={config.items}
          pathname={pathname}
          slug={slug}
          onNavigate={onNavigate}
        />
      </nav>

      {!isRoot && (
        <>
          <Separator />
          <MenuItem
            as="button"
            icon={FaArrowLeft}
            label="Back to dashboard"
            onClick={() => onNavigate("/dashboard")}
          />
        </>
      )}
    </motion.div>
  );
}
