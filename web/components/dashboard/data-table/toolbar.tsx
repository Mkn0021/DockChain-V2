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
  sticky = true,
  className,
  children,
}: DataTableToolbarProps) {
  return (
    <div
      className={cn(
        "flex items-end gap-3 pr-6",
        sticky &&
          "sticky top-0 z-10 bg-linear-to-b from-background from-70% to-transparent pt-1 pb-6",
        className
      )}
    >
      {children}
    </div>
  );
}

interface DataTableSearchProps {
  placeholder?: string;
  className?: string;
}

export function DataTableSearch({
  placeholder = "Search…",
  className,
}: DataTableSearchProps) {
  const { search, onSearchChange } = useDataTableContext();

  if (onSearchChange === undefined) {
    return null;
  }

  return (
    <div className={className ?? "relative w-full max-w-sm"}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground transition-colors duration-300 peer-focus-visible:text-foreground" />
      <Input
        placeholder={placeholder}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        className="peer rounded-md pl-9 transition-[border-color,box-shadow,background-color,transform] duration-300 ease-out hover:border-input hover:shadow-md focus-visible:shadow-md"
      />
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
    <span className={cn("ml-auto text-sm text-foreground/80", className)}>
      {total} {unit}
    </span>
  );
}
