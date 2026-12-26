"use client";

import { Box, FileText, PenLine, RefreshCw } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBatches } from "@/lib/api/queries/batches";
import { useDocuments } from "@/lib/api/queries/documents";

interface StatsRowProps {
  organizationId: string;
  organizationSlug: string;
}

export function StatsRow({ organizationId, organizationSlug }: StatsRowProps) {
  const issuedDocs = useDocuments(organizationId, {
    status: "issued",
    limit: 1,
  });
  const readyDocs = useDocuments(organizationId, { status: "ready", limit: 1 });
  const awaitingBatches = useBatches(organizationId, {
    status: "awaiting_signature",
    limit: 1,
  });
  const revokedDocs = useDocuments(organizationId, {
    status: "revoked",
    limit: 1,
  });

  const isPending =
    issuedDocs.isPending ||
    readyDocs.isPending ||
    awaitingBatches.isPending ||
    revokedDocs.isPending;

  if (isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton
            key={i}
            className="h-stat-card rounded-2xl border border-border/70"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Issued"
        value={issuedDocs.data?.meta.total ?? "—"}
        icon={FileText}
        iconClassName="bg-info/10 text-info"
        href={`/${organizationSlug}/documents?status=issued`}
      />

      <StatCard
        title="Ready to Batch"
        value={readyDocs.data?.meta.total ?? "—"}
        icon={Box}
        iconClassName="bg-violet-500/10 text-violet-600"
        href={`/${organizationSlug}/documents?status=ready`}
      />

      <StatCard
        title="Awaiting Sign"
        value={awaitingBatches.data?.meta.total ?? "—"}
        icon={PenLine}
        iconClassName="bg-emerald-500/10 text-emerald-600"
        href={`/${organizationSlug}/batches?status=awaiting_signature`}
      />

      <StatCard
        title="Revoked"
        value={revokedDocs.data?.meta.total ?? "—"}
        icon={RefreshCw}
        iconClassName="bg-rose-500/10 text-rose-600"
        href={`/${organizationSlug}/documents?status=revoked`}
      />
    </div>
  );
}
