import Link from "next/link";

import { truncateMiddle } from "@/lib/utils";

export function DocumentName({
  document,
  organizationSlug,
}: {
  document: { id: string; externalRef?: string | null };
  organizationSlug: string;
}) {
  return (
    <Link
      href={`/${organizationSlug}/documents/${document.id}`}
      title={document.id}
      className="flex max-w-xs flex-col hover:underline"
    >
      {document.externalRef ? (
        <span className="truncate text-sm font-medium">
          {document.externalRef}
        </span>
      ) : null}
      <span
        className={
          document.externalRef
            ? "font-mono text-xs text-muted-foreground"
            : "font-mono text-sm"
        }
      >
        {truncateMiddle(document.id)}
      </span>
    </Link>
  );
}
