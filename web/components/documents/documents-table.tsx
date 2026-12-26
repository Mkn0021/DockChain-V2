"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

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
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import {
  useDocuments,
  type DocumentListRow,
} from "@/lib/api/queries/documents";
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

const STATUS_TONE: Record<DocumentListRow["status"], BadgeTone> = {
  draft: "default",
  ready: "info",
  batched: "warning",
  issued: "success",
  revoked: "danger",
};

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value));

export function DocumentsTable({
  organizationId,
  organizationSlug,
}: {
  organizationId: string;
  organizationSlug: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawStatus = searchParams.get("status") ?? "";
  const status: StatusValue = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as StatusValue)
    : "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.max(
    1,
    Number(searchParams.get("pageSize") ?? "10") || 10
  );
  const search = searchParams.get("q") ?? "";

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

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
      id: "status",
      accessorFn: (row: DocumentListRow) => row.status,
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }: { row: { original: DocumentListRow } }) => (
        <StatusBadge
          label={row.original.status}
          tone={STATUS_TONE[row.original.status]}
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
      onSearchChange={(value) => updateParams({ q: value, page: "1" })}
      isPending={query.isPending}
    >
      <DataTableToolbar>
        <DataTableSearch placeholder="Search documents…" />
        <DataTableFilter
          label={activeStatusLabel}
          options={STATUS_OPTIONS}
          value={status}
          onChange={(next) => updateParams({ status: next, page: "1" })}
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
        emptyMessage="No documents yet."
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
          onPageSizeChange: (size) =>
            updateParams({ pageSize: String(size), page: "1" }),
          currentPage: page,
          totalPages,
          onPageChange: (nextPage) => updateParams({ page: String(nextPage) }),
        }}
        unit="documents"
      />
    </DataTableProvider>
  );
}
