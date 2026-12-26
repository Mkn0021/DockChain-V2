"use client";

import Link from "next/link";
import {
  useConnect,
  useConnection,
  useConnectors,
  useSwitchChain,
} from "wagmi";

import { toast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";

import type { ReactNode } from "react";

interface WalletGateProps {
  requiredAddress?: string;
  requiredChainId?: number;
  organizationSlug?: string;
  children: ReactNode;
  align?: "start" | "end";
}

export function WalletGate({
  requiredAddress,
  requiredChainId,
  organizationSlug,
  children,
  align = "end",
}: WalletGateProps) {
  const { address, addresses, chainId } = useConnection();
  const { mutate: connect, isPending: isConnecting } = useConnect();
  const { mutate: switchChain } = useSwitchChain();
  const connectors = useConnectors();

  const connectedAddresses = (() => {
    if (addresses && addresses.length > 0) {
      return addresses.map((a) => a as string);
    }
    return address ? [address as string] : [];
  })();

  const walletMatches = requiredAddress
    ? connectedAddresses.some(
        (a) => a.toLowerCase() === requiredAddress.toLowerCase()
      )
    : true;

  const chainMatches =
    requiredChainId === undefined || chainId === requiredChainId;

  const [primaryConnector] = connectors;

  const alignment = align === "end" ? "text-right" : "text-left";
  const itemsEnd = align === "end" ? "items-end" : "items-start";

  if (connectedAddresses.length === 0) {
    return (
      <div className={`flex flex-col gap-2 ${itemsEnd} ${alignment}`}>
        <p className="text-sm text-muted-foreground">
          Connect your wallet to continue.
        </p>
        <Button
          type="button"
          disabled={!primaryConnector || isConnecting}
          onClick={() => {
            if (primaryConnector) {
              connect({
                connector: primaryConnector,
                chainId: requiredChainId,
              });
            }
          }}
        >
          Connect wallet
        </Button>
      </div>
    );
  }

  if (!walletMatches && requiredAddress) {
    return (
      <div className={`flex flex-col gap-2 ${itemsEnd} ${alignment}`}>
        <p className="text-sm text-muted-foreground">
          Switch to the issuer wallet{" "}
          <span className="font-mono">
            {requiredAddress.slice(0, 6)}…{requiredAddress.slice(-4)}
          </span>{" "}
          to continue.
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={!primaryConnector || isConnecting}
          onClick={() => {
            if (primaryConnector) {
              connect({
                connector: primaryConnector,
                chainId: requiredChainId,
              });
            }
          }}
        >
          Switch wallet
        </Button>
        {organizationSlug ? (
          <Link
            href={`/${organizationSlug}/wallets`}
            className="text-xs text-muted-foreground hover:underline"
          >
            Go to Wallets
          </Link>
        ) : null}
      </div>
    );
  }

  if (!chainMatches && requiredChainId !== undefined) {
    return (
      <div className={`flex flex-col gap-2 ${itemsEnd} ${alignment}`}>
        <p className="text-sm text-muted-foreground">
          Wrong network. Switch to chain {requiredChainId}.
        </p>
        <Button
          type="button"
          onClick={() =>
            switchChain(
              { chainId: requiredChainId },
              {
                onError: (error) =>
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Could not switch network."
                  ),
              }
            )
          }
        >
          Switch network
        </Button>
      </div>
    );
  }

  return children;
}
