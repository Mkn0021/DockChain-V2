"use client";

import { useRouter } from "next/navigation";

import { useOrg } from "@/components/dashboard/org-provider";
import { toast } from "@/components/providers/toast-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { TemplateWizard } from "@/components/templates/template-wizard";
import { useCreateTemplate } from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";

export default function NewTemplatePage() {
  const { organization, role } = useOrg();
  const router = useRouter();
  const create = useCreateTemplate(organization.id);

  if (!can(role, "template", "create")) {
    return <AccessDenied />;
  }

  return (
    <TemplateWizard
      submitLabel="Create template"
      onSubmit={async (payload) => {
        try {
          const created = await create.mutateAsync(payload);
          toast.success("Template created.");
          router.replace(`/${organization.slug}/templates/${created.id}`);
          return true;
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to create template."
          );
          return false;
        }
      }}
    />
  );
}
