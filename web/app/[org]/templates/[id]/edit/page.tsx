"use client";

import { useParams, useRouter } from "next/navigation";

import { useOrg } from "@/components/dashboard/org-provider";
import { toast } from "@/components/providers/toast-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { PageError } from "@/components/settings/page-states";
import { TemplateWizard } from "@/components/templates/template-wizard";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  selectLatestPublishedVersion,
  selectDraftVersion,
  useTemplateDetail,
  useCreateTemplateVersion,
  usePublishTemplateVersion,
  useUpdateTemplate,
  useUpdateTemplateVersion,
} from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";
import { parseFieldSchema } from "@/lib/schemas/parse-field";

export default function EditTemplatePage() {
  const { id: templateId } = useParams<{ id: string }>();
  const { organization, role } = useOrg();
  const router = useRouter();
  const detail = useTemplateDetail(organization.id, templateId);
  const updateTemplate = useUpdateTemplate(organization.id, templateId);
  const createVersion = useCreateTemplateVersion(organization.id, templateId);
  const updateVersion = useUpdateTemplateVersion(organization.id, templateId);
  const publishVersion = usePublishTemplateVersion(organization.id);

  if (!can(role, "template", "update")) {
    return <AccessDenied />;
  }

  if (detail.isPending) {
    return (
      <div className="space-y-4">
        <SkeletonText className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <PageError
        title="Failed to load template"
        message={
          detail.error instanceof Error ? detail.error.message : undefined
        }
      />
    );
  }

  const draft = selectDraftVersion(detail.data.versions);
  const latestPublished = selectLatestPublishedVersion(detail.data.versions);
  const sourceVersion = draft ?? latestPublished;
  if (!sourceVersion) {
    return (
      <PageError
        title="No template version"
        message="This template has no version to edit."
      />
    );
  }

  const versionNumber = draft
    ? draft.version
    : (latestPublished?.version ?? 0) + 1;

  return (
    <TemplateWizard
      mode="edit"
      startStep={0}
      versionNumber={versionNumber}
      submitLabel="Publish changes"
      initialValues={{
        name: detail.data.name,
        description: detail.data.description ?? "",
        layout: sourceVersion.layout ?? "",
        fields: parseFieldSchema(sourceVersion.fieldSchema),
      }}
      onSubmit={async (payload) => {
        let saveStage: "details" | "version" | "publish" = "details";
        try {
          await updateTemplate.mutateAsync({
            name: payload.name,
            description: payload.description,
          });

          saveStage = "version";
          let versionId: string;
          let publishedVersionNumber: number;
          if (draft) {
            await updateVersion.mutateAsync({
              versionId: draft.id,
              body: {
                layout: payload.layout,
                fieldSchema: payload.fieldSchema,
              },
            });
            versionId = draft.id;
            publishedVersionNumber = draft.version;
          } else {
            const createdVersion = await createVersion.mutateAsync({
              layout: payload.layout,
              fieldSchema: payload.fieldSchema,
            });
            versionId = createdVersion.id;
            publishedVersionNumber = createdVersion.version;
          }

          saveStage = "publish";
          await publishVersion.mutateAsync({ templateId, versionId });
          toast.success(
            `Template updated and version ${publishedVersionNumber} published.`
          );
          router.replace(`/${organization.slug}/templates`);
          return true;
        } catch (error) {
          if (error instanceof ApiError && error.status === 409) {
            toast.error(
              saveStage === "details"
                ? `Name conflict: ${error.message}. Choose a different template name.`
                : `Version conflict: ${error.message}. Review the version status and try again.`
            );
          } else if (saveStage === "details") {
            toast.error(
              `Could not save template details: ${
                error instanceof Error
                  ? error.message
                  : "An unexpected error occurred. Please try again."
              }`
            );
          } else if (saveStage === "version") {
            toast.error(
              `Template details were saved, but the version could not be saved: ${
                error instanceof Error
                  ? error.message
                  : "An unexpected error occurred. Please try again."
              }`
            );
          } else {
            toast.error(
              `Template details and version were saved, but the version could not be published. Your draft is still available to edit: ${
                error instanceof Error
                  ? error.message
                  : "An unexpected error occurred. Please try again."
              }`
            );
          }
          return false;
        }
      }}
    />
  );
}
