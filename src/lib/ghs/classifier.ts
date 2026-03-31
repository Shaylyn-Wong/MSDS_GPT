// GHS classification engine — orchestrates classification of a product from its composition

import type { RegulationType, SignalWord, CompositionComponent } from "@/types";
import type { NormalizedGhsData } from "@/types/pubchem";
import { getCachedChemical } from "@/lib/pubchem/cache";
import { H_PHRASES } from "./phrases";
import {
  deriveClassificationFromHCodes,
  resolvePictogramPrecedence,
  resolveSignalWord,
  type DerivedClassification,
} from "./rules";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ClassificationInput {
  productId: string;
  composition: CompositionComponent[];
  regulation: RegulationType;
}

export interface SuggestedClassification {
  hazardClass: string;
  hazardCategory: string;
  hazardStatement: string;
  precautionaryStatement: string;
  pictogramCodes: string[];
  signalWord: SignalWord;
  rationale: string;
  source: "auto";
}

export interface ClassificationRationale {
  hCode: string;
  sourceComponent: string;
  sourceCasNumber: string | null;
  sourceDescription: string;
}

export interface ClassificationResult {
  classifications: SuggestedClassification[];
  overallSignalWord: SignalWord;
  overallPictograms: string[];
  rationale: ClassificationRationale[];
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function getComponentGhsData(
  casNumber: string,
): Promise<NormalizedGhsData | null> {
  const cached = await getCachedChemical(casNumber, "cas");
  if (!cached) return null;
  return cached.ghsClassification ?? null;
}

// ---------------------------------------------------------------------------
// Main classifier
// ---------------------------------------------------------------------------

export async function classifyProduct(
  input: ClassificationInput,
): Promise<ClassificationResult> {
  const { composition, regulation } = input;

  // Collect all H-codes from all components with their sources
  const allHCodes = new Set<string>();
  const rationale: ClassificationRationale[] = [];
  const warnings: string[] = [];

  for (const component of composition) {
    if (!component.casNumber) {
      warnings.push(
        `Skipped "${component.name}": no CAS number provided`,
      );
      continue;
    }

    const ghsData = await getComponentGhsData(component.casNumber);
    if (!ghsData) {
      warnings.push(
        `No GHS data available for "${component.name}" (CAS ${component.casNumber}). Look up this chemical in PubChem first.`,
      );
      continue;
    }

    for (const hCode of ghsData.hazardStatements) {
      // Handle combined codes like "H315+H320" — split and process each
      const individualCodes = hCode.split("+");
      for (const code of individualCodes) {
        const trimmed = code.trim();
        if (!H_PHRASES[trimmed]) continue;

        allHCodes.add(trimmed);
        rationale.push({
          hCode: trimmed,
          sourceComponent: component.name,
          sourceCasNumber: component.casNumber,
          sourceDescription: `${trimmed} (${H_PHRASES[trimmed].text}) from ${component.name} (CAS ${component.casNumber}) via PubChem`,
        });
      }
    }
  }

  if (allHCodes.size === 0) {
    return {
      classifications: [],
      overallSignalWord: "NONE" as SignalWord,
      overallPictograms: [],
      rationale,
      warnings,
    };
  }

  // Derive classifications grouped by hazard class
  const derived: DerivedClassification[] = deriveClassificationFromHCodes(
    Array.from(allHCodes),
    regulation,
  );

  // Build suggested classifications with rationale
  const classifications: SuggestedClassification[] = derived.map((d) => {
    // Build rationale string from the source components for these H-codes
    const relevantSources = rationale
      .filter((r) => d.sourceHCodes.includes(r.hCode))
      .map((r) => r.sourceDescription);
    const rationaleText = `Auto-classified based on component data: ${relevantSources.join("; ")}`;

    return {
      hazardClass: d.hazardClass,
      hazardCategory: d.hazardCategory,
      hazardStatement: d.hazardStatement,
      precautionaryStatement: d.precautionaryStatement,
      pictogramCodes: d.pictogramCodes,
      signalWord: d.signalWord,
      rationale: rationaleText,
      source: "auto" as const,
    };
  });

  // Resolve overall signal word and pictograms across all classifications
  const overallSignalWord = resolveSignalWord(
    classifications.map((c) => c.signalWord),
  );

  const allPictograms = classifications.flatMap((c) => c.pictogramCodes);
  const overallPictograms = resolvePictogramPrecedence(allPictograms);

  return {
    classifications,
    overallSignalWord,
    overallPictograms,
    rationale,
    warnings,
  };
}
