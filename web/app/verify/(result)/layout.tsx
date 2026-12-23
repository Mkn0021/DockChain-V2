import { Navbar } from "@/components/ui/navbar";

import type { ReactNode } from "react";

export default function VerifyResultLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="dashboard-canvas relative min-h-dvh w-full overflow-hidden">
      <Navbar className="absolute top-2 left-0 z-20 w-full text-primary" />
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-7xl flex-col gap-8 px-6 pt-28 pb-12 md:px-12 lg:px-20">
        {children}
      </main>
    </div>
  );
}
