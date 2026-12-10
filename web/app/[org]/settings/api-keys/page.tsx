"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { DataTablePage } from "@/components/dashboard/data-table";
import { useOrg } from "@/components/dashboard/org-provider";
import { AccessDenied } from "@/components/settings/access-denied";
import { ApiKeysTable } from "@/components/settings/api-keys-table";
import { CopyField } from "@/components/settings/copy-field";
import { CreateApiKeyDialog } from "@/components/settings/create-api-key-dialog";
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

export default function SettingsApiKeysPage() {
  const { organization, role } = useOrg();
  const canManage = can(role, "apiKey", "manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);

  if (!can(role, "apiKey", "read")) {
    return <AccessDenied />;
  }

  return (
    <DataTablePage
      canRead={true}
      headerAction={
        canManage ? (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 size-4" />
            Create API Key
          </Button>
        ) : null
      }
    >
      <ApiKeysTable organizationId={organization.id} canManage={canManage} />

      <CreateApiKeyDialog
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
            <DialogTitle>Save this API Key</DialogTitle>
            <DialogDescription>
              Make sure to copy your API key now. You won&apos;t be able to view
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
