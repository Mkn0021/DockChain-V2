import type { VerifyBundleResult } from "@/lib/api/queries/verify";

const KEY = "dockchain:verify-bundle-result";

export const setBundleResult = (result: VerifyBundleResult | null) => {
  if (typeof window === "undefined") {
    return;
  }
  if (result === null) {
    sessionStorage.removeItem(KEY);
    return;
  }
  sessionStorage.setItem(KEY, JSON.stringify(result));
};

export const getBundleResult = (): VerifyBundleResult | null => {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = sessionStorage.getItem(KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as VerifyBundleResult;
  } catch {
    return null;
  }
};
