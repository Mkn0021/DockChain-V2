"use client";

import { MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import {
  type MemberRole,
  useMembers,
  useRemoveMember,
  useUpdateMemberRole,
} from "@/lib/api/queries/members";
import { can } from "@/lib/auth/permissions";
import { useTableParams } from "@/lib/use-table-params";

const ASSIGNABLE_ROLES: MemberRole[] = ["admin", "issuer", "viewer"];
export const MAX_MEMBERS = 100;

const ROLE_TONE: Record<string, BadgeTone> = {
  owner: "info",
  admin: "warning",
  issuer: "success",
  viewer: "default",
};

interface MemberRow {
  id: string;
  userId: string;
  role: string;
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

function MemberActionsMenu({
  member,
  canUpdate,
  canRemove,
  isUpdating,
  isRemoving,
  onRoleChange,
  onRemove,
}: {
  member: MemberRow;
  canUpdate: boolean;
  canRemove: boolean;
  isUpdating: boolean;
  isRemoving: boolean;
  onRoleChange: (memberId: string, role: MemberRole) => Promise<unknown>;
  onRemove: (memberId: string) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [confirmRole, setConfirmRole] = useState<MemberRole | null>(null);
  const close = () => setOpen(false);

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          aria-label="Actions"
          className="inline-flex size-8 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-fit">
          {canUpdate ? (
            <>
              <DropdownMenuLabel className="px-3 text-[10px]">
                Change role
              </DropdownMenuLabel>
              {ASSIGNABLE_ROLES.map((r) => (
                <MenuItem
                  key={r}
                  size="sm"
                  label={`Make ${r}`}
                  disabled={member.role === r || isUpdating}
                  onClick={() => {
                    setConfirmRole(r);
                    close();
                  }}
                />
              ))}
              {canRemove ? (
                <DropdownMenuSeparator className="-mx-2 my-1" />
              ) : null}
            </>
          ) : null}
          {canRemove ? (
            <MenuItem
              size="sm"
              icon={Trash2}
              label="Remove member"
              disabled={isRemoving}
              onClick={() => {
                setConfirmRemove(true);
                close();
              }}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            />
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove member?"
        consequence={`${member.user.name} will lose access to this organization immediately.`}
        confirmLabel="Remove member"
        destructive
        pending={isRemoving}
        onConfirm={async () => {
          await onRemove(member.id);
        }}
      />
      <ConfirmDialog
        open={confirmRole !== null}
        onOpenChange={(open) => !open && setConfirmRole(null)}
        title="Change member role?"
        consequence={`${member.user.name} will become ${confirmRole ?? ""}.`}
        confirmLabel="Change role"
        pending={isUpdating}
        onConfirm={async () => {
          if (confirmRole) {
            await onRoleChange(member.id, confirmRole);
          }
        }}
      />
    </>
  );
}

export function MembersTable({ organizationId }: { organizationId: string }) {
  const { user, role } = useOrg();
  const { page, pageSize, search, setPage, setPageSize, setSearch } =
    useTableParams({ defaultPageSize: 10 });

  const offset = (page - 1) * pageSize;
  const query = useMembers(organizationId, pageSize, offset);
  const updateRole = useUpdateMemberRole(organizationId);
  const removeMutation = useRemoveMember(organizationId);

  const canUpdate = can(role, "member", "update");
  const canRemove = can(role, "member", "delete");

  function handleRoleChange(memberId: string, next: MemberRole) {
    return updateRole.mutateAsync(
      { memberId, role: next },
      {
        onSuccess: () => toast.success("Role updated."),
        onError: (e: unknown) =>
          toast.error(
            e instanceof Error ? e.message : "Failed to update role."
          ),
      }
    );
  }

  function handleRemove(memberId: string) {
    return removeMutation.mutateAsync(memberId, {
      onSuccess: () => toast.success("Member removed."),
      onError: (e: unknown) =>
        toast.error(
          e instanceof Error ? e.message : "Failed to remove member."
        ),
    });
  }

  const rows = (query.data?.members ?? []) as MemberRow[];
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total === 0 ? 0 : offset + 1;
  const lastRow = Math.min(offset + rows.length, total);

  const columns = [
    {
      id: "name",
      accessorFn: (row: MemberRow) => row.user.name,
      meta: { label: "Member" },
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Member" />,
      cell: ({ row }: { row: { original: MemberRow } }) => (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.original.user.name}</span>
          <span className="text-xs text-muted-foreground md:hidden @max-2xl:hidden">
            {row.original.user.email}
          </span>
        </div>
      ),
    },
    {
      id: "email",
      accessorFn: (row: MemberRow) => row.user.email,
      meta: { label: "Email" },
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => (
        <div className="hidden md:block">
          <DataTableColumnHeader column={column} title="Email" />
        </div>
      ),
      cell: ({ row }: { row: { original: MemberRow } }) => (
        <span className="hidden text-sm text-foreground/60 md:block @max-2xl:block">
          {row.original.user.email}
        </span>
      ),
    },
    {
      id: "role",
      accessorFn: (row: MemberRow) => row.role,
      meta: { label: "Role" },
      header: ({
        column,
      }: {
        column: Parameters<typeof DataTableColumnHeader>[0]["column"];
      }) => <DataTableColumnHeader column={column} title="Role" />,
      cell: ({ row }: { row: { original: MemberRow } }) => (
        <StatusBadge
          label={row.original.role}
          tone={ROLE_TONE[row.original.role] ?? "default"}
        />
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: { row: { original: MemberRow } }) => {
        const isSelf = row.original.userId === user.id;
        const isOwner = row.original.role === "owner";
        if (isSelf || isOwner) {
          return null;
        }
        return (
          <MemberActionsMenu
            member={row.original}
            canUpdate={canUpdate}
            canRemove={canRemove}
            isUpdating={updateRole.isPending}
            isRemoving={removeMutation.isPending}
            onRoleChange={handleRoleChange}
            onRemove={handleRemove}
          />
        );
      },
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
        <DataTableCount total={total} unit="members" />
      </DataTableToolbar>

      <DataTable
        data={rows}
        columns={columns as never}
        isError={query.isError}
        errorTitle="Failed to load members"
        errorMessage={
          query.error instanceof Error ? query.error.message : undefined
        }
        onRetry={() => query.refetch()}
        emptyMessage={
          search.trim() ? "No members match your search." : "No members match."
        }
        skeletonRows={Math.min(pageSize, 10)}
        skeletonWidths={["w-24", "w-32", "w-16", "w-8"]}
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
        unit="members"
      />
    </DataTableProvider>
  );
}
