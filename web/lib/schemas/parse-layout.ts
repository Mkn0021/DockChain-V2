const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

export function extractPlaceholders(layout: string): string[] {
  const seen = new Set<string>();
  for (const match of layout.matchAll(PLACEHOLDER_RE)) {
    seen.add(match[1]);
  }
  return [...seen];
}

export function renderTemplate(
  layout: string,
  values: Record<string, string | number | boolean | null | undefined>
): string {
  return layout.replace(PLACEHOLDER_RE, (_, key: string) => {
    const value = values[key];
    return value === undefined || value === null ? "" : String(value);
  });
}
