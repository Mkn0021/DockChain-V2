"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import type { RequestBodyOf, ResponseOf } from "@/lib/api/response-of";

type VerifyLeafPath = "/verify/{leaf}";
type VerifyBundlePath = "/verify/bundle";

export type VerifyResult = ResponseOf<VerifyLeafPath, "get">;
export type VerifyBundleResult = ResponseOf<VerifyBundlePath, "post">;
export type VerifyBundleBody = RequestBodyOf<VerifyBundlePath, "post">;

export const verifyKeys = {
  leaf: (leaf: string, live: boolean) =>
    ["verify", "leaf", leaf.toLowerCase(), live] as const,
  bundle: () => ["verify", "bundle"] as const,
};

export function useVerifyLeaf(leaf: string | null, live = true) {
  return useQuery({
    queryKey: verifyKeys.leaf(leaf ?? "", live),
    queryFn: () => {
      if (!leaf) {
        throw new Error("Missing leaf");
      }
      return apiFetch<VerifyResult>(
        `/verify/${encodeURIComponent(leaf.toLowerCase())}?live=${live}`
      );
    },
    enabled: Boolean(leaf),
    retry: false,
  });
}

export function useVerifyBundle() {
  return useMutation({
    mutationKey: verifyKeys.bundle(),
    mutationFn: (bundle: VerifyBundleBody["bundle"]) =>
      apiFetch<VerifyBundleResult>("/verify/bundle", {
        method: "POST",
        body: { bundle },
      }),
  });
}
