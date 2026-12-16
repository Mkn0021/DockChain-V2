"use client";

import { FileText, Layers, Tag, type LucideIcon } from "lucide-react";
import { useEffect } from "react";

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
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
    <div className="mx-auto grid w-full max-w-5xl gap-8 pb-6 md:grid-cols-[1.2fr_auto_1fr] md:items-center">
      <TemplateCardWrapper
        layout={layout}
        selected={false}
        className="w-full"
      />

      <MaskedDivider />

      <div className="flex flex-col gap-6 py-6">
        <dl className="flex flex-col gap-2">
          {details.map(({ icon, label, value }) => (
            <DetailItem key={label} icon={icon} label={label} value={value} />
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
