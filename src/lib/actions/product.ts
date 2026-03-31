"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import type { IndustryType } from "@/types";
import type { ProductFormValues } from "@/lib/validations/product-form";

// ─── Industry Schema ────────────────────────────────────────────────────────

export async function getIndustrySchema(industryType: string) {
  const schema = await prisma.industrySchema.findUnique({
    where: { industryType: industryType as IndustryType },
  });
  if (!schema) return null;
  return {
    requiredFields: schema.requiredFieldsJson as Record<string, string[]>,
    optionalFields: schema.optionalFieldsJson as Record<string, string[]>,
    validationRules: schema.validationRulesJson as Record<string, Record<string, unknown>>,
  };
}

// ─── Create Product ─────────────────────────────────────────────────────────

export async function createProduct(
  values: ProductFormValues,
  pubChemFieldNames?: string[],
): Promise<{ success: boolean; productId?: string; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const synonyms = values.synonyms
    ? values.synonyms.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const composition = values.composition
    ?.filter((c) => c.name.trim())
    .map((c) => ({
      name: c.name.trim(),
      casNumber: c.casNumber?.trim() || undefined,
      percentage: parseFloat(c.percentage) || 0,
      role: c.role?.trim() || undefined,
    }));

  const product = await prisma.product.create({
    data: {
      name: values.name.trim(),
      casNumber: values.casNumber?.trim() || null,
      molecularFormula: values.molecularFormula?.trim() || null,
      synonyms,
      industryType: values.industryType as IndustryType,
      compositionJson: composition && composition.length > 0 ? composition : undefined,
      organizationId: session.user.organizationId,
      createdById: session.user.id,
      chemicalProperties: {
        create: [
          ...buildPropertyRows(values.properties, values.handling, pubChemFieldNames),
          ...buildSupplierRows(values),
        ],
      },
    },
  });

  revalidatePath("/products");
  return { success: true, productId: product.id };
}

// ─── Update Product ─────────────────────────────────────────────────────────

export async function updateProduct(
  productId: string,
  values: ProductFormValues,
  pubChemFieldNames?: string[],
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const existing = await prisma.product.findFirst({
    where: { id: productId, organizationId: session.user.organizationId },
  });
  if (!existing) {
    return { success: false, error: "Product not found" };
  }

  const synonyms = values.synonyms
    ? values.synonyms.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const composition = values.composition
    ?.filter((c) => c.name.trim())
    .map((c) => ({
      name: c.name.trim(),
      casNumber: c.casNumber?.trim() || undefined,
      percentage: parseFloat(c.percentage) || 0,
      role: c.role?.trim() || undefined,
    }));

  // Replace all chemical properties (delete + create)
  await prisma.$transaction([
    prisma.chemicalProperty.deleteMany({ where: { productId } }),
    prisma.product.update({
      where: { id: productId },
      data: {
        name: values.name.trim(),
        casNumber: values.casNumber?.trim() || null,
        molecularFormula: values.molecularFormula?.trim() || null,
        synonyms,
        industryType: values.industryType as IndustryType,
        compositionJson: composition && composition.length > 0 ? composition : Prisma.DbNull,
        chemicalProperties: {
          create: [
            ...buildPropertyRows(values.properties, values.handling, pubChemFieldNames),
            ...buildSupplierRows(values),
          ],
        },
      },
    }),
  ]);

  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  return { success: true };
}

// ─── Save Draft (auto-save) ─────────────────────────────────────────────────
// Does NOT revalidate paths — avoids re-rendering the edit page mid-edit

export async function saveProductDraft(
  values: ProductFormValues,
  productId?: string,
): Promise<{ success: boolean; productId?: string; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const synonyms = values.synonyms
    ? values.synonyms.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const composition = values.composition
    ?.filter((c) => c.name.trim())
    .map((c) => ({
      name: c.name.trim(),
      casNumber: c.casNumber?.trim() || undefined,
      percentage: parseFloat(c.percentage) || 0,
      role: c.role?.trim() || undefined,
    }));

  const productData = {
    name: values.name.trim(),
    casNumber: values.casNumber?.trim() || null,
    molecularFormula: values.molecularFormula?.trim() || null,
    synonyms,
    industryType: values.industryType as IndustryType,
    compositionJson: composition && composition.length > 0 ? composition : Prisma.DbNull,
  };

  if (productId) {
    const existing = await prisma.product.findFirst({
      where: { id: productId, organizationId: session.user.organizationId },
    });
    if (!existing) return { success: false, error: "Product not found" };

    await prisma.$transaction([
      prisma.chemicalProperty.deleteMany({ where: { productId } }),
      prisma.product.update({
        where: { id: productId },
        data: {
          ...productData,
          chemicalProperties: {
            create: [
              ...buildPropertyRows(values.properties, values.handling),
              ...buildSupplierRows(values),
            ],
          },
        },
      }),
    ]);
    // No revalidatePath — don't disrupt the edit form
    return { success: true, productId };
  }

  const product = await prisma.product.create({
    data: {
      ...productData,
      organizationId: session.user.organizationId,
      createdById: session.user.id,
      chemicalProperties: {
        create: [
          ...buildPropertyRows(values.properties, values.handling),
          ...buildSupplierRows(values),
        ],
      },
    },
  });
  return { success: true, productId: product.id };
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function buildSupplierRows(values: ProductFormValues) {
  const supplierFields: Record<string, string> = {
    "supplier.name": values.supplierName ?? "",
    "supplier.address": values.supplierAddress ?? "",
    "supplier.phone": values.supplierPhone ?? "",
    "supplier.email": values.supplierEmail ?? "",
    "supplier.fax": values.supplierFax ?? "",
    "supplier.emergencyPhone": values.emergencyPhone ?? "",
    "supplier.website": values.supplierWebsite ?? "",
  };
  const rows: Array<{ propertyName: string; value: string; unit: string | null; source: string | null }> = [];
  for (const [key, value] of Object.entries(supplierFields)) {
    if (value?.trim()) {
      rows.push({ propertyName: key, value: value.trim(), unit: null, source: "manual" });
    }
  }
  return rows;
}

function buildPropertyRows(
  properties?: Record<string, string>,
  handling?: Record<string, string>,
  pubChemFieldNames?: string[],
) {
  const pubChemSet = new Set(pubChemFieldNames ?? []);
  const rows: Array<{ propertyName: string; value: string; unit: string | null; source: string | null }> = [];

  if (properties) {
    for (const [key, value] of Object.entries(properties)) {
      if (value?.trim()) {
        rows.push({
          propertyName: key,
          value: value.trim(),
          unit: null,
          source: pubChemSet.has(key) ? "pubchem" : "manual",
        });
      }
    }
  }

  if (handling) {
    for (const [key, value] of Object.entries(handling)) {
      if (value?.trim()) {
        rows.push({
          propertyName: `handling.${key}`,
          value: value.trim(),
          unit: null,
          source: "manual",
        });
      }
    }
  }

  return rows;
}

export async function deleteProduct(
  productId: string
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

  await prisma.product.delete({ where: { id: productId } });

  revalidatePath("/products");
  return { success: true };
}

export async function duplicateProduct(
  productId: string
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
    include: {
      hazardClassifications: true,
      chemicalProperties: true,
    },
  });

  if (!product) {
    return { success: false, error: "Product not found" };
  }

  await prisma.product.create({
    data: {
      name: `${product.name} (Copy)`,
      casNumber: product.casNumber,
      molecularFormula: product.molecularFormula,
      synonyms: product.synonyms,
      industryType: product.industryType,
      compositionJson: product.compositionJson ?? undefined,
      organizationId: session.user.organizationId,
      createdById: session.user.id,
      hazardClassifications: {
        create: product.hazardClassifications.map((hc) => ({
          regulation: hc.regulation,
          hazardClass: hc.hazardClass,
          hazardCategory: hc.hazardCategory,
          hazardStatement: hc.hazardStatement,
          precautionaryStatement: hc.precautionaryStatement,
          pictogramCodes: hc.pictogramCodes,
          signalWord: hc.signalWord,
        })),
      },
      chemicalProperties: {
        create: product.chemicalProperties.map((cp) => ({
          propertyName: cp.propertyName,
          value: cp.value,
          unit: cp.unit,
          source: cp.source,
        })),
      },
    },
  });

  revalidatePath("/products");
  return { success: true };
}
