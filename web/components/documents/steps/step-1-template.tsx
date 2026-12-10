"use client";

import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useOrg } from "@/components/dashboard/org-provider";
import { useStepper } from "@/components/dashboard/stepper";
import { TemplateCardWrapper } from "@/components/dashboard/template-card-wrapper";
import { toast } from "@/components/providers/toast-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { CarouselViewport, useCarousel } from "@/components/ui/carousel";
import { Pagination } from "@/components/ui/pagination";
import {
  selectLatestPublishedVersion,
  useTemplateDetail,
  useTemplates,
} from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";

const PAGE_SIZE = 3;

interface SelectionStepProps {
  organizationId: string;
  selectedTemplateId: string | null;
  onSelectTemplate: (
    templateId: string,
    versionId: string,
    layout: string,
    fieldSchema: unknown,
    name: string
  ) => void;
}

interface TemplateCardProps {
  organizationId: string;
  templateId: string;
  name: string;
  description: string | null;
  selected: boolean;
  onSelect: (
    versionId: string,
    layout: string,
    fieldSchema: unknown,
    name: string
  ) => void;
}

function TemplateCard({
  organizationId,
  templateId,
  name,
  description,
  selected,
  onSelect,
}: TemplateCardProps) {
  const detail = useTemplateDetail(organizationId, templateId);
  const published = detail.data
    ? selectLatestPublishedVersion(detail.data.versions)
    : null;
  const layout = published?.layout ?? null;

  return (
    <TemplateCardWrapper layout={layout} selected={selected}>
      <div className="flex flex-col items-center">
        <h3 className="mb-2 text-lg md:text-xl">{name}</h3>
        <p className="text-sm text-balance text-muted-foreground">
          {description || "No description provided."}
        </p>
      </div>
      <Button
        className="mt-4 w-full"
        onClick={() => {
          if (published) {
            onSelect(published.id, layout ?? "", published.fieldSchema, name);
          }
        }}
        disabled={!layout || !published}
      >
        Use This
      </Button>
    </TemplateCardWrapper>
  );
}

export default function SelectionStep({
  organizationId,
  selectedTemplateId,
  onSelectTemplate,
}: SelectionStepProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const { setCanGoToNextStep, setMiddleContent } = useStepper();

  const { organization, role } = useOrg();
  const canCreateTemplate = can(role, "template", "create");

  const templates = useTemplates(organizationId);
  const detail = useTemplateDetail(organizationId, selectedTemplateId);

  const all = templates.data?.data ?? [];
  const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const carousel = useCarousel(all.length);

  const publishedVersion = detail.data
    ? selectLatestPublishedVersion(detail.data.versions)
    : null;

  useEffect(() => {
    setCanGoToNextStep(Boolean(selectedTemplateId && publishedVersion));
  }, [selectedTemplateId, publishedVersion, setCanGoToNextStep]);

  useEffect(() => {
    if (selectedTemplateId && !detail.isPending && !publishedVersion) {
      toast.error("This template has no published version. Publish one first.");
    }
  }, [selectedTemplateId, detail.isPending, publishedVersion]);

  useEffect(() => {
    carousel.goTo((currentPage - 1) * PAGE_SIZE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  useEffect(() => {
    setMiddleContent(
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    );
    return () => setMiddleContent(null);
  }, [currentPage, totalPages, setMiddleContent]);

  if (templates.isPending) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading templates…
      </div>
    );
  }

  if (all.length !== 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center pt-20 text-center">
        <h4 className="text-lg md:text-xl">No templates available.</h4>
        <p className="mt-2 text-sm text-muted-foreground">
          Please upload a template to get started.
        </p>
        {canCreateTemplate ? (
          <Link
            className={cn(buttonVariants(), "mt-6")}
            href={`/${organization.slug}/templates/new`}
          >
            <PlusIcon className="size-5" />
            Create template
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <CarouselViewport
      carousel={carousel}
      trackClassName="-mr-6"
      className="h-auto w-full"
    >
      {all.map((template) => (
        <div
          key={template.id}
          className="w-full shrink-0 pr-6 sm:w-1/2 lg:w-1/3"
        >
          <TemplateCard
            organizationId={organizationId}
            templateId={template.id}
            name={template.name}
            description={template.description}
            selected={selectedTemplateId === template.id}
            onSelect={(versionId, layout, fieldSchema, name) =>
              onSelectTemplate(
                template.id,
                versionId,
                layout,
                fieldSchema,
                name
              )
            }
          />
        </div>
      ))}
    </CarouselViewport>
  );
}
