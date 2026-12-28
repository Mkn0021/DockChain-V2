"use client";

import { cn } from "cn";
import {
  Activity,
  AlertCircle,
  Calendar,
  Globe,
  Hash,
  Network,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { parseEther } from "viem";
import { useConnection, useSendTransaction, useSwitchChain } from "wagmi";

import { ActionRow } from "@/components/dashboard/action-row";
import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { useOrg } from "@/components/dashboard/org-provider";
import { toast } from "@/components/providers/toast-provider";
import { CopyField } from "@/components/settings/copy-field";
import { PageError } from "@/components/settings/page-states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { BackLink } from "@/components/ui/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Identifier } from "@/components/ui/identifier";
import { Input } from "@/components/ui/input";
import {
  Skeleton,
  SkeletonButton,
  SkeletonDetailItem,
} from "@/components/ui/skeleton";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import {
  useDeleteWallet,
  usePrepareCompromise,
  useVerifyWalletDomain,
  useWallet,
} from "@/lib/api/queries/wallets";
import { can } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/utils";
import { chainName } from "@/lib/wallet/config";

const WALLET_STATUS_TONE: Record<string, BadgeTone> = {
  active: "success",
  disabled: "default",
  compromised: "danger",
};

function WalletDetailSkeleton() {
  return (
    <div
      className="mx-auto grid w-full gap-8 md:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] md:items-start"
      role="status"
      aria-label="Loading wallet"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
      <div className="hidden h-full w-px bg-border/40 md:block" />
      <div className="flex flex-col gap-2">
        {["label", "chain", "status", "domain", "created"].map((k) => (
          <SkeletonDetailItem key={k} />
        ))}
      </div>
    </div>
  );
}

export default function WalletDetailPage({
  params,
}: {
  params: Promise<{ org: string; id: string }>;
}) {
  const { org: orgSlug, id: walletId } = use(params);
  const { organization } = useOrg();

  const query = useWallet(organization.id, walletId);

  if (query.isError) {
    return (
      <PageError
        title="Failed to load wallet"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  const isPending = query.isPending || !query.data;

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink href={`/${orgSlug}/wallets`} label="Wallets" />
        <ActionRow>
          {isPending ? (
            <>
              <SkeletonButton className="w-36" />
              <SkeletonButton className="w-44" />
            </>
          ) : (
            <WalletActions
              wallet={query.data}
              walletId={walletId}
              organizationId={organization.id}
            />
          )}
        </ActionRow>
      </div>

      {isPending ? (
        <WalletDetailSkeleton />
      ) : (
        <WalletDetailContent
          wallet={query.data}
          organizationId={organization.id}
          orgSlug={orgSlug}
          walletId={walletId}
        />
      )}
    </div>
  );
}

function WalletActions({
  wallet,
  walletId,
  organizationId,
}: {
  wallet: NonNullable<ReturnType<typeof useWallet>["data"]>;
  walletId: string;
  organizationId: string;
}) {
  const { role } = useOrg();
  const prepareCompromise = usePrepareCompromise(organizationId, walletId);
  const { address: connectedAddress, chainId: connectedChainId } =
    useConnection();
  const { switchChainAsync } = useSwitchChain();
  const { mutateAsync: sendTransactionAsync } = useSendTransaction();
  const [compromiseConfirm, setCompromiseConfirm] = useState("");
  const [compromiseOpen, setCompromiseOpen] = useState(false);
  // Covers the network switch and signature, not just the API call.
  const [compromising, setCompromising] = useState(false);

  const isActive = wallet.status === "active";

  async function handleCompromise() {
    if (!connectedAddress) {
      toast.error("Connect your wallet first.");
      return;
    }
    setCompromising(true);
    try {
      const prepared = await prepareCompromise.mutateAsync({
        cutoff: new Date().toISOString(),
      });
      if (connectedChainId !== prepared.chainId) {
        await switchChainAsync({ chainId: prepared.chainId });
      }
      await sendTransactionAsync({
        to: prepared.to as `0x${string}`,
        data: prepared.data as `0x${string}`,
        value: parseEther("0"),
        chainId: prepared.chainId,
      });
      toast.success("Compromise submitted on-chain.");
      setCompromiseOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Compromise failed."
      );
    } finally {
      setCompromising(false);
    }
  }

  if (!(isActive && can(role, "wallet", "update"))) {
    return null;
  }

  return (
    <AlertDialog
      open={compromiseOpen}
      onOpenChange={(next) => {
        if (!compromising) {
          setCompromiseOpen(next);
          setCompromiseConfirm("");
        }
      }}
    >
      <AlertDialogTrigger
        className={cn(
          buttonVariants({ variant: "destructive" }),
          "bg-destructive/95 text-background"
        )}
      >
        <ShieldAlert className="mr-2 size-4" />
        Mark Compromised
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Compromise this wallet?</AlertDialogTitle>
          <AlertDialogDescription>
            This will immediately halt all issuances for this wallet on-chain.
            You must hold the private key to execute this transaction.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="py-4">
          <Input
            aria-label={`Type ${wallet.label} to confirm`}
            placeholder={`Type "${wallet.label}" to confirm`}
            value={compromiseConfirm}
            onChange={(e) => setCompromiseConfirm(e.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={compromising}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={compromiseConfirm !== wallet.label || compromising}
            onClick={(e) => {
              e.preventDefault();
              handleCompromise();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {compromising ? "Processing…" : "Execute compromise"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function WalletDetailContent({
  wallet,
  organizationId,
  orgSlug,
  walletId,
}: {
  wallet: NonNullable<ReturnType<typeof useWallet>["data"]>;
  organizationId: string;
  orgSlug: string;
  walletId: string;
}) {
  const router = useRouter();
  const del = useDeleteWallet(organizationId);
  const verify = useVerifyWalletDomain(organizationId);
  const { role } = useOrg();
  const canVerify =
    wallet.status === "active" &&
    !wallet.domainVerifiedAt &&
    can(role, "wallet", "update");

  function handleVerify() {
    verify.mutate(walletId, {
      onSuccess: (result) =>
        result.wallet.domainVerifiedAt
          ? toast.success("Domain verified.")
          : toast.error("Record not found yet. DNS changes can take a while."),
      onError: (err) =>
        toast.error(
          err instanceof Error ? err.message : "Verification failed."
        ),
    });
  }

  async function handleDelete() {
    await del.mutateAsync(walletId, {
      onSuccess: () => {
        toast.success("Wallet deleted.");
        router.push(`/${orgSlug}/wallets`);
      },
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Delete failed."),
    });
  }

  const dnsRecordName = `_dockchain.${wallet.domain}`;
  const dnsRecordValue = `v=1;wallet=${wallet.address}`;

  const details = [
    { icon: Tag, label: "Label", value: wallet.label },
    {
      icon: Network,
      label: "Network",
      value: chainName(Number(wallet.chainId)),
    },
    {
      icon: Hash,
      label: "Address",
      value: <Identifier value={wallet.address} label="wallet address" />,
    },
    {
      icon: Activity,
      label: "Status",
      value: (
        <StatusBadge
          label={wallet.status}
          tone={WALLET_STATUS_TONE[wallet.status]}
        />
      ),
    },
    { icon: Globe, label: "Domain", value: wallet.domain || "—" },
    { icon: Calendar, label: "Created", value: formatDate(wallet.createdAt) },
  ];

  return (
    <>
      {wallet.domain && !wallet.domainVerifiedAt && (
        <Alert className="border-warning/50 bg-warning/10">
          <AlertCircle className="size-4 text-warning" />
          <AlertTitle className="text-warning">Domain not verified</AlertTitle>
          <AlertDescription className="text-warning/80">
            Add the following TXT record to your DNS provider to verify
            ownership of {wallet.domain}.
          </AlertDescription>
        </Alert>
      )}

      <div className="mx-auto grid w-full grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] md:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-bevel">
            <h3 className="mb-4 flex items-center gap-2 font-medium">
              <Wallet className="size-4 text-muted-foreground" />
              DNS Verification
            </h3>

            {wallet.domain ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-[100px_1fr]">
                  <div>
                    <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Type
                    </span>
                    <p className="mt-1 font-mono text-sm">TXT</p>
                  </div>
                  <div>
                    <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Name / Host
                    </span>
                    <p className="mt-1 font-mono text-sm break-all">
                      {dnsRecordName}
                    </p>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Value
                  </span>
                  <CopyField value={dnsRecordValue} className="mt-1" />
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                This wallet has no domain. A domain can only be added when a
                wallet is registered.
              </p>
            )}
            {wallet.domain && canVerify ? (
              <Button
                type="button"
                className="mt-4 w-full md:w-fit"
                onClick={handleVerify}
                disabled={verify.isPending}
              >
                <ShieldCheck className="mr-2 size-4" />
                {verify.isPending ? "Verifying…" : "Verify domain"}
              </Button>
            ) : null}
          </div>

          {can(role, "wallet", "delete") ? (
            <div className="rounded-xl border border-destructive/20 bg-background p-6">
              <h3 className="font-medium text-destructive">Delete wallet</h3>
              <p className="mt-1 mb-4 text-sm text-muted-foreground">
                Remove this wallet from the organization. Existing documents
                will not be affected.
              </p>
              <ConfirmDialog
                trigger={
                  <Button
                    type="button"
                    variant="destructive"
                    className="w-full md:w-fit"
                  >
                    <Trash2 className="mr-2 size-4" />
                    Delete wallet
                  </Button>
                }
                title="Delete wallet?"
                consequence="This permanently removes the wallet from your organization."
                confirmLabel="Delete"
                destructive
                pending={del.isPending}
                onConfirm={handleDelete}
              />
            </div>
          ) : null}
        </div>

        <MaskedDivider className="h-full" />

        <div className="flex flex-col gap-2">
          {details.map((detail) => (
            <DetailItem key={detail.label} {...detail} />
          ))}
        </div>
      </div>
    </>
  );
}
