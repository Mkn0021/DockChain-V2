"use client";

import { DataTablePage } from "@/components/dashboard/data-table";
import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { AuditLogTable } from "@/components/settings/audit-log-table";
import { can } from "@/lib/auth/permissions";

export default function SettingsAuditLogPage() {
  const { organization, role } = useOrg();

  if (!can(role, "auditLog", "read")) {
    return <AccessDenied />;
  }

  return (
    <DataTablePage canRead={true}>
      <AuditLogTable organizationId={organization.id} />
    </DataTablePage>
  );
}
