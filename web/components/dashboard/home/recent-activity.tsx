"use client";

import {
  Activity,
  Shield,
  FileText,
  CheckCircle2,
  PenTool,
  Box,
  AlertTriangle,
  FilePlus,
} from "lucide-react";
import Link from "next/link";

import { useOrg } from "@/components/dashboard/org-provider";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuditLogs } from "@/lib/api/queries/audit-logs";
import { formatDate } from "@/lib/utils";

const getActivityIcon = (action: string) => {
  const a = action.toLowerCase();
  if (a.includes("document.created")) {
    return FilePlus;
  }
  if (a.includes("document")) {
    return FileText;
  }
  if (a.includes("batch.sealed") || a.includes("batch.created")) {
    return Box;
  }
  if (a.includes("batch.signed")) {
    return PenTool;
  }
  if (a.includes("batch.submitted") || a.includes("batch.confirmed")) {
    return CheckCircle2;
  }
  if (
    a.includes("batch.failed") ||
    a.includes("revoke") ||
    a.includes("delete")
  ) {
    return AlertTriangle;
  }
  if (a.includes("wallet") || a.includes("settings") || a.includes("member")) {
    return Shield;
  }
  return Activity;
};

function describeAction(action: string): string {
  const words = action.replaceAll(/[._]/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function ActivityList({ query }: { query: ReturnType<typeof useAuditLogs> }) {
  const logs = query.data?.data ?? [];

  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading activity" className="p-6">
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div role="alert" className="px-6 py-8 text-sm text-destructive">
        Could not load activity.{" "}
        <button
          type="button"
          className="font-medium underline"
          onClick={() => query.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <p className="px-6 py-8 text-sm text-muted-foreground">
        No recent activity.
      </p>
    );
  }

  return (
    <div>
      {logs.map((log, index) => {
        const Icon = getActivityIcon(log.action);

        return (
          <div key={log.id}>
            <div className="flex items-center gap-4 p-4 px-6 transition-colors hover:bg-muted/30">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary shadow-bevel ring-1 ring-border/50">
                <Icon className="size-5" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-foreground">
                  {describeAction(log.action)}
                </span>
                <span className="text-xs text-muted-foreground capitalize">
                  {log.actorType}
                </span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatDate(log.createdAt)}
              </span>
            </div>
            {index !== logs.length - 1 && (
              <Separator className="bg-border/60" />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function RecentActivity({
  organizationId,
  canRead,
}: {
  organizationId: string;
  canRead: boolean;
}) {
  const { organization } = useOrg();
  const query = useAuditLogs(organizationId, { limit: 5 });

  if (!canRead) {
    return null;
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border/40 bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-border bg-muted/10 p-6">
        <h2 className="flex items-center gap-2 text-lg tracking-tight">
          <Activity className="size-5 text-primary/40" />
          Recent Activity
        </h2>
        <Link
          href={`/${organization.slug}/settings/audit-log`}
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View all
        </Link>
      </div>

      <div className="flex-1">
        <ActivityList query={query} />
      </div>
    </div>
  );
}
