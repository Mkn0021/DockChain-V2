import { z } from "zod";

import type { DocumentFieldDef } from "@/lib/schemas/parse-field";

function buildFieldShape(fields: DocumentFieldDef[]) {
  const shape: Record<string, z.ZodType<string, string>> = {};

  for (const field of fields) {
    let base: z.ZodType<string, string>;

    if (field.type === "number") {
      base = z
        .string()
        .refine(
          (v) => v === "" || !Number.isNaN(Number(v)),
          "Must be a number"
        );
    } else if (field.type === "email") {
      base = z.string().email("Enter a valid email");
    } else if (field.type === "date") {
      base = z
        .string()
        .refine(
          (v) => v === "" || !Number.isNaN(Date.parse(v)),
          "Invalid date"
        );
    } else if (field.type === "enum") {
      const options = (field.options ?? []) as [string, ...string[]];
      base =
        options.length > 0
          ? z.enum(options, { message: "Select an option" })
          : z.string();
    } else {
      base = z.string();
    }

    if (field.required) {
      base = base.refine(
        (v) => v !== undefined && v !== null && String(v).trim().length > 0,
        "Required"
      );
    }

    const { maxLength } = field;
    if (maxLength && field.type !== "enum") {
      base = base.refine(
        (v) => typeof v !== "string" || v.length <= maxLength,
        `Max ${maxLength} characters`
      );
    }

    const { pattern } = field;
    if (pattern && field.type !== "enum") {
      base = base.refine(
        (v) => typeof v !== "string" || v === "" || new RegExp(pattern).test(v),
        "Invalid format"
      );
    }

    shape[field.key] = base;
  }

  return shape;
}

const emailValidator = z.string().email("Enter a valid email");

const formShape = z.object({
  mode: z.enum(["single", "bulk", "csv"]),
  recipientName: z.string().optional().default(""),
  recipientEmail: z.string().optional().default(""),
  expiresAt: z.string().optional().default(""),
  externalRef: z.string().optional().default(""),
  fields: z.record(z.string(), z.string()).default({}),
  bulkRows: z
    .array(
      z.object({
        recipientName: z.string().optional().default(""),
        recipientEmail: z.string().optional().default(""),
        fields: z.record(z.string(), z.string()),
      })
    )
    .default([]),
  csvFile: z.instanceof(File).nullable().optional().default(null),
});

export type IssueWizardFormValues = z.input<typeof formShape>;

export function buildIssueDocumentSchema(fields: DocumentFieldDef[]) {
  const fieldShape = buildFieldShape(fields);
  const fieldSchema = z.object(fieldShape);

  return formShape.superRefine((value, ctx) => {
    if (value.mode === "single") {
      const fieldResult = fieldSchema.safeParse(value.fields);
      if (!fieldResult.success) {
        for (const issue of fieldResult.error.issues) {
          ctx.addIssue({ ...issue, path: ["fields", ...issue.path] });
        }
      }
      const hasName = value.recipientName.trim().length > 0;
      const hasEmail = value.recipientEmail.trim().length > 0;
      if (hasName !== hasEmail) {
        ctx.addIssue({
          code: "custom",
          message: "Enter both recipient name and email, or leave both empty.",
          path: ["recipientEmail"],
        });
      } else if (
        hasEmail &&
        !emailValidator.safeParse(value.recipientEmail).success
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid email.",
          path: ["recipientEmail"],
        });
      }
      return;
    }

    if (value.mode === "bulk") {
      if (value.bulkRows.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: "Add at least one row.",
          path: ["bulkRows"],
        });
      }
      for (const [index, row] of value.bulkRows.entries()) {
        const fieldResult = fieldSchema.safeParse(row.fields);
        if (!fieldResult.success) {
          for (const issue of fieldResult.error.issues) {
            ctx.addIssue({
              ...issue,
              path: ["bulkRows", index, "fields", ...issue.path],
            });
          }
        }
        const hasName = (row.recipientName ?? "").trim().length > 0;
        const hasEmail = (row.recipientEmail ?? "").trim().length > 0;
        if (hasName !== hasEmail) {
          ctx.addIssue({
            code: "custom",
            message:
              "Enter both recipient name and email, or leave both empty.",
            path: ["bulkRows", index, "recipientEmail"],
          });
        } else if (
          hasEmail &&
          !emailValidator.safeParse(row.recipientEmail ?? "").success
        ) {
          ctx.addIssue({
            code: "custom",
            message: "Enter a valid email.",
            path: ["bulkRows", index, "recipientEmail"],
          });
        }
      }
      return;
    }

    if (!value.csvFile) {
      ctx.addIssue({
        code: "custom",
        message: "Upload a CSV file.",
        path: ["csvFile"],
      });
    }
  });
}
