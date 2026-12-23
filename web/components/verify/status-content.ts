import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  SearchX,
  Ban,
  CalendarX,
  KeyRound,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import type { BadgeTone } from "@/components/ui/status-badge";

export type VerifyStatus =
  | "valid"
  | "unverified-issuer"
  | "pending"
  | "not-found"
  | "revoked"
  | "expired"
  | "issuer-compromised"
  | "invalid";

export const VERIFICATION_STATUS_CONTENT: Record<
  VerifyStatus,
  {
    icon: LucideIcon;
    title: string;
    explanation: string;
    tone: BadgeTone;
  }
> = {
  valid: {
    icon: ShieldCheck,
    title: "Verified",
    explanation: "This document is recorded and matches the issuer's record.",
    tone: "success",
  },
  "unverified-issuer": {
    icon: ShieldAlert,
    title: "Issuer not verified",
    explanation:
      "The record exists, but the issuer's domain has not been verified.",
    tone: "warning",
  },
  pending: {
    icon: Clock,
    title: "Not anchored yet",
    explanation:
      "This document has not been anchored on-chain yet. Check again shortly.",
    tone: "default",
  },
  "not-found": {
    icon: SearchX,
    title: "No record found",
    explanation: "No matching record was found for this document.",
    tone: "default",
  },
  revoked: {
    icon: Ban,
    title: "Revoked",
    explanation: "This document was revoked by the issuer.",
    tone: "danger",
  },
  expired: {
    icon: CalendarX,
    title: "Expired",
    explanation: "This document is past its expiry date.",
    tone: "warning",
  },
  "issuer-compromised": {
    icon: KeyRound,
    title: "Issuer compromised",
    explanation:
      "The issuer's key was compromised. Treat this record with caution.",
    tone: "danger",
  },
  invalid: {
    icon: TriangleAlert,
    title: "Invalid record",
    explanation: "The record is inconsistent and cannot be trusted.",
    tone: "danger",
  },
};
