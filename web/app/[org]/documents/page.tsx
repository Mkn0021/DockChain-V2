"use client";

import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { SealBatchDialog } from "@/components/batches/seal-batch-dialog";
import { ActionRow } from "@/components/dashboard/action-row";
import { DataTablePage } from "@/components/dashboard/data-table";
import { useOrg } from "@/components/dashboard/org-provider";
import { DocumentsTable } from "@/components/documents/documents-table";
import { buttonVariants } from "@/components/ui/button";
import { can } from "@/lib/auth/permissions";

export default function DocumentsPage() {
  const { organization, role } = useOrg();
  const canCreate = can(role, "document", "create");
  const canSeal = can(role, "batch", "seal");

  return (
    <DataTablePage
      canRead={can(role, "document", "read")}
      headerAction={
        canCreate || canSeal ? (
          <ActionRow>
            {canSeal ? (
              <SealBatchDialog
                organizationId={organization.id}
                organizationSlug={organization.slug}
                variant="outline"
              />
            ) : null}
            {canCreate ? (
              <Link
                className={cn(buttonVariants())}
                href={`/${organization.slug}/documents/new`}
              >
                <PlusIcon className="size-5" />
                Issue document
              </Link>
            ) : null}
          </ActionRow>
        ) : null
      }
    >
      <DocumentsTable
        organizationId={organization.id}
        organizationSlug={organization.slug}
      />
    </DataTablePage>
  );
}
