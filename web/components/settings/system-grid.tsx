"use client";

import { cn } from "cn";
import { Server, Activity, Database, Wallet, AlertCircle } from "lucide-react";

import { CopyField } from "@/components/settings/copy-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSystemHealth, type SystemHealth } from "@/lib/api/queries/system";

import type { ReactNode } from "react";

function SystemHealthSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      {["rpc", "indexer", "relayer"].map((item) => (
        <div
          key={item}
          className="h-40 animate-pulse rounded-xl border border-border bg-muted"
        />
      ))}
      <div className="h-32 animate-pulse rounded-xl border border-border bg-muted md:col-span-3" />
    </div>
  );
}

function SystemHealthError({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Failed to load system health</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function abbreviateWei(weiStr: string) {
  if (!weiStr || weiStr === "0") {
    return "0 ETH";
  }
  try {
    const wei = BigInt(weiStr);
    const eth = Number(wei) / 1e18;
    if (eth < 0.01) {
      return `${wei.toString()} Wei`;
    }
    return `${eth.toLocaleString(undefined, { maximumFractionDigits: 4 })} ETH`;
  } catch {
    return weiStr;
  }
}

function StatusCard({
  title,
  icon: Icon,
  value,
  valueClassName,
  description,
  children,
  className,
}: {
  title: string;
  icon: React.ElementType;
  value?: string | ReactNode;
  valueClassName?: string;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("bg-card shadow-bevel ring-1 ring-border", className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {value && (
          <div
            className={cn(
              "text-2xl font-semibold tracking-tight",
              valueClassName
            )}
          >
            {value}
          </div>
        )}
        {description && (
          <div className="mt-1 text-sm text-muted-foreground">
            {description}
          </div>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

export function SystemGrid() {
  const query = useSystemHealth();

  if (query.isPending) {
    return <SystemHealthSkeleton />;
  }

  if (query.isError || !query.data) {
    return (
      <SystemHealthError
        message={
          query.error instanceof Error
            ? query.error.message
            : "The health check endpoint is unreachable."
        }
      />
    );
  }

  return <SystemHealthContent chain={query.data.chain} />;
}

function SystemHealthContent({ chain }: { chain: SystemHealth["chain"] }) {
  if (chain === null) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Chain Disconnected</AlertTitle>
        <AlertDescription>
          The API cannot reach the blockchain node.
        </AlertDescription>
      </Alert>
    );
  }

  return <ConnectedSystemHealth chain={chain} />;
}

type ChainHealth = NonNullable<SystemHealth["chain"]>;

function ChainAlerts({ chain }: { chain: ChainHealth }) {
  if (chain.indexer?.status !== "halted" || !chain.indexer.haltedReason) {
    return null;
  }

  return (
    <Alert variant="destructive">
      <AlertTitle className="flex items-center gap-2">
        <AlertCircle className="size-4" />
        Indexer Halted
      </AlertTitle>
      <AlertDescription>{chain.indexer.haltedReason}</AlertDescription>
    </Alert>
  );
}

function IndexerStatusCard({ indexer }: { indexer: ChainHealth["indexer"] }) {
  const status = indexer?.status ?? "Offline";

  return (
    <StatusCard
      title="Indexer"
      icon={Database}
      value={status}
      valueClassName={
        status === "running" ? "text-green-600" : "text-destructive"
      }
      description={
        <>
          Block <span className="font-mono">{indexer?.lastBlock ?? "—"}</span>{" "}
          <span className="text-muted-foreground/50">·</span> Lag{" "}
          <span className="font-mono">{indexer?.lag ?? "—"}</span>
        </>
      }
    />
  );
}

function RelayerStatusCard({ relayer }: { relayer: ChainHealth["relayer"] }) {
  const address = relayer?.address ?? "No address configured";

  return (
    <StatusCard
      title="Relayer Balance"
      icon={Wallet}
      value={abbreviateWei(relayer?.balanceWei ?? "0")}
      description={
        <span className="block w-full truncate font-mono" title={address}>
          {address}
        </span>
      }
    />
  );
}

function RegistryContractCard({ chain }: { chain: ChainHealth }) {
  return (
    <StatusCard
      title="Registry Contract"
      icon={Activity}
      className="md:col-span-3"
    >
      <div className="mt-2 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 space-y-1">
          <p className="text-lg font-semibold">
            {chain.registryCodeExists ? "Contract Verified" : "Code Missing"}
          </p>
          <p className="text-sm text-muted-foreground">
            {chain.registryCodeExists
              ? "The registry contract is deployed and handling Merkle root anchoring."
              : "No contract bytecode found at this address on the configured network."}
          </p>
        </div>
        <div className="w-full md:w-96">
          {chain.address ? (
            <CopyField value={chain.address} />
          ) : (
            <p className="text-sm text-muted-foreground">
              No address configured
            </p>
          )}
        </div>
      </div>
    </StatusCard>
  );
}

function ConnectedSystemHealth({ chain }: { chain: ChainHealth }) {
  return (
    <div className="my-6 space-y-6">
      <ChainAlerts chain={chain} />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <StatusCard
          title="RPC Status"
          icon={Server}
          value={chain.rpcReachable ? "Reachable" : "Unreachable"}
          valueClassName={
            chain.rpcReachable ? "text-green-600" : "text-destructive"
          }
          description={
            <>
              Chain ID: <span className="font-mono">{chain.chainId}</span>
            </>
          }
        />

        <IndexerStatusCard indexer={chain.indexer} />
        <RelayerStatusCard relayer={chain.relayer} />
        <RegistryContractCard chain={chain} />
      </div>
    </div>
  );
}
