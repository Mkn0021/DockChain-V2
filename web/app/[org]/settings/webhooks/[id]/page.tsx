"use client";

import { cn } from "cn";
import { Calendar, Link as LinkIcon, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { FaChevronLeft } from "react-icons/fa";

import { DetailItem } from "@/components/dashboard/detail-item";
import { useOrg } from "@/components/dashboard/org-provider";
import { PageError } from "@/components/settings/page-states";
import { WebhookDeliveriesTable } from "@/components/settings/webhook-deliveries-table";
import { buttonVariants } from "@/components/ui/button";
import {
  Skeleton,
  SkeletonBadge,
  SkeletonDetailItem,
  SkeletonText,
} from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useWebhook } from "@/lib/api/queries/webhooks";
import { formatDate } from "@/lib/utils";

export default function WebhookDetailPage({
  params,
}: {
  params: Promise<{ org: string; id: string }>;
}) {
  const { org: orgSlug, id: webhookId } = use(params);
  const { organization } = useOrg();

  const query = useWebhook(organization.id, webhookId);

  if (query.isError) {
    return (
      <PageError
        title="Failed to load webhook"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  const isPending = query.isPending || !query.data;
  const webhook = query.data;

  const metaDetails = webhook
    ? [
        {
          icon: ShieldCheck,
          label: "Status",
          value: <span className="capitalize">{webhook.status}</span>,
        },
        {
          icon: Calendar,
          label: "Created",
          value: formatDate(webhook.createdAt),
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${orgSlug}/settings/webhooks`}
          className={cn(buttonVariants({ variant: "secondary" }))}
        >
          <FaChevronLeft className="size-4" />
          Back
        </Link>
      </div>

      {isPending ? (
        <>
          <div className="rounded-xl border border-border bg-card p-6 md:p-8">
            <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
              <div className="max-w-2xl space-y-4">
                <SkeletonText className="h-8 w-56" />
                <div className="flex items-start gap-2">
                  <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
                  <SkeletonText className="h-4 w-72 max-w-full" />
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <SkeletonBadge />
                  <SkeletonBadge className="w-20" />
                  <SkeletonBadge className="w-28" />
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:gap-6 md:flex-col md:gap-1">
                <SkeletonDetailItem />
                <SkeletonDetailItem />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <SkeletonText className="h-6 w-40" />
            <Skeleton className="h-64 w-full rounded-xl border border-border" />
          </div>
        </>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card p-6 md:p-8">
            <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
              <div className="max-w-2xl space-y-4">
                <h1 className="text-2xl font-semibold tracking-tight">
                  Endpoint Details
                </h1>
                <div className="flex items-start gap-2 text-muted-foreground">
                  <LinkIcon className="mt-0.5 size-4 shrink-0" />
                  <span className="font-mono text-sm break-all">
                    {webhook?.url}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {(webhook?.events ?? []).map((e) => (
                    <StatusBadge key={e} label={e} tone="info" />
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:gap-6 md:flex-col md:gap-1">
                {metaDetails.map((detail) => (
                  <DetailItem key={detail.label} {...detail} />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-medium">Delivery history</h2>
            <WebhookDeliveriesTable
              organizationId={organization.id}
              webhookId={webhookId}
            />
          </div>
        </>
      )}
    </div>
  );
}
