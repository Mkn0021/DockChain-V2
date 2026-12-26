"use client";

import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MenuItem } from "@/components/ui/menu-item";
import {
  fieldDialogSchema,
  FIELD_TYPES,
  type TemplateField,
} from "@/lib/schemas/template";

const fieldTypeOptions = FIELD_TYPES.map((type) => ({
  value: type,
  label: type.charAt(0).toUpperCase() + type.slice(1),
}));

interface FieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingKeys: string[];
  onSubmit: (field: TemplateField) => void;
  field?: TemplateField;
}

function getKeyError({
  isEdit,
  submitted,
  key,
  schemaError,
  otherKeys,
}: {
  isEdit: boolean;
  submitted: boolean;
  key: string;
  schemaError?: string;
  otherKeys: string[];
}) {
  if (isEdit || (!submitted && !key)) {
    return;
  }
  if (schemaError) {
    return schemaError;
  }
  const trimmed = key.trim();
  if (!trimmed) {
    return "Key is required.";
  }
  if (otherKeys.includes(trimmed)) {
    return "That key already exists.";
  }
}

function getOptionsList(type: TemplateField["type"], options: string) {
  return type === "enum"
    ? options
        .split(",")
        .map((option) => option.trim())
        .filter(Boolean)
    : undefined;
}

function getOptionsError(
  type: TemplateField["type"],
  submitted: boolean,
  optionsList: string[] | undefined
) {
  return type === "enum" && submitted && !optionsList?.length
    ? "Add at least one option."
    : undefined;
}

function isValidField(
  keyError: string | undefined,
  labelError: string | undefined,
  enumError: string | undefined
) {
  return !keyError && !labelError && !enumError;
}

interface FieldDialogFieldsProps {
  isEdit: boolean;
  keyValue: string;
  keyError?: string;
  onKeyChange: (key: string) => void;
  label: string;
  labelError?: string;
  onLabelChange: (label: string) => void;
  type: TemplateField["type"];
  typeLabel: string;
  typeOpen: boolean;
  onTypeOpenChange: (open: boolean) => void;
  onTypeChange: (type: TemplateField["type"]) => void;
  options: string;
  enumError?: string;
  onOptionsChange: (options: string) => void;
  required: boolean;
  onRequiredChange: (required: boolean) => void;
}

function FieldDialogFields({
  isEdit,
  keyValue,
  keyError,
  onKeyChange,
  label,
  labelError,
  onLabelChange,
  type,
  typeLabel,
  typeOpen,
  onTypeOpenChange,
  onTypeChange,
  options,
  enumError,
  onOptionsChange,
  required,
  onRequiredChange,
}: FieldDialogFieldsProps) {
  return (
    <div className="grid gap-4">
      <Field data-invalid={keyError ? true : undefined}>
        <FieldLabel htmlFor="field-key">Key</FieldLabel>
        <Input
          id="field-key"
          value={keyValue}
          onChange={(e) => onKeyChange(e.target.value)}
          placeholder="e.g. student_name"
          className="font-mono text-xs"
          autoFocus={!isEdit}
          disabled={isEdit}
          aria-invalid={keyError ? true : undefined}
        />
        {keyError && <FieldError errors={[{ message: keyError }]} />}
        {!keyError && isEdit && (
          <p className="mt-1 text-xs text-muted-foreground">
            Key cannot be changed once created.
          </p>
        )}
      </Field>

      <Field data-invalid={labelError ? true : undefined}>
        <FieldLabel htmlFor="field-label">Label</FieldLabel>
        <Input
          id="field-label"
          value={label}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder="e.g. Student name"
          autoFocus={isEdit}
          aria-invalid={labelError ? true : undefined}
        />
        {labelError && <FieldError errors={[{ message: labelError }]} />}
      </Field>

      <Field>
        <FieldLabel htmlFor="field-type">Type</FieldLabel>
        <DropdownMenu open={typeOpen} onOpenChange={onTypeOpenChange}>
          <DropdownMenuTrigger
            id="field-type"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 w-full"
            )}
          >
            <span>{typeLabel}</span>
            <ChevronDown className="size-4 opacity-50" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            matchTriggerWidth
            align="start"
            className="min-w-fit [&>*:first-child]:rounded-t-2xl"
          >
            {fieldTypeOptions.map((option) => (
              <MenuItem
                key={option.value}
                size="sm"
                label={option.label}
                isActive={type === option.value}
                onClick={() => {
                  onTypeChange(option.value);
                  onTypeOpenChange(false);
                }}
              />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </Field>

      {type === "enum" ? (
        <Field data-invalid={enumError ? true : undefined}>
          <FieldLabel htmlFor="field-options">Options</FieldLabel>
          <Input
            id="field-options"
            value={options}
            onChange={(e) => onOptionsChange(e.target.value)}
            placeholder="A, B, C"
            aria-invalid={enumError ? true : undefined}
          />
          {enumError ? (
            <FieldError errors={[{ message: enumError }]} />
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              Comma-separated. At least one option is required.
            </p>
          )}
        </Field>
      ) : null}

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={required}
          onChange={(e) => onRequiredChange(e.target.checked)}
          className="size-4 rounded border-border accent-primary"
        />
        Required
      </label>
    </div>
  );
}

export function FieldDialog({
  open,
  onOpenChange,
  existingKeys,
  onSubmit,
  field,
}: FieldDialogProps) {
  const isEdit = field !== undefined;
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [type, setType] = useState<TemplateField["type"]>("text");
  const [required, setRequired] = useState(false);
  const [options, setOptions] = useState("");
  const [typeOpen, setTypeOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setKey(field?.key ?? "");
      setLabel(field?.label ?? "");
      setType(field?.type ?? "text");
      setRequired(field?.required ?? false);
      setOptions((field?.options ?? []).join(", "));
      setSubmitted(false);
    }
    setTypeOpen(false);
  }, [open, field]);

  const otherKeys = field
    ? existingKeys.filter((k) => k !== field.key)
    : existingKeys;

  const parsed = fieldDialogSchema.safeParse({
    key,
    label,
    type,
    required,
    options,
  });
  const fieldErrors = parsed.success
    ? {}
    : (parsed.error.flatten().fieldErrors as Record<string, string[]>);

  const keyError = getKeyError({
    isEdit,
    submitted,
    key,
    schemaError: fieldErrors.key?.[0],
    otherKeys,
  });

  const labelError =
    submitted || label.length > 0 ? fieldErrors.label?.[0] : undefined;

  const optionsList = getOptionsList(type, options);
  const enumError = getOptionsError(type, submitted, optionsList);

  const isValid = isValidField(keyError, labelError, enumError);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!isValid) {
      return;
    }
    onSubmit({
      key: isEdit ? field.key : key.trim(),
      label: label.trim(),
      type,
      required,
      options: optionsList,
    });
    onOpenChange(false);
  }

  const typeLabel =
    fieldTypeOptions.find((o) => o.value === type)?.label ?? "Text";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit field" : "Add field"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update this field's label, type, and constraints."
                : "Define the new field before adding it to the schema."}
            </DialogDescription>
          </DialogHeader>

          <FieldDialogFields
            isEdit={isEdit}
            keyValue={key}
            keyError={keyError}
            onKeyChange={setKey}
            label={label}
            labelError={labelError}
            onLabelChange={setLabel}
            type={type}
            typeLabel={typeLabel}
            typeOpen={typeOpen}
            onTypeOpenChange={setTypeOpen}
            onTypeChange={setType}
            options={options}
            enumError={enumError}
            onOptionsChange={setOptions}
            required={required}
            onRequiredChange={setRequired}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {isEdit ? "Save changes" : "Add field"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
