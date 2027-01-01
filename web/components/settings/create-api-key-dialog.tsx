"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useCreateApiKey } from "@/lib/api/queries/api-keys";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  expiryDays: z.string().refine((val) => {
    const num = Number(val);
    return !Number.isNaN(num) && num > 0 && num <= 3650;
  }, "Expiry must be between 1 and 3650 days."),
});

type FormValues = z.infer<typeof formSchema>;

export function CreateApiKeyDialog({
  organizationId,
  open,
  onOpenChange,
  onSecretCreated,
}: {
  organizationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSecretCreated: (secret: string) => void;
}) {
  const create = useCreateApiKey(organizationId);
  const busy = create.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      expiryDays: "30",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({ name: "", expiryDays: "30" });
    }
  }, [open, form]);

  const onSubmit = form.handleSubmit((values) => {
    create.mutate(
      {
        name: values.name,
        expiresInDays: Number(values.expiryDays),
      },
      {
        onSuccess: (res) => {
          toast.success("API key created.");
          onOpenChange(false);
          if (res.key) {
            onSecretCreated(res.key);
          }
        },
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Failed to create."),
      }
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit} className="space-y-6">
          <DialogHeader>
            <DialogTitle>Create API Key</DialogTitle>
            <DialogDescription>
              Generate a new key for programmatic access.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="api-key-name">Key name</FieldLabel>
                  <Input
                    {...field}
                    id="api-key-name"
                    placeholder="e.g. Production Worker"
                    disabled={busy}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="expiryDays"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="api-key-expiry">
                    Expiry (days)
                  </FieldLabel>
                  <Input
                    {...field}
                    id="api-key-expiry"
                    type="number"
                    min={1}
                    max={3650}
                    disabled={busy}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid ? (
                    <FieldError errors={[fieldState.error]} />
                  ) : (
                    <FieldDescription>
                      Maximum 3650 days (10 years).
                    </FieldDescription>
                  )}
                </Field>
              )}
            />
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <SubmitButton pending={busy} className="md:w-fit">
              Create key
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
