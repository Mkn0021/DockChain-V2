import { render } from "@react-email/components";
import { eq } from "drizzle-orm";

import type { RevocationReasonCode } from "../../chain/revocations";

import { env } from "../../config";
import { db } from "../../db";
import { organizations } from "../../db/schema/auth.schema";
import { emailService } from "../../email";
import { DocumentRevokedEmail } from "../../email/templates/document-revoked";
import { buildVerifyUrl } from "./document.qr";
import { DocumentService } from "./document.service";

export const sendRevocationEmail = async (
  organizationId: string,
  documentId: string,
  reason: RevocationReasonCode
) => {
  const bundle = await DocumentService.getBundle(organizationId, documentId);

  if (!bundle.recipient) {
    return;
  }

  const [organization] = await db
    .select({ name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);

  const html = await render(
    DocumentRevokedEmail({
      documentId,
      issuerName: organization?.name ?? "DockChain",
      reason: reason.replaceAll("_", " "),
      recipientName: bundle.recipient.name,
      verifyUrl: buildVerifyUrl(bundle),
    })
  );

  const { error } = await emailService.send({
    from: env.RESEND_FROM_EMAIL,
    html,
    subject: "A document issued to you was revoked",
    to: bundle.recipient.email,
  });

  if (error) {
    throw new Error(error.message);
  }
};
