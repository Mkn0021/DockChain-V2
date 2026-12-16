"use client";

import { cn } from "cn";
import {
  AlertCircle,
  Check,
  Copy,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { FaChevronLeft } from "react-icons/fa";
import { parseEther } from "viem";
import { useConnection, useSendTransaction, useSwitchChain } from "wagmi";

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { useOrg } from "@/components/dashboard/org-provider";
import { toast } from "@/components/providers/toast-provider";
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
import { Button, buttonVariants } from "@/components/ui/button";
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
import { formatDate } from "@/lib/utils";

const WALLET_STATUS_TONE: Record<string, BadgeTone> = {
  active: "success",
  disabled: "default",
  compromised: "danger",
};

function WalletDetailSkeleton() {
  return (
    <div
      className="mx-auto grid w-full gap-8 md:grid-cols-[1.2fr_auto_1fr] md:items-start"
      role="status"
      aria-label="Loading wallet"
    >
      <div className="flex flex-col gap-6">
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
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${orgSlug}/wallets`}
          className={cn(buttonVariants({ variant: "secondary" }))}
        >
          <FaChevronLeft className="size-4" />
          Back
        </Link>
        <div className="flex items-center gap-2">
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
        </div>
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
  const verify = useVerifyWalletDomain(organizationId);
  const prepareCompromise = usePrepareCompromise(organizationId, walletId);
  const { address: connectedAddress, chainId: connectedChainId } =
    useConnection();
  const { switchChainAsync } = useSwitchChain();
  const { mutateAsync: sendTransactionAsync } = useSendTransaction();
  const [compromiseConfirm, setCompromiseConfirm] = useState("");

  const isActive = wallet.status === "active";

  async function handleCompromise() {
    if (!connectedAddress) {
      toast.error("Connect your wallet first.");
      return;
    }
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
      toast.success("Wallet marked as compromised.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Compromise failed."
      );
    }
  }

  return (
    <>
      {isActive && wallet.domain && !wallet.domainVerifiedAt && (
        <Button
          onClick={() => verify.mutate(walletId)}
          disabled={verify.isPending}
        >
          <ShieldCheck className="mr-2 size-4" />
          {verify.isPending ? "Verifying…" : "Verify Domain"}
        </Button>
      )}
      {isActive && (
        <AlertDialog>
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
                This will immediately halt all issuances for this wallet
                on-chain. You must hold the private key to execute this
                transaction.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Input
                placeholder={`Type "${wallet.label}" to confirm`}
                value={compromiseConfirm}
                onChange={(e) => setCompromiseConfirm(e.target.value)}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={
                  compromiseConfirm !== wallet.label ||
                  prepareCompromise.isPending
                }
                onClick={(e) => {
                  e.preventDefault();
                  handleCompromise();
                }}
                className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
              >
                {prepareCompromise.isPending
                  ? "Processing…"
                  : "Execute Compromise"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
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
  const [copied, setCopied] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  function handleDelete() {
    del.mutate(walletId, {
      onSuccess: () => {
        toast.success("Wallet deleted.");
        router.push(`/${orgSlug}/wallets`);
      },
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Delete failed."),
    });
  }

  const dnsRecordName = `_dockchain.${wallet.domain || "yourdomain.com"}`;
  const dnsRecordValue = `v=1;wallet=${wallet.address}`;

  const details = [
    { icon: Wallet, label: "Label", value: wallet.label },
    { icon: Wallet, label: "Chain ID", value: wallet.chainId },
    {
      icon: Wallet,
      label: "Status",
      value: (
        <StatusBadge
          label={wallet.status}
          tone={WALLET_STATUS_TONE[wallet.status]}
        />
      ),
    },
    { icon: Wallet, label: "Domain", value: wallet.domain || "—" },
    { icon: Wallet, label: "Created", value: formatDate(wallet.createdAt) },
  ];

  return (
    <>
      {wallet.domain && !wallet.domainVerifiedAt && (
        <Alert className="border-amber-500/50 bg-amber-500/10">
          <AlertCircle className="size-4 text-amber-600" />
          <AlertTitle className="text-amber-800">
            Domain not verified
          </AlertTitle>
          <AlertDescription className="text-amber-700/80">
            Add the following TXT record to your DNS provider to verify
            ownership of {wallet.domain}.
          </AlertDescription>
        </Alert>
      )}

      <div className="mx-auto grid w-full gap-8 md:grid-cols-[1.2fr_auto_1fr] md:items-start">
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-bevel">
            <h3 className="mb-4 flex items-center gap-2 font-medium">
              <Wallet className="size-4 text-muted-foreground" />
              DNS Verification
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-[100px_1fr] gap-4">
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
                <div className="mt-1 flex items-center gap-2 rounded-md border border-border bg-muted/50 p-2">
                  <code className="flex-1 font-mono text-xs break-all">
                    {dnsRecordValue}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(dnsRecordValue)}
                  >
                    {copied ? (
                      <Check className="size-4 text-green-600" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-destructive/20 bg-background p-6">
            <h3 className="font-medium text-destructive">Delete Wallet</h3>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Remove this wallet from the organization. Existing documents will
              not be affected.
            </p>
            <AlertDialog>
              <AlertDialogTrigger
                className={cn(
                  buttonVariants({ variant: "destructive" }),
                  "w-full"
                )}
              >
                <Trash2 className="mr-2 size-4" />
                Delete Wallet
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete wallet?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove the wallet from your
                    organization.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
                  >
                    {del.isPending ? "Deleting…" : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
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
