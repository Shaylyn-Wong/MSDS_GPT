import { z } from "zod";
import { isValidCAS } from "@/lib/cas-validation";

/** Validation schema for /api/chemicals/search query params */
export const chemicalSearchSchema = z.object({
  q: z.string().min(2, "Search query too short").max(200),
  limit: z.coerce.number().int().min(1).max(25).default(10),
});

/** Validation schema for CAS number path parameter */
export const casLookupSchema = z.object({
  cas: z.string().refine(isValidCAS, "Invalid CAS number"),
});

export type ChemicalSearchInput = z.input<typeof chemicalSearchSchema>;
export type CasLookupInput = z.input<typeof casLookupSchema>;
