"use client";

import { cn } from "cn";
import { CheckCircle2, Circle, ArrowRight } from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useBatches } from "@/lib/api/queries/batches";
import { useDocuments } from "@/lib/api/queries/documents";
import { useTemplates } from "@/lib/api/queries/templates";
import { useWallets } from "@/lib/api/queries/wallets";

export function SetupChecklist({
  organizationId,
  organizationSlug,
}: {
  organizationId: string;
  organizationSlug: string;
}) {
  const wallets = useWallets(organizationId);
  const templates = useTemplates(organizationId, 1, 0);
  const documents = useDocuments(organizationId, { limit: 1 });
  const batches = useBatches(organizationId, { limit: 1 });

  const steps = [
    {
      title: "Connect a wallet",
      done: (wallets.data?.length ?? 0) > 0,
      href: `/${organizationSlug}/wallets`,
    },
    {
      title: "Create a template",
      done: (templates.data?.meta.total ?? 0) > 0,
      href: `/${organizationSlug}/templates/new`,
    },
    {
      title: "Issue a document",
      done: (documents.data?.meta.total ?? 0) > 0,
      href: `/${organizationSlug}/documents/new`,
    },
    {
      title: "Seal and sign a batch",
      done: (batches.data?.meta.total ?? 0) > 0,
      href: `/${organizationSlug}/batches`,
    },
  ];

  const unknown = [wallets, templates, documents, batches].some(
    (query) => !query.data
  );
  const allDone = steps.every((s) => s.done);
  if (unknown || allDone) {
    return null;
  }

  return (
    <Card className="border border-border/40 bg-card shadow-sm ring-0">
      <CardHeader>
        <CardTitle>Setup Checklist</CardTitle>
        <CardDescription>
          Complete these steps to start issuing verified documents.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {steps.map((step) => (
            <Link
              key={step.title}
              href={step.href}
              className={cn(
                "flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/50",
                step.done && "opacity-60"
              )}
            >
              <div className="flex items-center gap-3">
                {step.done ? (
                  <CheckCircle2 className="size-5 text-success" />
                ) : (
                  <Circle className="size-5 text-muted-foreground" />
                )}
                <span
                  className={cn(
                    "text-sm font-medium",
                    step.done && "line-through"
                  )}
                >
                  {step.title}
                </span>
              </div>
              {!step.done && (
                <ArrowRight className="size-4 text-muted-foreground" />
              )}
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
