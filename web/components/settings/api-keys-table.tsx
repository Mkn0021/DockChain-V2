"use client";

import { Key, Trash2 } from "lucide-react";
import { useState } from "react";

import {
  DataTable,
  DataTableProvider,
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
  useApiKeys,
  useDeleteApiKey,
  type ApiKeyRow,
} from "@/lib/api/queries/api-keys";
import { formatDate } from "@/lib/utils";

export function ApiKeysTable({
  organizationId,
  canManage,
}: {
  organizationId: string;
  canManage: boolean;
}) {
  const query = useApiKeys(organizationId);
  const del = useDeleteApiKey(organizationId);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const rows = query.data ?? [];

  const columns = [
    {
      id: "name",
      accessorFn: (row: ApiKeyRow) => row.name,
      header: "Name",
      cell: ({ row }: { row: { original: ApiKeyRow } }) => (
        <div className="flex items-center gap-2">
          <Key className="size-4 text-muted-foreground" />
          <span className="font-medium">{row.original.name}</span>
        </div>
      ),
    },
    {
      id: "prefix",
      accessorFn: (row: ApiKeyRow) => row.prefix,
      header: "Key Prefix",
      cell: ({ row }: { row: { original: ApiKeyRow } }) => (
        <span className="font-mono text-sm text-muted-foreground">
          {row.original.prefix}...
        </span>
      ),
    },
    {
      id: "createdAt",
      accessorFn: (row: ApiKeyRow) => row.createdAt,
      header: "Created",
      cell: ({ row }: { row: { original: ApiKeyRow } }) => (
        <span className="text-sm text-foreground/60">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "expiresAt",
      accessorFn: (row: ApiKeyRow) => row.expiresAt,
      header: "Expires",
      cell: ({ row }: { row: { original: ApiKeyRow } }) => (
        <span className="text-sm text-foreground/60">
          {row.original.expiresAt
            ? formatDate(row.original.expiresAt)
            : "Never"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: { row: { original: ApiKeyRow } }) => {
        if (!canManage) {
          return null;
        }
        return (
          <button
            type="button"
            onClick={() => setDeleteId(row.original.id)}
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            title="Revoke key"
            aria-label={`Revoke key ${row.original.name}`}
          >
            <Trash2 className="size-4" />
          </button>
        );
      },
    },
  ];

  return (
    <>
      <DataTableProvider search="" isPending={query.isPending}>
        <DataTable
          data={rows}
          columns={columns as never}
          isError={query.isError}
          errorTitle="Failed to load API keys"
          errorMessage={
            query.error instanceof Error ? query.error.message : undefined
          }
          emptyMessage="No API keys created yet."
          skeletonRows={3}
          skeletonWidths={["w-32", "w-24", "w-24", "w-24", "w-8"]}
        />
      </DataTableProvider>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API Key?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the key. Any applications using this
              key will immediately lose access.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={del.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={del.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteId) {
                  return;
                }
                del.mutate(deleteId, {
                  onSuccess: () => {
                    toast.success("API key revoked.");
                    setDeleteId(null);
                  },
                  onError: (err) =>
                    toast.error(
                      err instanceof Error ? err.message : "Failed to revoke."
                    ),
                });
              }}
              className="bg-destructive/90 text-background hover:bg-destructive"
            >
              {del.isPending ? "Revoking…" : "Revoke"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
