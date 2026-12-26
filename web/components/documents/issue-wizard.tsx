"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";

import { StepperLayout, StepperProvider } from "@/components/dashboard/stepper";
import { toast } from "@/components/providers/toast-provider";
import {
  useBulkCreateDocuments,
  useCreateDocument,
  useImportDocumentsCsv,
} from "@/lib/api/queries/documents";
import {
  selectLatestPublishedVersion,
  useTemplateDetail,
} from "@/lib/api/queries/templates";
import {
  buildIssueDocumentSchema,
  type IssueWizardFormValues,
} from "@/lib/schemas/issue-document";
import {
  parseFieldSchema,
  type DocumentFieldValues,
} from "@/lib/schemas/parse-field";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";

import SelectionStep from "./steps/step-1-template";
import DetailsStep from "./steps/step-2-details";
import ReviewStep from "./steps/step-3-review";

export type IssueMode = "single" | "bulk" | "csv";

export interface BulkRow {
  key: string;
  fields: Record<string, string>;
  recipientName: string;
  recipientEmail: string;
}

function createIssueResolver(
  schema: ReturnType<typeof buildIssueDocumentSchema>
) {
  return zodResolver(schema) as unknown as Resolver<
    IssueWizardFormValues,
    unknown,
    unknown
  >;
}

const STEPS = [
  {
    title: "Template",
    description: "Pick a published template to issue from.",
    nextButtonText: "Next",
  },
  {
    title: "Details",
    description: "Choose mode and fill in details.",
    nextButtonText: "Next",
  },
  {
    title: "Review",
    description: "Review and confirm the document(s) to issue.",
    nextButtonText: "Issue",
  },
];

interface IssueWizardProps {
  organizationId: string;
  organizationSlug: string;
}

export function IssueWizard({
  organizationId,
  organizationSlug,
}: IssueWizardProps) {
  const router = useRouter();
  const isIssuing = useRef(false);

  const [current, setCurrent] = useState(0);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [versionId, setVersionId] = useState<string | null>(null);
  const [layout, setLayout] = useState("");
  const [rawFieldSchema, setRawFieldSchema] = useState<unknown>(null);

  const [mode, setMode] = useState<IssueMode>("single");
  const [csvRowCount, setCsvRowCount] = useState(0);

  const schemaFields = useMemo(
    () => (rawFieldSchema ? parseFieldSchema(rawFieldSchema) : []),
    [rawFieldSchema]
  );

  const schemaKeys = useMemo(
    () => new Set(schemaFields.map((f) => f.key)),
    [schemaFields]
  );

  const dirty = Boolean(templateId) && current > 0;
  useUnsavedChanges(dirty);

  const issueSchema = useMemo(
    () => buildIssueDocumentSchema(schemaFields),
    [schemaFields]
  );
  const resolverRef = useRef<Resolver<IssueWizardFormValues, unknown, unknown>>(
    createIssueResolver(issueSchema)
  );
  resolverRef.current = createIssueResolver(issueSchema);

  const form = useForm<IssueWizardFormValues, unknown, unknown>({
    defaultValues: {
      mode: "single",
      recipientName: "",
      recipientEmail: "",
      expiresAt: "",
      externalRef: "",
      fields: {},
      bulkRows: [],
      csvFile: null,
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
    resolver: (values, context, options) =>
      resolverRef.current(values, context, options),
  });

  useEffect(() => {
    form.setValue("mode", mode);
  }, [form, mode]);

  useEffect(() => {
    if (!versionId) {
      return;
    }
    const fields: Record<string, string> = {};
    for (const field of schemaFields) {
      fields[field.key] = "";
    }
    form.reset({
      mode,
      recipientName: "",
      recipientEmail: "",
      expiresAt: "",
      externalRef: "",
      fields,
      bulkRows: [],
      csvFile: null,
    });
    setCsvRowCount(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionId]);

  const createDocument = useCreateDocument(organizationId);
  const mutateCreate = createDocument.mutateAsync;
  const createBulk = useBulkCreateDocuments(organizationId);
  const bulkCreateAsync = createBulk.mutateAsync;
  const importCsv = useImportDocumentsCsv(organizationId);
  const importCsvAsync = importCsv.mutateAsync;

  const issueSingle = useCallback(
    (isDraft = false) => {
      if (!versionId) {
        return Promise.resolve(null);
      }
      const values = form.getValues();
      const fields: DocumentFieldValues = {};
      for (const [key, value] of Object.entries(values.fields ?? {})) {
        if (!schemaKeys.has(key)) {
          continue;
        }
        const def = schemaFields.find((f) => f.key === key);
        if (def?.type === "number" && value !== "") {
          fields[key] = Number(value);
        } else {
          fields[key] = value;
        }
      }

      const name = (values.recipientName ?? "").trim();
      const email = (values.recipientEmail ?? "").trim();
      const recipient = name && email ? { name, email } : undefined;

      return mutateCreate({
        templateVersionId: versionId,
        fields,
        recipient,
        expiresAt: values.expiresAt
          ? new Date(values.expiresAt).toISOString()
          : undefined,
        externalRef: values.externalRef || undefined,
        mode: isDraft ? "draft" : "ready",
      });
    },
    [form, mutateCreate, versionId, schemaKeys, schemaFields]
  );

  const issueBulk = useCallback(
    (isDraft = false) => {
      const bulkRows = form.getValues("bulkRows") ?? [];
      if (!versionId || bulkRows.length === 0) {
        return Promise.resolve(null);
      }
      const items = bulkRows.map((row) => {
        const fields: DocumentFieldValues = {};
        for (const [key, value] of Object.entries(row.fields)) {
          if (!schemaKeys.has(key)) {
            continue;
          }
          const def = schemaFields.find((f) => f.key === key);
          if (def?.type === "number" && value !== "") {
            fields[key] = Number(value);
          } else {
            fields[key] = value;
          }
        }
        const name = (row.recipientName ?? "").trim();
        const email = (row.recipientEmail ?? "").trim();
        const recipient = name && email ? { name, email } : undefined;
        return { fields, recipient };
      });

      return bulkCreateAsync({
        templateVersionId: versionId,
        items,
        mode: isDraft ? "draft" : "ready",
      });
    },
    [form, versionId, schemaKeys, schemaFields, bulkCreateAsync]
  );

  const issueCsv = useCallback(() => {
    const { csvFile } = form.getValues();
    if (!versionId || !csvFile) {
      return Promise.resolve(null);
    }
    const formData = new FormData();
    formData.set("templateVersionId", versionId);
    formData.set("file", csvFile);
    return importCsvAsync(formData);
  }, [form, versionId, importCsvAsync]);

  const handleIssue = useCallback(async () => {
    if (isIssuing.current) {
      return false;
    }
    isIssuing.current = true;
    try {
      if (mode === "single") {
        const doc = await issueSingle();
        if (doc?.id) {
          toast.success("Document created and ready to be batched.");
          router.push(`/${organizationSlug}/documents`);
          return true;
        }
        return false;
      }
      if (mode === "bulk") {
        const result = await issueBulk();
        if (result) {
          toast.success(
            `Created ${result.created} document${result.created === 1 ? "" : "s"} ready to be batched.`
          );
          router.push(`/${organizationSlug}/documents`);
          return true;
        }
        return false;
      }
      const result = await issueCsv();
      if (result) {
        const [firstError] = result.errors ?? [];
        if (firstError) {
          toast.error(
            `${result.errors?.length} row(s) were skipped. Row ${firstError.index + 1}: ${firstError.message}`
          );
        }
        toast.success(
          `Imported ${result.created} document${result.created === 1 ? "" : "s"} ready to be batched.`
        );
        router.push(`/${organizationSlug}/documents`);
        return true;
      }
      return false;
    } catch (error) {
      toast.error(`Issue failed: ${(error as Error).message}`);
      return false;
    } finally {
      isIssuing.current = false;
    }
  }, [mode, issueSingle, issueBulk, issueCsv, organizationSlug, router]);

  const handleSaveDraft = useCallback(async () => {
    if (isIssuing.current) {
      return;
    }
    isIssuing.current = true;
    try {
      if (mode === "single") {
        const doc = await issueSingle(true);
        if (doc?.id) {
          toast.success("Draft saved.");
          router.push(`/${organizationSlug}/documents/${doc.id}`);
        }
      } else if (mode === "bulk") {
        const result = await issueBulk(true);
        if (result) {
          toast.success(`Saved ${result.created} drafts.`);
          router.push(`/${organizationSlug}/documents`);
        }
      }
    } catch (error) {
      toast.error(`Draft save failed: ${(error as Error).message}`);
    } finally {
      isIssuing.current = false;
    }
  }, [mode, issueSingle, issueBulk, organizationSlug, router]);

  const [requestedId, setRequestedId] = useState<string | null>(null);
  const requested = useTemplateDetail(organizationId, requestedId);

  useEffect(() => {
    setRequestedId(new URLSearchParams(window.location.search).get("template"));
  }, []);

  useEffect(() => {
    if (!requested.data) {
      return;
    }
    const version = selectLatestPublishedVersion(requested.data.versions);
    if (version) {
      setTemplateId(requested.data.id);
      setVersionId(version.id);
      setLayout(version.layout ?? "");
      setRawFieldSchema(version.fieldSchema);
      setTemplateName(requested.data.name);
      setCurrent(1);
    }
    setRequestedId(null);
  }, [requested.data]);

  // The last button says exactly what it will create.
  const issueCounts: Record<IssueMode, number> = {
    single: 1,
    bulk: current === 2 ? (form.getValues("bulkRows")?.length ?? 0) : 0,
    csv: csvRowCount,
  };
  const issueCount = issueCounts[mode];
  const steps = STEPS.map((step, index) =>
    index === 2
      ? {
          ...step,
          nextButtonText: `Issue ${issueCount} document${issueCount === 1 ? "" : "s"}`,
        }
      : step
  );

  function handleSelectTemplate(
    nextTemplateId: string,
    nextVersionId: string,
    nextLayout: string,
    nextFieldSchema: unknown,
    nextName: string
  ) {
    setTemplateId(nextTemplateId);
    setVersionId(nextVersionId);
    setLayout(nextLayout);
    setRawFieldSchema(nextFieldSchema);
    setTemplateName(nextName);
  }

  return (
    <StepperProvider>
      <StepperLayout
        steps={steps}
        current={current}
        onFinalNext={handleIssue}
        setCurrent={(next) => {
          if (next >= steps.length) {
            return;
          }
          setCurrent(next);
        }}
      >
        {current === 0 ? (
          <SelectionStep
            organizationId={organizationId}
            selectedTemplateId={templateId}
            onSelectTemplate={handleSelectTemplate}
          />
        ) : null}

        {current === 1 ? (
          <DetailsStep
            mode={mode}
            onChangeMode={setMode}
            schemaFields={schemaFields}
            form={form}
            onCsvRowCountChange={setCsvRowCount}
          />
        ) : null}

        {current === 2 ? (
          <ReviewStep
            mode={mode}
            templateName={templateName}
            layout={layout}
            form={form}
            csvRowCount={csvRowCount}
            schemaFields={schemaFields}
            onSaveDraft={handleSaveDraft}
          />
        ) : null}
      </StepperLayout>
    </StepperProvider>
  );
}
