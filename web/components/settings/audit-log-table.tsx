"use client";

import { useState } from "react";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableCount,
  DataTableFilter,
  DataTablePagination,
  DataTableProvider,
  DataTableToolbar,
} from "@/components/dashboard/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useAuditLogs, type AuditLogRow } from "@/lib/api/queries/audit-logs";
import { useTableParams } from "@/lib/use-table-params";
import { formatDate } from "@/lib/utils";

const TARGET_TYPES = [
  { value: "", label: "All targets" },
  { value: "document", label: "Document" },
  { value: "batch", label: "Batch" },
  { value: "settings", label: "Settings" },
  { value: "webhook", label: "Webhook" },
  { value: "wallet", label: "Wallet" },
  { value: "member", label: "Member" },
  { value: "template", label: "Template" },
] as const;

const ACTOR_TYPE_TONE: Record<string, BadgeTone> = {
  user: "default",
  api_key: "info",
  system: "warning",
  wallet: "success",
};

function getColumns(setSelectedLog: (log: AuditLogRow) => void) {
  return [
    {
      id: "createdAt",
      accessorFn: (row: AuditLogRow) => row.createdAt,
      header: "Time",
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <button
          type="button"
          onClick={() => setSelectedLog(row.original)}
          className="text-left text-sm whitespace-nowrap text-foreground/60 hover:underline"
        >
          {formatDate(row.original.createdAt)}
        </button>
      ),
    },
    {
      id: "actorType",
      accessorFn: (row: AuditLogRow) => row.actorType,
      header: "Actor",
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <button
          type="button"
          onClick={() => setSelectedLog(row.original)}
          className="text-left"
        >
          <StatusBadge
            label={row.original.actorType}
            tone={ACTOR_TYPE_TONE[row.original.actorType] ?? "default"}
          />
        </button>
      ),
    },
    {
      id: "action",
      accessorFn: (row: AuditLogRow) => row.action,
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Action" />,
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <button
          type="button"
          onClick={() => setSelectedLog(row.original)}
          className="text-left font-mono text-sm font-medium hover:underline"
        >
          {row.original.action}
        </button>
      ),
    },
    {
      id: "target",
      accessorFn: (row: AuditLogRow) => row.targetType,
      header: "Target",
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <button
          type="button"
          onClick={() => setSelectedLog(row.original)}
          className="flex flex-col text-left text-sm hover:underline"
        >
          <span className="capitalize">{row.original.targetType}</span>
          {row.original.targetId ? (
            <span className="max-w-30 truncate font-mono text-xs text-muted-foreground">
              {row.original.targetId}
            </span>
          ) : null}
        </button>
      ),
    },
    {
      id: "ip",
      accessorFn: (row: AuditLogRow) => row.ip,
      header: "IP",
      cell: ({ row }: { row: { original: AuditLogRow } }) =>
        row.original.ip ? (
          <button
            type="button"
            onClick={() => setSelectedLog(row.original)}
            className="text-left text-sm text-foreground/60 hover:underline"
          >
            {row.original.ip}
          </button>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        ),
    },
  ];
}

function AuditLogDetailsDialog({
  selectedLog,
  onClose,
}: {
  selectedLog: AuditLogRow | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!selectedLog} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-full max-w-2xl">
        <DialogHeader>
          <DialogTitle>Audit Log Details</DialogTitle>
          <DialogDescription>
            {selectedLog && formatDate(selectedLog.createdAt)} ·{" "}
            {selectedLog?.action}
          </DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="min-w-0">
              <span className="text-muted-foreground">Actor ID</span>
              <p className="truncate font-mono">
                {selectedLog?.actorId || "—"}
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-muted-foreground">Request ID</span>
              <p className="truncate font-mono">
                {selectedLog?.requestId || "—"}
              </p>
            </div>
          </div>
          <div className="min-w-0">
            <span className="mb-2 block text-sm text-muted-foreground">
              Metadata
            </span>
            <pre className="max-h-64 w-full overflow-auto rounded-lg border bg-muted p-4 font-mono text-xs wrap-break-word whitespace-pre-wrap">
              {JSON.stringify(selectedLog?.metadata, null, 2) || "{}"}
            </pre>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AuditLogToolbar({
  activeTargetLabel,
  targetType,
  action,
  actorId,
  targetId,
  total,
  onChange,
}: {
  activeTargetLabel: string;
  targetType: string;
  action: string;
  actorId: string;
  targetId: string;
  total: number;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <DataTableToolbar>
      <DataTableFilter
        label={activeTargetLabel}
        options={TARGET_TYPES}
        value={targetType}
        onChange={(val) => onChange("targetType", val)}
      />
      <Input
        placeholder="Filter by action…"
        value={action}
        onChange={(e) => onChange("action", e.target.value)}
        className="h-table-toolbar w-45"
      />
      <Input
        placeholder="Actor ID…"
        value={actorId}
        onChange={(e) => onChange("actorId", e.target.value)}
        className="h-table-toolbar w-35"
      />
      <Input
        placeholder="Target ID…"
        value={targetId}
        onChange={(e) => onChange("targetId", e.target.value)}
        className="h-table-toolbar w-35"
      />
      <DataTableCount total={total} unit="logs" />
    </DataTableToolbar>
  );
}

interface AuditLogTableContentProps {
  organizationId: string;
  page: number;
  pageSize: number;
  search: string;
  extra: Record<string, string>;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setExtra: (key: string, value: string) => void;
}

function hasAuditLogFilters(
  targetType: string,
  action: string,
  actorId: string,
  targetId: string,
  search: string
) {
  return [targetType, action, actorId, targetId, search].some(Boolean);
}

function AuditLogTableContent({
  organizationId,
  page,
  pageSize,
  search,
  extra,
  setPage,
  setPageSize,
  setExtra,
}: AuditLogTableContentProps) {
  const targetType = extra.targetType ?? "";
  const action = extra.action ?? "";
  const actorId = extra.actorId ?? "";
  const targetId = extra.targetId ?? "";

  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

  const offset = (page - 1) * pageSize;
  const query = useAuditLogs(organizationId, {
    limit: pageSize,
    offset,
    targetType: targetType || undefined,
    action: action || undefined,
    actorId: actorId || undefined,
    targetId: targetId || undefined,
  });

  const rows = query.data?.data ?? [];
  const total = query.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);

  const activeTargetLabel =
    TARGET_TYPES.find((o) => o.value === targetType)?.label ?? "All targets";

  const hasFilters = hasAuditLogFilters(
    targetType,
    action,
    actorId,
    targetId,
    search
  );

  const errorMessage =
    query.error instanceof Error ? query.error.message : undefined;

  return (
    <>
      <DataTableProvider
        search={search}
        onSearchChange={(value) => setExtra("q", value)}
        isPending={query.isPending}
      >
        <AuditLogToolbar
          activeTargetLabel={activeTargetLabel}
          action={action}
          actorId={actorId}
          targetId={targetId}
          targetType={targetType}
          total={total}
          onChange={setExtra}
        />

        <DataTable
          data={rows}
          columns={getColumns(setSelectedLog) as never}
          isError={query.isError}
          errorTitle="Failed to load audit logs"
          errorMessage={errorMessage}
          onRetry={() => query.refetch()}
          emptyMessage={
            hasFilters
              ? "No audit logs match your filters."
              : "No audit logs found."
          }
          skeletonRows={10}
          skeletonWidths={["w-32", "w-20", "w-32", "w-24", "w-20"]}
          bodyKey={`${targetType}-${action}-${actorId}-${targetId}-${page}-${search}`}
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
          unit="logs"
        />
      </DataTableProvider>

      <AuditLogDetailsDialog
        selectedLog={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </>
  );
}

export function AuditLogTable({ organizationId }: { organizationId: string }) {
  const { page, pageSize, search, extra, setPage, setPageSize, setExtra } =
    useTableParams({
      defaultPageSize: 20,
      extraKeys: ["targetType", "action", "actorId", "targetId"],
    });

  return (
    <AuditLogTableContent
      organizationId={organizationId}
      page={page}
      pageSize={pageSize}
      search={search}
      extra={extra}
      setPage={setPage}
      setPageSize={setPageSize}
      setExtra={setExtra}
    />
  );
}
