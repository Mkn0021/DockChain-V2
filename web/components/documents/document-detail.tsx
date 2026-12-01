"use client";

import { cn } from "cn";
import {
  Download,
  FileText,
  Hash,
  Calendar,
  User,
  Link as LinkIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FaChevronLeft } from "react-icons/fa";

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { TemplateCardWrapper } from "@/components/dashboard/template-card-wrapper";
import { toast } from "@/components/providers/toast-provider";
import { PageError } from "@/components/settings/page-states";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiError, apiFetch } from "@/lib/api/client";
import { useDocument } from "@/lib/api/queries/documents";

import { DocumentRevokeDialog } from "./document-revoke-dialog";

function formatDate(value: unknown): string {
  if (!value) {
    return "—";
  }
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

interface DocumentDetailViewProps {
  organizationId: string;
  documentId: string;
  orgSlug: string;
}

export function DocumentDetailView({
  organizationId,
  documentId,
  orgSlug,
}: DocumentDetailViewProps) {
  const query = useDocument(organizationId, documentId);
  const [downloading, setDownloading] = useState(false);

  if (query.isError) {
    return (
      <PageError
        title="Failed to load document"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  if (query.isPending || !query.data) {
    return (
      <div
        className="h-96 animate-pulse rounded-lg border border-border bg-muted"
        role="status"
        aria-label="Loading document"
      />
    );
  }

  const doc = query.data;
  const canRevoke = doc.status === "issued" || doc.status === "batched";
  const fields = Object.entries(doc.fields ?? {});

  async function handleDownload() {
    if (doc.status === "draft") {
      toast.error(
        "Move this document to Ready to download a watermarked preview. The final PDF is available after issuance."
      );
      return;
    }

    setDownloading(true);
    try {
      if (doc.status === "issued") {
        const pdf = await apiFetch<{ url: string }>(
          `/organizations/${organizationId}/documents/${documentId}/pdf?preview=false`
        );
        if (!pdf.url) {
          throw new Error("The server did not return a PDF download link.");
        }
        window.open(pdf.url, "_blank");
      } else {
        const response = await fetch(
          `/backend/organizations/${organizationId}/documents/${documentId}/pdf?preview=true`,
          { credentials: "include" }
        );
        if (!response.ok) {
          throw new ApiError(response.statusText, response.status);
        }

        const preview = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = preview;
        link.download = `document-${doc.id}-preview.pdf`;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(preview), 1000);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast.error(
          "A PDF isn't available for this document's current status. Refresh the page and try again."
        );
      } else {
        toast.error(
          `Could not prepare the PDF: ${
            error instanceof Error
              ? error.message
              : "An unexpected error occurred. Please try again."
          }`
        );
      }
    } finally {
      setDownloading(false);
    }
  }

  function getDownloadLabel(): string {
    if (downloading) {
      return "Preparing…";
    }
    if (doc.status === "issued") {
      return "Download PDF";
    }
    if (doc.status === "draft") {
      return "Preview unavailable";
    }
    return "Download preview";
  }

  const metaDetails = [
    { icon: Hash, label: "Document ID", value: doc.id },
    { icon: FileText, label: "Template ID", value: doc.templateId },
    {
      icon: Calendar,
      label: "Expires",
      value: doc.expiresAt ? formatDate(doc.expiresAt) : "Never",
    },
    { icon: Calendar, label: "Created", value: formatDate(doc.createdAt) },
    { icon: FileText, label: "Template version", value: doc.templateVersionId },
    ...(doc.recipient
      ? [
          {
            icon: User,
            label: "Recipient",
            value: `${doc.recipient.name}${doc.recipient.email ? ` · ${doc.recipient.email}` : ""}`,
          },
        ]
      : []),
    ...(doc.externalRef
      ? [
          {
            icon: LinkIcon,
            label: "External reference",
            value: doc.externalRef,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${orgSlug}/documents`}
          className={cn(buttonVariants({ variant: "secondary" }))}
        >
          <FaChevronLeft className="size-4" />
          Back
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {canRevoke ? (
            <DocumentRevokeDialog
              organizationId={organizationId}
              documentId={documentId}
            />
          ) : null}
          <Button type="button" onClick={handleDownload} disabled={downloading}>
            <Download className="size-4" />
            {getDownloadLabel()}
          </Button>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-5xl gap-8 md:grid-cols-[1.2fr_auto_1fr] md:items-center">
        <TemplateCardWrapper
          layout={doc.templatePreview}
          selected={false}
          className="w-full"
        >
          {fields.length > 0 && (
            <div className="flex max-h-full w-full flex-col gap-2 overflow-y-auto p-4 text-left">
              {fields.map(([key, value]) => (
                <DetailItem
                  key={key}
                  icon={FileText}
                  label={key.replaceAll("_", " ")}
                  value={
                    value === null || value === undefined ? "—" : String(value)
                  }
                />
              ))}
            </div>
          )}
        </TemplateCardWrapper>

        <MaskedDivider />

        <div className="flex flex-col gap-6 py-6">
          <dl className="flex flex-col gap-2">
            {metaDetails.map((detail) => (
              <DetailItem key={detail.label} {...detail} />
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
