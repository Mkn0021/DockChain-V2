"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { StepperLayout, StepperProvider } from "@/components/dashboard/stepper";
import { toast } from "@/components/providers/toast-provider";
import UploadStep from "@/components/templates/steps/step-1-upload";
import FieldsStep from "@/components/templates/steps/step-2-fields";
import FinalizeStep from "@/components/templates/steps/step-3-finalize";
import { useCreateTemplate } from "@/lib/api/queries/templates";
import { mergeExtractedKeys } from "@/lib/schemas/parse-field";
import {
  templateFieldSchemaObject,
  type TemplateField,
} from "@/lib/schemas/template";

const STEPS = [
  {
    title: "Upload",
    description: "Upload the SVG layout and give this template a name.",
    nextButtonText: "Next",
  },
  {
    title: "Fields",
    description: "Configure the fields detected from the layout.",
    nextButtonText: "Next",
  },
  {
    title: "Finalize",
    description: "Review the preview and create the template.",
    nextButtonText: "Create template",
  },
];

interface TemplateWizardProps {
  organizationId: string;
  organizationSlug: string;
}

export function TemplateWizard({
  organizationId,
  organizationSlug,
}: TemplateWizardProps) {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [layout, setLayout] = useState("");
  const [fields, setFields] = useState<TemplateField[]>([]);

  const mutation = useCreateTemplate(organizationId);
  const mutateCreate = mutation.mutateAsync;
  const isCreating = useRef(false);

  const handleCreate = useCallback(async () => {
    if (isCreating.current) {
      return false;
    }
    isCreating.current = true;
    const parsed = templateFieldSchemaObject.safeParse({ fields });
    if (!parsed.success) {
      toast.error("Fix the field schema before creating.");
      isCreating.current = false;
      return false;
    }
    try {
      const created = await mutateCreate({
        name: name.trim(),
        description: description || null,
        layout,
        fieldSchema: parsed.data,
      });
      toast.success("Template created.");
      router.replace(`/${organizationSlug}/templates/${created.id}`);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create template."
      );
      return false;
    } finally {
      isCreating.current = false;
    }
  }, [
    mutateCreate,
    fields,
    name,
    description,
    layout,
    organizationSlug,
    router,
  ]);

  function handleLayoutChange(next: string, keys: string[]) {
    setLayout(next);
    setFields((prev) => mergeExtractedKeys(prev, keys));
  }

  return (
    <StepperProvider>
      <StepperLayout
        steps={STEPS}
        current={current}
        onFinalNext={handleCreate}
        setCurrent={(next) => {
          if (next >= STEPS.length) {
            return;
          }
          setCurrent(next);
        }}
      >
        {current === 0 ? (
          <UploadStep
            name={name}
            onChangeName={setName}
            description={description}
            onChangeDescription={setDescription}
            layout={layout}
            onChangeLayout={handleLayoutChange}
          />
        ) : null}

        {current === 1 ? (
          <FieldsStep fields={fields} onFieldsChange={setFields} />
        ) : null}

        {current === 2 ? (
          <FinalizeStep
            name={name}
            description={description}
            layout={layout}
            fields={fields}
          />
        ) : null}
      </StepperLayout>
    </StepperProvider>
  );
}
