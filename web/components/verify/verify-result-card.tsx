"use client";

import { cn } from "cn";
import {
  Ban,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Globe,
  Hash,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Timer,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { Identifier } from "@/components/ui/identifier";
import { explorerTxUrl } from "@/lib/wallet/config";

import type {
  VerifyBundleResult,
  VerifyResult,
} from "@/lib/api/queries/verify";

const formatDate = (seconds: number | null): string | null =>
  seconds === null ? null : new Date(seconds * 1000).toLocaleString();

const CHECK_ICONS: Record<string, LucideIcon> = {
  shape: Shield,
  "chain-id": Globe,
  "registry-address": Building2,
  "leaf-match": ShieldCheck,
  "merkle-proof": ShieldCheck,
  rpcs: Globe,
  "rpc-consensus": Globe,
  "official-registry": Shield,
  "anchor-exists": Hash,
  "not-revoked": Ban,
  "claimed-issued-at": CalendarCheck,
  "issuer-domain": Globe,
  "not-expired": Timer,
};

const CHECK_LABELS: Record<string, string> = {
  shape: "Bundle format",
  "chain-id": "Network",
  "registry-address": "Registry address",
  "leaf-match": "Document fingerprint",
  "merkle-proof": "Batch membership proof",
  rpcs: "Blockchain endpoints",
  "rpc-consensus": "Endpoints agree",
  "official-registry": "Official registry",
  "anchor-exists": "Recorded on-chain",
  "not-revoked": "Not revoked",
  "claimed-issued-at": "Issue date",
  "issuer-domain": "Issuer domain",
  "not-expired": "Not expired",
};

interface DetailRow {
  key: string;
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  failed?: boolean;
}

export function VerifyResultCard({
  result,
  checks,
}: {
  result: VerifyResult | VerifyBundleResult;
  checks?: VerifyBundleResult["checks"];
}) {
  const { anchor } = result;
  const issuedAt = formatDate(result.claimedIssuedAt);
  const expiresAt = formatDate(result.expiresAt);
  const { revocation } = result;
  const revokedAt = revocation ? formatDate(revocation.blockTimestamp) : null;

  const explorerUrl = anchor?.txHash ? explorerTxUrl(anchor.txHash) : null;

  const rows: DetailRow[] = [
    {
      key: "issuer",
      icon: Building2,
      label: "Issuer",
      value: result.issuer.organizationName ?? (
        <Identifier value={result.issuer.address} label="issuer address" />
      ),
    },
    ...(result.issuer.domain
      ? [
          {
            key: "domain",
            icon: Globe,
            label: result.issuer.domainVerified
              ? "Domain (verified)"
              : "Domain (not verified)",
            value: result.issuer.domain,
            failed: !result.issuer.domainVerified,
          },
        ]
      : []),
    ...(issuedAt
      ? [
          {
            key: "issued",
            icon: CalendarCheck,
            label: "Issued",
            value: issuedAt,
          },
        ]
      : []),
    ...(expiresAt
      ? [
          {
            key: "expires",
            icon: CalendarX,
            label: "Expires",
            value: expiresAt,
          },
        ]
      : []),
    ...(anchor?.txHash
      ? [
          {
            key: "tx",
            icon: Hash,
            label: "Transaction",
            value: (
              <span className="flex flex-wrap items-center gap-x-2">
                <Identifier value={anchor.txHash} label="transaction hash" />
                {explorerUrl ? (
                  <Link
                    href={explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    View on explorer
                  </Link>
                ) : null}
              </span>
            ),
          },
        ]
      : []),
    ...(revocation
      ? [
          {
            key: "revocation-reason",
            icon: Ban,
            label: "Revocation reason",
            value: revocation.reasonCode,
            failed: true,
          },
          ...(revokedAt
            ? [
                {
                  key: "revoked-at",
                  icon: CalendarClock,
                  label: "Revoked at",
                  value: revokedAt,
                  failed: true,
                },
              ]
            : []),
        ]
      : []),
    ...(checks ?? []).map((check) => ({
      key: `check-${check.name}`,
      icon: check.ok
        ? (CHECK_ICONS[check.name] ?? ShieldCheck)
        : (CHECK_ICONS[check.name] ?? ShieldAlert),
      label: CHECK_LABELS[check.name] ?? check.name,
      value: check.detail ?? (check.ok ? "Passed" : "Failed"),
      failed: !check.ok,
    })),
  ];

  const sortedRows = [...rows].toSorted(
    (a, b) => Number(Boolean(b.failed)) - Number(Boolean(a.failed))
  );

  const isSingleItem = sortedRows.length <= 1;
  const half = Math.ceil(sortedRows.length / 2);
  const leftRows = isSingleItem ? sortedRows : sortedRows.slice(0, half);
  const rightRows = isSingleItem ? [] : sortedRows.slice(half);

  const renderRow = (row: DetailRow) => {
    const RowIcon =
      row.failed && !row.key.startsWith("check-") ? ShieldX : row.icon;

    return (
      <DetailItem
        key={row.key}
        icon={RowIcon}
        label={row.label}
        value={
          <span className={cn(row.failed && "text-destructive")}>
            {row.value}
          </span>
        }
        className={cn(
          "[&_dd]:wrap-anywhere [&_dd]:whitespace-normal max-sm:[&_dd]:text-base max-sm:[&>div:first-child]:size-11 max-sm:[&>div:first-child>svg]:size-6",
          row.failed &&
            "text-destructive [&_svg]:text-destructive [&>div:first-child]:bg-destructive/10 [&>div:first-child]:text-destructive"
        )}
      />
    );
  };

  if (isSingleItem) {
    return (
      <div className="flex w-full flex-col gap-1 p-2 md:py-6 lg:px-8">
        <dl className="flex min-w-0 flex-col gap-1">
          {leftRows.map(renderRow)}
        </dl>
      </div>
    );
  }

  return (
    <div className="grid w-full grid-cols-1 gap-1 p-2 md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-6 lg:gap-6 lg:px-8">
      <dl className="flex min-w-0 flex-col gap-1">{leftRows.map(renderRow)}</dl>

      <MaskedDivider className="my-0" />

      <dl className="flex min-w-0 flex-col gap-1">
        {rightRows.map(renderRow)}
      </dl>
    </div>
  );
}
