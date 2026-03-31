import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import * as XLSX from "xlsx";

// ─── PDF ───────────────────────────────────────────────────────────────────

async function parsePdf(buffer: Buffer): Promise<string> {
  const pdf = new PDFParse({ data: new Uint8Array(buffer) });
  const result = await pdf.getText();
  const text = result.text?.trim() ?? "";

  if (text.length < 50) {
    console.warn(
      "PDF extraction returned very little text — the file may be a scanned image. OCR is not yet supported.",
    );
  }

  return text;
}

// ─── DOCX ──────────────────────────────────────────────────────────────────

async function parseDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value.trim();
}

// ─── XLSX ──────────────────────────────────────────────────────────────────

function parseXlsx(buffer: Buffer): string {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheets: string[] = [];

  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (sheet) {
      const csv = XLSX.utils.sheet_to_csv(sheet);
      sheets.push(`--- Sheet: ${name} ---\n${csv}`);
    }
  }

  return sheets.join("\n\n").trim();
}

// ─── Dispatcher ────────────────────────────────────────────────────────────

const MIME_PARSERS: Record<string, (buffer: Buffer) => string | Promise<string>> = {
  "application/pdf": parsePdf,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": parseDocx,
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": parseXlsx,
  "application/vnd.ms-excel": parseXlsx,
};

export async function parseDocument(
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  const parser = MIME_PARSERS[mimeType];
  if (!parser) {
    throw new Error(
      `Unsupported file type: "${mimeType}". Accepted: PDF, DOCX, XLSX.`,
    );
  }
  return parser(buffer);
}
