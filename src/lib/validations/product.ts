import { z } from "zod";
import { isValidCAS } from "@/lib/cas-validation";

// ─── Reusable sub-schemas ────────────────────────────────────────────────────

export const casNumberSchema = z
  .string()
  .refine((val) => isValidCAS(val), "Invalid CAS number format or checksum");

export const compositionComponentSchema = z.object({
  name: z.string().min(1, "Component name is required"),
  casNumber: casNumberSchema.optional(),
  percentage: z
    .number()
    .min(0, "Percentage must be >= 0")
    .max(100, "Percentage must be <= 100"),
  role: z.string().optional(),
});

export const compositionSchema = z
  .array(compositionComponentSchema)
  .refine(
    (components) => {
      const total = components.reduce((sum, c) => sum + c.percentage, 0);
      return Math.abs(total - 100) < 0.01;
    },
    { message: "Component percentages must sum to 100%" },
  );

// ─── Product schemas ─────────────────────────────────────────────────────────

const industryTypeEnum = z.enum([
  "CHEMICAL_MANUFACTURING",
  "TEXTILE_DYE",
  "FOOD_BEVERAGE",
  "PACKAGING",
  "COSMETICS",
  "CLEANING",
  "PAINTS_COATINGS",
  "PHARMACEUTICAL",
]);

const regulationTypeEnum = z.enum([
  "OSHA_HAZCOM_2012",
  "EU_CLP",
  "CHINA_GB",
  "GHS_REV10",
]);

const signalWordEnum = z.enum(["DANGER", "WARNING", "NONE"]);

export const createProductSchema = z.object({
  name: z.string().min(1, "Product name is required").max(500),
  casNumber: casNumberSchema.nullable().optional(),
  molecularFormula: z.string().max(500).nullable().optional(),
  synonyms: z.array(z.string()).default([]),
  industryType: industryTypeEnum,
  compositionJson: compositionSchema.nullable().optional(),
});

export const updateProductSchema = createProductSchema.partial();

// ─── Related entity schemas ──────────────────────────────────────────────────

export const chemicalPropertySchema = z.object({
  propertyName: z.string().min(1),
  value: z.string().min(1),
  unit: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
});

export const hazardClassificationSchema = z.object({
  regulation: regulationTypeEnum,
  hazardClass: z.string().min(1),
  hazardCategory: z.string().min(1),
  hazardStatement: z.string().min(1),
  precautionaryStatement: z.string().min(1),
  pictogramCodes: z.array(z.string()).default([]),
  signalWord: signalWordEnum,
  rationale: z.string().nullable().optional(),
  source: z.enum(["auto", "manual", "override", "extraction", "ai-generated"]).default("manual"),
});

export const classifyProductSchema = z.object({
  productId: z.string().min(1),
  regulation: regulationTypeEnum,
});

export const upsertClassificationSchema = z.object({
  id: z.string().optional(),
  productId: z.string().min(1),
  regulation: regulationTypeEnum,
  hazardClass: z.string().min(1),
  hazardCategory: z.string().min(1),
  hazardStatement: z.string().min(1),
  precautionaryStatement: z.string().min(1),
  pictogramCodes: z.array(z.string()).default([]),
  signalWord: signalWordEnum,
  rationale: z.string().nullable().optional(),
  source: z.enum(["auto", "manual", "override", "extraction", "ai-generated"]).default("manual"),
});

export const createSdsDocumentSchema = z.object({
  productId: z.string(),
  regulationType: regulationTypeEnum,
  language: z.string().default("en"),
});

export const updateSdsStatusSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

// ─── Search / filter schema ──────────────────────────────────────────────────

export const productSearchSchema = z.object({
  query: z.string().optional(),
  industryType: industryTypeEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z.enum(["name", "createdAt", "updatedAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

// ─── Inferred types ──────────────────────────────────────────────────────────

export type CreateProductInput = z.input<typeof createProductSchema>;
export type UpdateProductInput = z.input<typeof updateProductSchema>;
export type CompositionComponentInput = z.output<
  typeof compositionComponentSchema
>;
export type ChemicalPropertyInput = z.input<typeof chemicalPropertySchema>;
export type HazardClassificationInput = z.input<
  typeof hazardClassificationSchema
>;
export type ClassifyProductInput = z.input<typeof classifyProductSchema>;
export type UpsertClassificationInput = z.input<
  typeof upsertClassificationSchema
>;
export type CreateSdsDocumentInput = z.input<typeof createSdsDocumentSchema>;
export type ProductSearchParams = z.input<typeof productSearchSchema>;

// ─── Display labels ─────────────────────────────────────────────────────────

export const INDUSTRY_TYPE_LABELS: Record<string, string> = {
  CHEMICAL_MANUFACTURING: "Chemical Manufacturing",
  TEXTILE_DYE: "Textile & Dye",
  FOOD_BEVERAGE: "Food & Beverage",
  PACKAGING: "Packaging",
  COSMETICS: "Cosmetics",
  CLEANING: "Cleaning",
  PAINTS_COATINGS: "Paints & Coatings",
  PHARMACEUTICAL: "Pharmaceutical",
};
