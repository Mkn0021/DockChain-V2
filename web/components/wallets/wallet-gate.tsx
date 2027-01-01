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
import { chainName } from "@/lib/wallet/config";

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

  async function handleSwitchAccount() {
    try {
      const provider = (await primaryConnector?.getProvider()) as {
        request: (args: { method: string; params: unknown[] }) => Promise<void>;
      };
      await provider.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
    } catch {
      toast.error("Change the active account in your wallet extension.");
    }
  }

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
          className="w-full sm:w-auto"
          disabled={!primaryConnector || isConnecting}
          onClick={() => {
            if (primaryConnector) {
              connect(
                { connector: primaryConnector, chainId: requiredChainId },
                {
                  onError: () =>
                    toast.error(
                      "Could not connect. Check that a wallet extension is installed and unlocked."
                    ),
                }
              );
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
          disabled={!primaryConnector}
          onClick={handleSwitchAccount}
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
          Wrong network. Switch to {chainName(requiredChainId)}.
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
