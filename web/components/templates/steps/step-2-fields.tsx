"use client";

import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import {
  DataTable,
  DataTableColumnHeader,
  DataTableProvider,
  type dataTableFeatures,
} from "@/components/dashboard/data-table";
import { useStepper } from "@/components/dashboard/stepper";
import { FieldDialog } from "@/components/templates/field-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import {
  templateFieldSchemaObject,
  type TemplateField,
} from "@/lib/schemas/template";

import type { ColumnDef } from "@tanstack/react-table";

const TYPE_TONE: Record<TemplateField["type"], BadgeTone> = {
  text: "default",
  number: "info",
  date: "info",
  email: "info",
  enum: "warning",
};

interface FieldsStepProps {
  fields: TemplateField[];
  onFieldsChange: (fields: TemplateField[]) => void;
}

export function FieldsStepAction({ fields, onFieldsChange }: FieldsStepProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        disabled={fields.length >= 100}
      >
        <Plus className="size-4" />
        Add field
      </Button>
      <FieldDialog
        open={open}
        onOpenChange={setOpen}
        existingKeys={fields.map((field) => field.key)}
        onSubmit={(field) => onFieldsChange([...fields, field])}
      />
    </>
  );
}

function FieldActionsMenu({
  field,
  fields,
  onFieldsChange,
}: {
  field: TemplateField;
  fields: TemplateField[];
  onFieldsChange: (fields: TemplateField[]) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  function handleSave(next: TemplateField) {
    onFieldsChange(fields.map((f) => (f.key === field.key ? next : f)));
  }

  function handleDelete() {
    onFieldsChange(fields.filter((f) => f.key !== field.key));
    setMenuOpen(false);
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          aria-label={`Actions for ${field.key}`}
          className="inline-flex size-8 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-fit [&>*:first-child]:rounded-t-2xl"
        >
          <MenuItem
            size="sm"
            icon={Pencil}
            label="Edit field"
            onClick={() => {
              setMenuOpen(false);
              setEditOpen(true);
            }}
          />
          <MenuItem
            size="sm"
            icon={Trash2}
            label="Delete field"
            onClick={handleDelete}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          />
        </DropdownMenuContent>
      </DropdownMenu>

      <FieldDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        field={field}
        existingKeys={fields.map((f) => f.key)}
        onSubmit={handleSave}
      />
    </>
  );
}

export default function FieldsStep({
  fields,
  onFieldsChange,
}: FieldsStepProps) {
  const { setOnNext } = useStepper();
  const [showError, setShowError] = useState(false);

  const parsed = templateFieldSchemaObject.safeParse({ fields });

  useEffect(() => {
    setOnNext(() => {
      const result = templateFieldSchemaObject.safeParse({ fields });
      if (!result.success) {
        setShowError(true);
        return Promise.resolve(false);
      }
      setShowError(false);
      return Promise.resolve(true);
    });
    return () => setOnNext(null);
  }, [fields, setOnNext]);

  const columns: ColumnDef<typeof dataTableFeatures, TemplateField>[] = [
    {
      accessorKey: "key",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Field key" />
      ),
      cell: ({ row }) => (
        <code className="font-mono text-xs text-foreground/60">
          {row.original.key}
        </code>
      ),
    },
    {
      accessorKey: "label",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Label" />
      ),
      cell: ({ row }) => (
        <span className="text-sm font-medium">{row.original.label}</span>
      ),
    },
    {
      accessorKey: "type",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Type" />
      ),
      cell: ({ row }) => {
        const field = row.original;
        return (
          <div className="flex flex-col items-start gap-1.5">
            <StatusBadge
              label={field.type}
              tone={TYPE_TONE[field.type] ?? "default"}
            />
            {field.type === "enum" &&
            field.options &&
            field.options.length > 0 ? (
              <span className="text-xs text-muted-foreground">
                {field.options.join(", ")}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      accessorKey: "required",
      header: ({ column }) => (
        <div className="flex justify-center">
          <DataTableColumnHeader column={column} title="Required" />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex justify-center">
          <span className="mr-6 text-sm text-foreground">
            {row.original.required ? "Yes" : "No"}
          </span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <FieldActionsMenu
            field={row.original}
            fields={fields}
            onFieldsChange={onFieldsChange}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      {showError && !parsed.success && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {parsed.error.issues[0]?.message ??
            "Fix the field schema to continue."}
        </p>
      )}
      {fields.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No fields detected. Add a field manually or upload an SVG with{" "}
          <code>{"{{field_key}}"}</code> placeholders.
        </p>
      ) : (
        <DataTableProvider className="w-full">
          <DataTable
            data={fields}
            columns={columns}
            emptyMessage="No fields yet."
            className="w-full"
          />
        </DataTableProvider>
      )}
    </>
  );
}
