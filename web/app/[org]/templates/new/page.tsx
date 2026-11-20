"use client";

import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { TemplateWizard } from "@/components/templates/template-wizard";
import { can } from "@/lib/auth/permissions";

export default function NewTemplatePage() {
  const { organization, role } = useOrg();

  if (!can(role, "template", "create")) {
    return <AccessDenied />;
  }

  return (
    <TemplateWizard
      organizationId={organization.id}
      organizationSlug={organization.slug}
    />
  );
}
