"use client";

import { useOrg } from "@/components/dashboard/org-provider";
import { DangerZone } from "@/components/settings/danger-zone";
import { GeneralForm } from "@/components/settings/general-form";
import { PageError } from "@/components/settings/page-states";
import {
  SkeletonButton,
  SkeletonInput,
  SkeletonText,
} from "@/components/ui/skeleton";
import { useOrganization } from "@/lib/api/queries/organization";
import { can } from "@/lib/auth/permissions";

function GeneralFormSkeleton() {
  return (
    <div aria-hidden aria-busy="true" className="flex flex-col gap-7">
      {["name", "slug"].map((k) => (
        <div key={k} className="flex flex-col gap-3">
          <SkeletonText className="h-5 w-40" />
          <SkeletonInput />
        </div>
      ))}
      <div className="flex items-center gap-2">
        <SkeletonButton className="w-28" />
        <SkeletonButton className="w-20" />
      </div>
    </div>
  );
}

function DangerZoneSkeleton() {
  return (
    <section
      aria-hidden
      aria-busy="true"
      className="mt-8 h-fit rounded-lg bg-background p-6"
    >
      <div className="space-y-2">
        <SkeletonText className="h-5 w-32" />
        <SkeletonText className="h-4 w-full max-w-md" />
        <SkeletonText className="h-4 w-full max-w-sm" />
      </div>
      <div className="mt-4 flex justify-end">
        <SkeletonButton className="w-40" />
      </div>
    </section>
  );
}

function GeneralSettingsSkeleton() {
  return (
    <div
      aria-hidden
      aria-busy="true"
      className="grid grid-cols-1 gap-8 md:grid-cols-2 py-6"
    >
      <GeneralFormSkeleton />
      <DangerZoneSkeleton />
    </div>
  );
}

export default function SettingsGeneralPage() {
  const { organization, role } = useOrg();
  const query = useOrganization(organization.id);

  if (query.isError) {
    return (
      <PageError
        title="Failed to load organization"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  if (query.isPending || !query.data) {
    return <GeneralSettingsSkeleton />;
  }

  const org = query.data;
  const canEdit = can(role, "organization", "update");
  const canDelete = can(role, "organization", "delete");

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 py-6">
      <GeneralForm
        organizationId={org.id}
        initialName={org.name}
        initialSlug={org.slug}
        canEdit={canEdit}
      />

      <DangerZone
        organizationId={org.id}
        organizationName={org.name}
        canDelete={canDelete}
      />
    </div>
  );
}
