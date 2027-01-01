"use client";

import { Link2 } from "lucide-react";
import { useState, type SubmitEvent } from "react";

import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { parseVerifyLink, type VerifyLinkQuery } from "@/lib/verify/link";

const LEAF_RE = /^0x[0-9a-fA-F]{64}$/;

export function VerifyPasteLink({
  onSubmit,
}: {
  onSubmit: (parsed: VerifyLinkQuery) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    let url: URL;
    try {
      url = new URL(value.trim());
    } catch {
      setError("Enter a valid verification link.");
      return;
    }

    const parsed = parseVerifyLink(url.searchParams, url.hash);

    if (!parsed.leaf) {
      const segments = url.pathname.split("/").filter(Boolean);
      const last = segments.at(-1);
      if (last && LEAF_RE.test(last)) {
        parsed.leaf = last as `0x${string}`;
      }
    }

    if (!parsed.leaf) {
      setError("This link does not contain a document identifier.");
      return;
    }

    onSubmit(parsed);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col gap-3">
        <FormAlert message={error} />
        <Field data-invalid={error ? true : undefined}>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Input
              id="verify-link"
              aria-label="Verification link"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="https://…/verify?…"
              autoComplete="off"
              className="text-foreground transition-colors duration-200 dark:border-foreground/30 dark:focus:border-foreground/50 dark:focus:ring-0"
              aria-invalid={error ? true : undefined}
            />
            <Button type="submit">
              <Link2 />
              Verify
            </Button>
          </div>
          <FieldDescription className="text-foreground">
            Paste the link from the email or QR code. The page never fetches it.
          </FieldDescription>
        </Field>
      </div>
    </form>
  );
}
