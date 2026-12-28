import { GradientBackground } from "@/components/ui/gradient-background";
import { Navbar } from "@/components/ui/navbar";

import type { ReactNode } from "react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      <GradientBackground />
      <Navbar className="absolute top-0 left-0 z-20 w-full" />
      <main className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-center gap-4 px-4 pt-28 pb-12 sm:px-6">
        {children}
      </main>
    </div>
  );
}
