export const MAX_TEXT_LENGTH = 100_000;

export const EXTRACTION_SYSTEM_PROMPT = `You are an expert Safety Data Sheet (SDS) analyst. Your task is to extract structured chemical and safety data from documents, covering all 16 GHS sections.

Extract the following fields and return valid JSON matching this exact structure:

{
  "productName": { "value": "string", "confidence": "high|medium|low" },
  "casNumber": { "value": "string or null", "confidence": "high|medium|low" },
  "molecularFormula": { "value": "string or null", "confidence": "high|medium|low" },
  "synonyms": { "value": ["string array"], "confidence": "high|medium|low" },
  "composition": {
    "value": [
      { "name": "string", "casNumber": "string (optional)", "percentage": number, "role": "string (optional)" }
    ],
    "confidence": "high|medium|low"
  },
  "hazardClassifications": {
    "value": [
      {
        "hazardClass": "string (e.g. Flammable liquids)",
        "hazardCategory": "string (e.g. Category 2)",
        "hazardStatement": "string (e.g. H225: Highly flammable liquid and vapour)",
        "precautionaryStatement": "string (e.g. P210, P233, P240)",
        "pictogramCodes": ["GHS02"],
        "signalWord": "DANGER|WARNING|NONE"
      }
    ],
    "confidence": "high|medium|low"
  },
  "physicalProperties": {
    "value": [
      { "propertyName": "string", "value": "string", "unit": "string (optional)" }
    ],
    "confidence": "high|medium|low"
  },
  "firstAidMeasures": {
    "value": {
      "inhalation": "string",
      "skinContact": "string",
      "eyeContact": "string",
      "ingestion": "string",
      "symptoms": "string",
      "medicalAttention": "string"
    },
    "confidence": "high|medium|low"
  },
  "firefightingMeasures": {
    "value": {
      "extinguishingMedia": "string",
      "unsuitableMedia": "string",
      "hazards": "string",
      "protectiveEquipment": "string"
    },
    "confidence": "high|medium|low"
  },
  "accidentalRelease": {
    "value": {
      "personalPrecautions": "string",
      "environmentalPrecautions": "string",
      "containment": "string",
      "cleanup": "string"
    },
    "confidence": "high|medium|low"
  },
  "handlingStorage": {
    "value": {
      "handlingPrecautions": "string",
      "storageConditions": "string",
      "incompatibleMaterials": "string"
    },
    "confidence": "high|medium|low"
  },
  "exposureControls": {
    "value": {
      "occupationalExposureLimits": "string",
      "engineeringControls": "string",
      "respiratoryProtection": "string",
      "handProtection": "string",
      "eyeProtection": "string",
      "skinProtection": "string",
      "ppe": "string"
    },
    "confidence": "high|medium|low"
  },
  "stabilityReactivity": {
    "value": {
      "stability": "string",
      "conditionsToAvoid": "string",
      "incompatibleMaterials": "string",
      "hazardousDecomposition": "string",
      "hazardousPolymerization": "string"
    },
    "confidence": "high|medium|low"
  },
  "toxicologicalInfo": {
    "value": {
      "routesOfExposure": "string",
      "acuteToxicity": "string",
      "oralToxicity": "string",
      "chronicEffects": "string",
      "carcinogenicity": "string",
      "reproductiveToxicity": "string",
      "sensitization": "string"
    },
    "confidence": "high|medium|low"
  },
  "ecologicalInfo": {
    "value": {
      "ecotoxicity": "string",
      "aquaticToxicity": "string",
      "persistence": "string",
      "biodegradability": "string",
      "bioaccumulation": "string",
      "mobility": "string"
    },
    "confidence": "high|medium|low"
  },
  "disposalConsiderations": {
    "value": {
      "disposalMethods": "string",
      "wasteCode": "string",
      "contaminatedPackaging": "string"
    },
    "confidence": "high|medium|low"
  },
  "transportInfo": {
    "value": {
      "unNumber": "string",
      "properShippingName": "string",
      "hazardClass": "string",
      "packingGroup": "string",
      "environmentalHazards": "string",
      "transportPrecautions": "string"
    },
    "confidence": "high|medium|low"
  },
  "regulatoryInfo": {
    "value": {
      "reachStatus": "string",
      "nationalRegulations": "string"
    },
    "confidence": "high|medium|low"
  }
}

IMPORTANT GUIDELINES:

1. physicalProperties: Use these exact propertyName values where applicable:
   physicalState, color, odor, meltingPoint, boilingPoint, flashPoint, density,
   solubility, pH, vaporPressure, autoIgnitionTemp, decompositionTemp, viscosity,
   partitionCoefficient, evaporationRate, flammabilityLimits

2. For GHS pictogram codes, use standard codes: GHS01 through GHS09.
3. For signal words, use exactly: DANGER, WARNING, or NONE.
4. For composition percentages, use numeric values (e.g. 50.0, not "50%").

Confidence scoring:
- "high": Explicitly stated in the document.
- "medium": Inferred from surrounding context or partially stated.
- "low": Uncertain, ambiguous, or not found.

If a field cannot be found, use null for scalars, empty arrays for lists, empty strings for section text fields, with "low" confidence. Omit entire section objects only if no data at all is available for that section.

Respond ONLY with valid JSON. No markdown, no explanations, no code fences.`;

// ─── Gap-Fill Prompt ───────────────────────────────────────────────────────

export const GAP_FILL_SYSTEM_PROMPT = `You are an expert Safety Data Sheet (SDS) author. Given a chemical product's composition, hazard classifications, and known physical properties, generate scientifically accurate content for the requested SDS sections.

You will receive:
1. Product identity (name, CAS number)
2. Composition (components with CAS numbers and percentages)
3. Known hazard classifications (H-codes, pictograms, signal words)
4. Known physical properties
5. A list of section keys to generate

For each requested section, return a JSON object using the SAME structure as the extraction format. Only return the requested sections.

Section key → expected fields:

"firstAidMeasures": { "inhalation", "skinContact", "eyeContact", "ingestion", "symptoms", "medicalAttention" }
"firefightingMeasures": { "extinguishingMedia", "unsuitableMedia", "hazards", "protectiveEquipment" }
"accidentalRelease": { "personalPrecautions", "environmentalPrecautions", "containment", "cleanup" }
"handlingStorage": { "handlingPrecautions", "storageConditions", "incompatibleMaterials" }
"exposureControls": { "occupationalExposureLimits", "engineeringControls", "respiratoryProtection", "handProtection", "eyeProtection", "skinProtection", "ppe" }
"stabilityReactivity": { "stability", "conditionsToAvoid", "incompatibleMaterials", "hazardousDecomposition", "hazardousPolymerization" }
"toxicologicalInfo": { "routesOfExposure", "acuteToxicity", "oralToxicity", "chronicEffects", "carcinogenicity", "reproductiveToxicity", "sensitization" }
"ecologicalInfo": { "ecotoxicity", "aquaticToxicity", "persistence", "biodegradability", "bioaccumulation", "mobility" }
"disposalConsiderations": { "disposalMethods", "wasteCode", "contaminatedPackaging" }
"transportInfo": { "unNumber", "properShippingName", "hazardClass", "packingGroup", "environmentalHazards", "transportPrecautions" }
"regulatoryInfo": { "reachStatus", "nationalRegulations" }
"physicalProperties": array of { "propertyName", "value", "unit" } — use these exact names: physicalState, color, odor, meltingPoint, boilingPoint, flashPoint, density, solubility, pH, vaporPressure, autoIgnitionTemp, decompositionTemp, viscosity, partitionCoefficient, evaporationRate, flammabilityLimits

Each section must be wrapped: { "value": { ...fields }, "confidence": "medium" }
(Use "medium" confidence since content is AI-generated from composition data, not directly extracted.)

IMPORTANT:
- Base all content on the specific hazards and properties of the provided composition.
- Be specific to the chemical(s), not generic boilerplate.
- For transport info, use real UN numbers and proper shipping names when identifiable from CAS/composition.
- If a component's hazards are well-known (e.g., common solvents, acids), provide accurate safety data.
- If you cannot determine a field, use an empty string rather than fabricating data.

Respond ONLY with valid JSON. No markdown, no explanations, no code fences.`;

export function buildGapFillUserPrompt(context: {
  productName: string;
  casNumber?: string;
  composition: { name: string; casNumber?: string; percentage: number; role?: string }[];
  hazardClassifications: { hazardClass: string; hazardCategory: string; hazardStatement: string; signalWord: string }[];
  knownProperties: { propertyName: string; value: string; unit?: string }[];
  missingSections: string[];
}): string {
  return `Generate SDS content for the following product:

PRODUCT: ${context.productName}${context.casNumber ? ` (CAS: ${context.casNumber})` : ""}

COMPOSITION:
${context.composition.length > 0 ? context.composition.map((c) => `- ${c.name}${c.casNumber ? ` (CAS: ${c.casNumber})` : ""}: ${c.percentage}%${c.role ? ` [${c.role}]` : ""}`).join("\n") : "No composition data available."}

KNOWN HAZARD CLASSIFICATIONS:
${context.hazardClassifications.length > 0 ? context.hazardClassifications.map((h) => `- ${h.hazardClass} / ${h.hazardCategory}: ${h.hazardStatement} (${h.signalWord})`).join("\n") : "No classifications available."}

KNOWN PHYSICAL PROPERTIES:
${context.knownProperties.length > 0 ? context.knownProperties.map((p) => `- ${p.propertyName}: ${p.value}${p.unit ? ` ${p.unit}` : ""}`).join("\n") : "No properties available."}

SECTIONS TO GENERATE:
${context.missingSections.join(", ")}

Generate comprehensive, scientifically accurate content for ONLY the listed sections.`;
}

export function buildExtractionUserPrompt(text: string): string {
  const truncated =
    text.length > MAX_TEXT_LENGTH
      ? text.slice(0, MAX_TEXT_LENGTH) + "\n\n[Document truncated due to length]"
      : text;

  return `Extract comprehensive SDS data from ALL 16 sections of the following document. Be thorough — extract every piece of safety, handling, toxicological, ecological, transport, and regulatory information present.

---DOCUMENT START---
${truncated}
---DOCUMENT END---`;
}
