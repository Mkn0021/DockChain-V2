"use client";

import { use } from "react";

import { BatchDetailView } from "@/components/batches/batch-detail";
import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { can } from "@/lib/auth/permissions";

interface BatchDetailPageProps {
  params: Promise<{ org: string; id: string }>;
}

export default function BatchDetailPage({ params }: BatchDetailPageProps) {
  const { org: orgSlug, id: batchId } = use(params);
  const { role, organization } = useOrg();

  if (!can(role, "batch", "read")) {
    return <AccessDenied />;
  }

  return (
    <main>
      <BatchDetailView
        organizationId={organization.id}
        organizationSlug={orgSlug}
        batchId={batchId}
        role={role}
      />
    </main>
  );
}
