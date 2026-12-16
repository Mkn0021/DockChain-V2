"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { StepperLayout, StepperProvider } from "@/components/dashboard/stepper";
import { toast } from "@/components/providers/toast-provider";
import {
  useBulkCreateDocuments,
  useCreateDocument,
  useImportDocumentsCsv,
} from "@/lib/api/queries/documents";
import { buildIssueDocumentSchema } from "@/lib/schemas/issue-document";
import {
  parseFieldSchema,
  type DocumentFieldValues,
} from "@/lib/schemas/parse-field";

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

  const [expiresAt, setExpiresAt] = useState("");
  const [externalRef, setExternalRef] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");

  const [bulkRows, setBulkRows] = useState<BulkRow[]>([]);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvRowCount, setCsvRowCount] = useState(0);

  const schemaFields = useMemo(
    () => (rawFieldSchema ? parseFieldSchema(rawFieldSchema) : []),
    [rawFieldSchema]
  );

  const schemaKeys = useMemo(
    () => new Set(schemaFields.map((f) => f.key)),
    [schemaFields]
  );

  const form = useForm<Record<string, string>>({
    defaultValues: {},
    mode: "onSubmit",
    reValidateMode: "onChange",
    resolver: zodResolver(buildIssueDocumentSchema(schemaFields)),
  });

  useEffect(() => {
    if (!versionId) {
      return;
    }
    const defaults: Record<string, string> = {};
    for (const field of schemaFields) {
      defaults[field.key] = "";
    }
    form.reset(defaults);
    setRecipientName("");
    setRecipientEmail("");
    setBulkRows([]);
    setCsvFile(null);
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
      for (const [key, value] of Object.entries(values)) {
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

      const name = recipientName.trim();
      const email = recipientEmail.trim();
      const recipient = name && email ? { name, email } : undefined;

      return mutateCreate({
        templateVersionId: versionId,
        fields,
        recipient,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
        externalRef: externalRef || undefined,
        mode: isDraft ? "draft" : "ready",
      });
    },
    [
      form,
      mutateCreate,
      versionId,
      schemaKeys,
      schemaFields,
      expiresAt,
      externalRef,
      recipientName,
      recipientEmail,
    ]
  );

  const issueBulk = useCallback(
    (isDraft = false) => {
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
        const name = row.recipientName.trim();
        const email = row.recipientEmail.trim();
        const recipient = name && email ? { name, email } : undefined;
        return { fields, recipient };
      });

      return bulkCreateAsync({
        templateVersionId: versionId,
        items,
        mode: isDraft ? "draft" : "ready",
      });
    },
    [versionId, bulkRows, schemaKeys, schemaFields, bulkCreateAsync]
  );

  const issueCsv = useCallback(() => {
    if (!versionId || !csvFile) {
      return Promise.resolve(null);
    }
    const formData = new FormData();
    formData.set("templateVersionId", versionId);
    formData.set("file", csvFile);
    return importCsvAsync(formData);
  }, [versionId, csvFile, importCsvAsync]);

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
        steps={STEPS}
        current={current}
        onFinalNext={handleIssue}
        setCurrent={(next) => {
          if (next >= STEPS.length) {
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
            expiresAt={expiresAt}
            onChangeExpiresAt={setExpiresAt}
            externalRef={externalRef}
            onChangeExternalRef={setExternalRef}
            recipientName={recipientName}
            recipientEmail={recipientEmail}
            onChangeRecipient={(name, email) => {
              setRecipientName(name);
              setRecipientEmail(email);
            }}
            bulkRows={bulkRows}
            onChangeBulkRows={setBulkRows}
            csvFile={csvFile}
            onChangeCsvFile={(file, count) => {
              setCsvFile(file);
              setCsvRowCount(count);
            }}
          />
        ) : null}

        {current === 2 ? (
          <ReviewStep
            mode={mode}
            templateName={templateName}
            layout={layout}
            formValues={form.getValues()}
            recipientName={recipientName}
            recipientEmail={recipientEmail}
            bulkRows={bulkRows}
            csvFile={csvFile}
            csvRowCount={csvRowCount}
            schemaFields={schemaFields}
            expiresAt={expiresAt}
            externalRef={externalRef}
            onSaveDraft={handleSaveDraft}
          />
        ) : null}
      </StepperLayout>
    </StepperProvider>
  );
}
