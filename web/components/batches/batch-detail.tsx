"use client";

import { cn } from "cn";
import {
  AlertTriangle,
  Calendar,
  FileText,
  Hash,
  Link as LinkIcon,
  RotateCcw,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { DetailItem } from "@/components/dashboard/detail-item";
import { StepIndicator } from "@/components/dashboard/stepper";
import { toast } from "@/components/providers/toast-provider";
import { PageError } from "@/components/settings/page-states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BackLink } from "@/components/ui/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Identifier } from "@/components/ui/identifier";
import { Skeleton, SkeletonBadge } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  useBatch,
  useCancelBatch,
  useRetryBatch,
  type BatchDetail,
} from "@/lib/api/queries/batches";
import { useWallets } from "@/lib/api/queries/wallets";
import { can } from "@/lib/auth/permissions";
import { BATCH_STATUS_TONE } from "@/lib/status-tone";
import { formatDateTime } from "@/lib/utils";
import { explorerTxUrl } from "@/lib/wallet/config";

import { ActionRow } from "../dashboard/action-row";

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
  if (status === "failed") {
    return STEP_ORDER.indexOf("submitted");
  }
  const idx = STEP_ORDER.indexOf(status);
  return Math.max(idx, 0);
}

// Only these move on their own; the others wait for a person.
function shouldPoll(status: BatchDetail["status"] | undefined): boolean {
  return status === "signed" || status === "submitted";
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
  canCancel,
  onCancel,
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
  canCancel: boolean;
  onCancel: () => Promise<void>;
}) {
  return (
    <ActionRow className="items-end max-sm:*:[div]:basis-full">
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

      {batch.status === "awaiting_signature" && canCancel ? (
        <ConfirmDialog
          trigger={
            <Button type="button" variant="outline">
              Cancel batch
            </Button>
          }
          title="Cancel this batch?"
          consequence="Its documents return to ready so they can be sealed again."
          confirmLabel="Cancel batch"
          destructive
          onConfirm={onCancel}
        />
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
    </ActionRow>
  );
}

function BatchStepperSkeleton() {
  return (
    <div
      className="flex h-stepper-header w-full shrink-0 items-center justify-between"
      aria-hidden
    >
      {STEPS.map((step) => (
        <SkeletonBadge key={step.title} />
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
  const query = useBatch(organizationId, batchId, {
    refetchInterval: (q) => (shouldPoll(q.state.data?.status) ? 5000 : false),
  });
  const wallets = useWallets(organizationId);
  const retry = useRetryBatch(organizationId);
  const canSign = can(role, "batch", "sign");
  const canCancel = can(role, "batch", "cancel");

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
      <div className="flex items-center">
        <BackLink href={`/${organizationSlug}/batches`} label="Batches" />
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
          canCancel={canCancel}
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
  canCancel,
  wallets,
  retry,
  onRefetch,
}: {
  batch: BatchDetail;
  organizationId: string;
  organizationSlug: string;
  batchId: string;
  canSign: boolean;
  canCancel: boolean;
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
  const isCancelled = batch.status === "cancelled";
  const cancel = useCancelBatch(organizationId);

  async function handleCancel() {
    await cancel.mutateAsync(batchId, {
      onSuccess: () =>
        toast.success("Batch cancelled. Documents returned to ready."),
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Cancel failed."),
    });
  }

  const details = [
    {
      icon: Hash,
      label: "Batch ID",
      value: <Identifier value={batch.id} label="batch ID" />,
    },
    {
      icon: Wallet,
      label: "Issuer wallet",
      value: wallet?.label ?? (
        <Identifier value={batch.issuerWalletId} label="wallet ID" />
      ),
    },
    {
      icon: FileText,
      label: "Documents",
      value: (
        <span className="flex items-center gap-2">
          <span>{batch.leafCount ?? "—"}</span>
          <StatusBadge
            label={batch.status.replaceAll("_", " ")}
            tone={BATCH_STATUS_TONE[batch.status]}
            className="shrink-0"
          />
        </span>
      ),
    },
    {
      icon: Calendar,
      label: "Sealed",
      value: formatDateTime(batch.sealedAt),
    },
    ...(batch.confirmedAt
      ? [
          {
            icon: Calendar,
            label: "Confirmed",
            value: formatDateTime(batch.confirmedAt),
          },
        ]
      : []),
    ...(batch.txHash
      ? [
          {
            icon: LinkIcon,
            label: "Transaction",
            value: <Identifier value={batch.txHash} label="transaction hash" />,
          },
        ]
      : []),
  ];

  function handleRetry() {
    retry.mutate(batchId, {
      onSuccess: () => toast.success("Batch requeued for submission."),
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Retry failed."),
    });
  }

  return (
    <>
      <div className="flex justify-end">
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
          canCancel={canCancel}
          onCancel={handleCancel}
        />
      </div>

      {isCancelled ? (
        <Alert>
          <AlertTitle>Batch cancelled</AlertTitle>
          <AlertDescription>
            Nothing was recorded on-chain. Its documents went back to ready.
          </AlertDescription>
        </Alert>
      ) : (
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
      )}

      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {details.map((detail) => (
          <DetailItem key={detail.label} {...detail} />
        ))}
      </dl>

      {isFailed ? (
        <Alert
          variant="destructive"
          className="border-destructive/30 bg-destructive/5"
        >
          <AlertTriangle className="size-4" />
          <AlertTitle>Batch failed</AlertTitle>
          <AlertDescription className="max-h-40 overflow-y-auto font-mono text-xs">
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
