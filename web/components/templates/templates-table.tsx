"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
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
import { useOrg } from "@/components/dashboard/org-provider";
import { toast } from "@/components/providers/toast-provider";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { useArchiveTemplate, useTemplates } from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";
import { useTableParams } from "@/lib/use-table-params";
import { formatDate } from "@/lib/utils";

interface TemplateRow {
  id: string;
  name: string;
  description: string | null;
  archivedAt: unknown;
  createdAt: unknown;
  updatedAt: unknown;
  createdBy: string | null;
  organizationId: string;
}

function TemplateActionsMenu({
  template,
  organizationSlug,
  canUpdate,
  canArchive,
  isPending,
  onArchive,
}: {
  template: TemplateRow;
  organizationSlug: string;
  canUpdate: boolean;
  canArchive: boolean;
  isPending: boolean;
  onArchive: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isArchived = template.archivedAt !== null;
  const showEdit = canUpdate && !isArchived;
  const showArchive = canArchive && !isArchived;

  if (!showEdit && !showArchive) {
    return null;
  }

  return (
    <>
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
          {showEdit ? (
            <MenuItem
              as="link"
              href={`/${organizationSlug}/templates/${template.id}/edit`}
              onClick={() => setOpen(false)}
              size="sm"
              icon={Pencil}
              label="Edit template"
            />
          ) : null}
          {showEdit && showArchive ? (
            <DropdownMenuSeparator className="-mx-2 my-1" />
          ) : null}
          {showArchive ? (
            <MenuItem
              size="sm"
              icon={Trash2}
              label="Archive template"
              disabled={isPending}
              onClick={() => {
                setConfirmOpen(true);
                setOpen(false);
              }}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            />
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        trigger={<span />}
        title="Archive template?"
        consequence="Archiving hides this template from new documents. Existing documents are unaffected."
        confirmLabel="Archive template"
        destructive
        pending={isPending}
        onConfirm={() => {
          onArchive(template.id);
          setConfirmOpen(false);
        }}
      />
    </>
  );
}

export function TemplatesTable({
  organizationId,
  organizationSlug,
}: {
  organizationId: string;
  organizationSlug: string;
}) {
  const { role } = useOrg();
  const { page, pageSize, search, setPage, setPageSize, setSearch } =
    useTableParams({ defaultPageSize: 10 });

  const offset = (page - 1) * pageSize;
  const query = useTemplates(organizationId, pageSize, offset);
  const archiveMutation = useArchiveTemplate(organizationId);

  const canUpdate = can(role, "template", "update");
  const canArchive = can(role, "template", "delete");

  function handleArchive(id: string) {
    archiveMutation.mutate(id, {
      onSuccess: () => toast.success("Template archived."),
      onError: (e: unknown) =>
        toast.error(
          e instanceof Error ? e.message : "Failed to archive template."
        ),
    });
  }

  const rows = (query.data?.data ?? []) as TemplateRow[];
  const total = query.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);

  const columns = useMemo(
    () => [
      {
        id: "name",
        accessorFn: (row: TemplateRow) => row.name,
        header: ({
          column,
        }: {
          column: Parameters<typeof DataTableColumnHeader>[0]["column"];
        }) => <DataTableColumnHeader column={column} title="Template" />,
        cell: ({ row }: { row: { original: TemplateRow } }) => {
          const template = row.original;
          const content = (
            <>
              <span className="text-sm font-medium">{template.name}</span>
              {template.description ? (
                <span className="line-clamp-1 text-xs text-muted-foreground">
                  {template.description}
                </span>
              ) : null}
            </>
          );
          const canEdit = canUpdate && template.archivedAt === null;

          return canEdit ? (
            <Link
              href={`/${organizationSlug}/templates/${template.id}`}
              className="flex flex-col hover:underline"
            >
              {content}
            </Link>
          ) : (
            <div className="flex flex-col">{content}</div>
          );
        },
      },
      {
        id: "createdAt",
        accessorFn: (row: TemplateRow) => row.createdAt,
        header: "Created",
        cell: ({ row }: { row: { original: TemplateRow } }) => (
          <span className="text-sm text-foreground/60">
            {formatDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }: { row: { original: TemplateRow } }) => (
          <TemplateActionsMenu
            template={row.original}
            organizationSlug={organizationSlug}
            canUpdate={canUpdate}
            canArchive={canArchive}
            isPending={archiveMutation.isPending}
            onArchive={handleArchive}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [organizationSlug, canUpdate, canArchive, archiveMutation.isPending]
  );

  return (
    <DataTableProvider
      search={search}
      onSearchChange={setSearch}
      isPending={query.isPending}
    >
      <DataTableToolbar>
        <DataTableSearch placeholder="Search this page…" />
        <DataTableCount total={total} unit="templates" />
      </DataTableToolbar>

      <DataTable
        data={rows}
        columns={columns as never}
        isError={query.isError}
        errorTitle="Failed to load templates"
        errorMessage={
          query.error instanceof Error ? query.error.message : undefined
        }
        onRetry={() => query.refetch()}
        emptyMessage={
          search.trim()
            ? "No templates match your search."
            : "No templates yet."
        }
        skeletonRows={Math.min(pageSize, 10)}
        skeletonWidths={["w-32", "w-24", "w-8"]}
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
        unit="templates"
      />
    </DataTableProvider>
  );
}
