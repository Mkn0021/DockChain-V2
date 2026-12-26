import type { DocumentFieldDef } from "@/lib/schemas/parse-field";

export const OPTIONAL_CSV_COLUMNS = [
  "recipient_name",
  "recipient_email",
  "expires_at",
  "external_ref",
];

function readHeader(text: string): string[] {
  const [line = ""] = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1);
  return line.split(",").map((cell) =>
    cell
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .trim()
  );
}

export function checkCsvHeader(
  text: string,
  fields: DocumentFieldDef[]
): string | null {
  const header = readHeader(text);
  const keys = new Set(fields.map((field) => field.key));
  const unknown = header.filter(
    (column) => !(keys.has(column) || OPTIONAL_CSV_COLUMNS.includes(column))
  );
  if (unknown.length > 0) {
    return `Unknown column: ${unknown.join(", ")}.`;
  }
  const missing = fields
    .filter((field) => field.required && !header.includes(field.key))
    .map((field) => field.key);
  return missing.length > 0 ? `Missing column: ${missing.join(", ")}.` : null;
}

export function downloadCsvTemplate(fields: DocumentFieldDef[]) {
  const header = [
    ...fields.map((field) => field.key),
    ...OPTIONAL_CSV_COLUMNS,
  ].join(",");
  const url = URL.createObjectURL(
    new Blob([`${header}\n`], { type: "text/csv" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "documents-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}
