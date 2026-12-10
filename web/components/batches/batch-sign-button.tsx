"use client";

import { useState } from "react";
import { useConnection, useSignTypedData, useSwitchChain } from "wagmi";

import { toast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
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
  batch: BatchDetail;
  issuerWallet?: IssuerWalletRef;
  onSigned?: () => void;
}

type Step = "idle" | "switching-network" | "awaiting-signature" | "submitting";

export function BatchSignButton({
  organizationId,
  batch,
  issuerWallet,
  onSigned,
}: BatchSignButtonProps) {
  const [step, setStep] = useState<Step>("idle");
  const { address, addresses, chainId } = useConnection();

  // Fix: map to a mutable string[] and fallback safely
  let connectedAddresses: string[] = [];
  if (addresses && addresses.length > 0) {
    connectedAddresses = addresses.map((a) => a as string);
  } else if (address) {
    connectedAddresses = [address as string];
  }

  const { switchChainAsync } = useSwitchChain();
  const { mutateAsync: signTypedData } = useSignTypedData();
  const submit = useSubmitBatchSignature(organizationId, batch.id);
  const typedData = useBatchTypedData(
    organizationId,
    batch.id,
    batch.status === "awaiting_signature"
  );

  const issuerAddress = issuerWallet?.address.toLowerCase();
  const walletMatches = Boolean(
    issuerAddress &&
    connectedAddresses.some(
      (connectedAddress) => connectedAddress.toLowerCase() === issuerAddress
    )
  );

  const expectedChainId = typedData.data?.domain.chainId;
  const chainMatches = !expectedChainId || chainId === expectedChainId;

  async function handleSwitchNetwork(targetChainId: number) {
    try {
      await switchChainAsync({ chainId: targetChainId });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not switch network."
      );
    }
  }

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

  if (!issuerWallet || connectedAddresses.length === 0 || !walletMatches) {
    return null;
  }

  if (!chainMatches && expectedChainId) {
    return (
      <Button
        type="button"
        onClick={() => handleSwitchNetwork(expectedChainId)}
      >
        Switch network
      </Button>
    );
  }

  if (step === "awaiting-signature") {
    return (
      <Button type="button" disabled>
        Awaiting signature…
      </Button>
    );
  }

  if (step === "switching-network") {
    return (
      <Button type="button" disabled>
        Switching network…
      </Button>
    );
  }

  if (step === "submitting") {
    return (
      <Button type="button" disabled>
        Submitting…
      </Button>
    );
  }

  return (
    <Button
      type="button"
      onClick={handleSign}
      disabled={!typedData.data || typedData.isPending || submit.isPending}
    >
      Sign batch
    </Button>
  );
}
