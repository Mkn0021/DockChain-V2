"use client";

import {
  Edit,
  ExternalLink,
  MoreHorizontal,
  RotateCcw,
  Send,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableProvider,
} from "@/components/dashboard/data-table";
import { toast } from "@/components/providers/toast-provider";
import { CopyField } from "@/components/settings/copy-field";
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  useDeleteWebhook,
  useRotateWebhookSecret,
  useTestWebhook,
  useWebhooks,
  type WebhookRow,
} from "@/lib/api/queries/webhooks";

import { Button } from "../ui/button";

import { WebhookDialog } from "./webhook-dialog";

export function WebhooksTable({
  organizationId,
  organizationSlug,
  canManage,
}: {
  organizationId: string;
  organizationSlug: string;
  canManage: boolean;
}) {
  const query = useWebhooks(organizationId);
  const del = useDeleteWebhook(organizationId);
  const test = useTestWebhook(organizationId);
  const rotate = useRotateWebhookSecret(organizationId);

  const [editingWebhook, setEditingWebhook] = useState<
    WebhookRow | undefined
  >();
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [secretToReveal, setSecretToReveal] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [rotateId, setRotateId] = useState<string | null>(null);

  const rows = query.data ?? [];

  const columns = [
    {
      id: "url",
      accessorFn: (row: WebhookRow) => row.url,
      header: "URL",
      cell: ({ row }: { row: { original: WebhookRow } }) => (
        <span className="font-mono text-sm">{row.original.url}</span>
      ),
    },
    {
      id: "events",
      accessorFn: (row: WebhookRow) => row.events,
      header: "Events",
      cell: ({ row }: { row: { original: WebhookRow } }) => (
        <div className="flex max-w-xs flex-wrap gap-1.5">
          {row.original.events.map((e) => (
            <span
              key={e}
              className="inline-flex items-center rounded-md border border-border/50 bg-muted px-2 py-1 text-xs font-medium whitespace-nowrap text-foreground shadow-sm"
            >
              {e}
            </span>
          ))}
        </div>
      ),
    },
    {
      id: "status",
      accessorFn: (row: WebhookRow) => row.status,
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }: { row: { original: WebhookRow } }) => (
        <StatusBadge
          label={row.original.status}
          tone={row.original.status === "active" ? "success" : "default"}
        />
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: { row: { original: WebhookRow } }) => {
        if (!canManage) {
          return null;
        }

        return (
          <DropdownMenu>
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
              <MenuItem
                size="sm"
                icon={Edit}
                label="Edit"
                onClick={() => {
                  setEditingWebhook(row.original);
                  setDialogOpen(true);
                }}
              />
              <MenuItem
                size="sm"
                icon={Send}
                label="Send test"
                disabled={test.isPending}
                onClick={() =>
                  test.mutate(row.original.id, {
                    onSuccess: () => toast.success("Test event queued."),
                    onError: (e) => toast.error(e.message),
                  })
                }
              />
              <MenuItem
                size="sm"
                icon={RotateCcw}
                label="Rotate secret"
                disabled={rotate.isPending}
                onClick={() => setRotateId(row.original.id)}
              />

              <DropdownMenuSeparator />

              <MenuItem
                as="link"
                size="sm"
                icon={ExternalLink}
                label="View deliveries"
                href={`/${organizationSlug}/settings/webhooks/${row.original.id}`}
              />

              <DropdownMenuSeparator />

              <MenuItem
                size="sm"
                icon={Trash2}
                label="Delete"
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                onClick={() => setDeleteId(row.original.id)}
              />
            </DropdownMenuContent>
          </DropdownMenu>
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
          errorTitle="Failed to load webhooks"
          errorMessage={
            query.error instanceof Error ? query.error.message : undefined
          }
          onRetry={() => query.refetch()}
          emptyMessage="No webhook endpoints configured."
          skeletonRows={3}
          skeletonWidths={["w-48", "w-64", "w-20", "w-8"]}
        />
      </DataTableProvider>

      <ConfirmDialog
        open={!!rotateId}
        onOpenChange={(open) => !open && setRotateId(null)}
        trigger={<span />}
        title="Rotate webhook secret?"
        consequence="The old secret will stop working immediately. Update your endpoint before rotating."
        confirmLabel="Rotate secret"
        destructive
        pending={rotate.isPending}
        onConfirm={() => {
          if (!rotateId) {
            return;
          }
          rotate.mutate(rotateId, {
            onSuccess: (res) => {
              setSecretToReveal(res.secret);
              setRotateId(null);
            },
            onError: (e) => toast.error(e.message),
          });
        }}
      />

      <WebhookDialog
        organizationId={organizationId}
        webhook={editingWebhook}
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        onSecretCreated={(s) => {
          setSecretToReveal(s);
        }}
      />

      <Dialog
        open={!!secretToReveal}
        onOpenChange={(open) => {
          if (!open) {
            setSecretToReveal(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save this secret</DialogTitle>
            <DialogDescription>
              Make sure to copy your secret now. You won&apos;t be able to view
              it again.
            </DialogDescription>
          </DialogHeader>
          <CopyField value={secretToReveal || ""} truncateMiddle />
          <DialogFooter>
            <Button onClick={() => setSecretToReveal(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete webhook endpoint?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the endpoint. Any pending deliveries
              to this URL will fail.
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
                    toast.success("Webhook deleted.");
                    setDeleteId(null);
                  },
                  onError: (err) => {
                    const msg =
                      err instanceof Error ? err.message : "Failed to delete.";
                    toast.error(msg);
                  },
                });
              }}
              className="bg-destructive/90 text-background hover:bg-destructive"
            >
              {del.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
