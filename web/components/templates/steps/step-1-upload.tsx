"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";

import InfoBox from "@/components/dashboard/info-box";
import { useStepper } from "@/components/dashboard/stepper";
import { SvgDropzone } from "@/components/templates/svg-dropzone";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

interface UploadFormProps {
  name: string;
  onChangeName: (value: string) => void;
  description: string;
  onChangeDescription: (value: string) => void;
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
  const { setCanGoToNextStep } = useStepper();

  useEffect(() => {
    const ok = layout.length > 0 && name.trim().length >= 2;
    setCanGoToNextStep(ok);
  }, [layout, name, setCanGoToNextStep]);

  return (
    <div className="grid w-full max-w-6xl items-stretch gap-8 lg:grid-cols-2">
      <SvgDropzone value={layout} onChange={onChangeLayout} invalid={false} />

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
              <UploadForm
                name={name}
                onChangeName={onChangeName}
                description={description}
                onChangeDescription={onChangeDescription}
              />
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

function UploadForm({
  name,
  onChangeName,
  description,
  onChangeDescription,
}: UploadFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="template-name"
          className="mb-1.5 block text-sm font-medium"
        >
          Template name
        </label>
        <Input
          id="template-name"
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder="e.g. Bachelor of Science Diploma"
        />
        <p className="mt-1 text-xs text-muted-foreground">
          At least 2 characters. Shown to your team when issuing documents.
        </p>
      </div>

      <div>
        <label
          htmlFor="template-description"
          className="mb-1.5 block text-sm font-medium"
        >
          Description
        </label>
        <Textarea
          id="template-description"
          rows={3}
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="Short description shown to your team."
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Optional. Maximum 280 characters.
        </p>
      </div>
    </div>
  );
}
