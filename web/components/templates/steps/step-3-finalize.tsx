"use client";

import { FileText, Layers, Tag, type LucideIcon } from "lucide-react";
import { useEffect } from "react";

import InfoBox from "@/components/dashboard/info-box";
import { useStepper } from "@/components/dashboard/stepper";
import { TemplateCardWrapper } from "@/components/dashboard/template-card-wrapper";
import { StatusBadge } from "@/components/ui/status-badge";

import type { TemplateField } from "@/lib/schemas/template";

interface FinalizeStepProps {
  name: string;
  description: string;
  layout: string;
  fields: TemplateField[];
  version: number;
}

interface DetailRow {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
}

export default function FinalizeStep({
  name,
  description,
  layout,
  fields,
  version,
}: FinalizeStepProps) {
  const { setCanGoToNextStep } = useStepper();

  useEffect(() => {
    setCanGoToNextStep(true);
  }, [setCanGoToNextStep]);

  const details: DetailRow[] = [
    {
      icon: Tag,
      label: "Name",
      value: (
        <span className="truncate font-medium">
          {name || "Untitled template"}
        </span>
      ),
    },
    {
      icon: FileText,
      label: "Description",
      value: description || (
        <span className="text-muted-foreground italic">No description</span>
      ),
    },
    {
      icon: Layers,
      label: "Contents",
      value: (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            {fields.length} {fields.length === 1 ? "field" : "fields"}
          </span>
          <span className="text-muted-foreground">·</span>
          <StatusBadge label={`Version ${version}`} tone="info" />
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 pb-6 md:grid-cols-[1fr_auto_1fr] md:items-start">
      <TemplateCardWrapper
        layout={layout}
        selected={false}
        className="w-full"
      />

      <div className="mx-auto my-auto hidden h-[calc(100%-3rem)] w-px border-l-2 border-dashed border-border/60 mask-[linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)] md:block" />

      <div className="flex flex-col gap-6 py-6">
        <dl className="flex flex-col gap-2">
          {details.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="group -mx-3 flex cursor-pointer items-center gap-3 rounded-xl p-3 transition-colors select-none hover:bg-muted/70"
            >
              <div className="flex size-14 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary shadow-bevel ring-2 ring-border/40">
                <Icon className="size-8" />
              </div>
              <div className="flex min-w-0 flex-col">
                <dt className="text-sm leading-tight text-muted-foreground transition-colors group-hover:text-foreground">
                  {label}
                </dt>
                <dd className="truncate text-lg">{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <InfoBox
          className="w-full"
          items={[
            "Publishing creates a new immutable version. Previous versions remain available.",
          ]}
        />
      </div>
    </div>
  );
}
