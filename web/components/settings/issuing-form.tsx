"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { FormAlert } from "@/components/auth/form-alert";
import { toast } from "@/components/providers/toast-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MenuItem } from "@/components/ui/menu-item";
import {
  SkeletonButton,
  SkeletonInput,
  SkeletonSwitch,
  SkeletonText,
} from "@/components/ui/skeleton";
import { SubmitButton } from "@/components/ui/submit-button";
import { Switch } from "@/components/ui/switch";
import {
  useSettings,
  useUpdateSettings,
  type OrgSettingsRow,
} from "@/lib/api/queries/settings";
import { useWallets } from "@/lib/api/queries/wallets";
import {
  issuingFormSchema,
  type IssuingFormValues,
} from "@/lib/schemas/settings-issuing";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";

interface IssuingFormProps {
  organizationId: string;
  canEdit: boolean;
}

const DATA_AVAILABILITY_OPTIONS = [
  { value: "onchain_encrypted", label: "On-chain encrypted" },
  { value: "offchain_only", label: "Off-chain only" },
] as const;

function toDefaults(settings: OrgSettingsRow): IssuingFormValues {
  return {
    autoSeal: settings.autoSeal,
    requireVerifiedDomain: settings.requireVerifiedDomain,
    batchWindowMinutes: String(settings.batchWindowMinutes),
    defaultExpiryDays: settings.defaultExpiryDays
      ? String(settings.defaultExpiryDays)
      : "",
    defaultWalletId: settings.defaultWalletId ?? null,
    dataAvailability:
      settings.dataAvailability as IssuingFormValues["dataAvailability"],
  };
}

function IssuingFormSkeleton() {
  return (
    <div
      aria-hidden
      aria-busy="true"
      className="flex w-full flex-col gap-7 md:grid md:grid-cols-2 md:gap-8"
    >
      {["autoSeal", "requireVerifiedDomain"].map((k) => (
        <div
          key={k}
          className="flex flex-row items-start justify-between gap-4 rounded-lg border border-border bg-background p-4 shadow-sm"
        >
          <div className="flex flex-col gap-1.5">
            <SkeletonText className="h-4 w-28" />
            <SkeletonText className="h-5 w-full max-w-56" />
          </div>
          <SkeletonSwitch className="mt-1" />
        </div>
      ))}

      {["batchWindow", "expiryDays", "defaultWallet", "dataAvailability"].map(
        (k) => (
          <div key={k} className="flex flex-col gap-3">
            <SkeletonText className="h-5 w-32" />
            <SkeletonInput />
            <SkeletonText className="h-4 w-48 max-w-full" />
          </div>
        )
      )}

      <div className="flex items-center gap-2 md:col-span-2">
        <SkeletonButton className="w-28" />
        <SkeletonButton className="w-20" />
      </div>
    </div>
  );
}

export function IssuingForm({ organizationId, canEdit }: IssuingFormProps) {
  const query = useSettings(organizationId);
  const wallets = useWallets(organizationId);
  const mutation = useUpdateSettings(organizationId);

  if (query.isPending) {
    return <IssuingFormSkeleton />;
  }

  if (query.isError || !query.data) {
    return (
      <FormAlert
        message={
          query.error instanceof Error
            ? query.error.message
            : "Failed to load settings."
        }
      />
    );
  }

  return (
    <IssuingFormInner
      canEdit={canEdit}
      initial={query.data}
      activeWallets={(wallets.data ?? []).filter((w) => w.status === "active")}
      walletsPending={wallets.isPending}
      mutation={mutation}
    />
  );
}

function IssuingFormInner({
  canEdit,
  initial,
  activeWallets,
  walletsPending,
  mutation,
}: {
  canEdit: boolean;
  initial: OrgSettingsRow;
  activeWallets: { id: string; label: string; address: string }[];
  walletsPending: boolean;
  mutation: ReturnType<typeof useUpdateSettings>;
}) {
  const defaults = toDefaults(initial);
  const form = useForm<IssuingFormValues>({
    resolver: zodResolver(issuingFormSchema),
    defaultValues: defaults,
    mode: "onBlur",
  });

  const { isDirty } = form.formState;
  useUnsavedChanges(isDirty);

  return (
    <form
      id="issuing-form"
      noValidate
      className="py-6"
      onSubmit={form.handleSubmit((values) => {
        mutation.mutate(
          {
            autoSeal: values.autoSeal,
            requireVerifiedDomain: values.requireVerifiedDomain,
            batchWindowMinutes: Number(values.batchWindowMinutes),
            defaultExpiryDays:
              values.defaultExpiryDays === ""
                ? null
                : Number(values.defaultExpiryDays),
            defaultWalletId: values.defaultWalletId,
            dataAvailability: values.dataAvailability,
          },
          {
            onSuccess: () => {
              toast.success("Issuing settings updated.");
              form.reset(values);
            },
            onError: (error: unknown) => {
              toast.error(
                error instanceof Error
                  ? error.message
                  : "Failed to save changes."
              );
            },
          }
        );
      })}
    >
      <FieldGroup className="md:grid md:grid-cols-2 md:gap-8">
        <Controller
          control={form.control}
          name="autoSeal"
          render={({ field }) => (
            <div className="flex flex-row items-start justify-between gap-4 rounded-lg border border-border bg-background p-4 shadow-sm">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auto-seal"
                  className="text-base leading-none font-medium"
                >
                  Auto seal
                </label>
                <p className="text-sm text-muted-foreground">
                  Automatically seal batches when documents are ready.
                </p>
              </div>
              <Switch
                id="auto-seal"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked)}
                disabled={!canEdit || mutation.isPending}
                className="mt-1 shrink-0"
              />
            </div>
          )}
        />

        <Controller
          control={form.control}
          name="requireVerifiedDomain"
          render={({ field }) => (
            <div className="flex flex-row items-start justify-between gap-4 rounded-lg border border-border bg-background p-4 shadow-sm">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="require-domain"
                  className="text-base leading-none font-medium"
                >
                  Require verified domain
                </label>
                <p className="text-sm text-muted-foreground">
                  Only allow issuance from wallets with verified domains.
                </p>
              </div>
              <Switch
                id="require-domain"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked)}
                disabled={!canEdit || mutation.isPending}
                className="mt-1 shrink-0"
              />
            </div>
          )}
        />

        <Controller
          control={form.control}
          name="batchWindowMinutes"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="batch-window">
                Batch window (minutes)
              </FieldLabel>
              <Input
                {...field}
                id="batch-window"
                type="number"
                min={15}
                max={1440}
                aria-invalid={fieldState.invalid}
                disabled={!canEdit || mutation.isPending}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>
                  Between 15 and 1440 minutes.
                </FieldDescription>
              )}
            </Field>
          )}
        />

        <Controller
          control={form.control}
          name="defaultExpiryDays"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="default-expiry">
                Default expiry (days)
              </FieldLabel>
              <Input
                {...field}
                id="default-expiry"
                type="number"
                min={1}
                placeholder="Leave empty for never"
                aria-invalid={fieldState.invalid}
                disabled={!canEdit || mutation.isPending}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>
                  Applied to newly issued documents.
                </FieldDescription>
              )}
            </Field>
          )}
        />

        <Controller
          control={form.control}
          name="defaultWalletId"
          render={({ field }) => {
            const selected = activeWallets.find((w) => w.id === field.value);
            let triggerLabel: string;
            if (walletsPending) {
              triggerLabel = "Loading wallets…";
            } else if (selected) {
              triggerLabel = selected.label;
            } else {
              triggerLabel = "No default wallet";
            }

            return (
              <Field>
                <FieldLabel htmlFor="default-wallet">Default wallet</FieldLabel>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    id="default-wallet"
                    disabled={!canEdit || mutation.isPending || walletsPending}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "w-full justify-between font-normal"
                    )}
                  >
                    <span>{triggerLabel}</span>
                    <ChevronDown className="size-4 opacity-50" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    matchTriggerWidth
                    align="start"
                    className="[&>*:first-child]:rounded-t-2xl"
                  >
                    <MenuItem
                      size="sm"
                      label="No default wallet"
                      isActive={!field.value}
                      onClick={() => field.onChange(null)}
                    />
                    {activeWallets.map((wallet) => (
                      <MenuItem
                        key={wallet.id}
                        size="sm"
                        label={`${wallet.label} · ${wallet.address.slice(0, 6)}…${wallet.address.slice(-4)}`}
                        isActive={field.value === wallet.id}
                        onClick={() => field.onChange(wallet.id)}
                      />
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <FieldDescription>
                  Only active wallets can be selected.
                </FieldDescription>
              </Field>
            );
          }}
        />

        <Controller
          control={form.control}
          name="dataAvailability"
          render={({ field }) => {
            const selected = DATA_AVAILABILITY_OPTIONS.find(
              (o) => o.value === field.value
            );
            return (
              <Field>
                <FieldLabel htmlFor="data-availability">
                  Data availability
                </FieldLabel>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    id="data-availability"
                    disabled={!canEdit || mutation.isPending}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "w-full justify-between font-normal"
                    )}
                  >
                    <span>{selected?.label ?? "Select…"}</span>
                    <ChevronDown className="size-4 opacity-50" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    matchTriggerWidth
                    align="start"
                    className="[&>*:first-child]:rounded-t-2xl"
                  >
                    {DATA_AVAILABILITY_OPTIONS.map((opt) => (
                      <MenuItem
                        key={opt.value}
                        size="sm"
                        label={opt.label}
                        isActive={field.value === opt.value}
                        onClick={() => field.onChange(opt.value)}
                      />
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <FieldDescription>
                  On-chain encrypted stores the package on-chain; off-chain only
                  keeps it in object storage.
                </FieldDescription>
              </Field>
            );
          }}
        />

        <div className="md:col-span-2">
          {canEdit ? (
            <div className="flex items-center gap-2 *:w-fit">
              <SubmitButton pending={mutation.isPending} disabled={!isDirty}>
                Save changes
              </SubmitButton>
              <Button
                type="button"
                variant="secondary"
                onClick={() => form.reset(defaults)}
                disabled={!isDirty || mutation.isPending}
              >
                Reset
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              You do not have permission to edit these settings.
            </p>
          )}
        </div>
      </FieldGroup>
    </form>
  );
}
