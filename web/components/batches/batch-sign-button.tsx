"use client";

import { useState } from "react";
import { useConnection, useSignTypedData, useSwitchChain } from "wagmi";

import { toast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { WalletGate } from "@/components/wallets/wallet-gate";
import { ApiError } from "@/lib/api/client";
import {
  useBatchTypedData,
  useSubmitBatchSignature,
  type BatchDetail,
} from "@/lib/api/queries/batches";

interface IssuerWalletRef {
  address: string;
  label?: string;
}

interface BatchSignButtonProps {
  organizationId: string;
  organizationSlug: string;
  batch: BatchDetail;
  issuerWallet?: IssuerWalletRef;
  onSigned?: () => void;
}

type Step = "idle" | "switching-network" | "awaiting-signature" | "submitting";

const STEP_LABELS: Record<Step, string> = {
  idle: "Sign batch",
  "switching-network": "Switching network…",
  "awaiting-signature": "Awaiting signature…",
  submitting: "Submitting…",
};

export function BatchSignButton({
  organizationId,
  organizationSlug,
  batch,
  issuerWallet,
  onSigned,
}: BatchSignButtonProps) {
  const [step, setStep] = useState<Step>("idle");
  const { chainId } = useConnection();
  const { mutateAsync: switchChainAsync } = useSwitchChain();
  const { mutateAsync: signTypedData } = useSignTypedData();
  const submit = useSubmitBatchSignature(organizationId, batch.id);
  const typedData = useBatchTypedData(
    organizationId,
    batch.id,
    batch.status === "awaiting_signature"
  );

  async function handleSign() {
    if (!typedData.data || !issuerWallet) {
      return;
    }
    try {
      const td = typedData.data;
      if (chainId !== td.domain.chainId) {
        setStep("switching-network");
        await switchChainAsync({ chainId: td.domain.chainId });
      }
      setStep("awaiting-signature");
      const signature = await signTypedData({
        account: issuerWallet.address as `0x${string}`,
        domain: td.domain,
        message: {
          ...td.message,
          windowStart: BigInt(td.message.windowStart),
          windowEnd: BigInt(td.message.windowEnd),
        },
        primaryType: td.primaryType,
        types: td.types,
      } as Parameters<typeof signTypedData>[0]);
      setStep("submitting");
      await submit.mutateAsync({ signature });
      toast.success("Signature submitted.");
      onSigned?.();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 422) {
          toast.error("Signature did not match the batch. Try again.");
        } else if (error.status === 409) {
          toast.error("Batch state changed. Refreshing…");
          onSigned?.();
        } else {
          toast.error(error.message);
        }
      } else {
        toast.error(
          error instanceof Error ? error.message : "Signature failed."
        );
      }
    } finally {
      setStep("idle");
    }
  }

  if (batch.status !== "awaiting_signature") {
    return null;
  }

  if (!issuerWallet) {
    return (
      <p className="text-sm text-muted-foreground">
        No issuer wallet is configured for this batch.
      </p>
    );
  }

  const expectedChainId = typedData.data?.domain.chainId;

  return (
    <WalletGate
      requiredAddress={issuerWallet.address}
      requiredChainId={expectedChainId}
      organizationSlug={organizationSlug}
    >
      <Button
        type="button"
        onClick={handleSign}
        disabled={
          step !== "idle" ||
          !typedData.data ||
          typedData.isPending ||
          submit.isPending
        }
      >
        {STEP_LABELS[step]}
      </Button>
    </WalletGate>
  );
}
