"use client";

import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { IssuingForm } from "@/components/settings/issuing-form";
import { can } from "@/lib/auth/permissions";

export default function SettingsIssuingPage() {
  const { organization, role } = useOrg();

  if (!can(role, "settings", "read")) {
    return <AccessDenied />;
  }

  return (
    <main className="max-w-5xl">
      <IssuingForm
        organizationId={organization.id}
        canEdit={can(role, "settings", "update")}
      />
    </main>
  );
}
