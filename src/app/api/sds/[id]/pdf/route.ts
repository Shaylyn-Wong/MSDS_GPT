import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateSdsPdf } from "@/lib/pdf/generator";
import { downloadFromS3 } from "@/lib/storage/s3";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { id } = await params;

  // Org-scoped fetch
  const sdsDoc = await prisma.sdsDocument.findFirst({
    where: { id },
    include: {
      product: {
        select: {
          name: true,
          organizationId: true,
        },
      },
    },
  });

  if (
    !sdsDoc ||
    sdsDoc.product.organizationId !== session.user.organizationId
  ) {
    return NextResponse.json(
      { error: "SDS document not found" },
      { status: 404 },
    );
  }

  // Build a safe download filename
  const safeName = sdsDoc.product.name.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `SDS-${safeName}-v${sdsDoc.version}-${sdsDoc.regulationType}.pdf`;

  const headers = {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, max-age=3600",
  };

  try {
    // Serve cached PDF from S3 if available
    if (sdsDoc.generatedPdfUrl) {
      try {
        const pdfBuffer = await downloadFromS3(sdsDoc.generatedPdfUrl);
        return new Response(new Uint8Array(pdfBuffer), { headers });
      } catch {
        // S3 unavailable — fall through to regenerate
      }
    }

    // Generate (with best-effort S3 upload) and serve
    const { pdfBuffer } = await generateSdsPdf(id);
    return new Response(new Uint8Array(pdfBuffer), { headers });
  } catch (error) {
    console.error("PDF generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 },
    );
  }
}
