"use client";

import { useRouter } from "next/navigation";

import { useOrg } from "@/components/dashboard/org-provider";
import { toast } from "@/components/providers/toast-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { TemplateWizard } from "@/components/templates/template-wizard";
import { ApiError } from "@/lib/api/client";
import {
  useCreateTemplate,
  usePublishTemplateVersion,
} from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";

export default function NewTemplatePage() {
  const { organization, role } = useOrg();
  const router = useRouter();
  const create = useCreateTemplate(organization.id);
  const publishVersion = usePublishTemplateVersion(organization.id);

  if (!can(role, "template", "create")) {
    return <AccessDenied />;
  }

  return (
    <TemplateWizard
      submitLabel="Publish template"
      onSubmit={async (payload) => {
        const created = await create
          .mutateAsync(payload)
          .catch((error: unknown) => {
            if (error instanceof ApiError && error.status === 409) {
              toast.error(
                `Name conflict: "${payload.name}" is already used by another template. Choose a different name.`
              );
            } else {
              toast.error(
                `Could not create the template: ${
                  error instanceof Error
                    ? error.message
                    : "An unexpected error occurred. Please try again."
                }`
              );
            }
            return null;
          });
        if (!created) {
          return false;
        }

        const firstVersion = created.versions.find(
          (version) => version.version === 1
        );
        if (!firstVersion) {
          toast.error(
            "The template was created, but its first version was not returned. Refresh the templates page and contact support if the problem continues."
          );
          router.replace(`/${organization.slug}/templates`);
          return true;
        }

        try {
          await publishVersion.mutateAsync({
            templateId: created.id,
            versionId: firstVersion.id,
          });
        } catch (error) {
          const reason =
            error instanceof Error
              ? error.message
              : "An unexpected error occurred.";
          toast.error(
            `Template created, but version 1 could not be published${
              error instanceof ApiError && error.status === 409
                ? " because of a conflict"
                : ""
            }: ${reason}. The draft is saved and can be edited.`
          );
          router.replace(`/${organization.slug}/templates/${created.id}/edit`);
          return true;
        }

        toast.success("Template created and version 1 published.");
        router.replace(`/${organization.slug}/templates`);
        return true;
      }}
    />
  );
}
