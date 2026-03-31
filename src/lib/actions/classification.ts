"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import type { RegulationType, CompositionComponent } from "@/types";
import { classifyProduct as runClassifier } from "@/lib/ghs/classifier";
import type { ClassificationResult } from "@/lib/ghs/classifier";
import {
  classifyProductSchema,
  upsertClassificationSchema,
  hazardClassificationSchema,
} from "@/lib/validations/product";

// ─── Classify Product (returns suggestions, does NOT persist) ───────────────

export async function classifyProduct(
  productId: string,
  regulation: RegulationType,
): Promise<{ success: boolean; result?: ClassificationResult; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = classifyProductSchema.safeParse({ productId, regulation });
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      organizationId: session.user.organizationId,
    },
  });

  if (!product) {
    return { success: false, error: "Product not found" };
  }

  const composition = (product.compositionJson as unknown as CompositionComponent[] | null) ?? [];
  if (composition.length === 0) {
    return {
      success: false,
      error: "Product has no composition data. Add components before classifying.",
    };
  }

  const result = await runClassifier({
    productId,
    composition,
    regulation,
  });

  return { success: true, result };
}

// ─── Save Classifications (bulk — replaces auto, keeps manual) ──────────────

export async function saveClassifications(
  productId: string,
  classifications: Array<{
    regulation: string;
    hazardClass: string;
    hazardCategory: string;
    hazardStatement: string;
    precautionaryStatement: string;
    pictogramCodes: string[];
    signalWord: string;
    rationale?: string | null;
    source?: string;
  }>,
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      organizationId: session.user.organizationId,
    },
  });

  if (!product) {
    return { success: false, error: "Product not found" };
  }

  // Validate each classification
  for (const c of classifications) {
    const parsed = hazardClassificationSchema.safeParse(c);
    if (!parsed.success) {
      return { success: false, error: `Invalid classification data: ${parsed.error.issues[0]?.message}` };
    }
  }

  // Transaction: delete existing auto classifications, then create new ones
  await prisma.$transaction(async (tx) => {
    // Remove previous auto-classifications (keep manual and override)
    await tx.hazardClassification.deleteMany({
      where: {
        productId,
        source: "auto",
      },
    });

    // Create new classifications
    await tx.hazardClassification.createMany({
      data: classifications.map((c) => ({
        productId,
        regulation: c.regulation as RegulationType,
        hazardClass: c.hazardClass,
        hazardCategory: c.hazardCategory,
        hazardStatement: c.hazardStatement,
        precautionaryStatement: c.precautionaryStatement,
        pictogramCodes: c.pictogramCodes,
        signalWord: c.signalWord as "DANGER" | "WARNING" | "NONE",
        rationale: c.rationale ?? null,
        source: c.source ?? "auto",
      })),
    });
  });

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");

  return { success: true };
}

// ─── Upsert Single Classification ───────────────────────────────────────────

export async function upsertClassification(
  data: {
    id?: string;
    productId: string;
    regulation: string;
    hazardClass: string;
    hazardCategory: string;
    hazardStatement: string;
    precautionaryStatement: string;
    pictogramCodes: string[];
    signalWord: string;
    rationale?: string | null;
    source?: string;
  },
): Promise<{ success: boolean; classificationId?: string; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = upsertClassificationSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Verify product ownership
  const product = await prisma.product.findFirst({
    where: {
      id: data.productId,
      organizationId: session.user.organizationId,
    },
  });

  if (!product) {
    return { success: false, error: "Product not found" };
  }

  const payload = {
    productId: data.productId,
    regulation: data.regulation as RegulationType,
    hazardClass: data.hazardClass,
    hazardCategory: data.hazardCategory,
    hazardStatement: data.hazardStatement,
    precautionaryStatement: data.precautionaryStatement,
    pictogramCodes: data.pictogramCodes,
    signalWord: data.signalWord as "DANGER" | "WARNING" | "NONE",
    rationale: data.rationale ?? null,
    source: data.source ?? "manual",
  };

  let classificationId: string;

  if (data.id) {
    // Verify the classification belongs to this product
    const existing = await prisma.hazardClassification.findFirst({
      where: { id: data.id, productId: data.productId },
    });
    if (!existing) {
      return { success: false, error: "Classification not found" };
    }

    const updated = await prisma.hazardClassification.update({
      where: { id: data.id },
      data: {
        ...payload,
        source: existing.source === "auto" ? "override" : payload.source,
      },
    });
    classificationId = updated.id;
  } else {
    const created = await prisma.hazardClassification.create({
      data: payload,
    });
    classificationId = created.id;
  }

  revalidatePath(`/products/${data.productId}`);
  revalidatePath("/products");

  return { success: true, classificationId };
}

// ─── Delete Single Classification ───────────────────────────────────────────

export async function deleteClassification(
  classificationId: string,
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  // Fetch classification and join to product to verify org ownership
  const classification = await prisma.hazardClassification.findUnique({
    where: { id: classificationId },
    include: { product: { select: { organizationId: true, id: true } } },
  });

  if (!classification) {
    return { success: false, error: "Classification not found" };
  }

  if (classification.product.organizationId !== session.user.organizationId) {
    return { success: false, error: "Not authorized" };
  }

  await prisma.hazardClassification.delete({
    where: { id: classificationId },
  });

  revalidatePath(`/products/${classification.product.id}`);
  revalidatePath("/products");

  return { success: true };
}
