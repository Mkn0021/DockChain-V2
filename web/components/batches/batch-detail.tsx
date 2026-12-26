"use client";

import { cn } from "cn";
import { AlertTriangle, Link as LinkIcon, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaChevronLeft } from "react-icons/fa";

import { StepIndicator } from "@/components/dashboard/stepper";
import { toast } from "@/components/providers/toast-provider";
import { PageError } from "@/components/settings/page-states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useBatch,
  useRetryBatch,
  type BatchDetail,
} from "@/lib/api/queries/batches";
import { useWallets } from "@/lib/api/queries/wallets";
import { can } from "@/lib/auth/permissions";
import { explorerTxUrl } from "@/lib/wallet/config";

import { BatchDocumentsTable } from "./batch-documents-table";
import { BatchSignButton } from "./batch-sign-button";

const STEPS = [
  { title: "Open", description: "" },
  { title: "Awaiting signature", description: "" },
  { title: "Signed", description: "" },
  { title: "Submitted", description: "" },
  { title: "Confirmed", description: "" },
];

const STEP_ORDER: BatchDetail["status"][] = [
  "open",
  "awaiting_signature",
  "signed",
  "submitted",
  "confirmed",
];

function stepIndexFor(status: BatchDetail["status"]): number {
  if (status === "cancelled") {
    return STEP_ORDER.indexOf("awaiting_signature");
  }
  if (status === "failed") {
    return STEP_ORDER.indexOf("submitted");
  }
  const idx = STEP_ORDER.indexOf(status);
  return Math.max(idx, 0);
}

function shouldPoll(status: BatchDetail["status"] | undefined): boolean {
  return (
    status !== undefined && status !== "confirmed" && status !== "cancelled"
  );
}

function BatchActionBar({
  batch,
  txUrl,
  canSign,
  organizationId,
  organizationSlug,
  issuerWallet,
  onSigned,
  onRetry,
  isRetrying,
}: {
  batch: BatchDetail;
  txUrl: string | null;
  canSign: boolean;
  organizationId: string;
  organizationSlug: string;
  issuerWallet?: { address: string; label?: string };
  onSigned: () => void;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {batch.status === "confirmed" && txUrl ? (
        <Link
          href={txUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          <LinkIcon className="size-4" />
          View on explorer
        </Link>
      ) : null}

      {batch.status === "failed" && canSign ? (
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          disabled={isRetrying}
        >
          <RotateCcw className="mr-2 size-4" />
          {isRetrying ? "Retrying…" : "Retry"}
        </Button>
      ) : null}

      {canSign ? (
        <BatchSignButton
          organizationId={organizationId}
          organizationSlug={organizationSlug}
          batch={batch}
          issuerWallet={issuerWallet}
          onSigned={onSigned}
        />
      ) : null}
    </div>
  );
}

function BatchStepperSkeleton() {
  return (
    <div
      className="flex h-stepper-header w-full shrink-0 items-center justify-between"
      aria-hidden
    >
      {STEPS.map((step) => (
        <Skeleton key={step.title} className="h-8 w-24 rounded-full" />
      ))}
    </div>
  );
}

export function BatchDetailView({
  organizationId,
  organizationSlug,
  batchId,
  role,
}: {
  organizationId: string;
  organizationSlug: string;
  batchId: string;
  role: string | null;
}) {
  const router = useRouter();
  const query = useBatch(organizationId, batchId, {
    refetchInterval: (q) => (shouldPoll(q.state.data?.status) ? 5000 : false),
  });
  const wallets = useWallets(organizationId);
  const retry = useRetryBatch(organizationId);
  const canSign = can(role, "batch", "sign");

  if (query.isError) {
    return (
      <PageError
        title="Failed to load batch"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  const isPending = query.isPending || !query.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          <FaChevronLeft className="size-4" />
          Back
        </Button>
      </div>

      {isPending ? (
        <>
          <BatchStepperSkeleton />
          <Skeleton className="h-64 w-full rounded-xl" />
        </>
      ) : (
        <BatchDetailContent
          batch={query.data}
          organizationId={organizationId}
          organizationSlug={organizationSlug}
          batchId={batchId}
          canSign={canSign}
          wallets={wallets}
          retry={retry}
          onRefetch={() => query.refetch()}
        />
      )}
    </div>
  );
}

function BatchDetailContent({
  batch,
  organizationId,
  organizationSlug,
  batchId,
  canSign,
  wallets,
  retry,
  onRefetch,
}: {
  batch: BatchDetail;
  organizationId: string;
  organizationSlug: string;
  batchId: string;
  canSign: boolean;
  wallets: ReturnType<typeof useWallets>;
  retry: ReturnType<typeof useRetryBatch>;
  onRefetch: () => void;
}) {
  const wallet = (wallets.data ?? []).find(
    (w) => w.id === batch.issuerWalletId
  );
  const txUrl = batch.txHash ? explorerTxUrl(batch.txHash) : null;
  const currentStep = stepIndexFor(batch.status);
  const isFailed = batch.status === "failed";
  const showDocuments = batch.status !== "open";

  function handleRetry() {
    retry.mutate(batchId, {
      onSuccess: () => toast.success("Batch requeued for submission."),
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Retry failed."),
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <BatchActionBar
          batch={batch}
          txUrl={txUrl}
          canSign={canSign}
          organizationId={organizationId}
          organizationSlug={organizationSlug}
          issuerWallet={
            wallet
              ? { address: wallet.address, label: wallet.label }
              : undefined
          }
          onSigned={onRefetch}
          onRetry={handleRetry}
          isRetrying={retry.isPending}
        />
      </div>

      <div className="flex h-stepper-header w-full shrink-0 items-center justify-between">
        {STEPS.map((step, i) => (
          <StepIndicator
            key={step.title}
            step={step}
            index={i}
            current={currentStep}
            isLast={i === STEPS.length - 1}
            isFailed={isFailed && i === currentStep}
          />
        ))}
      </div>

      {isFailed ? (
        <Alert
          variant="destructive"
          className="border-destructive/30 bg-destructive/5"
        >
          <AlertTriangle className="size-4" />
          <AlertTitle>Batch failed</AlertTitle>
          <AlertDescription className="font-mono text-xs">
            {batch.lastError ||
              "The anchor submission failed before the batch could confirm."}
          </AlertDescription>
        </Alert>
      ) : null}

      {showDocuments ? (
        <BatchDocumentsTable
          organizationId={organizationId}
          organizationSlug={organizationSlug}
          batchId={batchId}
        />
      ) : null}
    </>
  );
}
