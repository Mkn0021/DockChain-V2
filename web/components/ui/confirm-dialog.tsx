"use client";

import { useState, type ReactElement } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SubmitButton } from "@/components/ui/submit-button";

interface ConfirmDialogProps {
  trigger?: ReactElement<Record<string, unknown>>;
  title: string;
  consequence: string;
  confirmLabel: string;
  destructive?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  pending?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  trigger,
  title,
  consequence,
  confirmLabel,
  destructive = false,
  open,
  onOpenChange,
  pending = false,
  onConfirm,
}: ConfirmDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const busy = pending || confirming;

  function setOpen(next: boolean) {
    setInternalOpen(next);
    onOpenChange?.(next);
  }

  async function handleConfirm() {
    setConfirming(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // already handled by the caller
    } finally {
      setConfirming(false);
    }
  }

  return (
    <AlertDialog
      open={open ?? internalOpen}
      onOpenChange={(next) => {
        if (next || !busy) {
          setOpen(next);
        }
      }}
    >
      {trigger ? <AlertDialogTrigger render={trigger} /> : null}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{consequence}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <SubmitButton
            type="button"
            variant={destructive ? "destructive" : "default"}
            pending={busy}
            className="w-auto"
            onClick={handleConfirm}
          >
            {confirmLabel}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
