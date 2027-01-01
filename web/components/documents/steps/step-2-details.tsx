"use client";

import { cn } from "cn";
import { FileSpreadsheet, Layers, User } from "lucide-react";
import { useEffect } from "react";

import { useStepper } from "@/components/dashboard/stepper";
import BulkBody from "@/components/documents/steps/step-2-bulk";
import CsvBody from "@/components/documents/steps/step-2-csv";
import SingleBody from "@/components/documents/steps/step-2-single";

import type { IssueMode } from "@/components/documents/issue-wizard";
import type { IssueWizardFormValues } from "@/lib/schemas/issue-document";
import type { DocumentFieldDef } from "@/lib/schemas/parse-field";
import type { UseFormReturn } from "react-hook-form";

const MODES: {
  id: IssueMode;
  title: string;
  description: string;
  Icon: typeof User;
}[] = [
  {
    id: "single",
    title: "Single",
    description: "Issue one document at a time.",
    Icon: User,
  },
  {
    id: "bulk",
    title: "Bulk",
    description: "Create up to 500 rows at once.",
    Icon: Layers,
  },
  {
    id: "csv",
    title: "CSV",
    description: "Upload a spreadsheet of recipients.",
    Icon: FileSpreadsheet,
  },
];

interface DetailsStepProps {
  mode: IssueMode;
  onChangeMode: (mode: IssueMode) => void;
  schemaFields: DocumentFieldDef[];
  form: UseFormReturn<IssueWizardFormValues, unknown, unknown>;
  onCsvRowCountChange: (rowCount: number) => void;
}

export default function DetailsStep({
  mode,
  onChangeMode,
  schemaFields,
  form,
  onCsvRowCountChange,
}: DetailsStepProps) {
  const { setOnNext } = useStepper();

  useEffect(() => {
    setOnNext(() => form.trigger());
    return () => setOnNext(null);
  }, [form, setOnNext]);

  return (
    <div className="w-full max-w-5xl space-y-8">
      <div
        role="group"
        aria-label="Issue mode"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {MODES.map(({ id, title, description, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => onChangeMode(id)}
            className={cn(
              "grid grid-cols-[auto_1fr] items-center gap-x-4 rounded-2xl border border-border/40 p-4 text-left transition-all sm:flex sm:flex-col sm:items-start sm:gap-2 sm:p-5",
              mode === id
                ? "bg-primary shadow-bevel"
                : "bg-background shadow-sm"
            )}
          >
            <div
              className={cn(
                "row-span-2 flex size-10 items-center justify-center rounded-full",
                mode === id ? "bg-background/20 text-background/80" : "bg-muted"
              )}
            >
              <Icon className="size-5" />
            </div>
            <div>
              <p
                className={cn(
                  "text-sm font-medium",
                  mode === id && "text-background"
                )}
              >
                {title}
              </p>
              <p
                className={cn(
                  "text-xs text-muted-foreground",
                  mode === id && "text-background/60"
                )}
              >
                {description}
              </p>
            </div>
          </button>
        ))}
      </div>

      <div>
        {mode === "single" ? (
          <SingleBody schemaFields={schemaFields} form={form} />
        ) : null}

        {mode === "bulk" ? (
          <BulkBody schemaFields={schemaFields} form={form} />
        ) : null}

        {mode === "csv" ? (
          <CsvBody
            schemaFields={schemaFields}
            form={form}
            onRowCountChange={onCsvRowCountChange}
          />
        ) : null}
      </div>
    </div>
  );
}
