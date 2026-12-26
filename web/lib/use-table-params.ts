"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

interface Options {
  defaultPageSize?: number;
  extraKeys?: string[];
}

export function useTableParams(options: Options = {}) {
  const { defaultPageSize = 10, extraKeys = [] } = options;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.max(
    1,
    Number(searchParams.get("pageSize") ?? String(defaultPageSize)) ||
      defaultPageSize
  );
  const search = searchParams.get("q") ?? "";

  const extra = useMemo<Record<string, string>>(() => {
    const result: Record<string, string> = {};
    for (const key of extraKeys) {
      result[key] = searchParams.get(key) ?? "";
    }
    return result;
  }, [extraKeys, searchParams]);

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === "") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const setPage = (nextPage: number) => update({ page: String(nextPage) });
  const setPageSize = (size: number) =>
    update({ pageSize: String(size), page: "1" });
  const setSearch = (value: string) => update({ q: value, page: "1" });
  const setExtra = (key: string, value: string) =>
    update({ [key]: value, page: "1" });
  const clearFilters = () => {
    const next = new URLSearchParams();
    if (pageSize !== defaultPageSize) {
      next.set("pageSize", String(pageSize));
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return {
    clearFilters,
    extra,
    page,
    pageSize,
    search,
    setExtra,
    setPage,
    setPageSize,
    setSearch,
    update,
  };
}
