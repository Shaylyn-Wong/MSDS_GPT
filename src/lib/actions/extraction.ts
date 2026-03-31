"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { getLLMProvider } from "@/lib/extraction/providers";
import type {
  ExtractionResult,
  GapFillContext,
  ExtractedComposition,
  ExtractedClassification,
  ExtractedProperty,
} from "@/lib/extraction/types";
import type { IndustryType, SignalWord, CompositionComponent } from "@/types";

// ─── Shared section → property name mapping ────────────────────────────────

const SECTION_PROPERTY_MAP: Record<string, Record<string, string>> = {
  firstAidMeasures: {
    inhalation: "handling.firstAidInhalation",
    skinContact: "handling.firstAidSkin",
    eyeContact: "handling.firstAidEyes",
    ingestion: "handling.firstAidIngestion",
    symptoms: "routesOfExposure",
    medicalAttention: "handling.medicalAttention",
  },
  firefightingMeasures: {
    extinguishingMedia: "handling.extinguishingMedia",
    unsuitableMedia: "handling.unsuitableMedia",
    hazards: "handling.fireHazards",
    protectiveEquipment: "handling.fireProtectiveEquipment",
  },
  accidentalRelease: {
    personalPrecautions: "handling.spillPersonalPrecautions",
    environmentalPrecautions: "handling.spillEnvironmentalPrecautions",
    containment: "handling.spillContainment",
    cleanup: "handling.spillCleanup",
  },
  handlingStorage: {
    handlingPrecautions: "handling.handlingPrecautions",
    storageConditions: "handling.storageConditions",
    incompatibleMaterials: "handling.incompatibleMaterials",
  },
  exposureControls: {
    occupationalExposureLimits: "handling.occupationalExposureLimits",
    engineeringControls: "handling.engineeringControls",
    respiratoryProtection: "handling.respiratoryProtection",
    handProtection: "handling.handProtection",
    eyeProtection: "handling.eyeProtection",
    skinProtection: "handling.skinProtection",
    ppe: "handling.ppe",
  },
  stabilityReactivity: {
    stability: "handling.stability",
    conditionsToAvoid: "handling.conditionsToAvoid",
    incompatibleMaterials: "handling.incompatibleMaterials",
    hazardousDecomposition: "handling.hazardousDecomposition",
    hazardousPolymerization: "handling.hazardousPolymerization",
  },
  toxicologicalInfo: {
    routesOfExposure: "handling.routesOfExposure",
    acuteToxicity: "handling.acuteToxicity",
    oralToxicity: "oralToxicity",
    chronicEffects: "handling.chronicEffects",
    carcinogenicity: "handling.carcinogenicity",
    reproductiveToxicity: "handling.reproductiveToxicity",
    sensitization: "handling.sensitization",
  },
  ecologicalInfo: {
    ecotoxicity: "handling.ecotoxicity",
    aquaticToxicity: "aquaticToxicity",
    persistence: "handling.persistence",
    biodegradability: "biodegradability",
    bioaccumulation: "handling.bioaccumulation",
    mobility: "handling.mobility",
  },
  disposalConsiderations: {
    disposalMethods: "handling.disposalMethods",
    wasteCode: "handling.wasteCode",
    contaminatedPackaging: "handling.contaminatedPackaging",
  },
  transportInfo: {
    unNumber: "handling.unNumber",
    properShippingName: "handling.properShippingName",
    hazardClass: "handling.hazardClass",
    packingGroup: "handling.packingGroup",
    environmentalHazards: "handling.environmentalHazards",
    transportPrecautions: "handling.transportPrecautions",
  },
  regulatoryInfo: {
    reachStatus: "reachStatus",
    nationalRegulations: "nationalRegulations",
  },
};

// ─── Apply Extraction ──────────────────────────────────────────────────────

export async function applyExtraction(
  productId: string,
  data: ExtractionResult,
  source: string = "extraction",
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

  // Build composition array from extraction
  const composition =
    data.composition.value.length > 0
      ? data.composition.value.map((c) => ({
          name: c.name,
          casNumber: c.casNumber || undefined,
          percentage: c.percentage,
          role: c.role || undefined,
        }))
      : undefined;

  // Build chemical property rows from physical properties
  const propertyRows = data.physicalProperties.value.map((p) => ({
    propertyName: p.propertyName,
    value: p.value,
    unit: p.unit ?? null,
    source,
  }));

  // Flatten all section data into property rows
  const sectionKeys = Object.keys(SECTION_PROPERTY_MAP);
  for (const sectionKey of sectionKeys) {
    const section = data[sectionKey as keyof ExtractionResult] as
      | { value: Record<string, string>; confidence: string }
      | undefined;
    if (!section?.value) continue;
    const fieldMap = SECTION_PROPERTY_MAP[sectionKey];
    for (const [fieldKey, propName] of Object.entries(fieldMap)) {
      const val = section.value[fieldKey];
      if (val && val.trim()) {
        propertyRows.push({
          propertyName: propName,
          value: val,
          unit: null,
          source,
        });
      }
    }
  }

  // Build hazard classification rows
  const classificationRows = data.hazardClassifications.value.map((hc) => ({
    regulation: product.industryType === ("FOOD_BEVERAGE" as IndustryType)
      ? "GHS_REV10" as const
      : "GHS_REV10" as const,
    hazardClass: hc.hazardClass,
    hazardCategory: hc.hazardCategory,
    hazardStatement: hc.hazardStatement,
    precautionaryStatement: hc.precautionaryStatement,
    pictogramCodes: hc.pictogramCodes,
    signalWord: (hc.signalWord || "NONE") as SignalWord,
    rationale: source === "ai-generated"
      ? "Generated by AI from composition"
      : "Extracted from uploaded document",
    source,
  }));

  await prisma.$transaction([
    // Update product fields
    prisma.product.update({
      where: { id: productId },
      data: {
        name: data.productName.value || product.name,
        casNumber: data.casNumber.value ?? product.casNumber,
        molecularFormula: data.molecularFormula.value ?? product.molecularFormula,
        synonyms: data.synonyms.value.length > 0
          ? data.synonyms.value
          : product.synonyms,
        compositionJson: composition ?? product.compositionJson ?? undefined,
      },
    }),
    // Replace chemical properties
    prisma.chemicalProperty.deleteMany({ where: { productId } }),
    ...(propertyRows.length > 0
      ? [
          prisma.chemicalProperty.createMany({
            data: propertyRows.map((p) => ({ ...p, productId })),
          }),
        ]
      : []),
    // Replace hazard classifications
    prisma.hazardClassification.deleteMany({ where: { productId } }),
    ...(classificationRows.length > 0
      ? [
          prisma.hazardClassification.createMany({
            data: classificationRows.map((c) => ({ ...c, productId })),
          }),
        ]
      : []),
  ]);

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");

  return { success: true };
}

// ─── Fill Extraction Gaps ──────────────────────────────────────────────────

export async function fillExtractionGaps(
  context: GapFillContext,
): Promise<{ success: boolean; result?: Partial<ExtractionResult>; error?: string }> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  if (context.missingSections.length === 0) {
    return { success: true, result: {} };
  }

  try {
    const provider = getLLMProvider();
    const result = await provider.fillGaps(context);
    return { success: true, result };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gap-fill failed";
    return { success: false, error: message };
  }
}

// ─── Generate From Composition ─────────────────────────────────────────────

const ALL_SECTION_KEYS = [
  "physicalProperties",
  "firstAidMeasures",
  "firefightingMeasures",
  "accidentalRelease",
  "handlingStorage",
  "exposureControls",
  "stabilityReactivity",
  "toxicologicalInfo",
  "ecologicalInfo",
  "disposalConsiderations",
  "transportInfo",
  "regulatoryInfo",
];

export async function generateFromComposition(
  productId: string,
): Promise<{ success: boolean; result?: ExtractionResult; error?: string }> {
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

  const composition = (product.compositionJson as unknown as CompositionComponent[]) ?? [];
  if (composition.length === 0) {
    return { success: false, error: "Product has no composition data. Add composition first." };
  }

  // Build context from existing DB data
  const extractedComposition: ExtractedComposition[] = composition.map((c) => ({
    name: c.name,
    casNumber: c.casNumber,
    percentage: c.percentage,
    role: c.role,
  }));

  const extractedClassifications: ExtractedClassification[] =
    product.hazardClassifications.map((hc) => ({
      hazardClass: hc.hazardClass,
      hazardCategory: hc.hazardCategory,
      hazardStatement: hc.hazardStatement,
      precautionaryStatement: hc.precautionaryStatement,
      pictogramCodes: hc.pictogramCodes,
      signalWord: hc.signalWord,
    }));

  const knownProperties: ExtractedProperty[] = product.chemicalProperties
    .filter((cp) => !cp.propertyName.startsWith("handling."))
    .map((cp) => ({
      propertyName: cp.propertyName,
      value: cp.value,
      unit: cp.unit ?? undefined,
    }));

  const context: GapFillContext = {
    productName: product.name,
    casNumber: product.casNumber ?? undefined,
    composition: extractedComposition,
    hazardClassifications: extractedClassifications,
    knownProperties,
    missingSections: ALL_SECTION_KEYS,
  };

  try {
    const provider = getLLMProvider();
    const aiResult = await provider.fillGaps(context);

    // Build a full ExtractionResult scaffold from DB data + AI result
    const result: ExtractionResult = {
      productName: { value: product.name, confidence: "high" },
      casNumber: { value: product.casNumber, confidence: "high" },
      molecularFormula: { value: product.molecularFormula, confidence: "high" },
      synonyms: { value: product.synonyms, confidence: "high" },
      composition: { value: extractedComposition, confidence: "high" },
      hazardClassifications: { value: extractedClassifications, confidence: "high" },
      physicalProperties: {
        value: aiResult.physicalProperties?.value ?? knownProperties,
        confidence: knownProperties.length > 0 ? "high" : "medium",
      },
      // Merge AI-generated sections
      firstAidMeasures: aiResult.firstAidMeasures,
      firefightingMeasures: aiResult.firefightingMeasures,
      accidentalRelease: aiResult.accidentalRelease,
      handlingStorage: aiResult.handlingStorage,
      exposureControls: aiResult.exposureControls,
      stabilityReactivity: aiResult.stabilityReactivity,
      toxicologicalInfo: aiResult.toxicologicalInfo,
      ecologicalInfo: aiResult.ecologicalInfo,
      disposalConsiderations: aiResult.disposalConsiderations,
      transportInfo: aiResult.transportInfo,
      regulatoryInfo: aiResult.regulatoryInfo,
    };

    return { success: true, result };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed";
    return { success: false, error: message };
  }
}
