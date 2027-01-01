"use client";

import { useCallback, useState, type ReactNode } from "react";

import { useMediaQuery } from "@/lib/use-media-query";

import { DashboardHeader } from "./dashboard-header";
import { PageTransition } from "./page-transition";
import { Sidebar } from "./sidebar";
import { UnsavedChangesDialog } from "./unsaved-changes-dialog";

export function DashboardShell({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const isMobile = useMediaQuery("(max-width: 1023px)");

  return (
    <div className="flex h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only z-60 rounded-md bg-background px-4 py-2 text-sm font-medium shadow-bevel focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <Sidebar open={sidebarOpen} onClose={closeSidebar} isMobile={isMobile} />
      <div
        inert={isMobile && sidebarOpen}
        className="relative flex min-w-0 flex-1 flex-col overflow-hidden dashboard-canvas"
      >
        <DashboardHeader
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full flex-1 overflow-auto px-6 outline-none md:px-12 lg:px-20"
        >
          <div className="pb-6">
            <PageTransition>{children}</PageTransition>
          </div>
        </main>
      </div>
      <UnsavedChangesDialog />
    </div>
  );
}
