"use client";

import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { SystemGrid } from "@/components/settings/system-grid";
import { can } from "@/lib/auth/permissions";

export default function SettingsSystemPage() {
  const { role } = useOrg();

  if (!can(role, "settings", "read")) {
    return <AccessDenied />;
  }

  return (
    <main className="max-w-5xl space-y-8">
      <SystemGrid />
    </main>
  );
}
