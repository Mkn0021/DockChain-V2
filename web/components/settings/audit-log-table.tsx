"use client";

import { useEffect, useState } from "react";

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
        <span className="text-sm whitespace-nowrap text-foreground/60">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actorType",
      accessorFn: (row: AuditLogRow) => row.actorType,
      header: "Actor",
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <span className="text-left">
          <StatusBadge
            label={row.original.actorType}
            tone={ACTOR_TYPE_TONE[row.original.actorType] ?? "default"}
          />
        </span>
      ),
    },
    {
      id: "action",
      accessorFn: (row: AuditLogRow) => row.action,
      meta: { label: "Action" },
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Action" />,
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <span className="text-left font-mono text-sm font-medium">
          {row.original.action}
        </span>
      ),
    },
    {
      id: "target",
      accessorFn: (row: AuditLogRow) => row.targetType,
      header: "Target",
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <span className="flex flex-col text-left text-sm">
          <span className="capitalize">{row.original.targetType}</span>
          {row.original.targetId ? (
            <span className="max-w-30 truncate font-mono text-xs text-muted-foreground">
              {row.original.targetId}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "ip",
      accessorFn: (row: AuditLogRow) => row.ip,
      header: "IP",
      cell: ({ row }: { row: { original: AuditLogRow } }) =>
        row.original.ip ? (
          <span className="text-left text-sm text-foreground/60">
            {row.original.ip}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        ),
    },
    {
      id: "details",
      header: "",
      cell: ({ row }: { row: { original: AuditLogRow } }) => (
        <button
          type="button"
          onClick={() => setSelectedLog(row.original)}
          aria-label={`View details of ${row.original.action}`}
          className="text-sm font-medium text-primary hover:underline"
        >
          Details
        </button>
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
      <DialogContent className="sm:max-w-2xl">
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

// Waits for a pause in typing before querying.
function FilterInput({
  label,
  value,
  onCommit,
  ...props
}: {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  placeholder: string;
  className: string;
}) {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  if (value !== committed) {
    setCommitted(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft === value) {
      return;
    }
    const timer = setTimeout(() => onCommit(draft), 350);
    return () => clearTimeout(timer);
  }, [draft, value, onCommit]);

  return (
    <Input
      {...props}
      aria-label={label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
    />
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
      <FilterInput
        label="Filter by action"
        placeholder="Filter by action…"
        value={action}
        onCommit={(value) => onChange("action", value)}
        className="h-table-toolbar w-full max-sm:px-3 sm:w-45"
      />
      <FilterInput
        label="Filter by actor ID"
        placeholder="Actor ID…"
        value={actorId}
        onCommit={(value) => onChange("actorId", value)}
        className="h-table-toolbar w-full max-sm:px-3 sm:w-35"
      />
      <FilterInput
        label="Filter by target ID"
        placeholder="Target ID…"
        value={targetId}
        onCommit={(value) => onChange("targetId", value)}
        className="h-table-toolbar w-full max-sm:px-3 sm:w-35"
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
          skeletonWidths={["w-32", "w-20", "w-32", "w-24", "w-20", "w-12"]}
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
