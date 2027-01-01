import { redirect } from "next/navigation";

import { AcceptInvitationCard } from "@/components/auth/accept-invitation-card";
import { AuthShell } from "@/components/auth/auth-shell";
import { getSession } from "@/lib/auth/server";

export default async function AcceptInvitationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getSession();
  if (!session) {
    redirect(`/login?redirect=/accept-invitation/${id}`);
  }

  return (
    <AuthShell>
      <AcceptInvitationCard invitationId={id} />
    </AuthShell>
  );
}
