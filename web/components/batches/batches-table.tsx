"use client";

import { FileText, MoreHorizontal, RotateCcw, XCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { FormAlert } from "@/components/auth/form-alert";
import {
  DataTable,
  DataTableColumnHeader,
  DataTableCount,
  DataTableFilter,
  DataTablePagination,
  DataTableProvider,
  DataTableToolbar,
} from "@/components/dashboard/data-table";
import { toast } from "@/components/providers/toast-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import {
  useBatches,
  useCancelBatch,
  useRetryBatch,
  type BatchListRow,
} from "@/lib/api/queries/batches";
import { useWallets } from "@/lib/api/queries/wallets";
import { can } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "awaiting_signature", label: "Awaiting signature" },
  { value: "signed", label: "Signed" },
  { value: "submitted", label: "Submitted" },
  { value: "confirmed", label: "Confirmed" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type StatusValue = (typeof STATUS_OPTIONS)[number]["value"];
const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((o) => o.value));

const STATUS_TONE: Record<BatchListRow["status"], BadgeTone> = {
  open: "default",
  awaiting_signature: "warning",
  signed: "info",
  submitted: "info",
  confirmed: "success",
  failed: "danger",
  cancelled: "default",
};

function readStatus(raw: string): StatusValue {
  return VALID_STATUSES.has(raw) ? (raw as StatusValue) : "";
}

function readPositiveInt(raw: string | null, fallback: number): number {
  const parsed = Number(raw ?? "");
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : fallback;
}

function buildWalletOptions(wallets: { id: string; label: string }[]) {
  return [
    { value: "", label: "All wallets" },
    ...wallets.map((w) => ({ value: w.id, label: w.label })),
  ];
}

function buildWalletLabelMap(wallets: { id: string; label: string }[]) {
  return new Map(wallets.map((w) => [w.id, w.label]));
}

function buildColumns({
  organizationSlug,
  walletLabelById,
  canSign,
  canCancel,
  onCancel,
  onRetry,
  busy,
}: {
  organizationSlug: string;
  walletLabelById: Map<string, string>;
  canSign: boolean;
  canCancel: boolean;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  busy: boolean;
}) {
  return [
    {
      id: "id",
      accessorFn: (row: BatchListRow) => row.id,
      header: "Batch",
      cell: ({ row }: { row: { original: BatchListRow } }) => (
        <Link
          href={`/${organizationSlug}/batches/${row.original.id}`}
          className="font-mono text-sm hover:underline"
        >
          {row.original.id}
        </Link>
      ),
    },
    {
      id: "wallet",
      accessorFn: (row: BatchListRow) =>
        walletLabelById.get(row.issuerWalletId) ?? row.issuerWalletId,
      header: "Wallet",
      cell: ({ row }: { row: { original: BatchListRow } }) => (
        <span className="text-sm text-foreground/60">
          {walletLabelById.get(row.original.issuerWalletId) ??
            row.original.issuerWalletId}
        </span>
      ),
    },
    {
      id: "leafCount",
      accessorFn: (row: BatchListRow) => row.leafCount ?? 0,
      header: "Documents",
      cell: ({ row }: { row: { original: BatchListRow } }) => (
        <span className="text-sm text-foreground/60">
          {row.original.leafCount ?? "—"}
        </span>
      ),
    },
    {
      id: "status",
      accessorFn: (row: BatchListRow) => row.status,
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }: { row: { original: BatchListRow } }) => (
        <StatusBadge
          label={row.original.status.replaceAll("_", " ")}
          tone={STATUS_TONE[row.original.status]}
        />
      ),
    },
    {
      id: "sealedAt",
      accessorFn: (row: BatchListRow) => String(row.sealedAt ?? ""),
      header: "Sealed",
      cell: ({ row }: { row: { original: BatchListRow } }) => (
        <span className="text-sm text-foreground/60">
          {row.original.sealedAt ? formatDate(row.original.sealedAt) : "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: { row: { original: BatchListRow } }) => (
        <BatchActionsMenu
          batch={row.original}
          organizationSlug={organizationSlug}
          canSign={canSign}
          canCancel={canCancel}
          onCancel={onCancel}
          onRetry={onRetry}
          busy={busy}
        />
      ),
    },
  ];
}

function BatchActionsMenu({
  batch,
  organizationSlug,
  canSign,
  canCancel,
  onCancel,
  onRetry,
  busy,
}: {
  batch: BatchListRow;
  organizationSlug: string;
  canSign: boolean;
  canCancel: boolean;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);

  const showSign = canSign && batch.status === "awaiting_signature";
  const showCancel = canCancel && batch.status === "awaiting_signature";
  const showRetry = canSign && batch.status === "failed";

  if (!showSign && !showCancel && !showRetry) {
    return null;
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label="Actions"
        className="inline-flex size-8 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-fit [&>*:first-child]:rounded-t-2xl"
      >
        {showSign ? (
          <MenuItem
            as="link"
            size="sm"
            icon={FileText}
            label="Sign"
            href={`/${organizationSlug}/batches/${batch.id}`}
            onClick={() => setOpen(false)}
          />
        ) : null}
        {showRetry ? (
          <MenuItem
            size="sm"
            icon={RotateCcw}
            label="Retry"
            disabled={busy}
            onClick={() => {
              setOpen(false);
              onRetry(batch.id);
            }}
          />
        ) : null}
        {showCancel ? (
          <>
            <DropdownMenuSeparator />
            <MenuItem
              size="sm"
              icon={XCircle}
              label="Cancel"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                onCancel(batch.id);
              }}
            />
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function BatchesTable({
  organizationId,
  organizationSlug,
  role,
}: {
  organizationId: string;
  organizationSlug: string;
  role: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const status = readStatus(searchParams.get("status") ?? "");
  const walletId = searchParams.get("issuerWalletId") ?? "";
  const page = readPositiveInt(searchParams.get("page"), 1);
  const pageSize = readPositiveInt(searchParams.get("pageSize"), 20);

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const [pendingCancel, setPendingCancel] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState("");

  const offset = (page - 1) * pageSize;
  const query = useBatches(organizationId, {
    status: status ? (status as BatchListRow["status"]) : undefined,
    issuerWalletId: walletId || undefined,
    limit: pageSize,
    offset,
  });
  const wallets = useWallets(organizationId);
  const cancel = useCancelBatch(organizationId);
  const retry = useRetryBatch(organizationId);

  const rows = query.data?.data ?? [];
  const total = query.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);

  const activeStatusLabel =
    STATUS_OPTIONS.find((o) => o.value === status)?.label ?? "All statuses";

  const walletOptions = useMemo(
    () => buildWalletOptions(wallets.data ?? []),
    [wallets.data]
  );
  const activeWalletLabel =
    walletOptions.find((o) => o.value === walletId)?.label ?? "All wallets";
  const walletLabelById = useMemo(
    () => buildWalletLabelMap(wallets.data ?? []),
    [wallets.data]
  );

  const canSign = can(role, "batch", "sign");
  const canCancel = can(role, "batch", "cancel");
  const busy = cancel.isPending || retry.isPending;

  function handleRetry(batchId: string) {
    retry.mutate(batchId, {
      onSuccess: () => toast.success("Batch requeued for submission."),
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Retry failed."),
    });
  }

  function handleConfirmCancel() {
    if (!pendingCancel) {
      return;
    }
    const batchId = pendingCancel;
    cancel.mutate(batchId, {
      onSuccess: () => {
        setPendingCancel(null);
        setCancelError("");
        toast.success("Batch cancelled. Documents returned to ready.");
      },
      onError: (err) =>
        setCancelError(err instanceof Error ? err.message : "Cancel failed."),
    });
  }

  const columns = buildColumns({
    canCancel,
    canSign,
    busy,
    onCancel: setPendingCancel,
    onRetry: handleRetry,
    organizationSlug,
    walletLabelById,
  });

  return (
    <>
      <DataTableProvider isPending={query.isPending}>
        <DataTableToolbar>
          <DataTableFilter
            label={activeStatusLabel}
            options={STATUS_OPTIONS}
            value={status}
            onChange={(next) => updateParams({ status: next, page: "1" })}
          />
          <DataTableFilter
            label={activeWalletLabel}
            options={walletOptions}
            value={walletId}
            onChange={(next) =>
              updateParams({ issuerWalletId: next, page: "1" })
            }
          />
          <DataTableCount total={total} unit="batches" />
        </DataTableToolbar>

        <DataTable
          data={rows}
          columns={columns as never}
          isError={query.isError}
          errorTitle="Failed to load batches"
          errorMessage={
            query.error instanceof Error ? query.error.message : undefined
          }
          emptyMessage="No batches yet. Seal a batch to get started."
          skeletonRows={Math.min(pageSize, 10)}
          skeletonWidths={["w-24", "w-24", "w-12", "w-24", "w-24", "w-8"]}
          bodyKey={`${status}-${walletId}-${page}`}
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
            onPageChange: (nextPage) =>
              updateParams({ page: String(nextPage) }),
          }}
          unit="batches"
        />
      </DataTableProvider>

      <AlertDialog
        open={pendingCancel !== null}
        onOpenChange={(open) => {
          if (open) {
            return;
          }
          setPendingCancel(null);
          setCancelError("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this batch?</AlertDialogTitle>
            <AlertDialogDescription>
              The batch will be cancelled and all of its documents will return
              to <strong>ready</strong>. This cannot be undone — you will need
              to seal a new batch.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FormAlert message={cancelError} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancel.isPending}>
              Keep batch
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleConfirmCancel();
              }}
              disabled={cancel.isPending}
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
            >
              {cancel.isPending ? "Cancelling…" : "Cancel batch"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
