"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import { documentsKeys } from "./documents";

import type { RequestBodyOf, ResponseOf } from "@/lib/api/response-of";

// ---- List ---------------------------------------------------------------

type BatchesListPath = "/organizations/{organizationId}/batches/";
export type BatchListRow = ResponseOf<BatchesListPath, "get">["data"][number];

type BatchListMeta = ResponseOf<BatchesListPath, "get">["meta"];

export interface BatchesListQuery {
  issuerWalletId?: string;
  limit?: number;
  offset?: number;
  status?: BatchListRow["status"];
}

export interface BatchesListResult {
  data: BatchListRow[];
  meta: BatchListMeta;
}

// ---- Detail -------------------------------------------------------------

type BatchDetailPath = "/organizations/{organizationId}/batches/{batchId}";
export type BatchDetail = ResponseOf<BatchDetailPath, "get">;

// ---- Seal ---------------------------------------------------------------

type BatchSealPath = "/organizations/{organizationId}/batches/seal";
type SealBatchBody = RequestBodyOf<BatchSealPath, "post">;
type SealBatchResult = ResponseOf<BatchSealPath, "post">;

// ---- Typed data ---------------------------------------------------------

type BatchTypedDataPath =
  "/organizations/{organizationId}/batches/{batchId}/typed-data";
export type BatchTypedData = ResponseOf<BatchTypedDataPath, "get">;

// ---- Signature ----------------------------------------------------------

type BatchSignaturePath =
  "/organizations/{organizationId}/batches/{batchId}/signature";
type BatchSignatureBody = RequestBodyOf<BatchSignaturePath, "post">;
type BatchSignatureResult = ResponseOf<BatchSignaturePath, "post">;

// ---- Cancel / retry -----------------------------------------------------

type BatchCancelPath =
  "/organizations/{organizationId}/batches/{batchId}/cancel";
type BatchCancelResult = ResponseOf<BatchCancelPath, "post">;

type BatchRetryPath = "/organizations/{organizationId}/batches/{batchId}/retry";
type BatchRetryResult = ResponseOf<BatchRetryPath, "post">;

// ---- Keys ---------------------------------------------------------------

export const batchesKeys = {
  all: (orgId: string) => ["settings", "batches", orgId] as const,
  detail: (orgId: string, batchId: string) =>
    [...batchesKeys.all(orgId), "detail", batchId] as const,
  list: (orgId: string, query: BatchesListQuery) =>
    [...batchesKeys.all(orgId), "list", query] as const,
  typedData: (orgId: string, batchId: string) =>
    [...batchesKeys.all(orgId), "typed-data", batchId] as const,
};

// ---- Fetchers -----------------------------------------------------------

function fetchBatches(
  orgId: string,
  query: BatchesListQuery
): Promise<BatchesListResult> {
  const params = new URLSearchParams();
  params.set("limit", String(query.limit ?? 20));
  params.set("offset", String(query.offset ?? 0));
  if (query.status) {
    params.set("status", query.status);
  }
  if (query.issuerWalletId) {
    params.set("issuerWalletId", query.issuerWalletId);
  }
  return apiFetch<BatchesListResult>(
    `/organizations/${orgId}/batches/?${params.toString()}`
  );
}

function fetchBatch(orgId: string, batchId: string): Promise<BatchDetail> {
  return apiFetch<BatchDetail>(`/organizations/${orgId}/batches/${batchId}`);
}

function sealBatch(
  orgId: string,
  body: SealBatchBody
): Promise<SealBatchResult> {
  return apiFetch<SealBatchResult>(`/organizations/${orgId}/batches/seal`, {
    method: "POST",
    body,
  });
}

function fetchBatchTypedData(
  orgId: string,
  batchId: string
): Promise<BatchTypedData> {
  return apiFetch<BatchTypedData>(
    `/organizations/${orgId}/batches/${batchId}/typed-data`
  );
}

function submitBatchSignature(
  orgId: string,
  batchId: string,
  body: BatchSignatureBody
): Promise<BatchSignatureResult> {
  return apiFetch<BatchSignatureResult>(
    `/organizations/${orgId}/batches/${batchId}/signature`,
    { method: "POST", body }
  );
}

function cancelBatch(
  orgId: string,
  batchId: string
): Promise<BatchCancelResult> {
  return apiFetch<BatchCancelResult>(
    `/organizations/${orgId}/batches/${batchId}/cancel`,
    { method: "POST" }
  );
}

function retryBatch(orgId: string, batchId: string): Promise<BatchRetryResult> {
  return apiFetch<BatchRetryResult>(
    `/organizations/${orgId}/batches/${batchId}/retry`,
    { method: "POST" }
  );
}

// ---- Hooks --------------------------------------------------------------

export function useBatches(orgId: string, query: BatchesListQuery = {}) {
  return useQuery({
    queryKey: batchesKeys.list(orgId, query),
    queryFn: () => fetchBatches(orgId, query),
  });
}

export function useBatch(
  orgId: string | undefined,
  batchId: string | null,
  options: {
    refetchInterval?:
      | number
      | false
      | ((query: { state: { data?: BatchDetail } }) => number | false);
  } = {}
) {
  return useQuery({
    queryKey: batchesKeys.detail(orgId ?? "", batchId ?? ""),
    queryFn: () => fetchBatch(orgId as string, batchId as string),
    enabled: Boolean(orgId && batchId),
    refetchInterval: options.refetchInterval ?? false,
  });
}

export function useSealBatch(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SealBatchBody) => sealBatch(orgId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: batchesKeys.all(orgId) });
      queryClient.invalidateQueries({ queryKey: documentsKeys.all(orgId) });
    },
  });
}

export function useBatchTypedData(
  orgId: string,
  batchId: string,
  enabled = true
) {
  return useQuery({
    queryKey: batchesKeys.typedData(orgId, batchId),
    queryFn: () => fetchBatchTypedData(orgId, batchId),
    enabled: Boolean(orgId && batchId) && enabled,
    staleTime: 30_000,
  });
}

export function useSubmitBatchSignature(orgId: string, batchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: BatchSignatureBody) =>
      submitBatchSignature(orgId, batchId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: batchesKeys.detail(orgId, batchId),
      });
      queryClient.invalidateQueries({ queryKey: batchesKeys.all(orgId) });
      queryClient.invalidateQueries({ queryKey: documentsKeys.all(orgId) });
    },
  });
}

export function useCancelBatch(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (batchId: string) => cancelBatch(orgId, batchId),
    onSuccess: (_data, batchId) => {
      queryClient.invalidateQueries({
        queryKey: batchesKeys.detail(orgId, batchId),
      });
      queryClient.invalidateQueries({ queryKey: batchesKeys.all(orgId) });
      queryClient.invalidateQueries({ queryKey: documentsKeys.all(orgId) });
    },
  });
}

export function useRetryBatch(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (batchId: string) => retryBatch(orgId, batchId),
    onSuccess: (_data, batchId) => {
      queryClient.invalidateQueries({
        queryKey: batchesKeys.detail(orgId, batchId),
      });
      queryClient.invalidateQueries({ queryKey: batchesKeys.all(orgId) });
    },
  });
}
