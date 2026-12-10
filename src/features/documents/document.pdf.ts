import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import sharp from "sharp";

import type { ProofBundle } from "./document.bundle";

import { renderLayout } from "../templates/template.layout";
import { buildVerifyUrl, renderQrPng } from "./document.qr";

const PAGE_WIDTH = 842;
const PAGE_HEIGHT = 595;

export interface PdfRenderInput {
  bundle?: ProofBundle;
  fields: Record<string, unknown>;
  preview: boolean;
  templateLayout?: string;
}

const safeText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

const truncate = (str: string, start: number, end: number) => {
  if (!str || str.length <= start + end + 3) {
    return str;
  }
  return `${str.slice(0, start)}...${str.slice(-end)}`;
};

export const renderPdf = async (input: PdfRenderInput): Promise<Uint8Array> => {
  const { bundle, fields, preview, templateLayout } = input;

  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  const documentPage = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

  if (templateLayout) {
    const templateValues: Record<string, string | number | boolean | null> = {};
    for (const [key, value] of Object.entries(fields)) {
      templateValues[key] =
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
          ? value
          : safeText(value);
    }
    const processedSvg = renderLayout(templateLayout, templateValues);
    const svgBuffer = Buffer.from(processedSvg);
    const { data: pngBuffer, info } = await sharp(svgBuffer, {
      density: 192,
    })
      .png()
      .toBuffer({ resolveWithObject: true });
    const templateImage = await pdf.embedPng(pngBuffer);
    const scale = Math.min(PAGE_WIDTH / info.width, PAGE_HEIGHT / info.height);
    const width = info.width * scale;
    const height = info.height * scale;

    documentPage.drawImage(templateImage, {
      height,
      width,
      x: (PAGE_WIDTH - width) / 2,
      y: (PAGE_HEIGHT - height) / 2,
    });
  } else {
    drawFallbackLayout(documentPage, fields, regular, bold);
  }

  if (preview) {
    documentPage.drawText("NOT YET VALID", {
      color: rgb(1, 0.2, 0.2),
      font: bold,
      opacity: 0.3,
      rotate: degrees(-30),
      size: 72,
      x: PAGE_WIDTH / 4,
      y: PAGE_HEIGHT / 2 - 36,
    });
  }

  if (bundle) {
    await drawVerificationPage(pdf, bundle, regular, bold, mono);
  }

  return pdf.save();
};

const drawVerificationPage = async (
  pdf: PDFDocument,
  bundle: ProofBundle,
  regular: PDFFont,
  bold: PDFFont,
  mono: PDFFont
) => {
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const margin = 64;

  page.drawText("Verification Details", {
    color: rgb(0.1, 0.1, 0.1),
    font: bold,
    size: 32,
    x: margin,
    y: PAGE_HEIGHT - margin - 32,
  });

  page.drawText("Blockchain proof of issuance", {
    color: rgb(0.45, 0.45, 0.45),
    font: regular,
    size: 14,
    x: margin,
    y: PAGE_HEIGHT - margin - 56,
  });

  page.drawLine({
    color: rgb(0.85, 0.85, 0.85),
    end: { x: PAGE_WIDTH - margin, y: PAGE_HEIGHT - margin - 80 },
    start: { x: margin, y: PAGE_HEIGHT - margin - 80 },
    thickness: 2,
  });

  const verifyUrl = buildVerifyUrl({
    chainId: bundle.chainId,
    holderKey: bundle.holderKey,
    issuer: bundle.issuer,
    leaf: bundle.leaf,
    registry: bundle.registry,
  });

  const qrPng = await renderQrPng(verifyUrl);
  const qrAsPng = await sharp(qrPng).png().toBuffer();
  const qrImage = await pdf.embedPng(qrAsPng);

  const qrSize = 140;
  const qrX = PAGE_WIDTH - margin - qrSize;
  const qrY = PAGE_HEIGHT - margin - 140 - qrSize;

  page.drawRectangle({
    borderColor: rgb(0.85, 0.85, 0.85),
    borderWidth: 1,
    color: rgb(1, 1, 1),
    height: qrSize + 16,
    width: qrSize + 16,
    x: qrX - 8,
    y: qrY - 8,
  });

  page.drawImage(qrImage, {
    height: qrSize,
    width: qrSize,
    x: qrX,
    y: qrY,
  });

  page.drawText("Scan to verify document", {
    color: rgb(0.45, 0.45, 0.45),
    font: regular,
    size: 10,
    x: qrX + qrSize / 2 - 55,
    y: qrY - 24,
  });

  const drawField = (
    label: string,
    value: string,
    x: number,
    y: number,
    isMono: boolean
  ) => {
    page.drawText(label.toUpperCase(), {
      color: rgb(0.55, 0.55, 0.55),
      font: bold,
      size: 9,
      x,
      y,
    });
    page.drawText(value, {
      color: rgb(0.1, 0.1, 0.1),
      font: isMono ? mono : regular,
      size: 11,
      x,
      y: y - 16,
    });
  };

  const leftX = margin;
  let leftY = PAGE_HEIGHT - margin - 130;

  drawField(
    "Issuer Address",
    truncate(bundle.issuer, 10, 6),
    leftX,
    leftY,
    true
  );
  leftY -= 48;
  drawField(
    "Registry Address",
    truncate(bundle.registry, 10, 6),
    leftX,
    leftY,
    true
  );
  leftY -= 48;
  drawField(
    "Transaction Hash",
    bundle.txHash ? truncate(bundle.txHash, 10, 6) : "Not yet anchored",
    leftX,
    leftY,
    true
  );
  leftY -= 48;
  drawField(
    "Block Number",
    bundle.blockNumber ? String(bundle.blockNumber) : "Pending",
    leftX,
    leftY,
    false
  );
  leftY -= 48;
  drawField("Chain ID", String(bundle.chainId), leftX, leftY, false);

  const rightX = margin + 280;
  let rightY = PAGE_HEIGHT - margin - 130;

  drawField("Merkle Root", truncate(bundle.root, 10, 6), rightX, rightY, true);
  rightY -= 48;
  drawField("Leaf Hash", truncate(bundle.leaf, 10, 6), rightX, rightY, true);
  rightY -= 48;
  drawField("Leaf Index", String(bundle.leafIndex), rightX, rightY, false);
  rightY -= 48;

  const issuedDate = new Date(bundle.claimedIssuedAt * 1000).toLocaleString();
  drawField("Issued At", issuedDate, rightX, rightY, false);
  rightY -= 48;

  const expiresDate = bundle.expiresAt
    ? new Date(bundle.expiresAt * 1000).toLocaleString()
    : "Never";
  drawField("Expires At", expiresDate, rightX, rightY, false);

  page.drawLine({
    color: rgb(0.85, 0.85, 0.85),
    end: { x: PAGE_WIDTH - margin, y: margin + 40 },
    start: { x: margin, y: margin + 40 },
    thickness: 1,
  });

  page.drawText(
    "This page contains cryptographic proof of issuance. To verify the integrity of the document, scan the QR code or visit the DockChain registry.",
    {
      color: rgb(0.55, 0.55, 0.55),
      font: regular,
      size: 10,
      x: margin,
      y: margin + 24,
    }
  );
};

const drawFallbackLayout = (
  page: PDFPage,
  fields: Record<string, unknown>,
  regular: PDFFont,
  bold: PDFFont
) => {
  page.drawText("Certificate of Issuance", {
    color: rgb(0.1, 0.1, 0.1),
    font: bold,
    size: 28,
    x: 48,
    y: PAGE_HEIGHT - 48 - 32,
  });

  let y = PAGE_HEIGHT - 48 - 100;
  for (const [key, value] of Object.entries(fields)) {
    page.drawText(`${key}:`, {
      color: rgb(0.4, 0.4, 0.4),
      font: regular,
      size: 10,
      x: 48,
      y,
    });
    page.drawText(safeText(value), {
      color: rgb(0.1, 0.1, 0.1),
      font: regular,
      size: 14,
      x: 48,
      y: y - 16,
    });
    y -= 48;
  }
};
