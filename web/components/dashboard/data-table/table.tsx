"use client";

import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  flexRender,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import { cn } from "cn";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EASE_STANDARD } from "@/lib/utils";

import { useDataTableContext } from "./provider";
import { DataTableEmpty, DataTableError, DataTableSkeleton } from "./states";

import type { ComponentType, ReactNode } from "react";

export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

const SORT_ICONS = { asc: ArrowUp, desc: ArrowDown } as const;

const BODY_VARIANTS = {
  enter: { opacity: 0, filter: "blur(6px)" },
  center: {
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: 0.22, ease: EASE_STANDARD },
  },
  exit: {
    opacity: 0,
    filter: "blur(4px)",
    transition: { duration: 0.12 },
  },
};

const MotionTableBody = motion.create(TableBody);

function DefaultAnimatedBody({ children }: { children: ReactNode }) {
  return (
    <MotionTableBody
      variants={BODY_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
    >
      {children}
    </MotionTableBody>
  );
}

function ariaSortFor(column: {
  getIsSorted: () => false | "asc" | "desc";
}): "ascending" | "descending" | "none" {
  const sorted = column.getIsSorted();
  if (sorted === "asc") {
    return "ascending";
  }
  if (sorted === "desc") {
    return "descending";
  }
  return "none";
}

export function DataTableColumnHeader({
  column,
  title,
  className,
}: {
  column: {
    getIsSorted: () => false | "asc" | "desc";
    getCanSort: () => boolean;
    getToggleSortingHandler: () => ((event: unknown) => void) | undefined;
  };
  title: string;
  className?: string;
}) {
  const sorted = column.getIsSorted();
  const Icon = sorted ? SORT_ICONS[sorted] : ArrowUpDown;

  if (!column.getCanSort()) {
    return (
      <span className={cn("text-sm font-medium", className)}>{title}</span>
    );
  }

  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      className="-ml-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium hover:bg-muted"
    >
      {title}
      <Icon className="size-3.5 text-muted-foreground" />
    </button>
  );
}

interface DataTableProps<T extends RowData> {
  data: T[];
  columns: ColumnDef<typeof dataTableFeatures, T>[];
  isRefetching?: boolean;
  isError?: boolean;
  errorTitle?: string;
  errorMessage?: string;
  onRetry?: () => void;
  emptyMessage?: string;
  emptyState?: ReactNode;
  skeletonRows?: number;
  skeletonWidths?: string[];
  dimWhenRefetching?: boolean;
  bodyComponent?: ComponentType<{ children: ReactNode }>;
  bodyKey?: string;
  className?: string;
}

export function DataTable<T extends RowData>({
  data,
  columns,
  isRefetching = false,
  isError = false,
  errorTitle = "Failed to load data",
  errorMessage,
  onRetry,
  emptyMessage = "Nothing here yet.",
  emptyState,
  skeletonRows = 5,
  skeletonWidths,
  dimWhenRefetching = false,
  bodyComponent: BodyComponent = DefaultAnimatedBody,
  bodyKey = "body",
  className,
}: DataTableProps<T>) {
  const { search, onSearchChange, isPending } = useDataTableContext();

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    globalFilterFn: "includesString",
    state: { globalFilter: search },
    onGlobalFilterChange: (updater) => {
      const next = typeof updater === "function" ? updater(search) : updater;
      onSearchChange?.(String(next ?? ""));
    },
  });

  const { rows } = table.getRowModel();

  let bodyContent: ReactNode;

  if (isError) {
    bodyContent = (
      <TableRow>
        <TableCell colSpan={columns.length} className="p-0 @max-2xl:block">
          <DataTableError
            title={errorTitle}
            message={errorMessage}
            onRetry={onRetry}
          />
        </TableCell>
      </TableRow>
    );
  } else if (isPending) {
    bodyContent = (
      <DataTableSkeleton
        rows={skeletonRows}
        columns={columns.length}
        widths={skeletonWidths}
      />
    );
  } else if (rows.length === 0) {
    bodyContent = emptyState ? (
      <TableRow>
        <TableCell colSpan={columns.length} className="p-0 @max-2xl:block">
          {emptyState}
        </TableCell>
      </TableRow>
    ) : (
      <DataTableEmpty colSpan={columns.length} message={emptyMessage} />
    );
  } else {
    bodyContent = rows.map((row) => (
      <TableRow key={row.id} className="@max-2xl:relative @max-2xl:py-3">
        {row.getAllCells().map((cell, index) => {
          const { header, meta } = cell.column.columnDef;
          const label =
            typeof header === "string"
              ? header
              : (meta as { label?: string } | undefined)?.label;
          const isTitle = index === 0;
          const isActions = cell.column.id === "actions";

          return (
            <TableCell
              key={cell.id}
              className={cn(
                "px-6 py-4",
                isTitle &&
                  "@max-2xl:block @max-2xl:py-1 @max-2xl:pr-14 @max-2xl:pl-4",
                isActions &&
                  "@max-2xl:absolute @max-2xl:top-2 @max-2xl:right-2 @max-2xl:p-0",
                !(isTitle || isActions) &&
                  "@max-2xl:flex @max-2xl:items-center @max-2xl:justify-between @max-2xl:gap-4 @max-2xl:px-4 @max-2xl:py-1"
              )}
            >
              {isTitle || isActions ? null : (
                <span className="hidden shrink-0 text-xs text-muted-foreground @max-2xl:block">
                  {label}
                </span>
              )}
              <div
                className={cn(
                  "contents @max-2xl:block @max-2xl:min-w-0 @max-2xl:wrap-anywhere @max-2xl:whitespace-normal",
                  !isTitle && "@max-2xl:text-right"
                )}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </div>
            </TableCell>
          );
        })}
      </TableRow>
    ));
  }

  return (
    <div
      className={cn(
        "@container overflow-hidden rounded-md border border-border bg-card transition-opacity",
        dimWhenRefetching && isRefetching && !isPending && "opacity-60",
        className
      )}
    >
      <Table className="@max-2xl:block @max-2xl:[&_tbody]:block @max-2xl:[&_tbody_tr]:block">
        <TableHeader className="@max-2xl:hidden">
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((header) => (
                <TableHead
                  key={header.id}
                  aria-sort={
                    header.column.getCanSort()
                      ? ariaSortFor(header.column)
                      : undefined
                  }
                  className="h-table-head border-b px-6"
                >
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext()
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <AnimatePresence mode="wait" initial={false}>
          <BodyComponent key={bodyKey}>{bodyContent}</BodyComponent>
        </AnimatePresence>
      </Table>
    </div>
  );
}
