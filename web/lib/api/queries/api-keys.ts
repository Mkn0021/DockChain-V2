"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import type { RequestBodyOf, ResponseOf } from "@/lib/api/response-of";

type ApiKeysPath = "/organizations/{organizationId}/api-keys/";
export type ApiKeyRow = ResponseOf<ApiKeysPath, "get">[number];
type CreateApiKeyBody = RequestBodyOf<ApiKeysPath, "post">;
type CreateApiKeyResult = ResponseOf<ApiKeysPath, "post">;

export const apiKeysKeys = {
  all: (orgId: string) => ["settings", "api-keys", orgId] as const,
};

export function useApiKeys(orgId: string) {
  return useQuery({
    queryKey: apiKeysKeys.all(orgId),
    queryFn: () => apiFetch<ApiKeyRow[]>(`/organizations/${orgId}/api-keys/`),
  });
}

export function useCreateApiKey(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateApiKeyBody) =>
      apiFetch<CreateApiKeyResult>(`/organizations/${orgId}/api-keys/`, {
        method: "POST",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.all(orgId) });
    },
  });
}

export function useDeleteApiKey(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keyId: string) =>
      apiFetch<{ success: boolean }>(
        `/organizations/${orgId}/api-keys/${keyId}`,
        { method: "DELETE" }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: apiKeysKeys.all(orgId) });
    },
  });
}
