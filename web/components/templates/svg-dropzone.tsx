"use client";

import { cn } from "cn";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type MouseEvent,
} from "react";
import { IoCloudUploadOutline, IoClose } from "react-icons/io5";

import { Spinner } from "@/components/ui/spinner";
import { extractPlaceholders } from "@/lib/schemas/parse-layout";
import { checkSvg, MAX_SVG_BYTES } from "@/lib/schemas/svg-file";

const FILE_LOADING_MINIMUM_MS = 300;

export function SvgDropzone({
  value,
  onChange,
  invalid,
}: {
  value: string;
  onChange: (next: string, keys: string[]) => void;
  invalid: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fileError, setFileError] = useState("");

  async function readFile(file: File | undefined) {
    if (!file) {
      return;
    }
    if (file.type !== "image/svg+xml" && !/\.svg$/i.test(file.name)) {
      setFileError("Only SVG files are supported.");
      return;
    }

    if (file.size > MAX_SVG_BYTES + 4096) {
      setFileError("The SVG must be 500 KB or smaller.");
      return;
    }
    setFileError("");

    setIsLoading(true);

    try {
      const [text] = await Promise.all([
        file.text(),
        // eslint-disable-next-line promise/avoid-new
        new Promise<void>((resolve) => {
          setTimeout(() => resolve(), FILE_LOADING_MINIMUM_MS);
        }),
      ]);

      const result = checkSvg(text);
      if ("error" in result) {
        setFileError(result.error);
        return;
      }
      onChange(result.svg, extractPlaceholders(result.svg));
    } finally {
      setIsLoading(false);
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

  function handleClear(event: MouseEvent) {
    event.stopPropagation();

    if (isLoading) {
      return;
    }

    onChange("", []);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  const hasFile = value.length > 0;

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      aria-busy={isLoading}
      className={cn(
        "relative flex h-80 flex-col items-center justify-center rounded-3xl",
        hasFile
          ? ""
          : "cursor-pointer border-2 border-dashed border-muted-foreground hover:border-foreground/70 hover:bg-muted/10",
        invalid && !hasFile && "border-destructive hover:border-destructive",
        isLoading && "pointer-events-none"
      )}
    >
      {isLoading && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3">
          <Spinner className="size-10" />
          <p className="text-sm font-medium">Loading Template...</p>
        </div>
      )}

      {!isLoading && hasFile && (
        <div className="flex w-full flex-col items-center gap-4">
          <button
            type="button"
            onClick={handleClear}
            className="absolute top-4 right-4 z-10 rounded-full bg-background p-2 shadow-md"
            aria-label="Remove file"
            title="Remove file"
          >
            <IoClose size={20} />
          </button>

          <div className="h-80 w-full overflow-hidden rounded-lg border border-border bg-muted/30 p-2">
            <div
              className="flex h-full w-full items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:w-auto [&_svg]:max-w-full"
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: value }}
            />
          </div>
        </div>
      )}

      {!isLoading && !hasFile && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-full w-full flex-col items-center justify-center gap-2"
        >
          <IoCloudUploadOutline size={96} className="text-primary/90" />
          <h2 className="text-lg md:text-xl">Upload SVG template</h2>
          <p className="text-muted-foreground">
            Click or drop an SVG file, up to 500 KB
          </p>
        </button>
      )}

      {fileError ? (
        <p
          role="alert"
          className="absolute inset-x-4 bottom-4 text-center text-sm text-destructive"
        >
          {fileError}
        </p>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={handleSelect}
      />
    </div>
  );
}
