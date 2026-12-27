"use client";

import { cn } from "cn";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

import { useDataTableContext } from "./provider";

import type { ReactNode } from "react";

interface DataTableToolbarProps {
  sticky?: boolean;
  className?: string;
  children: ReactNode;
}

export function DataTableToolbar({
  sticky = false,
  className,
  children,
}: DataTableToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 max-sm:grid max-sm:grid-cols-2 sm:pr-6",
        sticky && "sticky top-0 z-20 pt-1 pb-6",
        className
      )}
    >
      {children}
    </div>
  );
}

interface DataTableSearchProps {
  placeholder?: string;
  label?: string;
  className?: string;
}

export function DataTableSearch({
  placeholder = "Search...",
  label,
  className,
}: DataTableSearchProps) {
  const { search, onSearchChange } = useDataTableContext();

  if (!onSearchChange) {
    return null;
  }

  return (
    <div className={cn("relative col-span-full w-full sm:max-w-sm", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

      <Input
        aria-label={label ?? placeholder}
        placeholder={placeholder}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        className="h-10 rounded-lg border border-border px-9 shadow-bevel ring-0 transition-colors focus-visible:border-primary/70"
      />
      {search.length > 0 && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onSearchChange("")}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          ×
        </button>
      )}
    </div>
  );
}

interface DataTableCountProps {
  total: number;
  unit?: string;
  className?: string;
}

export function DataTableCount({
  total,
  unit = "records",
  className,
}: DataTableCountProps) {
  return (
    <span
      className={cn(
        "col-span-full ml-auto shrink-0 text-sm text-muted-foreground tabular-nums",
        className
      )}
    >
      {total} {unit}
    </span>
  );
}
