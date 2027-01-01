"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import InfoBox from "@/components/dashboard/info-box";
import { useStepper } from "@/components/dashboard/stepper";
import { SvgDropzone } from "@/components/templates/svg-dropzone";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { uploadSchema } from "@/lib/schemas/template";
import { EASE_OUT_EXPO } from "@/lib/utils";

const INSTRUCTIONS = [
  "Upload an SVG containing {{placeholder}} tokens for dynamic fields.",
  "Fields are detected automatically. Customize their labels and types.",
  "Save your template and make it available for document issuance.",
  "Reuse saved templates to issue multiple documents with different data.",
];

interface UploadStepProps {
  name: string;
  onChangeName: (value: string) => void;
  description: string;
  onChangeDescription: (value: string) => void;
  layout: string;
  onChangeLayout: (layout: string, keys: string[]) => void;
}

const transition = {
  duration: 0.25,
  ease: EASE_OUT_EXPO,
};

export default function UploadStep({
  name,
  onChangeName,
  description,
  onChangeDescription,
  layout,
  onChangeLayout,
}: UploadStepProps) {
  const { setOnNext } = useStepper();
  const [showErrors, setShowErrors] = useState(false);

  const parsed = uploadSchema.safeParse({ name, description, layout });
  const errors = parsed.success ? {} : parsed.error.flatten().fieldErrors;
  const nameError = showErrors ? errors.name?.[0] : undefined;
  const descriptionError = showErrors ? errors.description?.[0] : undefined;

  useEffect(() => {
    setOnNext(() => {
      const result = uploadSchema.safeParse({ name, description, layout });
      if (!result.success) {
        setShowErrors(true);
        return Promise.resolve(false);
      }
      return Promise.resolve(true);
    });
    return () => setOnNext(null);
  }, [name, description, layout, setOnNext]);

  return (
    <div className="grid w-full max-w-6xl grid-cols-1 items-stretch gap-8 lg:grid-cols-2">
      <SvgDropzone
        value={layout}
        onChange={onChangeLayout}
        invalid={showErrors && Boolean(errors.layout?.[0])}
      />

      <div className="flex flex-col">
        <AnimatePresence mode="wait" initial={false}>
          {layout.length > 0 ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={transition}
            >
              <div className="space-y-4">
                <Field data-invalid={nameError ? true : undefined}>
                  <FieldLabel htmlFor="template-name">Template name</FieldLabel>
                  <Input
                    id="template-name"
                    value={name}
                    onChange={(e) => onChangeName(e.target.value)}
                    placeholder="e.g. Bachelor of Science Diploma"
                    aria-invalid={nameError ? true : undefined}
                  />
                  {nameError ? (
                    <FieldError errors={[{ message: nameError }]} />
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      At least 2 characters. Shown to your team when issuing
                      documents.
                    </p>
                  )}
                </Field>

                <Field data-invalid={descriptionError ? true : undefined}>
                  <FieldLabel htmlFor="template-description">
                    Description
                  </FieldLabel>
                  <Textarea
                    id="template-description"
                    rows={3}
                    value={description}
                    onChange={(e) => onChangeDescription(e.target.value)}
                    placeholder="Short description shown to your team."
                    aria-invalid={descriptionError ? true : undefined}
                  />
                  {descriptionError ? (
                    <FieldError errors={[{ message: descriptionError }]} />
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Optional. Maximum 280 characters.
                    </p>
                  )}
                </Field>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="info"
              className="mt-auto mb-1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={transition}
            >
              <InfoBox title="How templates work" items={INSTRUCTIONS} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
