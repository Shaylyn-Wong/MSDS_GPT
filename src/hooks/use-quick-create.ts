"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { isValidCASFormat } from "@/lib/cas-validation";
import { createProduct } from "@/lib/actions/product";
import {
  classifyProduct,
  saveClassifications,
} from "@/lib/actions/classification";
import { quickCreateAndGenerate } from "@/lib/actions/quick-create";
import type { NormalizedChemical } from "@/types/pubchem";
import type { ProductFormValues } from "@/lib/validations/product-form";

export type QuickCreatePhase =
  | "idle"
  | "lookup"
  | "creating"
  | "classifying"
  | "redirecting"
  | "error";

export interface QuickCreateComponent {
  input: string; // CAS# or chemical name entered by user
  percentage: string;
}

export function useQuickCreate() {
  const router = useRouter();
  const [phase, setPhase] = useState<QuickCreatePhase>("idle");
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setPhase("idle");
    setError(null);
  }, []);

  const execute = useCallback(
    async (
      productName: string,
      components: QuickCreateComponent[],
      industryType: string,
    ) => {
      setPhase("lookup");
      setError(null);

      // Step 1: Look up each component in PubChem
      const resolved: {
        chemical: NormalizedChemical | null;
        input: string;
        percentage: string;
      }[] = [];

      for (const comp of components) {
        const trimmed = comp.input.trim();
        if (!trimmed) continue;

        let chemical: NormalizedChemical | null = null;
        try {
          const isCas = isValidCASFormat(trimmed);
          const url = isCas
            ? `/api/chemicals/${encodeURIComponent(trimmed)}`
            : `/api/chemicals/lookup-by-name?name=${encodeURIComponent(trimmed)}`;

          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            if (data.found) {
              chemical = data.chemical;
            }
          }
        } catch {
          // PubChem unavailable for this component
        }

        resolved.push({ chemical, input: trimmed, percentage: comp.percentage });
      }

      const foundCount = resolved.filter((r) => r.chemical).length;
      if (foundCount === 0 && resolved.length > 0) {
        toast.warning("No chemicals found in PubChem — creating with basic info");
      } else if (foundCount < resolved.length) {
        toast.warning(
          `${resolved.length - foundCount} component(s) not found in PubChem`,
        );
      }

      // Step 2: Create product
      setPhase("creating");
      try {
        // Build composition from resolved components
        const composition = resolved.map((r) => ({
          name: r.chemical?.name ?? r.input,
          casNumber: r.chemical?.casNumber ?? (isValidCASFormat(r.input) ? r.input : ""),
          percentage: r.percentage,
          role: "",
        }));

        // Merge physical properties from all components (first match wins)
        const allProperties: Record<string, string> = {};
        const allPubChemFields: string[] = [];
        for (const r of resolved) {
          if (r.chemical?.physicalProperties) {
            for (const [key, val] of Object.entries(r.chemical.physicalProperties)) {
              if (!allProperties[key]) {
                allProperties[key] = val;
                allPubChemFields.push(key);
              }
            }
          }
        }

        // For single-component products, use chemical identity
        const primaryChemical = resolved.length === 1 ? resolved[0].chemical : null;

        const formValues: ProductFormValues = {
          name: productName.trim(),
          casNumber: primaryChemical?.casNumber ?? "",
          molecularFormula: primaryChemical?.molecularFormula ?? "",
          synonyms: "",
          industryType,
          supplierName: "",
          supplierAddress: "",
          supplierPhone: "",
          supplierEmail: "",
          supplierFax: "",
          emergencyPhone: "",
          supplierWebsite: "",
          composition,
          properties: allProperties,
          handling: {},
        };

        const result = await createProduct(
          formValues,
          allPubChemFields.length > 0 ? allPubChemFields : undefined,
        );
        if (!result.success || !result.productId) {
          throw new Error(result.error ?? "Failed to create product");
        }

        const productId = result.productId;

        // Step 3: Classify hazards
        if (composition.length > 0) {
          setPhase("classifying");
          try {
            const classResult = await classifyProduct(productId, "GHS_REV10");
            if (
              classResult.success &&
              classResult.result &&
              classResult.result.classifications.length > 0
            ) {
              await saveClassifications(
                productId,
                classResult.result.classifications.map((c) => ({
                  regulation: "GHS_REV10",
                  hazardClass: c.hazardClass,
                  hazardCategory: c.hazardCategory,
                  hazardStatement: c.hazardStatement,
                  precautionaryStatement: c.precautionaryStatement,
                  pictogramCodes: c.pictogramCodes,
                  signalWord: c.signalWord,
                  rationale: c.rationale,
                  source: "auto",
                })),
              );
            }
          } catch {
            toast.warning("Hazard classification skipped");
          }
        }

        // Step 4: Redirect then fire AI generation
        setPhase("redirecting");
        router.push(`/products/${productId}`);

        quickCreateAndGenerate(productId).catch(() => {
          // Non-blocking — user has manual fallback
        });

        toast.success("Product created successfully");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to create product";
        setError(message);
        setPhase("error");
        toast.error(message);
      }
    },
    [router],
  );

  return { phase, error, execute, reset };
}
