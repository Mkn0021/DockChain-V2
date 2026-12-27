"use client";

import { MoreHorizontal, RotateCcw } from "lucide-react";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableProvider,
} from "@/components/dashboard/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import {
  useRetryDelivery,
  useWebhookDeliveries,
  type DeliveryRow,
} from "@/lib/api/queries/webhooks";
import { formatDate } from "@/lib/utils";

const STATUS_TONE: Record<DeliveryRow["status"], BadgeTone> = {
  pending: "default",
  delivered: "success",
  failed: "danger",
};

export function WebhookDeliveriesTable({
  organizationId,
  webhookId,
}: {
  organizationId: string;
  webhookId: string;
}) {
  const deliveries = useWebhookDeliveries(organizationId, webhookId);
  const retry = useRetryDelivery(organizationId, webhookId);

  const columns = [
    {
      id: "event",
      accessorFn: (row: DeliveryRow) => row.event,
      header: "Event",
      cell: ({ row }: { row: { original: DeliveryRow } }) => (
        <span className="font-mono text-sm font-semibold text-primary">
          {row.original.event}
        </span>
      ),
    },
    {
      id: "status",
      accessorFn: (row: DeliveryRow) => row.status,
      meta: { label: "Status" },
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }: { row: { original: DeliveryRow } }) => (
        <StatusBadge
          label={row.original.status}
          tone={STATUS_TONE[row.original.status] ?? "default"}
        />
      ),
    },
    {
      id: "lastStatusCode",
      accessorFn: (row: DeliveryRow) => row.lastStatusCode,
      header: "HTTP",
      cell: ({ row }: { row: { original: DeliveryRow } }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.lastStatusCode ?? "—"}
        </span>
      ),
    },
    {
      id: "attempts",
      accessorFn: (row: DeliveryRow) => row.attempts,
      header: "Attempts",
      cell: ({ row }: { row: { original: DeliveryRow } }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.attempts}
        </span>
      ),
    },
    {
      id: "createdAt",
      accessorFn: (row: DeliveryRow) => row.createdAt,
      header: "Date",
      cell: ({ row }: { row: { original: DeliveryRow } }) => (
        <span className="text-sm text-foreground/60">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: { row: { original: DeliveryRow } }) => {
        if (row.original.status !== "failed") {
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
                icon={RotateCcw}
                label="Retry"
                disabled={retry.isPending}
                onClick={() => retry.mutate(row.original.id)}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <DataTableProvider search="" isPending={deliveries.isPending}>
      <DataTable
        data={deliveries.data?.data ?? []}
        columns={columns as never}
        isError={deliveries.isError}
        errorTitle="Failed to load deliveries"
        errorMessage={
          deliveries.error instanceof Error
            ? deliveries.error.message
            : undefined
        }
        emptyMessage="No delivery attempts yet."
        skeletonRows={5}
        skeletonWidths={["w-32", "w-20", "w-12", "w-16", "w-24", "w-8"]}
      />
    </DataTableProvider>
  );
}
