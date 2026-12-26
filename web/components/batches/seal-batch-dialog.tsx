"use client";

import { cn } from "cn";
import { ChevronDown, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useConnection } from "wagmi";

import { FormAlert } from "@/components/auth/form-alert";
import { toast } from "@/components/providers/toast-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { MenuItem } from "@/components/ui/menu-item";
import { SubmitButton } from "@/components/ui/submit-button";
import { useSealBatch } from "@/lib/api/queries/batches";
import { useDocuments } from "@/lib/api/queries/documents";
import { useSettings } from "@/lib/api/queries/settings";
import { useWallets } from "@/lib/api/queries/wallets";

function describeReady(count: number | undefined): string {
  return count === undefined ? "" : ` Ready across all wallets: ${count}.`;
}

export function SealBatchDialog({
  organizationId,
  organizationSlug,
  variant = "default",
}: {
  organizationId: string;
  organizationSlug: string;
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [walletId, setWalletId] = useState("");
  const [submitError, setSubmitError] = useState("");
  const seal = useSealBatch(organizationId);
  const wallets = useWallets(organizationId);
  const settings = useSettings(organizationId);
  const { address } = useConnection();
  const router = useRouter();
  const ready = useDocuments(organizationId, { status: "ready", limit: 1 });
  const readySummary = describeReady(ready.data?.meta.total);

  const activeWallets = (wallets.data ?? []).filter(
    (w) => w.status === "active"
  );
  const defaultWalletId = settings.data?.defaultWalletId;
  const connectedWalletId = activeWallets.find(
    (wallet) => wallet.address.toLowerCase() === address?.toLowerCase()
  )?.id;
  const preferredWalletId = connectedWalletId ?? defaultWalletId;
  const selectedWalletId =
    walletId ||
    (open &&
    preferredWalletId &&
    activeWallets.some((wallet) => wallet.id === preferredWalletId)
      ? preferredWalletId
      : "");
  const selectedWallet = activeWallets.find(
    (wallet) => wallet.id === selectedWalletId
  );
  const busy = seal.isPending;

  let triggerLabel: string;
  if (wallets.isPending) {
    triggerLabel = "Loading wallets…";
  } else if (selectedWallet) {
    triggerLabel = `${selectedWallet.label} · ${selectedWallet.address.slice(0, 6)}…${selectedWallet.address.slice(-4)}`;
  } else {
    triggerLabel = "Select an active wallet";
  }

  let walletHint: ReactNode;
  if (wallets.isError) {
    walletHint = (
      <FieldDescription className="text-destructive">
        Could not load issuer wallets. Close and reopen this dialog to try
        again.
      </FieldDescription>
    );
  } else if (activeWallets.length === 0 && !wallets.isPending) {
    walletHint = (
      <FieldDescription>
        Register an active issuer wallet before sealing a batch.{" "}
        <Link
          href={`/${organizationSlug}/wallets`}
          className="text-primary hover:underline"
        >
          Go to Wallets
        </Link>
      </FieldDescription>
    );
  } else {
    walletHint = (
      <FieldDescription>
        All ready documents assigned to this wallet will be included.
        {readySummary}
      </FieldDescription>
    );
  }

  function handleOpenChange(next: boolean) {
    if (!busy) {
      setOpen(next);
      setSubmitError("");
      if (!next) {
        setWalletId("");
      }
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWalletId) {
      return;
    }

    setSubmitError("");
    try {
      const batch = await seal.mutateAsync({
        issuerWalletId: selectedWalletId,
      });
      toast.success("Batch sealed. Sign it to submit it on-chain.");
      setOpen(false);
      router.push(`/${organizationSlug}/batches/${batch.id}`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not seal batch.";
      setSubmitError(
        /no ready documents/i.test(message)
          ? "No new documents available for this wallet."
          : message
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className={cn(buttonVariants({ variant: variant }))}>
        <PlusIcon className="size-5" />
        Seal batch
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Seal a new batch</DialogTitle>
            <DialogDescription>
              Group ready documents for an issuer wallet into a batch.
              You&apos;ll sign it in the next step before it is submitted
              on-chain.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field>
              <FieldLabel>Issuer wallet</FieldLabel>
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={
                    wallets.isPending || activeWallets.length === 0 || busy
                  }
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-11 w-full justify-between font-normal"
                  )}
                >
                  <span className="truncate">{triggerLabel}</span>
                  <ChevronDown className="size-4 opacity-50" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  matchTriggerWidth
                  align="start"
                  className="[&>*:first-child]:rounded-t-2xl"
                >
                  {activeWallets.map((wallet) => (
                    <MenuItem
                      key={wallet.id}
                      size="sm"
                      label={`${wallet.label} · ${wallet.address.slice(0, 6)}…${wallet.address.slice(-4)}`}
                      isActive={selectedWalletId === wallet.id}
                      onClick={() => setWalletId(wallet.id)}
                    />
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {walletHint}
            </Field>
          </FieldGroup>

          <FormAlert message={submitError} />

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <SubmitButton
              className="w-auto"
              pending={busy}
              disabled={
                !selectedWalletId || wallets.isPending || wallets.isError
              }
            >
              Seal batch
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
