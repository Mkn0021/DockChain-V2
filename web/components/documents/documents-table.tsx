"use client";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableCount,
  DataTableFilter,
  DataTablePagination,
  DataTableProvider,
  DataTableSearch,
  DataTableToolbar,
} from "@/components/dashboard/data-table";
import { DocumentName } from "@/components/documents/document-name";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  useDocuments,
  type DocumentListRow,
} from "@/lib/api/queries/documents";
import { DOCUMENT_STATUS_TONE } from "@/lib/status-tone";
import { useTableParams } from "@/lib/use-table-params";
import { formatDate } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "ready", label: "Ready" },
  { value: "batched", label: "Batched" },
  { value: "issued", label: "Issued" },
  { value: "revoked", label: "Revoked" },
] as const;

type StatusValue = (typeof STATUS_OPTIONS)[number]["value"];

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value));

export function DocumentsTable({
  organizationId,
  organizationSlug,
}: {
  organizationId: string;
  organizationSlug: string;
}) {
  const {
    page,
    pageSize,
    search,
    extra,
    setPage,
    setPageSize,
    setSearch,
    setExtra,
  } = useTableParams({ defaultPageSize: 10, extraKeys: ["status"] });

  const rawStatus = extra.status ?? "";
  const status: StatusValue = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as StatusValue)
    : "";

  const offset = (page - 1) * pageSize;
  const query = useDocuments(organizationId, {
    status: status ? (status as DocumentListRow["status"]) : undefined,
    limit: pageSize,
    offset,
  });

  const rows = (query.data?.data ?? []) as DocumentListRow[];
  const total = query.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);
  const activeStatusLabel =
    STATUS_OPTIONS.find((o) => o.value === status)?.label ?? "All statuses";

  const columns = [
    {
      id: "id",
      accessorFn: (row: DocumentListRow) => row.id,
      header: "Document",
      cell: ({ row }: { row: { original: DocumentListRow } }) => (
        <DocumentName
          document={row.original}
          organizationSlug={organizationSlug}
        />
      ),
    },
    {
      id: "status",
      accessorFn: (row: DocumentListRow) => row.status,
      meta: { label: "Status" },
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }: { row: { original: DocumentListRow } }) => (
        <StatusBadge
          label={row.original.status}
          tone={DOCUMENT_STATUS_TONE[row.original.status]}
        />
      ),
    },
    {
      id: "expiresAt",
      accessorFn: (row: DocumentListRow) => String(row.expiresAt ?? ""),
      header: "Expires",
      cell: ({ row }: { row: { original: DocumentListRow } }) => (
        <span className="text-sm text-foreground/60">
          {row.original.expiresAt
            ? formatDate(row.original.expiresAt)
            : "Never"}
        </span>
      ),
    },
    {
      id: "createdAt",
      accessorFn: (row: DocumentListRow) => row.createdAt,
      header: "Created",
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
        <DataTableFilter
          label={activeStatusLabel}
          options={STATUS_OPTIONS}
          value={status}
          onChange={(next) => setExtra("status", next)}
        />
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
          search.trim() || status
            ? "No documents match your filters."
            : "No documents yet."
        }
        skeletonRows={Math.min(10, pageSize)}
        skeletonWidths={["w-20", "w-16", "w-16", "w-20"]}
        bodyKey={`${status}-${page}-${search}`}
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
