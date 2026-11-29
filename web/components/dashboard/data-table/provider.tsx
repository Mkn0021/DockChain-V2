"use client";

import { cn } from "cn";
import { createContext, useContext, type ReactNode } from "react";

interface DataTableContextValue {
  search: string;
  onSearchChange?: (value: string) => void;
  isPending: boolean;
}

const DataTableContext = createContext<DataTableContextValue | null>(null);

export function useDataTableContext() {
  const ctx = useContext(DataTableContext);
  if (!ctx) {
    throw new Error(
      "DataTable components must be rendered inside DataTableProvider"
    );
  }
  return ctx;
}

interface DataTableProviderProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  isPending?: boolean;
  children: ReactNode;
  className?: string;
}

export function DataTableProvider({
  search,
  onSearchChange,
  isPending = false,
  children,
  className,
}: DataTableProviderProps) {
  return (
    <DataTableContext.Provider
      value={{ search: search ?? "", onSearchChange, isPending }}
    >
      <div className={cn("space-y-4", className)}>{children}</div>
    </DataTableContext.Provider>
  );
}
