"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import type { ResponseOf } from "@/lib/api/response-of";

type HealthPath = "/health/";
export type SystemHealth = ResponseOf<HealthPath, "get">;

export const systemKeys = {
  all: ["system", "health"] as const,
};

export function useSystemHealth() {
  return useQuery({
    queryKey: systemKeys.all,
    queryFn: () => apiFetch<SystemHealth>("/health/"),
    refetchInterval: 30_000,
  });
}
