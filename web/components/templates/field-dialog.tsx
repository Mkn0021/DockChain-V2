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
import { Input } from "@/components/ui/input";
import { MenuItem } from "@/components/ui/menu-item";
import { FIELD_TYPES, type TemplateField } from "@/lib/schemas/template";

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

const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;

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

  useEffect(() => {
    if (open) {
      setKey(field?.key ?? "");
      setLabel(field?.label ?? "");
      setType(field?.type ?? "text");
      setRequired(field?.required ?? false);
      setOptions((field?.options ?? []).join(", "));
    }
    setTypeOpen(false);
  }, [open, field]);

  const otherKeys = field
    ? existingKeys.filter((k) => k !== field.key)
    : existingKeys;

  const keyError = (() => {
    if (isEdit) {
      return null;
    }
    const trimmed = key.trim();
    if (!trimmed) {
      return "Key is required.";
    }
    if (!KEY_PATTERN.test(trimmed)) {
      return "Use lowercase letters, digits, and underscores; must start with a letter.";
    }
    if (otherKeys.includes(trimmed)) {
      return "That key already exists.";
    }
    return null;
  })();

  const labelError = label.trim().length === 0 ? "Label is required." : null;
  const isValid = !keyError && !labelError;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isValid) {
      return;
    }

    const parsedOptions =
      type === "enum"
        ? options
            .split(",")
            .map((option) => option.trim())
            .filter(Boolean)
        : undefined;

    onSubmit({
      key: isEdit ? field.key : key.trim(),
      label: label.trim(),
      type,
      required,
      options: parsedOptions,
    });
    onOpenChange(false);
  }

  const typeLabel =
    fieldTypeOptions.find((o) => o.value === type)?.label ?? "Text";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit field" : "Add field"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update this field's label, type, and constraints."
                : "Define the new field before adding it to the schema."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div>
              <label
                htmlFor="field-key"
                className="mb-1.5 block text-sm font-medium"
              >
                Key
              </label>
              <Input
                id="field-key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="e.g. student_name"
                className="font-mono text-xs"
                autoFocus={!isEdit}
                disabled={isEdit}
              />
              {keyError && (
                <p className="mt-1 text-xs text-destructive">{keyError}</p>
              )}
              {!keyError && isEdit && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Key cannot be changed once created.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="field-label"
                className="mb-1.5 block text-sm font-medium"
              >
                Label
              </label>
              <Input
                id="field-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Student name"
                autoFocus={isEdit}
              />
              {labelError ? (
                <p className="mt-1 text-xs text-destructive">{labelError}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="field-type"
                className="mb-1.5 block text-sm font-medium"
              >
                Type
              </label>
              <DropdownMenu open={typeOpen} onOpenChange={setTypeOpen}>
                <DropdownMenuTrigger
                  id="field-type"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-11 w-full justify-between hover:translate-y-0"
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
                        setType(option.value);
                        setTypeOpen(false);
                      }}
                    />
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {type === "enum" ? (
              <div>
                <label
                  htmlFor="field-options"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Options
                </label>
                <Input
                  id="field-options"
                  value={options}
                  onChange={(e) => setOptions(e.target.value)}
                  placeholder="A, B, C"
                />
              </div>
            ) : null}

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
                className="size-4 rounded border-border accent-primary"
              />
              Required
            </label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!isValid}>
              {isEdit ? "Save changes" : "Add field"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
