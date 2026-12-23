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

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";

import type {
  VerifyBundleResult,
  VerifyResult,
} from "@/lib/api/queries/verify";

const formatDate = (seconds: number | null): string | null =>
  seconds === null ? null : new Date(seconds * 1000).toLocaleString();

const truncate = (value: string, head = 10, tail = 8): string =>
  value.length <= head + tail + 1
    ? value
    : `${value.slice(0, head)}…${value.slice(-tail)}`;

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

  const rows: DetailRow[] = [
    {
      key: "issuer",
      icon: Building2,
      label: "Issuer",
      value: result.issuer.organizationName ?? truncate(result.issuer.address),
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
            value: truncate(anchor.txHash, 12, 10),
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
      label: check.name,
      value: check.detail ?? (check.ok ? "Passed" : "Failed"),
      failed: !check.ok,
    })),
  ];

  const sortedRows = [...rows].toSorted(
    (a, b) => Number(Boolean(b.failed)) - Number(Boolean(a.failed))
  );

  const half = Math.ceil(sortedRows.length / 2);
  const leftRows = sortedRows.slice(0, half);
  const rightRows = sortedRows.slice(half);

  const renderRow = (row: DetailRow) => {
    const RowIcon = row.failed ? (CHECK_ICONS[row.label] ?? ShieldX) : row.icon;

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
          row.failed &&
            "text-destructive [&_svg]:text-destructive [&>div:first-child]:bg-destructive/10 [&>div:first-child]:text-destructive"
        )}
      />
    );
  };

  return (
    <div className="grid w-full grid-cols-1 gap-6 px-8 py-6 md:grid-cols-[1fr_auto_1fr]">
      <dl className="flex min-w-0 flex-col gap-1">{leftRows.map(renderRow)}</dl>

      <MaskedDivider className="my-0" />

      <dl className="flex min-w-0 flex-col gap-1">
        {rightRows.map(renderRow)}
      </dl>
    </div>
  );
}
