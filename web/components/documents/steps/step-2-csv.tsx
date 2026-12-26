"use client";

import { Upload } from "lucide-react";
import { useRef } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import { FieldError } from "@/components/ui/field";

import type { IssueWizardFormValues } from "@/lib/schemas/issue-document";
import type { DocumentFieldDef } from "@/lib/schemas/parse-field";

interface CsvBodyProps {
  schemaFields: DocumentFieldDef[];
  form: UseFormReturn<IssueWizardFormValues, unknown, unknown>;
  onRowCountChange: (rowCount: number) => void;
}

async function countCsvRows(file: File): Promise<number> {
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  return Math.max(0, lines.length - 1);
}

export default function CsvBody({
  schemaFields,
  form,
  onRowCountChange,
}: CsvBodyProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const fieldColumns = schemaFields.map((f) => f.key);
  const optionalColumns = [
    "recipient_name",
    "recipient_email",
    "expires_at",
    "external_ref",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium">Expected columns</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {fieldColumns.map((col) => (
            <code key={col} className="rounded bg-muted px-1.5 py-0.5 text-xs">
              {col}
            </code>
          ))}
          {optionalColumns.map((col) => (
            <code
              key={col}
              className="rounded bg-muted/60 px-1.5 py-0.5 text-xs text-muted-foreground"
            >
              {col}
            </code>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          The header row must include every template field key. Optional columns
          can be added for recipient and metadata.
        </p>
      </div>

      <Controller
        control={form.control}
        name="csvFile"
        render={({ field, fieldState }) => (
          <div>
            <input
              ref={(element) => {
                inputRef.current = element;
                field.ref(element);
              }}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={async (event) => {
                const next = event.target.files?.[0] ?? null;
                if (!next) {
                  field.onChange(null);
                  onRowCountChange(0);
                  return;
                }
                const count = await countCsvRows(next);
                field.onChange(next);
                onRowCountChange(count);
              }}
            />
            {field.value ? (
              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Upload className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{field.value.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(field.value.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    field.onChange(null);
                    onRowCountChange(0);
                    if (inputRef.current) {
                      inputRef.current.value = "";
                    }
                  }}
                  className="text-sm text-destructive hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border py-12 hover:border-muted-foreground"
              >
                <Upload className="size-10 text-muted-foreground" />
                <p className="text-sm font-medium">Upload CSV</p>
                <p className="text-xs text-muted-foreground">
                  Click to select a file
                </p>
              </button>
            )}
            {fieldState.error && <FieldError errors={[fieldState.error]} />}
          </div>
        )}
      />
    </div>
  );
}
