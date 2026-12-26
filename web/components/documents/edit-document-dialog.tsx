"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/components/providers/toast-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  usePatchDocument,
  type DocumentDetail,
} from "@/lib/api/queries/documents";

const formSchema = z.object({
  recipientName: z.string().optional(),
  recipientEmail: z.string().email().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

export function EditDocumentDialog({
  organizationId,
  document,
}: {
  organizationId: string;
  document: DocumentDetail;
}) {
  const patch = usePatchDocument(organizationId, document.id);
  const [open, setOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipientName: document.recipient?.name ?? "",
      recipientEmail: document.recipient?.email ?? "",
    },
  });

  useEffect(() => {
    form.reset({
      recipientName: document.recipient?.name ?? "",
      recipientEmail: document.recipient?.email ?? "",
    });
  }, [document, form]);

  const onSubmit = form.handleSubmit((values) => {
    patch.mutate(
      {
        recipient: values.recipientName
          ? { name: values.recipientName, email: values.recipientEmail || "" }
          : null,
      },
      {
        onSuccess: () => {
          toast.success("Document updated.");
          setOpen(false);
        },
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Failed to update."),
      }
    );
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-transparent bg-secondary px-6 py-4 text-base font-medium text-secondary-foreground shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.22)] transition-all hover:bg-[color-mix(in_oklch,var(--secondary),black_4%)] active:scale-[0.97]"
        )}
      >
        <Pencil className="size-4" />
        Edit
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit Draft</DialogTitle>
            <DialogDescription>
              Update the recipient details for this document.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field
              data-invalid={
                form.formState.errors.recipientName ? true : undefined
              }
            >
              <FieldLabel htmlFor="recipient-name">Recipient name</FieldLabel>
              <Input id="recipient-name" {...form.register("recipientName")} />
              {form.formState.errors.recipientName && (
                <FieldError errors={[form.formState.errors.recipientName]} />
              )}
            </Field>
            <Field
              data-invalid={
                form.formState.errors.recipientEmail ? true : undefined
              }
            >
              <FieldLabel htmlFor="recipient-email">Recipient email</FieldLabel>
              <Input
                id="recipient-email"
                type="email"
                {...form.register("recipientEmail")}
              />
              {form.formState.errors.recipientEmail && (
                <FieldError errors={[form.formState.errors.recipientEmail]} />
              )}
            </Field>
          </div>
          <DialogFooter>
            <SubmitButton pending={patch.isPending}>Save Changes</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
