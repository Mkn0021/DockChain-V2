"use client";

import { FileUp } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  useVerifyBundle,
  type VerifyBundleResult,
} from "@/lib/api/queries/verify";

const MAX_BYTES = 1024 * 1024;

export function VerifyUploadBundle({
  onResult,
}: {
  onResult: (result: VerifyBundleResult) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const mutation = useVerifyBundle();
  const [error, setError] = useState<string | null>(null);

  async function readFile(file: File | undefined) {
    setError(null);
    if (!file) {
      return;
    }

    if (!file.name.endsWith(".bundle.json")) {
      setError("Only .bundle.json files are accepted.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The file is larger than 1 MB.");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setError("The file is not valid JSON.");
      return;
    }
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      setError("The file does not contain a bundle object.");
      return;
    }

    try {
      const result = await mutation.mutateAsync(
        parsed as Record<string, unknown>
      );
      onResult(result);
    } catch {
      setError("Could not verify this bundle. Try again shortly.");
    }
  }

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    readFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    readFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className="flex w-full flex-col gap-5 px-4 py-6 md:p-8">
      <div className="flex flex-col gap-1 text-center">
        <h2 className="text-lg font-medium text-foreground">
          Verify an offline bundle
        </h2>
        <p className="text-sm text-muted-foreground">
          Upload the .bundle.json file you received from the issuer.
        </p>
      </div>

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        aria-busy={mutation.isPending}
        className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-foreground/30 px-6 py-10 text-center transition-colors hover:border-foreground/40 hover:bg-muted/60"
      >
        {mutation.isPending ? (
          <>
            <Spinner className="size-8" />
            <span className="text-sm text-muted-foreground">
              Verifying bundle…
            </span>
          </>
        ) : (
          <>
            <FileUp className="size-10 text-muted-foreground/70" />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-foreground">
                Drop a .bundle.json file here
              </span>
              <span className="text-xs text-muted-foreground">
                or choose a file from your device
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              className="mt-1"
            >
              Choose file
            </Button>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".bundle.json,application/json"
          className="hidden"
          onChange={handleSelect}
        />
      </div>

      <FormAlert message={error} />
    </div>
  );
}
