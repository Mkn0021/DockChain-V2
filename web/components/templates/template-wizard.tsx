"use client";

import { useCallback, useRef, useState } from "react";

import { StepperLayout, StepperProvider } from "@/components/dashboard/stepper";
import { toast } from "@/components/providers/toast-provider";
import UploadStep from "@/components/templates/steps/step-1-upload";
import FieldsStep, {
  FieldsStepAction,
} from "@/components/templates/steps/step-2-fields";
import FinalizeStep from "@/components/templates/steps/step-3-finalize";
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
    description: "Review your template and publish this version.",
    nextButtonText: "Publish version",
  },
];

const EDIT_STEPS = [
  {
    title: "Details",
    description: "Update the template name, description, or SVG layout.",
    nextButtonText: "Next",
  },
  {
    title: "Fields",
    description: "Review and adjust the fields for this version.",
    nextButtonText: "Next",
  },
  {
    title: "Review",
    description: "Double-check your changes before publishing a new version.",
    nextButtonText: "Publish changes",
  },
];

export interface TemplateWizardPayload {
  name: string;
  description: string | null;
  layout: string;
  fieldSchema: { fields: TemplateField[] };
}

interface TemplateWizardProps {
  mode?: "create" | "edit";
  initialValues?: {
    name?: string;
    description?: string;
    layout?: string;
    fields?: TemplateField[];
  };
  onSubmit: (payload: TemplateWizardPayload) => Promise<boolean>;
  submitLabel?: string;
  startStep?: number;
  versionNumber?: number;
}

export function TemplateWizard({
  mode = "create",
  initialValues,
  onSubmit,
  submitLabel,
  startStep = 0,
  versionNumber = 1,
}: TemplateWizardProps) {
  const stepDefinitions = mode === "edit" ? EDIT_STEPS : STEPS;

  const [current, setCurrent] = useState(() =>
    Math.min(Math.max(startStep, 0), stepDefinitions.length - 1)
  );
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  );
  const [layout, setLayout] = useState(initialValues?.layout ?? "");
  const [fields, setFields] = useState<TemplateField[]>(
    initialValues?.fields ?? []
  );
  const isSubmitting = useRef(false);

  const steps = submitLabel
    ? stepDefinitions.map((step, i) =>
        i === stepDefinitions.length - 1
          ? { ...step, nextButtonText: submitLabel }
          : step
      )
    : stepDefinitions;

  const handleSubmit = useCallback(async () => {
    if (isSubmitting.current) {
      return false;
    }
    isSubmitting.current = true;
    const parsed = templateFieldSchemaObject.safeParse({ fields });
    if (!parsed.success) {
      toast.error("Fix the field schema before saving.");
      isSubmitting.current = false;
      return false;
    }
    try {
      return await onSubmit({
        name: name.trim(),
        description: description || null,
        layout,
        fieldSchema: parsed.data,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the template. Please try again."
      );
      return false;
    } finally {
      isSubmitting.current = false;
    }
  }, [onSubmit, fields, name, description, layout]);

  function handleLayoutChange(next: string, keys: string[]) {
    setLayout(next);
    setFields((prev) => mergeExtractedKeys(prev, keys));
  }

  const headerAction =
    current === 1 ? (
      <FieldsStepAction fields={fields} onFieldsChange={setFields} />
    ) : null;

  return (
    <StepperProvider>
      <StepperLayout
        steps={steps}
        current={current}
        onFinalNext={handleSubmit}
        headerAction={headerAction}
        setCurrent={(next) => {
          if (next >= steps.length) {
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
            version={versionNumber}
          />
        ) : null}
      </StepperLayout>
    </StepperProvider>
  );
}
