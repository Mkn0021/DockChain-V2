"use client";

import { cn } from "cn";
import { ChevronDown } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { Pagination } from "@/components/ui/pagination";

import { useDataTableContext } from "./provider";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export interface PaginationState {
  first: number;
  last: number;
  total: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

interface DataTablePaginationProps {
  pagination: PaginationState;
  unit?: string;
  disabled?: boolean;
}

export function DataTablePagination({
  pagination: {
    first,
    last,
    total,
    pageSize,
    onPageSizeChange,
    currentPage,
    totalPages,
    onPageChange,
  },
  unit = "",
  disabled,
}: DataTablePaginationProps) {
  const ctx = useDataTableContext();
  const isDisabled = disabled ?? ctx.isPending;

  return (
    <div className="flex items-center justify-between gap-3 px-6 text-xs text-muted-foreground">
      <div className="flex items-center gap-3">
        <span className="text-foreground/70">
          {first}–{last} of {total}
          {unit ? ` ${unit}` : ""}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "hover:translate-y-0"
            )}
          >
            <span>{pageSize} / page</span>
            <ChevronDown className="size-3.5 opacity-50" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            matchTriggerWidth
            align="start"
            className="min-w-fit [&>*:first-child]:rounded-t-2xl"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <MenuItem
                key={size}
                size="sm"
                label={`${size} / page`}
                isActive={pageSize === size}
                onClick={() => onPageSizeChange(size)}
              />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Pagination
        className="-mr-4"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        disabled={isDisabled}
      />
    </div>
  );
}
