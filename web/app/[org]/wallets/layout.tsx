import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Wallets" };

export default function WalletsLayout({ children }: { children: ReactNode }) {
  return children;
}
