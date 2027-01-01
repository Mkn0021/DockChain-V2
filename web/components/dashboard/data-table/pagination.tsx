"use client";

import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";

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
    <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground sm:justify-between sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-foreground/70">
          {first}–{last} of {total}
          {unit ? ` ${unit}` : ""}
        </span>
        <Select
          value={pageSize}
          options={PAGE_SIZE_OPTIONS.map((size) => ({
            value: size,
            label: `${size} / page`,
          }))}
          onValueChange={onPageSizeChange}
          buttonSize="sm"
          className="w-auto"
          contentClassName="min-w-fit"
        />
      </div>

      <Pagination
        className="sm:-mr-4 max-sm:[&_svg]:size-7"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        disabled={isDisabled}
      />
    </div>
  );
}
