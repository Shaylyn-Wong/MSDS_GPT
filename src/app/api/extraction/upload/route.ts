import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadFile } from "@/lib/storage/s3";
import { getExtractionQueue } from "@/lib/jobs/queue";
import {
  extractionUploadSchema,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
} from "@/lib/validations/extraction";
import type { ExtractionJobPayload } from "@/lib/extraction/types";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const productId = formData.get("productId") as string | null;

  // Validate productId
  const parsed = extractionUploadSchema.safeParse({ productId });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Validate file
  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
    return NextResponse.json(
      { error: "Unsupported file type. Accepted: PDF, DOCX, XLSX." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File size exceeds 10 MB limit" },
      { status: 400 },
    );
  }

  // Verify product exists and belongs to user's org
  const product = await prisma.product.findFirst({
    where: {
      id: parsed.data.productId,
      organizationId: session.user.organizationId,
    },
    select: { id: true },
  });

  if (!product) {
    return NextResponse.json(
      { error: "Product not found" },
      { status: 404 },
    );
  }

  // Upload file to S3
  const buffer = Buffer.from(await file.arrayBuffer());
  const s3Key = `uploads/${session.user.organizationId}/${Date.now()}-${file.name}`;
  await uploadFile(s3Key, buffer, file.type);

  // Create extraction job
  const queue = getExtractionQueue();
  const job = await queue.add("extract", {
    s3Key,
    originalFilename: file.name,
    mimeType: file.type,
    productId: parsed.data.productId,
    userId: session.user.id,
    orgId: session.user.organizationId,
  } satisfies ExtractionJobPayload);

  return NextResponse.json({ jobId: job.id }, { status: 201 });
}
