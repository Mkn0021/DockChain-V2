"use client";

import { cn } from "cn";
import { LayoutGrid, List, PlusIcon } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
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

type TemplateViewMode = "grid" | "list";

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
  viewMode: TemplateViewMode;
  onSelect: (
    versionId: string,
    layout: string,
    fieldSchema: unknown,
    name: string
  ) => void;
}

function TemplateViewToggle({
  viewMode,
  onChange,
}: {
  viewMode: TemplateViewMode;
  onChange: (viewMode: TemplateViewMode) => void;
}) {
  return (
    <LayoutGroup id="template-view-toggle">
      <div
        role="group"
        aria-label="Template view"
        className="inline-flex items-center gap-0.5 rounded-lg border border-border/50 bg-card/70 p-1 shadow-sm"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Grid view"
          aria-pressed={viewMode === "grid"}
          onClick={() => onChange("grid")}
          className="relative"
        >
          {viewMode === "grid" && (
            <motion.span
              layoutId="template-view-active"
              className="absolute inset-0 rounded-md bg-secondary shadow-bevel"
              transition={{ type: "spring", stiffness: 450, damping: 35 }}
            />
          )}
          <LayoutGrid className="relative z-10 size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="List view"
          aria-pressed={viewMode === "list"}
          onClick={() => onChange("list")}
          className="relative"
        >
          {viewMode === "list" && (
            <motion.span
              layoutId="template-view-active"
              className="absolute inset-0 rounded-md bg-secondary shadow-bevel"
              transition={{ type: "spring", stiffness: 450, damping: 35 }}
            />
          )}
          <List className="relative z-10 size-4" />
        </Button>
      </div>
    </LayoutGroup>
  );
}

function TemplateCard({
  organizationId,
  templateId,
  name,
  description,
  selected,
  viewMode,
  onSelect,
}: TemplateCardProps) {
  const detail = useTemplateDetail(organizationId, templateId);
  const published = detail.data
    ? selectLatestPublishedVersion(detail.data.versions)
    : null;
  const layout = published?.layout ?? null;

  const handleSelect = () => {
    if (published) {
      onSelect(published.id, layout ?? "", published.fieldSchema, name);
    }
  };

  if (viewMode === "list") {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-xl border border-border/40 bg-card/70 p-3 shadow-sm transition-colors hover:bg-muted/30 sm:gap-4",
          selected && "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
        )}
      >
        <div className="w-16 shrink-0 overflow-hidden rounded-md bg-background sm:w-24">
          {layout ? (
            <div
              aria-hidden="true"
              className="block h-auto w-full [&_svg]:h-auto [&_svg]:w-full [&_svg]:object-contain"
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: layout }}
            />
          ) : (
            <div
              aria-hidden="true"
              className={cn(
                "aspect-4/3 w-full bg-muted",
                detail.isPending && "animate-pulse"
              )}
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-medium md:text-lg">{name}</h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {description || "No description provided."}
          </p>
        </div>
        <Button
          className="shrink-0"
          size="sm"
          onClick={handleSelect}
          disabled={!layout || !published}
        >
          Use This
        </Button>
      </div>
    );
  }

  return (
    <TemplateCardWrapper
      layout={layout}
      selected={selected}
      loading={detail.isPending}
    >
      <div className="flex flex-col items-center">
        <h3 className="mb-2 text-lg md:text-xl">{name}</h3>
        <p className="text-sm text-balance text-muted-foreground">
          {description || "No description provided."}
        </p>
      </div>
      <Button
        className="mt-4 w-full"
        onClick={handleSelect}
        disabled={!layout || !published}
      >
        Use This
      </Button>
    </TemplateCardWrapper>
  );
}

function TemplateCardSkeleton() {
  return (
    <div
      aria-hidden
      className={cn(
        "group relative h-auto w-full rounded-lg p-2",
        "bg-white/55 shadow-bevel-card backdrop-blur-md dark:bg-white/10",
        "border border-black/9 dark:border-white/15"
      )}
    >
      <div
        className={cn(
          "relative h-full w-full overflow-hidden rounded-lg",
          "bg-background shadow-card dark:bg-white",
          "border border-black/10 dark:border-white/20"
        )}
      >
        <div className="aspect-4/3 w-full animate-pulse bg-muted" />
      </div>
    </div>
  );
}

export default function SelectionStep({
  organizationId,
  selectedTemplateId,
  onSelectTemplate,
}: SelectionStepProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<TemplateViewMode>("grid");
  const { setOnNext, setHeaderContent, setMiddleContent } = useStepper();

  const { organization, role } = useOrg();
  const canCreateTemplate = can(role, "template", "create");

  const templates = useTemplates(organizationId);
  const detail = useTemplateDetail(organizationId, selectedTemplateId);

  const all = templates.data?.data ?? [];
  const carousel = useCarousel(all.length);
  const { goTo, visible } = carousel;
  const totalPages = Math.max(1, Math.ceil(all.length / visible));

  const publishedVersion = detail.data
    ? selectLatestPublishedVersion(detail.data.versions)
    : null;

  useEffect(() => {
    setOnNext(() => {
      if (!selectedTemplateId) {
        toast.error("Choose a template to continue.");
        return Promise.resolve(false);
      }
      if (!publishedVersion) {
        toast.error("This template has no published version.");
        return Promise.resolve(false);
      }
      return Promise.resolve(true);
    });
    return () => setOnNext(null);
  }, [selectedTemplateId, publishedVersion, setOnNext]);

  useEffect(() => {
    if (selectedTemplateId && !detail.isPending && !publishedVersion) {
      toast.error("This template has no published version. Publish one first.");
    }
  }, [selectedTemplateId, detail.isPending, publishedVersion]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  useEffect(() => {
    goTo((currentPage - 1) * visible);
  }, [goTo, visible, currentPage]);

  useEffect(() => {
    setMiddleContent(
      viewMode === "grid" ? (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      ) : null
    );
    return () => setMiddleContent(null);
  }, [currentPage, totalPages, viewMode, setMiddleContent]);

  useEffect(() => {
    setHeaderContent(
      all.length > 0 && !templates.isPending ? (
        <TemplateViewToggle viewMode={viewMode} onChange={setViewMode} />
      ) : null
    );
    return () => setHeaderContent(null);
  }, [all.length, templates.isPending, viewMode, setHeaderContent]);

  if (templates.isPending) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading templates"
        className="h-auto w-full overflow-hidden"
      >
        <div className="-mr-6 flex">
          {["a", "b", "c"].map((k) => (
            <div key={k} className="w-full shrink-0 pr-6 sm:w-1/2 lg:w-1/3">
              <TemplateCardSkeleton />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (all.length === 0) {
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
    <div className="w-full">
      {viewMode === "grid" ? (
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
                viewMode={viewMode}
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
      ) : (
        <div className="space-y-2">
          {all.map((template) => (
            <TemplateCard
              key={template.id}
              organizationId={organizationId}
              templateId={template.id}
              name={template.name}
              description={template.description}
              selected={selectedTemplateId === template.id}
              viewMode={viewMode}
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
          ))}
        </div>
      )}
    </div>
  );
}
