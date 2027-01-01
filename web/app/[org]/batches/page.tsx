"use client";

import { BatchesTable } from "@/components/batches/batches-table";
import { SealBatchDialog } from "@/components/batches/seal-batch-dialog";
import { DataTablePage } from "@/components/dashboard/data-table";
import { useOrg } from "@/components/dashboard/org-provider";
import { can } from "@/lib/auth/permissions";

export default function BatchesPage() {
  const { organization, role } = useOrg();
  const canSeal = can(role, "batch", "seal");

  return (
    <DataTablePage
      canRead={can(role, "batch", "read")}
      headerAction={
        canSeal ? (
          <SealBatchDialog
            organizationId={organization.id}
            organizationSlug={organization.slug}
          />
        ) : null
      }
    >
      <BatchesTable
        organizationId={organization.id}
        organizationSlug={organization.slug}
        role={role}
      />
    </DataTablePage>
  );
}
