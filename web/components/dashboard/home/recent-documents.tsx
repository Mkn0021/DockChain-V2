"use client";

import { ArrowRight, FileText } from "lucide-react";
import Link from "next/link";

import { DocumentName } from "@/components/documents/document-name";
import { Separator } from "@/components/ui/separator";
import { SkeletonBadge, SkeletonText } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useDocuments } from "@/lib/api/queries/documents";
import { DOCUMENT_STATUS_TONE } from "@/lib/status-tone";
import { formatDate } from "@/lib/utils";

export function RecentDocuments({
  organizationId,
  organizationSlug,
}: {
  organizationId: string;
  organizationSlug: string;
}) {
  const query = useDocuments(organizationId, { limit: 5, offset: 0 });
  const rows = query.data?.data ?? [];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border/40 bg-card/70 shadow-sm">
      <div className="flex items-center justify-between p-6">
        <h2 className="flex items-center gap-2 text-lg tracking-tight text-foreground">
          <FileText className="size-5 text-primary/40" />
          Recent Documents
        </h2>
        <Link
          href={`/${organizationSlug}/documents`}
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View all <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="flex-1">
        {query.isPending && (
          <div
            className="m-4 mt-0 rounded-lg border border-border/70 bg-background shadow-sm"
            role="status"
            aria-busy="true"
            aria-label="Loading documents"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border bg-muted/30 px-6 py-3 sm:grid-cols-[minmax(0,1fr)_120px_100px]">
              <SkeletonText className="h-3 w-16" />
              <SkeletonText className="h-3 w-12" />
              <SkeletonText className="h-3 w-14 justify-self-end max-sm:hidden" />
            </div>

            <div className="flex flex-col">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-3.5 sm:grid-cols-[minmax(0,1fr)_120px_100px]">
                    <SkeletonText className="h-4 w-24 max-w-full" />
                    <SkeletonBadge className="h-7 w-20" />
                    <SkeletonText className="h-4 w-20 justify-self-end max-sm:hidden" />
                  </div>
                  {i !== 4 && <Separator className="bg-border/60" />}
                </div>
              ))}
            </div>
          </div>
        )}
        {query.isError && (
          <div role="alert" className="px-6 py-8 text-sm text-destructive">
            Could not load documents.{" "}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => query.refetch()}
            >
              Retry
            </button>
          </div>
        )}
        {query.isSuccess && rows.length === 0 && (
          <div className="px-6 py-8 text-sm text-muted-foreground">
            No documents issued yet.
          </div>
        )}
        {!query.isPending && rows.length > 0 && (
          <div className="m-4 mt-0 flex flex-col rounded-lg border border-border/70 bg-background shadow-sm">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border bg-muted/30 px-6 py-3 text-xs tracking-wider text-muted-foreground uppercase sm:grid-cols-[minmax(0,1fr)_120px_100px]">
              <div>Document</div>
              <div>Status</div>
              <div className="text-right max-sm:hidden">Created</div>
            </div>

            <div className="flex flex-col">
              {rows.map((doc, index) => (
                <div key={doc.id}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-3.5 transition-colors hover:bg-muted/30 sm:grid-cols-[minmax(0,1fr)_120px_100px]">
                    <DocumentName
                      document={doc}
                      organizationSlug={organizationSlug}
                    />
                    <div>
                      <StatusBadge
                        label={doc.status}
                        tone={DOCUMENT_STATUS_TONE[doc.status]}
                      />
                    </div>
                    <div className="text-right text-sm text-muted-foreground max-sm:hidden">
                      {formatDate(doc.createdAt)}
                    </div>
                  </div>
                  {index !== rows.length - 1 && (
                    <Separator className="bg-border/60" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
