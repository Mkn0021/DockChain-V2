"use client";

import { cn } from "cn";

import { useOrg } from "@/components/dashboard/org-provider";
import { CopyField } from "@/components/settings/copy-field";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useWallets } from "@/lib/api/queries/wallets";

import type { ReactNode } from "react";

const STATUS_GUIDE: {
  status: string;
  tone: BadgeTone;
  description: string;
}[] = [
  {
    status: "draft",
    tone: "default",
    description:
      "Document created but not finalized. It cannot be batched yet.",
  },
  {
    status: "ready",
    tone: "info",
    description: "Finalized and waiting for the next batch seal.",
  },
  {
    status: "batched",
    tone: "warning",
    description:
      "Sealed into a batch. Awaiting issuer signature and on-chain submission.",
  },
  {
    status: "issued",
    tone: "success",
    description: "Anchored on-chain. The document is now verifiable.",
  },
  {
    status: "revoked",
    tone: "danger",
    description: "Permanently invalidated by the issuer.",
  },
];

const BATCH_STATUS_GUIDE: typeof STATUS_GUIDE = [
  {
    status: "open",
    tone: "default",
    description: "Created but not sealed yet.",
  },
  {
    status: "awaiting signature",
    tone: "warning",
    description: "Sealed. Sign it with the issuer wallet, or cancel it.",
  },
  {
    status: "signed",
    tone: "info",
    description: "Signed and queued for submission.",
  },
  {
    status: "submitted",
    tone: "info",
    description: "Sent on-chain and waiting for confirmation.",
  },
  {
    status: "confirmed",
    tone: "success",
    description: "Anchored. Its documents are issued.",
  },
  {
    status: "failed",
    tone: "danger",
    description: "Submission failed. Open the batch to retry.",
  },
  {
    status: "cancelled",
    tone: "default",
    description: "Cancelled. Its documents went back to ready.",
  },
];

const LIFECYCLE = [
  { step: "1", title: "Template", desc: "Create a layout and define fields." },
  {
    step: "2",
    title: "Issue",
    desc: "Fill out the template to generate a document.",
  },
  {
    step: "3",
    title: "Batch",
    desc: "Seal ready documents into a Merkle tree.",
  },
  { step: "4", title: "Sign", desc: "Sign the batch with your issuer wallet." },
  { step: "5", title: "Anchor", desc: "The batch is confirmed on-chain." },
];

const WALLET_SETUP = [
  {
    title: "Connecting a Wallet",
    desc: "Your issuer wallet is the cryptographic identity of your organization. Every batch must be signed by this wallet, and every document will carry its address as the issuer.",
  },
  {
    title: "Issuing Documents",
    desc: 'Use the "Issue Document" flow to create a single document, bulk-issue via rows, or upload a CSV. Documents start as "ready" unless saved as a draft.',
  },
];

const FAQS = [
  {
    q: "What happens when I revoke a document?",
    a: "Revocation is permanent and recorded on-chain. Any verifier checking the document will see its revoked status.",
  },
  {
    q: "Why do I need to sign a batch?",
    a: "Signing proves that your issuer wallet authorized the Merkle root of the documents in that batch.",
  },
  {
    q: "Can I edit a document after issuing it?",
    a: "No. Once a document is batched and anchored on-chain, it becomes immutable. You must revoke it and issue a new one.",
  },
  {
    q: "How does domain verification work?",
    a: "We check for a specific DNS TXT record on your domain that contains your wallet address. This proves you control both.",
  },
];

function HelpSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl tracking-tight">{title}</h2>
      <div
        className={cn(
          "*:rounded-xl *:border *:border-border/40 *:bg-card *:p-5 *:shadow-sm",
          className
        )}
      >
        {children}
      </div>
    </section>
  );
}

export default function HelpPage() {
  const { organization } = useOrg();
  const wallets = useWallets(organization.id);
  // Show the organization's real record when it has a wallet with a domain.
  const wallet = wallets.data?.find((w) => w.domain);
  const host = `_dockchain.${wallet?.domain ?? "yourdomain.com"}`;
  const value = `v=1;wallet=${wallet?.address ?? "0xYourWalletAddress"}`;

  return (
    <div className="mx-auto max-w-5xl space-y-10 py-6">
      <HelpSection
        title="Document Lifecycle"
        className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="absolute top-[60%] right-[10%] left-[10%] hidden h-px bg-border sm:block" />
        {LIFECYCLE.map((item) => (
          <div
            key={item.step}
            className="relative flex flex-1 flex-col items-center text-center"
          >
            <div className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-background shadow-bevel">
              {item.step}
            </div>
            <p className="mt-3 text-sm">{item.title}</p>
            <p className="mt-1 max-w-36 text-xs leading-relaxed text-muted-foreground">
              {item.desc}
            </p>
          </div>
        ))}
      </HelpSection>

      <HelpSection
        title="Document Statuses"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {STATUS_GUIDE.map((item) => (
          <div key={item.status} className="space-y-4">
            <div className="flex">
              <StatusBadge label={item.status} tone={item.tone} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </HelpSection>

      <HelpSection
        title="Batch Statuses"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {BATCH_STATUS_GUIDE.map((item) => (
          <div key={item.status} className="space-y-4">
            <div className="flex">
              <StatusBadge label={item.status} tone={item.tone} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </HelpSection>

      <HelpSection
        title="Wallet & Issuing Setup"
        className="grid gap-4 md:grid-cols-2"
      >
        {WALLET_SETUP.map((item) => (
          <div key={item.title} className="space-y-2">
            <h3 className="text-base">{item.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {item.desc}
            </p>
          </div>
        ))}
      </HelpSection>

      <HelpSection title="Domain Verification">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            To prove ownership of your issuer domain, add a TXT record to your
            DNS provider:
          </p>
          <div className="space-y-2 rounded-xl border border-border/40 bg-muted/40 p-4 font-mono text-sm">
            <div>
              <span className="text-muted-foreground">Type:</span> TXT
            </div>
            <div className="break-all">
              <span className="text-muted-foreground">Host:</span> {host}
            </div>
            <div className="break-all">
              <span className="text-muted-foreground">Value:</span> {value}
            </div>
            {wallet ? <CopyField value={value} /> : null}
          </div>
        </div>
      </HelpSection>

      <HelpSection title="Verification">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Anyone can verify a document without a DockChain account by scanning
          the QR code on the PDF or visiting the public verification link.
          Verification checks the Merkle proof against the on-chain root.
        </p>
      </HelpSection>

      <HelpSection
        title="Frequently Asked Questions"
        className="grid gap-4 md:grid-cols-2"
      >
        {FAQS.map((faq) => (
          <div key={faq.q} className="space-y-2">
            <h3 className="text-base leading-snug">{faq.q}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {faq.a}
            </p>
          </div>
        ))}
      </HelpSection>
    </div>
  );
}
