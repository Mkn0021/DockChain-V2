"use client";

import { cn } from "cn";
import { Plus } from "lucide-react";
import Link from "next/link";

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

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 py-2">
      <div className="flex justify-end gap-3">
        <div className="h-11 w-32 animate-pulse rounded-full bg-muted" />
        <div className="h-11 w-40 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {["wallets", "documents", "templates", "activity"].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-[24px] border border-border bg-muted"
          />
        ))}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_auto_1fr] lg:items-start">
        <div className="h-100 animate-pulse rounded-xl border border-border bg-muted" />
        <div className="hidden h-full w-px bg-border lg:block" />
        <div className="flex flex-col gap-8">
          <div className="h-48 animate-pulse rounded-xl border border-border bg-muted" />
          <div className="h-48 animate-pulse rounded-xl border border-border bg-muted" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { organization, role } = useOrg();
  const canIssue = can(role, "document", "create");
  const canCreateTemplate = can(role, "template", "create");
  const canReadAudit = can(role, "auditLog", "read");

  const wallets = useWallets(organization.id);
  const templates = useTemplates(organization.id, 1, 0);

  if (wallets.isPending || templates.isPending) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="mx-auto max-w-6xl pb-6">
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-end gap-3">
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
        </div>

        <StatsRow
          organizationId={organization.id}
          organizationSlug={organization.slug}
        />

        <SetupChecklist
          organizationId={organization.id}
          organizationSlug={organization.slug}
        />

        <div className="grid gap-8 pt-2 lg:grid-cols-[1.2fr_auto_1fr] lg:items-start">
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
    </div>
  );
}
