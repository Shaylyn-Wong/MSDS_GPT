"use server";

import { generateFromComposition, applyExtraction } from "./extraction";

/**
 * Fire-and-forget action: generates all SDS sections from composition
 * and auto-applies the result. Used by Quick Create after redirect.
 */
export async function quickCreateAndGenerate(
  productId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const genResult = await generateFromComposition(productId);
    if (!genResult.success || !genResult.result) {
      return { success: false, error: genResult.error ?? "Generation failed" };
    }

    const applyResult = await applyExtraction(
      productId,
      genResult.result,
      "ai-generated",
    );
    return applyResult;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Quick create generation failed";
    return { success: false, error: message };
  }
}
