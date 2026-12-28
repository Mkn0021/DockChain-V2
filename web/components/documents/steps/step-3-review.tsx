"use client";

import {
  FileText,
  Layers,
  Tag,
  Calendar,
  User,
  Link as LinkIcon,
  Files,
  Table,
  type LucideIcon,
  Save,
} from "lucide-react";
import { useState } from "react";

import {
  DataTable,
  DataTableCount,
  DataTableProvider,
  DataTableSearch,
  DataTableToolbar,
} from "@/components/dashboard/data-table";
import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { TemplateCardWrapper } from "@/components/dashboard/template-card-wrapper";
import { SubmitButton } from "@/components/ui/submit-button";
import { labelFor, type DocumentFieldDef } from "@/lib/schemas/parse-field";
import { renderTemplate } from "@/lib/schemas/parse-layout";

import type { IssueMode } from "@/components/documents/issue-wizard";
import type { IssueWizardFormValues } from "@/lib/schemas/issue-document";
import type { UseFormReturn } from "react-hook-form";

interface ReviewStepProps {
  mode: IssueMode;
  templateName: string;
  layout: string;
  form: UseFormReturn<IssueWizardFormValues, unknown, unknown>;
  csvRowCount: number;
  schemaFields: DocumentFieldDef[];
  onSaveDraft: () => Promise<void>;
}

interface DetailRow {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
}

interface CsvReviewRow {
  fileName: string;
  fileSize: string;
  documentCount: number;
}

type BulkRow = NonNullable<IssueWizardFormValues["bulkRows"]>[number];

function getReviewDetails({
  mode,
  templateName,
  count,
  fields,
  schemaFields,
  recipientName,
  recipientEmail,
  csvFile,
  expiresAt,
  externalRef,
}: {
  mode: IssueMode;
  templateName: string;
  count: number;
  fields: Record<string, string>;
  schemaFields: DocumentFieldDef[];
  recipientName: string;
  recipientEmail: string;
  csvFile: File | null;
  expiresAt: string;
  externalRef: string;
}) {
  const details: DetailRow[] = [
    {
      icon: Tag,
      label: "Template",
      value: (
        <span className="truncate font-medium">{templateName || "—"}</span>
      ),
    },
    {
      icon: Layers,
      label: "Mode",
      value: <span className="capitalize">{mode}</span>,
    },
    {
      icon: Files,
      label: "Documents",
      value: `${count} document${count === 1 ? "" : "s"}`,
    },
  ];

  if (mode === "single") {
    for (const field of schemaFields) {
      details.push({
        icon: FileText,
        label: labelFor(field),
        value: fields[field.key] || "—",
      });
    }
    if (recipientName) {
      details.push({ icon: User, label: "Recipient", value: recipientName });
    }
    if (recipientEmail) {
      details.push({
        icon: User,
        label: "Recipient email",
        value: recipientEmail,
      });
    }
  }

  if (mode === "csv" && csvFile) {
    details.push({ icon: Table, label: "File", value: csvFile.name });
  }

  if (expiresAt) {
    details.push({
      icon: Calendar,
      label: "Expires at",
      value: new Date(expiresAt).toLocaleDateString(),
    });
  }

  if (externalRef) {
    details.push({ icon: LinkIcon, label: "External ref", value: externalRef });
  }

  return details;
}

export default function ReviewStep({
  mode,
  templateName,
  layout,
  form,
  csvRowCount,
  schemaFields,
  onSaveDraft,
}: ReviewStepProps) {
  const [bulkSearch, setBulkSearch] = useState("");
  const [savingDraft, setSavingDraft] = useState(false);

  async function handleSaveDraft() {
    setSavingDraft(true);
    try {
      await onSaveDraft();
    } finally {
      setSavingDraft(false);
    }
  }
  const values = form.getValues();
  const recipientName = values.recipientName ?? "";
  const recipientEmail = values.recipientEmail ?? "";
  const expiresAt = values.expiresAt ?? "";
  const externalRef = values.externalRef ?? "";
  const bulkRows = values.bulkRows ?? [];
  const csvFile = values.csvFile ?? null;
  const fieldsValues = values.fields ?? {};

  const merged: Record<string, string> = {
    ...fieldsValues,
    recipient_name: recipientName || fieldsValues.recipient_name || "",
  };
  const renderedDocument = renderTemplate(layout, merged);

  const countByMode: Record<IssueMode, number> = {
    single: 1,
    bulk: bulkRows.length,
    csv: csvRowCount,
  };
  const count = countByMode[mode];

  const bulkColumns = [
    {
      id: "number",
      accessorFn: (_row: BulkRow, index: number) => index + 1,
      header: "#",
    },
    ...schemaFields.map((field) => ({
      id: field.key,
      accessorFn: (row: BulkRow) => row.fields[field.key] || "",
      header: labelFor(field),
    })),
    {
      id: "recipient",
      accessorFn: (row: BulkRow) => row.recipientName || "",
      header: "Recipient",
    },
  ];

  const csvRows: CsvReviewRow[] = csvFile
    ? [
        {
          fileName: csvFile.name,
          fileSize: `${(csvFile.size / 1024).toFixed(1)} KB`,
          documentCount: csvRowCount,
        },
      ]
    : [];
  const csvColumns = [
    {
      id: "fileName",
      accessorFn: (row: CsvReviewRow) => row.fileName,
      header: "CSV file",
    },
    {
      id: "fileSize",
      accessorFn: (row: CsvReviewRow) => row.fileSize,
      header: "Size",
    },
    {
      id: "documentCount",
      accessorFn: (row: CsvReviewRow) => row.documentCount,
      header: "Documents",
    },
  ];

  const details = getReviewDetails({
    mode,
    templateName,
    count,
    fields: fieldsValues,
    schemaFields,
    recipientName,
    recipientEmail,
    csvFile,
    expiresAt,
    externalRef,
  });

  function renderPreview() {
    if (mode === "single") {
      if (!renderedDocument) {
        return null;
      }
      return (
        <TemplateCardWrapper
          layout={renderedDocument}
          selected={false}
          className="w-full"
        />
      );
    }

    if (mode === "bulk") {
      return (
        <DataTableProvider
          search={bulkSearch}
          onSearchChange={setBulkSearch}
          className="w-full"
        >
          <DataTableToolbar sticky={false}>
            <DataTableSearch placeholder="Search bulk rows…" />
            <DataTableCount total={bulkRows.length} unit="rows" />
          </DataTableToolbar>
          <div className="max-h-stepper-viewport overflow-auto">
            <DataTable
              data={bulkRows}
              columns={bulkColumns as never}
              emptyMessage="No bulk rows to review."
              className="w-full"
            />
          </div>
        </DataTableProvider>
      );
    }

    return (
      <DataTableProvider className="w-full">
        <DataTableToolbar sticky={false}>
          <DataTableCount total={csvRowCount} unit="documents" />
        </DataTableToolbar>
        <DataTable
          data={csvRows}
          columns={csvColumns}
          emptyMessage="No CSV file selected."
        />
      </DataTableProvider>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 pb-10 md:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] md:items-start">
      <div className="sticky top-6 flex w-full items-start justify-center">
        {renderPreview()}
      </div>

      <MaskedDivider className="h-full" />

      <div className="flex w-full flex-col gap-6">
        <dl className="flex flex-col gap-2">
          {details.map(({ icon, label, value }) => (
            <DetailItem key={label} icon={icon} label={label} value={value} />
          ))}
        </dl>

        {mode === "csv" ? null : (
          <div className="flex flex-col border-t border-border pt-6">
            <SubmitButton
              type="button"
              variant="secondary"
              pending={savingDraft}
              onClick={handleSaveDraft}
            >
              <Save className="mr-2 size-4" />
              Save as draft
            </SubmitButton>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Save now and finalize later.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
