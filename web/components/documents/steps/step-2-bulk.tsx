"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useFieldArray, type UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  inputTypeForField,
  labelFor,
  type DocumentFieldDef,
} from "@/lib/schemas/parse-field";

import type { IssueWizardFormValues } from "@/lib/schemas/issue-document";

const MAX_ROWS = 500;

interface BulkBodyProps {
  schemaFields: DocumentFieldDef[];
  form: UseFormReturn<IssueWizardFormValues, unknown, unknown>;
}

export default function BulkBody({ schemaFields, form }: BulkBodyProps) {
  const {
    fields: rows,
    append,
    insert,
    remove,
  } = useFieldArray({
    control: form.control,
    name: "bulkRows",
  });

  const [removed, setRemoved] = useState<{
    index: number;
    row: NonNullable<IssueWizardFormValues["bulkRows"]>[number];
  } | null>(null);

  function removeRow(index: number) {
    const row = form.getValues("bulkRows")?.[index];
    if (row) {
      setRemoved({ index, row });
      remove(index);
    }
  }

  useEffect(() => {
    const bulkRows = form.getValues("bulkRows") ?? [];
    if (bulkRows.length === 0) {
      append({
        fields: Object.fromEntries(schemaFields.map(({ key }) => [key, ""])),
        recipientName: "",
        recipientEmail: "",
      });
    }
  }, [append, form, schemaFields]);

  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Rows</h3>
        <span className="text-xs text-muted-foreground">
          {rows.length} / {MAX_ROWS}
        </span>
      </div>

      {rows.map((row, index) => (
        <div
          key={row.id}
          className="space-y-4 rounded-2xl border border-border p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Row {index + 1}
            </span>
            {rows.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => removeRow(index)}
                aria-label={`Remove row ${index + 1}`}
              >
                <Trash2 className="size-4" />
              </Button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {schemaFields.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`${row.id}-${field.key}`}
                  className="mb-1 block text-sm font-medium"
                >
                  {labelFor(field)}
                  {field.required ? (
                    <span className="text-destructive"> *</span>
                  ) : null}
                </label>
                <Controller
                  control={form.control}
                  name={`bulkRows.${index}.fields.${field.key}`}
                  render={({ field: input, fieldState }) => {
                    const handleBlur = input.onBlur;
                    const handleValueChange = input.onChange;

                    return (
                      <>
                        {field.type === "enum" ? (
                          <Select
                            id={`${row.id}-${field.key}`}
                            name={input.name}
                            onBlur={handleBlur}
                            ref={input.ref}
                            value={input.value}
                            options={[
                              { value: "", label: "Select…" },
                              ...(field.options ?? []).map((option) => ({
                                value: option,
                                label: option,
                              })),
                            ]}
                            onValueChange={handleValueChange}
                            aria-invalid={fieldState.invalid}
                          />
                        ) : (
                          <Input
                            {...input}
                            id={`${row.id}-${field.key}`}
                            type={inputTypeForField(field)}
                            aria-invalid={fieldState.invalid}
                          />
                        )}
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </>
                    );
                  }}
                />
              </div>
            ))}

            <div>
              <label
                htmlFor={`${row.id}-recipient_name`}
                className="mb-1 block text-sm font-medium"
              >
                Recipient name
              </label>
              <Controller
                control={form.control}
                name={`bulkRows.${index}.recipientName`}
                render={({ field, fieldState }) => (
                  <>
                    <Input
                      {...field}
                      id={`${row.id}-recipient_name`}
                      placeholder="Optional"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.error && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </>
                )}
              />
            </div>

            <div>
              <label
                htmlFor={`${row.id}-recipient_email`}
                className="mb-1 block text-sm font-medium"
              >
                Recipient email
              </label>
              <Controller
                control={form.control}
                name={`bulkRows.${index}.recipientEmail`}
                render={({ field, fieldState }) => (
                  <>
                    <Input
                      {...field}
                      id={`${row.id}-recipient_email`}
                      type="email"
                      placeholder="Optional"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.error && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </>
                )}
              />
            </div>
          </div>
        </div>
      ))}

      {removed ? (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl bg-muted px-4 py-2 text-sm"
        >
          <span>Row {removed.index + 1} removed.</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              insert(removed.index, removed.row);
              setRemoved(null);
            }}
          >
            Undo
          </Button>
        </div>
      ) : null}

      <Button
        type="button"
        variant="outline"
        onClick={() =>
          append({
            fields: Object.fromEntries(
              schemaFields.map(({ key }) => [key, ""])
            ),
            recipientName: "",
            recipientEmail: "",
          })
        }
        disabled={rows.length >= MAX_ROWS}
        className="w-full"
      >
        <Plus className="size-4" />
        Add row
      </Button>
    </div>
  );
}
