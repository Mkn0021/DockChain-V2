"use client";

import { cn } from "cn";
import { Edit, FileText, Tag } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { FaChevronLeft } from "react-icons/fa";

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { useOrg } from "@/components/dashboard/org-provider";
import { TemplateCardWrapper } from "@/components/dashboard/template-card-wrapper";
import { AccessDenied } from "@/components/settings/access-denied";
import { PageError } from "@/components/settings/page-states";
import { buttonVariants } from "@/components/ui/button";
import { SkeletonDetailItem } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useTemplateDetail } from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";
import { parseFieldSchema } from "@/lib/schemas/parse-field";

function TemplateDetailSkeleton() {
  return (
    <div
      className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-[300px_auto_1fr] md:items-start"
      role="status"
      aria-label="Loading template"
    >
      <div className="flex flex-col gap-2">
        {["v1", "v2", "v3", "v4"].map((k) => (
          <SkeletonDetailItem key={k} className="mx-0 w-full" />
        ))}
      </div>
      <div className="hidden h-full w-px bg-border/40 md:block" />
      <TemplateCardWrapper layout={null} selected={false} loading />
    </div>
  );
}

export default function TemplateDetailPage({
  params,
}: {
  params: Promise<{ org: string; id: string }>;
}) {
  const { org: orgSlug, id: templateId } = use(params);
  const { organization, role } = useOrg();

  const query = useTemplateDetail(organization.id, templateId);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    null
  );

  if (!can(role, "template", "read")) {
    return <AccessDenied />;
  }

  if (query.isError) {
    return (
      <PageError
        title="Failed to load template"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  const isPending = query.isPending || !query.data;

  return (
    <div className="space-y-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${orgSlug}/templates`}
          className={cn(buttonVariants({ variant: "secondary" }))}
        >
          <FaChevronLeft className="size-4" />
          Back
        </Link>
        {!isPending &&
        query.data &&
        can(role, "template", "update") &&
        !query.data.archivedAt ? (
          <Link
            href={`/${orgSlug}/templates/${templateId}/edit`}
            className={cn(buttonVariants())}
          >
            <Edit className="mr-2 size-4" />
            Edit Template
          </Link>
        ) : null}
      </div>

      {isPending ? (
        <TemplateDetailSkeleton />
      ) : (
        <TemplateDetailContent
          template={query.data}
          selectedVersionId={selectedVersionId}
          onSelectVersion={setSelectedVersionId}
        />
      )}
    </div>
  );
}

function TemplateDetailContent({
  template,
  selectedVersionId,
  onSelectVersion,
}: {
  template: NonNullable<ReturnType<typeof useTemplateDetail>["data"]>;
  selectedVersionId: string | null;
  onSelectVersion: (id: string) => void;
}) {
  const versions = [...template.versions].toSorted(
    (a, b) => b.version - a.version
  );
  const latestPublished = versions.find((v) => v.status === "published");

  const activeVersion =
    versions.find((v) => v.id === selectedVersionId) ||
    latestPublished ||
    versions[0];

  const fieldTypes: Record<string, string> = {};
  for (const field of parseFieldSchema(activeVersion.fieldSchema)) {
    fieldTypes[field.key] = field.type;
  }
  const fields = Object.entries(fieldTypes);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-[300px_auto_1fr] md:items-start">
      <div className="flex max-h-175 min-w-0 flex-col gap-2 overflow-x-hidden overflow-y-auto">
        {versions.map((version) => {
          const isSelected = activeVersion.id === version.id;

          return (
            <DetailItem
              key={version.id}
              onClick={() => onSelectVersion(version.id)}
              icon={Tag}
              label={`Version ${version.version}`}
              value={
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "font-semibold",
                      isSelected ? "text-primary" : "text-foreground"
                    )}
                  >
                    V{version.version}
                  </span>
                  <StatusBadge
                    label={version.status}
                    tone={
                      version.status === "published" ? "success" : "default"
                    }
                    className="origin-left scale-75"
                  />
                </div>
              }
              className={cn(
                "mx-0 w-full border transition-all",
                isSelected
                  ? "border-border/40 bg-background shadow-bevel hover:bg-background"
                  : "border-transparent hover:bg-background/50"
              )}
            />
          );
        })}
      </div>

      <MaskedDivider className="hidden h-full md:block" />

      <div className="flex w-full min-w-0 items-start justify-center">
        <TemplateCardWrapper
          layout={activeVersion.layout ?? null}
          selected={false}
          className="w-full max-w-full"
        >
          {fields.length > 0 && (
            <div className="flex max-h-full w-full flex-col gap-2 overflow-x-hidden overflow-y-auto p-4 text-left">
              {fields.map(([key, value]) => (
                <DetailItem
                  key={key}
                  icon={FileText}
                  label={key.replaceAll("_", " ")}
                  value={
                    value === null || value === undefined ? "—" : String(value)
                  }
                  className="mx-0"
                />
              ))}
            </div>
          )}
        </TemplateCardWrapper>
      </div>
    </div>
  );
}
