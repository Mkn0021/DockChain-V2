"use client";

import { cn } from "cn";
import { XCircle } from "lucide-react";
import { useState } from "react";
import { parseEther } from "viem";
import {
  useConnection,
  useSendTransaction,
  useSignTypedData,
  useSwitchChain,
} from "wagmi";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePrepareRevoke, useSubmitRevoke } from "@/lib/api/queries/documents";

const REASON_OPTIONS = [
  { value: "error", label: "Issued in error" },
  { value: "fraud", label: "Fraud" },
  { value: "superseded", label: "Superseded" },
  { value: "holder_request", label: "Holder request" },
  { value: "other", label: "Other" },
] as const;

type ReasonCode = (typeof REASON_OPTIONS)[number]["value"];

interface DocumentRevokeDialogProps {
  organizationId: string;
  documentId: string;
}

function getValidChainId(value: unknown): number {
  const chainId = Number(value);

  if (!Number.isSafeInteger(chainId) || chainId <= 0) {
    throw new Error("Invalid chain ID.");
  }

  return chainId;
}

export function DocumentRevokeDialog({
  organizationId,
  documentId,
}: DocumentRevokeDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReasonCode>("error");
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"form" | "signing" | "submitting">("form");
  const [submitError, setSubmitError] = useState("");

  const { address, chainId } = useConnection();
  const switchChain = useSwitchChain();

  const { mutateAsync: signTypedDataAsync } = useSignTypedData();
  const { mutateAsync: sendTransactionAsync } = useSendTransaction();

  const prepare = usePrepareRevoke(organizationId, documentId);
  const submit = useSubmitRevoke(organizationId, documentId);

  async function ensureCorrectChain(targetChainId: number) {
    if (chainId !== targetChainId) {
      await switchChain.mutateAsync({ chainId: targetChainId });
    }
  }

  async function handleRevoke() {
    if (!address) {
      setSubmitError("Connect your wallet first.");
      return;
    }

    setSubmitError("");
    try {
      setStep("signing");

      const prepared = await prepare.mutateAsync({
        mode: "signature",
        reasonCode: reason,
        note: note || undefined,
      });

      let submitBody: {
        revocationId: string;
        signature?: string;
        txHash?: string;
      };

      if (prepared.mode === "signature") {
        const { typedData, revocationId } = prepared;
        const { domain, message, primaryType, types } = typedData;

        await ensureCorrectChain(getValidChainId(domain.chainId));

        const signature = await signTypedDataAsync({
          domain,
          message,
          primaryType,
          types,
        } as Parameters<typeof signTypedDataAsync>[0]);

        submitBody = {
          revocationId,
          signature,
        };
      } else {
        const { chainId: targetChainId, to, data, revocationId } = prepared;

        await ensureCorrectChain(targetChainId);

        const txHash = await sendTransactionAsync({
          to: to as `0x${string}`,
          data: data as `0x${string}`,
          value: parseEther("0"),
          chainId: targetChainId,
        });

        submitBody = {
          revocationId,
          txHash,
        };
      }

      setStep("submitting");

      await submit.mutateAsync(submitBody);

      toast.success("Revocation submitted.");
      setOpen(false);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Revocation failed."
      );
    } finally {
      setStep("form");
    }
  }

  const busy = step !== "form" || prepare.isPending || submit.isPending;

  const submitLabel = {
    form: "Sign & revoke",
    signing: "Awaiting signature…",
    submitting: "Submitting…",
  }[step];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) {
          return;
        }

        setOpen(next);

        if (!next) {
          setReason("error");
          setNote("");
          setSubmitError("");
        }
      }}
    >
      <DialogTrigger className={cn(buttonVariants({ variant: "destructive" }))}>
        <XCircle className="size-4" />
        Revoke
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Revoke document</DialogTitle>
          <DialogDescription>
            Revocation is permanent and recorded on-chain. You&apos;ll be asked
            to sign with your connected wallet.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="revoke-reason">Reason</Label>

            <select
              id="revoke-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value as ReasonCode)}
              disabled={busy}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              {REASON_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="revoke-note">Note (optional)</Label>

            <Input
              id="revoke-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add context for the audit trail"
              disabled={busy}
            />
          </div>
        </div>

        <FormAlert message={submitError} />

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={busy}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={handleRevoke}
            disabled={busy || !address}
          >
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
