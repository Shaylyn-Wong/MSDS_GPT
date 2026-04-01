import puppeteer, { type Browser } from "puppeteer";
import { prisma } from "@/lib/db";
import { renderSds } from "@/lib/sds/renderer";
import { uploadPdf } from "@/lib/storage/s3";
import type { RegulationType, SdsContentJson } from "@/types";

// ─── Singleton Browser ─────────────────────────────────────────────────────

const globalForPuppeteer = globalThis as unknown as { browser?: Browser };

async function getBrowser(): Promise<Browser> {
  if (globalForPuppeteer.browser?.connected) {
    return globalForPuppeteer.browser;
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  globalForPuppeteer.browser = browser;
  return browser;
}

// ─── Footer Template ───────────────────────────────────────────────────────

function buildFooterTemplate(
  productName: string,
  version: number,
  revisionDate: string,
): string {
  return `
    <div style="width:100%; font-size:8px; font-family:Arial,'Noto Sans CJK SC',sans-serif; color:#333; padding:0 15mm; display:flex; justify-content:space-between;">
      <span>${productName} — ${version === 0 ? "Draft" : `v${version}`}</span>
      <span>Revision: ${revisionDate}</span>
      <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
    </div>
  `;
}

// ─── Generate PDF from HTML ────────────────────────────────────────────────

interface PdfMetadata {
  productName: string;
  version: number;
  revisionDate: string;
}

export async function generatePdf(
  html: string,
  metadata: PdfMetadata,
): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdfUint8 = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "25mm",
        right: "15mm",
        bottom: "25mm",
        left: "15mm",
      },
      displayHeaderFooter: true,
      // Empty header — the Handlebars header partial renders in the document body
      headerTemplate: '<span style="font-size:1px;">&nbsp;</span>',
      footerTemplate: buildFooterTemplate(
        metadata.productName,
        metadata.version,
        metadata.revisionDate,
      ),
    });

    return Buffer.from(pdfUint8);
  } finally {
    await page.close();
  }
}

// ─── Orchestrator: Generate SDS PDF + Upload to S3 ─────────────────────────

export interface GenerateSdsPdfResult {
  pdfBuffer: Buffer;
  s3Key: string;
  filename: string;
}

export async function generateSdsPdf(
  sdsId: string,
): Promise<GenerateSdsPdfResult> {
  // Fetch SDS with relations
  const sdsDoc = await prisma.sdsDocument.findUniqueOrThrow({
    where: { id: sdsId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          organizationId: true,
        },
      },
    },
  });

  const contentJson = sdsDoc.contentJson as SdsContentJson;

  // Render HTML
  const html = renderSds(contentJson, sdsDoc.regulationType as RegulationType);

  // Extract metadata for footer
  const revisionDate =
    contentJson.metadata?.generatedAt?.split("T")[0] ??
    sdsDoc.createdAt.toISOString().split("T")[0];

  // Generate PDF
  const pdfBuffer = await generatePdf(html, {
    productName: sdsDoc.product.name,
    version: sdsDoc.version,
    revisionDate,
  });

  // Upload to S3 (best-effort — PDF still works without S3)
  const s3Key = `sds/${sdsDoc.product.organizationId}/${sdsDoc.product.id}/v${sdsDoc.version}-${sdsDoc.regulationType}.pdf`;
  try {
    await uploadPdf(s3Key, pdfBuffer);
    await prisma.sdsDocument.update({
      where: { id: sdsId },
      data: { generatedPdfUrl: s3Key },
    });
  } catch (err) {
    console.warn("S3 upload failed (PDF still available for download):", (err as Error).message);
  }

  // Build download filename
  const safeName = sdsDoc.product.name.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `SDS-${safeName}-v${sdsDoc.version}-${sdsDoc.regulationType}.pdf`;

  return { pdfBuffer, s3Key, filename };
}
