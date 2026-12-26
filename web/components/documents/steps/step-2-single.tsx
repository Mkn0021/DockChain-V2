"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  inputTypeForField,
  labelFor,
  type DocumentFieldDef,
} from "@/lib/schemas/parse-field";

import type { IssueWizardFormValues } from "@/lib/schemas/issue-document";

interface SingleBodyProps {
  schemaFields: DocumentFieldDef[];
  form: UseFormReturn<IssueWizardFormValues, unknown, unknown>;
}

export default function SingleBody({ schemaFields, form }: SingleBodyProps) {
  return (
    <form
      className="grid grid-cols-1 gap-6 md:grid-cols-2"
      onSubmit={(e) => e.preventDefault()}
    >
      {schemaFields.map((field) => (
        <Controller
          key={field.key}
          control={form.control}
          name={`fields.${field.key}`}
          render={({ field: rhf, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={`fields.${field.key}`}>
                {labelFor(field)}
                {field.required ? (
                  <span className="text-destructive"> *</span>
                ) : null}
              </FieldLabel>
              {field.type === "enum" ? (
                <select
                  {...rhf}
                  className="w-full rounded-xl border-2 border-input bg-transparent px-6 py-3 text-base"
                  id={`fields.${field.key}`}
                  aria-invalid={fieldState.invalid}
                >
                  <option value="">Select…</option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  {...rhf}
                  aria-invalid={fieldState.invalid}
                  id={`fields.${field.key}`}
                  type={inputTypeForField(field)}
                  placeholder={`Enter ${labelFor(field)}`}
                />
              )}
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      ))}

      <Controller
        control={form.control}
        name="recipientName"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="recipient_name">Recipient name</FieldLabel>
            <Input
              {...field}
              id="recipient_name"
              placeholder="Optional"
              aria-invalid={fieldState.invalid}
            />
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="recipientEmail"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="recipient_email">Recipient email</FieldLabel>
            <Input
              {...field}
              id="recipient_email"
              type="email"
              placeholder="Optional"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.error && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="expiresAt"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="expires_at">Expires at</FieldLabel>
            <Input
              {...field}
              id="expires_at"
              type="date"
              aria-invalid={fieldState.invalid}
            />
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="externalRef"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="external_ref">External reference</FieldLabel>
            <Input
              {...field}
              id="external_ref"
              placeholder="e.g. PO-2025-001"
              aria-invalid={fieldState.invalid}
            />
          </Field>
        )}
      />
    </form>
  );
}
