"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { DataTablePage } from "@/components/dashboard/data-table";
import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { CopyField } from "@/components/settings/copy-field";
import { WebhookDialog } from "@/components/settings/webhook-dialog";
import { WebhooksTable } from "@/components/settings/webhooks-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { can } from "@/lib/auth/permissions";

export default function SettingsWebhooksPage() {
  const { organization, role } = useOrg();
  const canManage = can(role, "webhook", "manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);

  if (!can(role, "webhook", "read")) {
    return <AccessDenied />;
  }

  return (
    <DataTablePage
      canRead={true}
      headerAction={
        canManage ? (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 size-4" />
            Add endpoint
          </Button>
        ) : null
      }
    >
      <WebhooksTable
        organizationId={organization.id}
        organizationSlug={organization.slug}
        canManage={canManage}
      />

      <WebhookDialog
        organizationId={organization.id}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSecretCreated={(s) => {
          setNewSecret(s);
        }}
      />

      <Dialog
        open={!!newSecret}
        onOpenChange={(open) => {
          if (!open) {
            setNewSecret(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save this secret</DialogTitle>
            <DialogDescription>
              Make sure to copy your secret now. You won&apos;t be able to view
              it again.
            </DialogDescription>
          </DialogHeader>
          <CopyField value={newSecret || ""} truncateMiddle />
          <DialogFooter>
            <Button onClick={() => setNewSecret(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DataTablePage>
  );
}
