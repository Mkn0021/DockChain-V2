export const MAX_SVG_BYTES = 500 * 1024;

const ALLOWED_REFERENCE =
  /^(#|asset:[0-9a-f-]{36}$|data:image\/(png|jpe?g|webp);base64,)/i;

export type SvgReadResult = { svg: string } | { error: string };

export function checkSvg(text: string): SvgReadResult {
  const start = text.search(/<svg[\s>]/);
  if (start === -1) {
    return { error: "This file does not contain an SVG image." };
  }
  const svg = text.slice(start);

  if (new Blob([svg]).size > MAX_SVG_BYTES) {
    return { error: "The SVG must be 500 KB or smaller." };
  }

  const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
  if (parsed.querySelector("parsererror")) {
    return { error: "This SVG is malformed. Export it again and retry." };
  }

  for (const element of parsed.querySelectorAll("*")) {
    const tag = element.localName.toLowerCase();
    if (tag === "script" || tag === "foreignobject") {
      return { error: `Remove the <${element.localName}> element and retry.` };
    }
    for (const { name, value } of element.attributes) {
      if (/^on/i.test(name)) {
        return { error: "Remove event handler attributes and retry." };
      }
      if (/(^|:)href$/i.test(name) && !ALLOWED_REFERENCE.test(value.trim())) {
        return {
          error: "Embed images in the SVG. External links are blocked.",
        };
      }
    }
  }

  return { svg };
}
