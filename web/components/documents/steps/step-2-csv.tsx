"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import {
  checkCsvHeader,
  downloadCsvTemplate,
  OPTIONAL_CSV_COLUMNS,
} from "@/lib/schemas/csv";

import type { IssueWizardFormValues } from "@/lib/schemas/issue-document";
import type { DocumentFieldDef } from "@/lib/schemas/parse-field";

interface CsvBodyProps {
  schemaFields: DocumentFieldDef[];
  form: UseFormReturn<IssueWizardFormValues, unknown, unknown>;
  onRowCountChange: (rowCount: number) => void;
}

function countCsvRows(text: string): number {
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
  const [fileError, setFileError] = useState("");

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
          {OPTIONAL_CSV_COLUMNS.map((col) => (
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => downloadCsvTemplate(schemaFields)}
        >
          <Download className="size-4" />
          Download CSV template
        </Button>
      </div>

      <Controller
        control={form.control}
        name="csvFile"
        render={({ field, fieldState }) => {
          async function selectFile(next: File | null) {
            setFileError("");
            if (!next) {
              field.onChange(null);
              onRowCountChange(0);
              return;
            }
            const text = await next.text();
            const problem = /\.csv$/i.test(next.name)
              ? checkCsvHeader(text, schemaFields)
              : "Only .csv files are supported.";
            const count = countCsvRows(text);
            if (problem || count === 0) {
              setFileError(problem ?? "The file has a header but no rows.");
              field.onChange(null);
              onRowCountChange(0);
              return;
            }
            field.onChange(next);
            onRowCountChange(count);
          }

          return (
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                selectFile(event.dataTransfer.files?.[0] ?? null);
              }}
            >
              <input
                ref={(element) => {
                  inputRef.current = element;
                  field.ref(element);
                }}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(event) => {
                  selectFile(event.target.files?.[0] ?? null);
                  event.target.value = "";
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
                    Click or drop a .csv file
                  </p>
                </button>
              )}
              {fileError ? (
                <FieldError errors={[{ message: fileError }]} />
              ) : null}
              {fieldState.error && <FieldError errors={[fieldState.error]} />}
            </div>
          );
        }}
      />
    </div>
  );
}
