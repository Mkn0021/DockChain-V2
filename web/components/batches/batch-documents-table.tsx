"use client";

import Link from "next/link";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableCount,
  DataTablePagination,
  DataTableProvider,
  DataTableSearch,
  DataTableToolbar,
} from "@/components/dashboard/data-table";
import {
  useDocuments,
  type DocumentListRow,
} from "@/lib/api/queries/documents";
import { useTableParams } from "@/lib/use-table-params";
import { formatDate } from "@/lib/utils";

export function BatchDocumentsTable({
  organizationId,
  organizationSlug,
  batchId,
}: {
  organizationId: string;
  organizationSlug: string;
  batchId: string;
}) {
  const { page, pageSize, search, setPage, setPageSize, setSearch } =
    useTableParams({ defaultPageSize: 10 });

  const offset = (page - 1) * pageSize;
  const query = useDocuments(organizationId, {
    batchId,
    limit: pageSize,
    offset,
  });

  const allRows = (query.data?.data ?? []) as DocumentListRow[];
  const needle = search.trim().toLowerCase();
  const rows = needle
    ? allRows.filter(
        (r) =>
          r.id.toLowerCase().includes(needle) ||
          r.externalRef?.toLowerCase().includes(needle)
      )
    : allRows;

  const total = query.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);

  const columns = [
    {
      id: "id",
      accessorFn: (row: DocumentListRow) => row.id,
      header: "Document",
      cell: ({ row }: { row: { original: DocumentListRow } }) => (
        <Link
          href={`/${organizationSlug}/documents/${row.original.id}`}
          className="flex flex-col hover:underline"
        >
          <span className="font-mono text-sm">{row.original.id}</span>
          {row.original.externalRef ? (
            <span className="line-clamp-1 text-xs text-muted-foreground">
              {row.original.externalRef}
            </span>
          ) : null}
        </Link>
      ),
    },
    {
      id: "createdAt",
      accessorFn: (row: DocumentListRow) => row.createdAt,
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Created" />,
      cell: ({ row }: { row: { original: DocumentListRow } }) => (
        <span className="text-sm text-foreground/60">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <DataTableProvider
      search={search}
      onSearchChange={setSearch}
      isPending={query.isPending}
    >
      <DataTableToolbar>
        <DataTableSearch placeholder="Search this page…" />
        <DataTableCount total={total} unit="documents" />
      </DataTableToolbar>

      <DataTable
        data={rows}
        columns={columns as never}
        isError={query.isError}
        errorTitle="Failed to load documents"
        errorMessage={
          query.error instanceof Error ? query.error.message : undefined
        }
        onRetry={() => query.refetch()}
        emptyMessage={
          needle
            ? "No documents match your search."
            : "No documents in this batch."
        }
        skeletonRows={Math.min(pageSize, 10)}
        skeletonWidths={["w-24", "w-20"]}
        dimWhenRefetching
        isRefetching={query.isFetching && !query.isPending}
      />

      <DataTablePagination
        pagination={{
          first: firstRow,
          last: lastRow,
          total,
          pageSize,
          onPageSizeChange: setPageSize,
          currentPage: page,
          totalPages,
          onPageChange: setPage,
        }}
        unit="documents"
      />
    </DataTableProvider>
  );
}
