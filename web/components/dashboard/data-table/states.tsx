"use client";

import { cn } from "cn";

import { PageError } from "@/components/settings/page-states";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

const DEFAULT_SKELETON_WIDTHS = ["w-24", "w-16", "w-20", "w-28", "w-12"];

export function DataTableSkeleton({
  rows,
  columns,
  widths,
}: {
  rows: number;
  columns: number;
  widths?: string[];
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <TableRow key={`skeleton-${rowIndex}`}>
          {Array.from({ length: columns }).map((__, colIndex) => (
            <TableCell
              key={`skeleton-${rowIndex}-${colIndex}`}
              className="px-6 py-4 @max-2xl:block @max-2xl:px-4 @max-2xl:py-1.5"
            >
              <Skeleton
                className={cn(
                  "h-4",
                  widths?.[colIndex] ??
                    DEFAULT_SKELETON_WIDTHS[
                      colIndex % DEFAULT_SKELETON_WIDTHS.length
                    ]
                )}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function DataTableEmpty({
  colSpan,
  message = "Nothing here yet.",
}: {
  colSpan: number;
  message?: string;
}) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        className="h-24 px-6 text-center text-sm text-muted-foreground @max-2xl:block @max-2xl:content-center"
      >
        {message}
      </TableCell>
    </TableRow>
  );
}

export function DataTableError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message?: string;
  onRetry?: () => void;
}) {
  return <PageError title={title} message={message} onRetry={onRetry} />;
}
