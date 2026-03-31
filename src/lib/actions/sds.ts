"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import type { Prisma } from "@/generated/prisma/client";
import type { RegulationType } from "@/types";
import {
  createSdsDocumentSchema,
  updateSdsStatusSchema,
} from "@/lib/validations/product";
import { buildSdsContent } from "@/lib/sds/builder";
import { renderSds } from "@/lib/sds/renderer";
import { translateSdsToZh } from "@/lib/sds/translator";

// ─── Generate SDS ───────────────────────────────────────────────────────────
// Replaces any existing DRAFT for the same regulation.
// Version number = 0 for drafts, assigned on publish.

export async function generateSds(
  productId: string,
  regulationType: string,
  language: string = "en",
): Promise<{ success: boolean; sdsId?: string; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = createSdsDocumentSchema.safeParse({
    productId,
    regulationType,
    language,
  });
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      organizationId: session.user.organizationId,
    },
    include: {
      hazardClassifications: true,
      chemicalProperties: true,
      organization: true,
    },
  });

  if (!product) {
    return { success: false, error: "Product not found" };
  }

  // Find the latest published version for this regulation (for display in builder)
  const latestPublished = await prisma.sdsDocument.findFirst({
    where: {
      productId,
      regulationType: parsed.data.regulationType as RegulationType,
      status: "PUBLISHED",
    },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const draftVersion = (latestPublished?.version ?? 0) + 1;

  // Build SDS content
  let contentJson = buildSdsContent({
    product,
    regulationType: parsed.data.regulationType as RegulationType,
    language: parsed.data.language,
    version: draftVersion,
  });

  // Translate to Chinese for China GB regulation
  if (parsed.data.regulationType === "CHINA_GB") {
    contentJson = await translateSdsToZh(contentJson);
  }

  // Delete any existing DRAFT for this regulation (replace, not accumulate)
  await prisma.sdsDocument.deleteMany({
    where: {
      productId,
      regulationType: parsed.data.regulationType as RegulationType,
      status: "DRAFT",
    },
  });

  // Create new draft (version 0 = draft, will be assigned on publish)
  const sdsDoc = await prisma.sdsDocument.create({
    data: {
      version: 0,
      regulationType: parsed.data.regulationType as RegulationType,
      language: parsed.data.language,
      status: "DRAFT",
      contentJson: contentJson as unknown as Prisma.InputJsonObject,
      productId,
      createdById: session.user.id,
    },
  });

  revalidatePath(`/products/${productId}`);

  return { success: true, sdsId: sdsDoc.id };
}

// ─── Publish SDS ───────────────────────────────────────────────────────────
// Assigns the next version number and sets status to PUBLISHED.

export async function updateSdsStatus(
  sdsId: string,
  status: string,
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = updateSdsStatusSchema.safeParse({ status });
  if (!parsed.success) {
    return { success: false, error: "Invalid status" };
  }

  const sdsDoc = await prisma.sdsDocument.findFirst({
    where: { id: sdsId },
    include: {
      product: { select: { organizationId: true, id: true } },
    },
  });

  if (!sdsDoc || sdsDoc.product.organizationId !== session.user.organizationId) {
    return { success: false, error: "SDS document not found" };
  }

  // Publishing: assign version number if draft (version 0)
  if (parsed.data.status === "PUBLISHED" && sdsDoc.version === 0) {
    const latestPublished = await prisma.sdsDocument.findFirst({
      where: {
        productId: sdsDoc.product.id,
        regulationType: sdsDoc.regulationType,
        status: "PUBLISHED",
      },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const nextVersion = (latestPublished?.version ?? 0) + 1;

    await prisma.sdsDocument.update({
      where: { id: sdsId },
      data: {
        status: "PUBLISHED",
        version: nextVersion,
      },
    });
  } else {
    await prisma.sdsDocument.update({
      where: { id: sdsId },
      data: { status: parsed.data.status },
    });
  }

  revalidatePath(`/products/${sdsDoc.product.id}`);
  revalidatePath(`/sds/${sdsId}/preview`);

  return { success: true };
}

// ─── Delete Draft SDS ──────────────────────────────────────────────────────

export async function deleteSdsDraft(
  sdsId: string,
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const sdsDoc = await prisma.sdsDocument.findFirst({
    where: { id: sdsId },
    include: {
      product: { select: { organizationId: true, id: true } },
    },
  });

  if (!sdsDoc || sdsDoc.product.organizationId !== session.user.organizationId) {
    return { success: false, error: "SDS document not found" };
  }

  if (sdsDoc.status === "PUBLISHED") {
    return { success: false, error: "Cannot delete a published SDS document" };
  }

  await prisma.sdsDocument.delete({ where: { id: sdsId } });

  revalidatePath(`/products/${sdsDoc.product.id}`);

  return { success: true };
}

// ─── Get SDS HTML ───────────────────────────────────────────────────────────

export async function getSdsHtml(
  sdsId: string,
): Promise<{ success: boolean; html?: string; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const sdsDoc = await prisma.sdsDocument.findFirst({
    where: { id: sdsId },
    include: {
      product: { select: { organizationId: true } },
    },
  });

  if (!sdsDoc || sdsDoc.product.organizationId !== session.user.organizationId) {
    return { success: false, error: "SDS document not found" };
  }

  const html = renderSds(
    sdsDoc.contentJson as Record<string, unknown>,
    sdsDoc.regulationType as RegulationType,
  );

  return { success: true, html };
}
