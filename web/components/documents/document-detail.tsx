"use client";

import {
  Calendar,
  CheckCircle,
  Download,
  ExternalLink,
  FileText,
  Hash,
  Mail,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DetailItem, MaskedDivider } from "@/components/dashboard/detail-item";
import { useOrg } from "@/components/dashboard/org-provider";
import { TemplateCardWrapper } from "@/components/dashboard/template-card-wrapper";
import { toast } from "@/components/providers/toast-provider";
import { PageError } from "@/components/settings/page-states";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Identifier } from "@/components/ui/identifier";
import { SkeletonButton, SkeletonDetailItem } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { ApiError } from "@/lib/api/client";
import {
  useDeleteDocument,
  useDocument,
  usePatchDocument,
  useProofBundle,
  useResendDocument,
} from "@/lib/api/queries/documents";
import { useTemplateDetail } from "@/lib/api/queries/templates";
import { can } from "@/lib/auth/permissions";
import { DOCUMENT_STATUS_TONE } from "@/lib/status-tone";
import { useMediaQuery } from "@/lib/use-media-query";
import { formatDateTime } from "@/lib/utils";

import { ActionRow } from "../dashboard/action-row";

import { DocumentRevokeDialog } from "./document-revoke-dialog";
import { EditDocumentDialog } from "./edit-document-dialog";

interface DocumentDetailViewProps {
  organizationId: string;
  organizationSlug: string;
  documentId: string;
}

function getApiErrorDetails(body: unknown): {
  code?: string;
  message?: string;
} {
  if (typeof body !== "object" || body === null) {
    return {};
  }

  const error =
    "error" in body && typeof body.error === "object" && body.error !== null
      ? body.error
      : undefined;
  let message: string | undefined;
  let code: string | undefined;

  if (error && "message" in error && typeof error.message === "string") {
    ({ message } = error);
  } else if ("message" in body && typeof body.message === "string") {
    ({ message } = body);
  }
  if (error && "code" in error && typeof error.code === "string") {
    ({ code } = error);
  }

  return { code, message };
}

async function downloadDocumentPdf(
  organizationId: string,
  documentId: string,
  isIssued: boolean
) {
  const previewParam = isIssued ? "false" : "true";
  const response = await fetch(
    `/backend/organizations/${organizationId}/documents/${documentId}/pdf?preview=${previewParam}`,
    { credentials: "include" }
  );

  if (!response.ok) {
    const errorBody: unknown = await response.json().catch(() => null);
    const details = getApiErrorDetails(errorBody);
    throw new ApiError(
      details.message ?? `PDF download failed (${response.status}).`,
      response.status,
      details.code
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/pdf")) {
    const result: unknown = await response.json();
    if (
      typeof result !== "object" ||
      result === null ||
      !("url" in result) ||
      typeof result.url !== "string"
    ) {
      throw new Error("The PDF download URL was not returned.");
    }
    window.location.assign(result.url);
    return;
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `document-${documentId}${isIssued ? "" : "-preview"}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getDownloadLabel(downloading: boolean, isIssued: boolean) {
  if (downloading) {
    return "Preparing…";
  }
  if (isIssued) {
    return "Download PDF";
  }
  return "Download preview";
}

function DocumentDetailSkeleton() {
  return (
    <div
      className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] md:items-center"
      role="status"
      aria-label="Loading document"
    >
      <div className="aspect-4/3 w-full animate-pulse rounded-xl bg-muted" />
      <div className="hidden h-full w-px bg-border/40 md:block" />
      <dl className="flex flex-col gap-2">
        {["docId", "templateId", "expires", "created", "recipient"].map((k) => (
          <SkeletonDetailItem key={k} />
        ))}
      </dl>
    </div>
  );
}

export function DocumentDetailView({
  organizationId,
  organizationSlug,
  documentId,
}: DocumentDetailViewProps) {
  const query = useDocument(organizationId, documentId);
  const del = useDeleteDocument(organizationId);
  const patch = usePatchDocument(organizationId, documentId);
  const resend = useResendDocument(organizationId);

  const doc = query.data;
  const bundle = useProofBundle(
    organizationId,
    documentId,
    doc?.status === "issued"
  );

  const [downloading, setDownloading] = useState(false);

  if (query.isError) {
    return (
      <PageError
        title="Failed to load document"
        message={query.error instanceof Error ? query.error.message : undefined}
      />
    );
  }

  const isPending = query.isPending || !doc;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink href={`/${organizationSlug}/documents`} label="Documents" />

        <ActionRow>
          {isPending ? (
            <>
              <SkeletonButton className="w-28" />
              <SkeletonButton className="w-36" />
            </>
          ) : (
            <DocumentActions
              doc={doc}
              organizationId={organizationId}
              organizationSlug={organizationSlug}
              documentId={documentId}
              bundle={bundle}
              downloading={downloading}
              setDownloading={setDownloading}
              del={del}
              patch={patch}
              resend={resend}
            />
          )}
        </ActionRow>
      </div>

      {isPending ? (
        <DocumentDetailSkeleton />
      ) : (
        <DocumentDetailContent doc={doc} organizationSlug={organizationSlug} />
      )}
    </div>
  );
}

function DocumentActions({
  doc,
  organizationId,
  organizationSlug,
  documentId,
  bundle,
  downloading,
  setDownloading,
  del,
  patch,
  resend,
}: {
  doc: NonNullable<ReturnType<typeof useDocument>["data"]>;
  organizationId: string;
  organizationSlug: string;
  documentId: string;
  bundle: ReturnType<typeof useProofBundle>;
  downloading: boolean;
  setDownloading: (v: boolean) => void;
  del: ReturnType<typeof useDeleteDocument>;
  patch: ReturnType<typeof usePatchDocument>;
  resend: ReturnType<typeof useResendDocument>;
}) {
  const router = useRouter();
  const { role } = useOrg();
  const canManage = can(role, "document", "create");
  const isDraft = doc.status === "draft";
  const isIssued = doc.status === "issued";
  const canPreview = ["ready", "batched", "issued", "revoked"].includes(
    doc.status
  );
  const canRevoke =
    (isIssued || doc.status === "batched") && can(role, "document", "revoke");

  async function handleDownload() {
    if (!canPreview) {
      toast.error("Move this document to Ready to download a preview.");
      return;
    }
    setDownloading(true);
    try {
      await downloadDocumentPdf(organizationId, doc.id, isIssued);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not prepare PDF."
      );
    } finally {
      setDownloading(false);
    }
  }

  function handleDownloadBundle() {
    if (!bundle.data) {
      return;
    }
    const blob = new Blob([JSON.stringify(bundle.data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `proof-bundle-${doc.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFinalize() {
    return patch.mutateAsync(
      { finalize: true },
      {
        onSuccess: () => toast.success("Document finalized and ready."),
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : "Finalize failed."),
      }
    );
  }

  function handleDelete() {
    return del.mutateAsync(documentId, {
      onSuccess: () => {
        toast.success("Document deleted.");
        router.push(`/${organizationSlug}/documents`);
      },
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Delete failed."),
    });
  }

  function handleResend() {
    resend.mutate(documentId, {
      onSuccess: () => toast.success("Email queued for resending."),
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : "Resend failed."),
    });
  }

  return (
    <>
      {isDraft && canManage && (
        <>
          <EditDocumentDialog organizationId={organizationId} document={doc} />
          <ConfirmDialog
            trigger={
              <Button type="button" variant="outline">
                <CheckCircle className="mr-2 size-4" />
                Finalize
              </Button>
            }
            title="Finalize document?"
            consequence="Its contents can no longer be edited. It becomes ready to be sealed into a batch."
            confirmLabel="Finalize"
            pending={patch.isPending}
            onConfirm={async () => {
              await handleFinalize();
            }}
          />
          <ConfirmDialog
            trigger={
              <Button type="button" variant="destructive">
                <Trash2 className="mr-2 size-4" />
                Delete
              </Button>
            }
            title="Delete draft?"
            consequence="This permanently removes the document."
            confirmLabel="Delete"
            destructive
            pending={del.isPending}
            onConfirm={async () => {
              await handleDelete();
            }}
          />
        </>
      )}

      {canRevoke && (
        <DocumentRevokeDialog
          organizationId={organizationId}
          documentId={documentId}
        />
      )}

      {isIssued && canManage && (
        <Button
          variant="outline"
          onClick={handleResend}
          disabled={resend.isPending}
        >
          <Mail className="mr-2 size-4" />
          {resend.isPending ? "Resending…" : "Resend"}
        </Button>
      )}

      {isIssued && (
        <ConfirmDialog
          trigger={
            <Button
              type="button"
              variant="outline"
              disabled={bundle.isPending || !bundle.data}
            >
              <ShieldAlert className="mr-2 size-4" />
              Proof bundle
            </Button>
          }
          title="Download proof bundle?"
          consequence="The file contains personal data and the holder key. Share it only with the document holder."
          confirmLabel="Download"
          onConfirm={handleDownloadBundle}
        />
      )}

      {canPreview && (
        <Button type="button" onClick={handleDownload} disabled={downloading}>
          <Download className="mr-2 size-4" />
          {getDownloadLabel(downloading, isIssued)}
        </Button>
      )}
    </>
  );
}

function DocumentDetailContent({
  doc,
  organizationSlug,
}: {
  doc: NonNullable<ReturnType<typeof useDocument>["data"]>;
  organizationSlug: string;
}) {
  const fields = Object.entries(doc.fields ?? {});
  const template = useTemplateDetail(doc.organizationId, doc.templateId);
  const isNarrow = useMediaQuery("(max-width: 767px)");
  const fieldItems = fields.map(([key, value]) => (
    <DetailItem
      key={key}
      icon={FileText}
      label={key.replaceAll("_", " ")}
      value={value === null || value === undefined ? "—" : String(value)}
      wrap
    />
  ));

  const metaDetails = [
    {
      icon: Hash,
      id: "document-id",
      label: (
        <span className="flex items-center gap-2">
          Document ID
          <StatusBadge
            label={doc.status}
            tone={DOCUMENT_STATUS_TONE[doc.status]}
          />
        </span>
      ),
      value: <Identifier value={doc.id} label="document ID" />,
    },
    {
      icon: FileText,
      id: "template",
      label: "Template",
      wrap: true,
      value: (
        <Link
          href={`/${organizationSlug}/templates/${doc.templateId}`}
          className="text-primary hover:underline"
        >
          {template.data?.name ?? "View template"}
        </Link>
      ),
    },
    {
      icon: Calendar,
      id: "expires",
      label: "Expires",
      value: doc.expiresAt ? formatDateTime(doc.expiresAt) : "Never",
    },
    {
      icon: Calendar,
      id: "created",
      label: "Created",
      value: formatDateTime(doc.createdAt),
    },
    ...(doc.recipient
      ? [
          {
            icon: User,
            id: "recipient",
            label: "Recipient",
            wrap: true,
            value: `${doc.recipient.name}${doc.recipient.email ? ` · ${doc.recipient.email}` : ""}`,
          },
        ]
      : []),
    ...(doc.batchId
      ? [
          {
            icon: FileText,
            id: "batch",
            label: "Batch",
            value: (
              <Link
                href={`/${organizationSlug}/batches/${doc.batchId}`}
                className="flex items-center gap-1 text-primary hover:underline"
              >
                View Batch <ExternalLink className="size-3" />
              </Link>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] md:items-center">
      <div className="flex min-w-0 flex-col gap-4">
        <TemplateCardWrapper
          layout={doc.templatePreview}
          selected={false}
          className="w-full"
        >
          {!isNarrow && fields.length > 0 && (
            <dl className="flex max-h-full w-full flex-col gap-2 overflow-y-auto p-4 text-left">
              {fieldItems}
            </dl>
          )}
        </TemplateCardWrapper>
        {isNarrow && fields.length > 0 && (
          <dl className="flex flex-col gap-2">{fieldItems}</dl>
        )}
      </div>

      <MaskedDivider />

      <div className="flex flex-col gap-6">
        <dl className="flex flex-col gap-2">
          {metaDetails.map((detail) => (
            <DetailItem key={detail.id} {...detail} />
          ))}
        </dl>
      </div>
    </div>
  );
}
