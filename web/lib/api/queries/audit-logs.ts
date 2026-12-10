"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import type { ResponseOf } from "@/lib/api/response-of";

type AuditLogsPath = "/organizations/{organizationId}/audit-logs/";
export type AuditLogRow = ResponseOf<AuditLogsPath, "get">["data"][number];

export interface AuditLogsQuery {
  limit?: number;
  offset?: number;
  action?: string;
  targetType?: string;
  actorId?: string;
  targetId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export const auditLogKeys = {
  all: (orgId: string) => ["settings", "audit-logs", orgId] as const,
  list: (orgId: string, query: AuditLogsQuery) =>
    [...auditLogKeys.all(orgId), "list", query] as const,
};

export function useAuditLogs(orgId: string, query: AuditLogsQuery = {}) {
  return useQuery({
    queryKey: auditLogKeys.list(orgId, query),
    queryFn: () => {
      const params = new URLSearchParams();
      params.set("limit", String(query.limit ?? 20));
      params.set("offset", String(query.offset ?? 0));
      if (query.action) {
        params.set("action", query.action);
      }
      if (query.targetType) {
        params.set("targetType", query.targetType);
      }
      if (query.actorId) {
        params.set("actorId", query.actorId);
      }
      if (query.targetId) {
        params.set("targetId", query.targetId);
      }
      if (query.dateFrom) {
        params.set("dateFrom", query.dateFrom);
      }
      if (query.dateTo) {
        params.set("dateTo", query.dateTo);
      }

      return apiFetch<ResponseOf<AuditLogsPath, "get">>(
        `/organizations/${orgId}/audit-logs/?${params.toString()}`
      );
    },
  });
}
