"use client";

import { useCallback, useState, type ReactNode } from "react";

import { DashboardHeader } from "./dashboard-header";
import { PageTransition } from "./page-transition";
import { Sidebar } from "./sidebar";

export function DashboardShell({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="flex h-dvh bg-background">
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden dashboard-canvas">
        <DashboardHeader
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />
        <div className="w-full flex-1 overflow-auto px-6 md:px-12 lg:px-20">
          <PageTransition>{children}</PageTransition>
        </div>
      </div>
    </div>
  );
}
