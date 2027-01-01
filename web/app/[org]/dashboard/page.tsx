"use client";

import { cn } from "cn";
import { Plus } from "lucide-react";
import Link from "next/link";

import { ActionRow } from "@/components/dashboard/action-row";
import { MaskedDivider } from "@/components/dashboard/detail-item";
import { RecentActivity } from "@/components/dashboard/home/recent-activity";
import { RecentDocuments } from "@/components/dashboard/home/recent-documents";
import { SetupChecklist } from "@/components/dashboard/home/setup-checklist";
import { StatsRow } from "@/components/dashboard/home/stats-row";
import { useOrg } from "@/components/dashboard/org-provider";
import { buttonVariants } from "@/components/ui/button";
import { useTemplates } from "@/lib/api/queries/templates";
import { useWallets } from "@/lib/api/queries/wallets";
import { can } from "@/lib/auth/permissions";

export default function DashboardPage() {
  const { organization, role } = useOrg();
  const canIssue = can(role, "document", "create");
  const canCreateTemplate = can(role, "template", "create");
  const canReadAudit = can(role, "auditLog", "read");

  useWallets(organization.id);
  useTemplates(organization.id, 1, 0);

  return (
    <main className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-8">
        <ActionRow className="justify-end">
          {canCreateTemplate && (
            <Link
              href={`/${organization.slug}/templates/new`}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              New Template
            </Link>
          )}
          {canIssue && (
            <Link
              href={`/${organization.slug}/documents/new`}
              className={cn(buttonVariants())}
            >
              <Plus className="mr-2 size-4" />
              Issue Document
            </Link>
          )}
        </ActionRow>

        <StatsRow
          organizationId={organization.id}
          organizationSlug={organization.slug}
        />

        <SetupChecklist
          organizationId={organization.id}
          organizationSlug={organization.slug}
        />

        <div className="grid grid-cols-1 gap-8 pt-2 lg:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] lg:items-start">
          <div className="w-full">
            <RecentDocuments
              organizationId={organization.id}
              organizationSlug={organization.slug}
            />
          </div>

          <MaskedDivider className="hidden h-full lg:block" />

          <div className="flex w-full flex-col gap-8">
            <RecentActivity
              organizationId={organization.id}
              canRead={canReadAudit}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
