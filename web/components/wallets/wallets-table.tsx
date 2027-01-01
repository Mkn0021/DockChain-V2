"use client";

import { Check, Copy, MoreHorizontal, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableCount,
  DataTablePagination,
  DataTableProvider,
  DataTableSearch,
  DataTableToolbar,
} from "@/components/dashboard/data-table";
import { toast } from "@/components/providers/toast-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Identifier } from "@/components/ui/identifier";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useSettings, useUpdateSettings } from "@/lib/api/queries/settings";
import {
  type WalletRow,
  useVerifyWalletDomain,
  useWallets,
} from "@/lib/api/queries/wallets";
import { useTableParams } from "@/lib/use-table-params";

const WALLET_STATUS_TONE: Record<string, BadgeTone> = {
  active: "success",
  disabled: "default",
  compromised: "danger",
};

function WalletActionsMenu({
  wallet,
  organizationId,
  isDefault,
}: {
  wallet: WalletRow;
  organizationId: string;
  isDefault: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const verify = useVerifyWalletDomain(organizationId);
  const updateSettings = useUpdateSettings(organizationId);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(wallet.address);
      setCopied(true);
      toast.success("Address copied.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the address.");
    }
  }

  function handleVerify() {
    verify.mutate(wallet.id, {
      onSuccess: (result) =>
        result.wallet.domainVerifiedAt
          ? toast.success("Domain verified.")
          : toast.error("Record not found yet. DNS changes can take a while."),
      onError: (err: unknown) =>
        toast.error(
          err instanceof Error ? err.message : "Domain verification failed."
        ),
    });
  }

  function handleSetDefault() {
    updateSettings.mutate(
      { defaultWalletId: wallet.id },
      {
        onSuccess: () => toast.success("Default wallet updated."),
        onError: (err: unknown) =>
          toast.error(
            err instanceof Error ? err.message : "Failed to set default wallet."
          ),
      }
    );
  }

  let verifyLabel: string;
  if (verify.isPending) {
    verifyLabel = "Verifying…";
  } else if (wallet.domainVerifiedAt) {
    verifyLabel = "Re-verify domain";
  } else {
    verifyLabel = "Verify domain";
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label="Actions"
        className="inline-flex size-8 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-fit">
        <MenuItem
          size="sm"
          icon={copied ? Check : Copy}
          label="Copy address"
          onClick={() => {
            handleCopy();
            setOpen(false);
          }}
        />
        {wallet.status === "active" && wallet.domain ? (
          <MenuItem
            size="sm"
            icon={ShieldCheck}
            label={verifyLabel}
            disabled={verify.isPending}
            onClick={() => {
              handleVerify();
              setOpen(false);
            }}
          />
        ) : null}
        {wallet.status === "active" && !isDefault ? (
          <MenuItem
            size="sm"
            icon={Star}
            label="Set as default"
            disabled={updateSettings.isPending}
            onClick={() => {
              handleSetDefault();
              setOpen(false);
            }}
          />
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function WalletsTable({
  organizationId,
  organizationSlug,
}: {
  organizationId: string;
  organizationSlug: string;
}) {
  const query = useWallets(organizationId);
  const settings = useSettings(organizationId);
  const { page, pageSize, search, setPage, setPageSize, setSearch } =
    useTableParams({ defaultPageSize: 10 });

  const allRows = (query.data ?? []) as WalletRow[];
  const needle = search.trim().toLowerCase();
  const filtered = needle
    ? allRows.filter(
        (w) =>
          w.label.toLowerCase().includes(needle) ||
          w.address.toLowerCase().includes(needle)
      )
    : allRows;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const offset = (page - 1) * pageSize;
  const rows = filtered.slice(offset, offset + pageSize);
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);

  const defaultWalletId = settings.data?.defaultWalletId ?? null;

  const columns = useMemo(
    () => [
      {
        id: "label",
        accessorFn: (row: WalletRow) => row.label,
        meta: { label: "Label" },
        header: ({
          column,
        }: {
          column: Parameters<typeof DataTableColumnHeader>[0]["column"];
        }) => <DataTableColumnHeader column={column} title="Label" />,
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <Link
            href={`/${organizationSlug}/wallets/${row.original.id}`}
            className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
          >
            {row.original.label}
            {row.original.id === defaultWalletId ? (
              <Star className="size-3 fill-primary text-primary" />
            ) : null}
          </Link>
        ),
      },
      {
        id: "address",
        accessorFn: (row: WalletRow) => row.address,
        header: "Address",
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <Identifier
            value={row.original.address}
            label="wallet address"
            className="text-xs text-muted-foreground"
          />
        ),
      },
      {
        id: "status",
        accessorFn: (row: WalletRow) => row.status,
        meta: { label: "Status" },
        header: ({
          column,
        }: {
          column: Parameters<typeof DataTableColumnHeader>[0]["column"];
        }) => <DataTableColumnHeader column={column} title="Status" />,
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <StatusBadge
            label={row.original.status}
            tone={WALLET_STATUS_TONE[row.original.status] ?? "default"}
          />
        ),
      },
      {
        id: "chainId",
        accessorFn: (row: WalletRow) => row.chainId,
        header: "Chain ID",
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.chainId}
          </span>
        ),
      },
      {
        id: "domain",
        accessorFn: (row: WalletRow) => row.domain ?? "",
        header: "Domain",
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.domain ?? "—"}
          </span>
        ),
      },
      {
        id: "verified",
        accessorFn: (row: WalletRow) => (row.domainVerifiedAt ? "Yes" : "No"),
        header: "Verified",
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.domainVerifiedAt ? "Yes" : "No"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }: { row: { original: WalletRow } }) => (
          <WalletActionsMenu
            wallet={row.original}
            organizationId={organizationId}
            isDefault={row.original.id === defaultWalletId}
          />
        ),
      },
    ],
    [defaultWalletId, organizationId, organizationSlug]
  );

  return (
    <DataTableProvider
      search={search}
      onSearchChange={setSearch}
      isPending={query.isPending}
    >
      <DataTableToolbar>
        <DataTableSearch placeholder="Search by label or address…" />
        <DataTableCount total={total} unit="wallets" />
      </DataTableToolbar>

      <DataTable
        data={rows}
        columns={columns as never}
        isError={query.isError}
        errorTitle="Failed to load wallets"
        errorMessage={
          query.error instanceof Error ? query.error.message : undefined
        }
        onRetry={() => query.refetch()}
        emptyMessage={
          needle
            ? "No wallets match your search."
            : "No wallets yet. Connect one to start issuing."
        }
        skeletonRows={Math.min(pageSize, 10)}
        skeletonWidths={["w-32", "w-24", "w-16", "w-12", "w-24", "w-12", "w-8"]}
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
        unit="wallets"
      />
    </DataTableProvider>
  );
}
