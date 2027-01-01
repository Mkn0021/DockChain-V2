import type { BadgeTone } from "@/components/ui/status-badge";
import type { BatchListRow } from "@/lib/api/queries/batches";
import type { DocumentListRow } from "@/lib/api/queries/documents";

export const DOCUMENT_STATUS_TONE: Record<
  DocumentListRow["status"],
  BadgeTone
> = {
  draft: "default",
  ready: "info",
  batched: "warning",
  issued: "success",
  revoked: "danger",
};

export const BATCH_STATUS_TONE: Record<BatchListRow["status"], BadgeTone> = {
  open: "default",
  awaiting_signature: "warning",
  signed: "info",
  submitted: "info",
  confirmed: "success",
  failed: "danger",
  cancelled: "default",
};
