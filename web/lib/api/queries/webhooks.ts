"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import type { RequestBodyOf, ResponseOf } from "@/lib/api/response-of";

type WebhooksPath = "/organizations/{organizationId}/webhooks/";
export type WebhookRow = ResponseOf<WebhooksPath, "get">[number];
type CreateWebhookBody = RequestBodyOf<WebhooksPath, "post">;
type CreateWebhookResult = ResponseOf<WebhooksPath, "post">;

type WebhookPath = "/organizations/{organizationId}/webhooks/{endpointId}";
export type WebhookDetail = ResponseOf<WebhookPath, "get">;
type UpdateWebhookBody = RequestBodyOf<WebhookPath, "patch">;

type RotateSecretPath =
  "/organizations/{organizationId}/webhooks/{endpointId}/rotate-secret";
export type RotateSecretResult = ResponseOf<RotateSecretPath, "post">;

type DeliveriesPath =
  "/organizations/{organizationId}/webhooks/{endpointId}/deliveries";
export type DeliveryRow = ResponseOf<DeliveriesPath, "get">["data"][number];

export const webhookKeys = {
  all: (orgId: string) => ["settings", "webhooks", orgId] as const,
  detail: (orgId: string, id: string) =>
    [...webhookKeys.all(orgId), "detail", id] as const,
  deliveries: (orgId: string, id: string) =>
    [...webhookKeys.all(orgId), "deliveries", id] as const,
};

export function useWebhooks(orgId: string) {
  return useQuery({
    queryKey: webhookKeys.all(orgId),
    queryFn: () => apiFetch<WebhookRow[]>(`/organizations/${orgId}/webhooks/`),
  });
}

export function useWebhook(orgId: string, id: string) {
  return useQuery({
    queryKey: webhookKeys.detail(orgId, id),
    queryFn: () =>
      apiFetch<WebhookDetail>(`/organizations/${orgId}/webhooks/${id}`),
    enabled: Boolean(orgId && id),
  });
}

export function useWebhookDeliveries(orgId: string, id: string) {
  return useQuery({
    queryKey: webhookKeys.deliveries(orgId, id),
    queryFn: () =>
      apiFetch<{ data: DeliveryRow[] }>(
        `/organizations/${orgId}/webhooks/${id}/deliveries`
      ),
    enabled: Boolean(orgId && id),
  });
}

export function useCreateWebhook(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateWebhookBody) =>
      apiFetch<CreateWebhookResult>(`/organizations/${orgId}/webhooks/`, {
        method: "POST",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.all(orgId) });
    },
  });
}

export function useUpdateWebhook(orgId: string, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateWebhookBody) =>
      apiFetch<WebhookDetail>(`/organizations/${orgId}/webhooks/${id}`, {
        method: "PATCH",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.all(orgId) });
      queryClient.invalidateQueries({
        queryKey: webhookKeys.detail(orgId, id),
      });
    },
  });
}

export function useDeleteWebhook(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/organizations/${orgId}/webhooks/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.all(orgId) });
    },
  });
}

export function useRotateWebhookSecret(orgId: string) {
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<RotateSecretResult>(
        `/organizations/${orgId}/webhooks/${id}/rotate-secret`,
        { method: "POST" }
      ),
  });
}

export function useTestWebhook(orgId: string) {
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/organizations/${orgId}/webhooks/${id}/test`, {
        method: "POST",
      }),
  });
}

export function useRetryDelivery(orgId: string, webhookId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (deliveryId: string) =>
      apiFetch(
        `/organizations/${orgId}/webhooks/deliveries/${deliveryId}/retry`,
        { method: "POST" }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: webhookKeys.deliveries(orgId, webhookId),
      });
    },
  });
}
