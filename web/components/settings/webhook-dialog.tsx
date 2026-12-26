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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  useCreateWebhook,
  useUpdateWebhook,
  type WebhookRow,
} from "@/lib/api/queries/webhooks";

const WEBHOOK_EVENTS = [
  { id: "document.issued", label: "Document issued" },
  { id: "document.revoked", label: "Document revoked" },
  { id: "batch.awaiting_signature", label: "Batch awaiting signature" },
  { id: "batch.confirmed", label: "Batch confirmed" },
  { id: "batch.failed", label: "Batch failed" },
  { id: "wallet.compromised", label: "Wallet compromised" },
] as const;

const webhookEventEnum = z.enum([
  "document.issued",
  "document.revoked",
  "batch.awaiting_signature",
  "batch.confirmed",
  "batch.failed",
  "wallet.compromised",
]);

const formSchema = z.object({
  url: z.string().url().startsWith("https://", "URL must use HTTPS"),
  events: z.array(webhookEventEnum).min(1, "Select at least one event"),
});

type FormValues = z.infer<typeof formSchema>;

export function WebhookDialog({
  organizationId,
  webhook,
  open,
  onOpenChange,
  onSecretCreated,
}: {
  organizationId: string;
  webhook?: WebhookRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSecretCreated: (secret: string) => void;
}) {
  const isEdit = Boolean(webhook);
  const create = useCreateWebhook(organizationId);
  const update = useUpdateWebhook(organizationId, webhook?.id ?? "");
  const busy = create.isPending || update.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      url: webhook?.url ?? "",
      events: (webhook?.events as FormValues["events"]) ?? [],
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        url: webhook?.url ?? "",
        events: (webhook?.events as FormValues["events"]) ?? [],
      });
    }
  }, [open, webhook, form]);

  const onSubmit = form.handleSubmit((values) => {
    if (isEdit) {
      update.mutate(values, {
        onSuccess: () => {
          toast.success("Webhook updated.");
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Failed to update."),
      });
    } else {
      create.mutate(values, {
        onSuccess: (res) => {
          toast.success("Webhook created.");
          onOpenChange(false);
          onSecretCreated(res.secret);
        },
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Failed to create."),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-6">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? "Edit webhook endpoint" : "Create webhook endpoint"}
            </DialogTitle>
          </DialogHeader>

          <FieldGroup>
            <Controller
              control={form.control}
              name="url"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="webhook-url">Endpoint URL</FieldLabel>
                  <Input
                    {...field}
                    id="webhook-url"
                    type="url"
                    placeholder="https://api.example.com/webhooks"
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
              name="events"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Events to send</FieldLabel>
                  <div
                    role="group"
                    aria-label="Events to send"
                    className="mt-2 flex flex-col gap-2"
                  >
                    {WEBHOOK_EVENTS.map((evt) => {
                      const isChecked = field.value.includes(evt.id);
                      return (
                        <label
                          key={evt.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50 ${
                            isChecked
                              ? "border-primary/50 bg-primary/5"
                              : "border-border bg-transparent"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const { checked } = e.target;
                              field.onChange(
                                checked
                                  ? [...field.value, evt.id]
                                  : field.value.filter((v) => v !== evt.id)
                              );
                            }}
                            disabled={busy}
                            className="size-4 rounded border-border text-primary accent-primary focus:ring-primary"
                          />
                          <span
                            className={
                              isChecked
                                ? "font-medium text-foreground"
                                : "text-muted-foreground"
                            }
                          >
                            {evt.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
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
              {isEdit ? "Save changes" : "Create webhook"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
