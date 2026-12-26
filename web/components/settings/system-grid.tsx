"use client";

import {
  Activity,
  AlertCircle,
  Database,
  RefreshCw,
  Server,
  Wallet,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { CopyField } from "@/components/settings/copy-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSystemHealth, type SystemHealth } from "@/lib/api/queries/system";

function SystemHealthSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {["rpc", "indexer", "relayer"].map((item) => (
          <Skeleton
            key={item}
            className="h-stat-card rounded-2xl border border-border"
          />
        ))}
      </div>

      <Skeleton className="h-48 rounded-xl border border-border" />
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

    const integerDigits = Math.floor(eth).toString().length;
    const decimals = Math.max(0, 4 - integerDigits);

    return `${eth.toFixed(decimals)} ETH`;
  } catch {
    return weiStr;
  }
}

export function SystemGrid() {
  const query = useSystemHealth();
  let healthContent = <SystemHealthSkeleton />;

  if (!query.isPending) {
    if (query.isError || !query.data) {
      healthContent = (
        <SystemHealthError
          message={
            query.error instanceof Error
              ? query.error.message
              : "The health check endpoint is unreachable."
          }
        />
      );
    } else if (query.data.chain === null) {
      healthContent = (
        <Alert variant="destructive">
          <AlertTitle>Chain Disconnected</AlertTitle>
          <AlertDescription>
            The API cannot reach the blockchain node.
          </AlertDescription>
        </Alert>
      );
    } else {
      healthContent = <ConnectedSystemHealth chain={query.data.chain} />;
    }
  }

  return (
    <div className="my-6 space-y-6">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Refresh system health"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw
            className={query.isFetching ? "size-4 animate-spin" : "size-4"}
          />
          {query.isFetching ? "Checking…" : "Retry"}
        </Button>
      </div>

      {healthContent}
    </div>
  );
}

type ChainHealth = NonNullable<SystemHealth["chain"]>;

const REGISTRY_DEPLOY_COMMANDS: Partial<Record<number, string>> = {
  31_337:
    "cd contracts && bun run deploy:local && bun run scripts/write-deployment.ts",
  84_532:
    "cd contracts && bun run deploy:sepolia && CHAIN_ID=84532 bun run scripts/write-deployment.ts",
};

function getRegistryStatus(chain: ChainHealth) {
  if (!chain.rpcReachable) {
    return {
      label: "Unavailable",
      className: "text-sm font-medium text-muted-foreground",
    };
  }

  if (chain.registryCodeExists) {
    return {
      label: "Verified",
      className: "text-sm font-medium text-emerald-600",
    };
  }

  return {
    label: "Code Missing",
    className: "text-sm font-medium text-destructive",
  };
}

function IndexerHaltedAlert({ chain }: { chain: ChainHealth }) {
  const haltedReason = chain.indexer?.haltedReason;

  if (chain.indexer?.status !== "halted" || !haltedReason) {
    return null;
  }

  const recoveryCommand =
    chain.indexer.recoveryCommand ?? haltedReason.match(/`([^`]+)`/)?.[1];

  return (
    <Alert variant="destructive">
      <AlertCircle className="size-4" />
      <AlertTitle>Indexer Halted</AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{haltedReason}</p>
        {recoveryCommand && <CopyField value={recoveryCommand} />}
      </AlertDescription>
    </Alert>
  );
}

function BlockchainOfflineAlert({ chain }: { chain: ChainHealth }) {
  if (chain.rpcReachable) {
    return null;
  }

  const isLocalChain =
    process.env.NODE_ENV === "development" && chain.chainId === 31_337;

  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <AlertCircle className="size-4 shrink-0" />
        <span className="font-medium">Blockchain Offline</span>
        <span>
          {isLocalChain
            ? "Start local chain and deploy registry:"
            : "RPC offline. Check the endpoint and retry."}
        </span>
        {isLocalChain && (
          <CopyField value="bun run blockchain:local" className="w-fit" />
        )}
      </AlertDescription>
    </Alert>
  );
}

function RegistryContractCard({ chain }: { chain: ChainHealth }) {
  const registryStatus = getRegistryStatus(chain);
  let registryDescription = "RPC offline; registry status unavailable.";

  if (chain.rpcReachable) {
    registryDescription = chain.registryCodeExists
      ? "The registry contract is deployed and handling Merkle root anchoring."
      : "No contract bytecode found at this address on the configured network.";
  }

  const deploymentCommand =
    process.env.NODE_ENV === "development" &&
    chain.rpcReachable &&
    !chain.registryCodeExists
      ? REGISTRY_DEPLOY_COMMANDS[chain.chainId]
      : undefined;

  return (
    <Card className="border border-border/40 bg-card shadow-sm ring-0">
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-muted-foreground" />
            <h3 className="font-medium">Registry Contract</h3>
          </div>

          <span className={registryStatus.className}>
            {registryStatus.label}
          </span>
        </div>

        <p className="text-sm text-muted-foreground">{registryDescription}</p>

        <div
          className={
            deploymentCommand ? "grid gap-4 md:grid-cols-2" : "grid gap-4"
          }
        >
          <div className="min-w-0 space-y-2">
            <p className="text-sm font-medium">Registry Address</p>
            {chain.address ? (
              <CopyField value={chain.address} />
            ) : (
              <p className="text-sm text-muted-foreground">
                No address configured
              </p>
            )}
          </div>

          {deploymentCommand && (
            <div className="min-w-0 space-y-2">
              <p className="text-sm font-medium">Deploy Command</p>
              <CopyField value={deploymentCommand} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ConnectedSystemHealth({ chain }: { chain: ChainHealth }) {
  const indexerStatus = chain.indexer?.status ?? "Offline";

  return (
    <div className="space-y-6">
      <IndexerHaltedAlert chain={chain} />
      <BlockchainOfflineAlert chain={chain} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="RPC Status"
          value={chain.rpcReachable ? "Reachable" : "Offline"}
          icon={Server}
        />
        <StatCard title="Indexer" value={indexerStatus} icon={Database} />
        <StatCard
          title="Relayer Balance"
          value={abbreviateWei(chain.relayer?.balanceWei ?? "0")}
          icon={Wallet}
        />
      </div>

      <RegistryContractCard chain={chain} />
    </div>
  );
}
