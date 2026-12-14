"use client";

import { Activity, AlertCircle, Database, Server, Wallet } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { CopyField } from "@/components/settings/copy-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { useSystemHealth, type SystemHealth } from "@/lib/api/queries/system";

function SystemHealthSkeleton() {
  return (
    <div className="my-6 space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {["rpc", "indexer", "relayer"].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-xl border border-border bg-muted"
          />
        ))}
      </div>

      <div className="h-36 animate-pulse rounded-xl border border-border bg-muted" />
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

  if (query.data.chain === null) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Chain Disconnected</AlertTitle>
        <AlertDescription>
          The API cannot reach the blockchain node.
        </AlertDescription>
      </Alert>
    );
  }

  return <ConnectedSystemHealth chain={query.data.chain} />;
}

type ChainHealth = NonNullable<SystemHealth["chain"]>;

function ConnectedSystemHealth({ chain }: { chain: ChainHealth }) {
  const indexerStatus = chain.indexer?.status ?? "Offline";

  return (
    <div className="my-6 space-y-6">
      {chain.indexer?.status === "halted" && chain.indexer.haltedReason && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Indexer Halted</AlertTitle>
          <AlertDescription>{chain.indexer.haltedReason}</AlertDescription>
        </Alert>
      )}

      {/* Primary health indicators */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="RPC Status"
          value={chain.rpcReachable ? "Reachable" : "Unreachable"}
          icon={Server}
        />

        <StatCard title="Indexer" value={indexerStatus} icon={Database} />

        <StatCard
          title="Relayer Balance"
          value={abbreviateWei(chain.relayer?.balanceWei ?? "0")}
          icon={Wallet}
        />
      </div>

      {/* Registry contract */}
      <Card className="bg-card shadow-bevel ring-1 ring-border">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-muted-foreground" />
              <h3 className="font-medium">Registry Contract</h3>
            </div>

            <span
              className={
                chain.registryCodeExists
                  ? "text-sm font-medium text-emerald-600"
                  : "text-sm font-medium text-destructive"
              }
            >
              {chain.registryCodeExists ? "Verified" : "Code Missing"}
            </span>
          </div>

          <p className="text-sm text-muted-foreground">
            {chain.registryCodeExists
              ? "The registry contract is deployed and handling Merkle root anchoring."
              : "No contract bytecode found at this address on the configured network."}
          </p>

          {chain.address ? (
            <CopyField value={chain.address} />
          ) : (
            <p className="text-sm text-muted-foreground">
              No address configured
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
