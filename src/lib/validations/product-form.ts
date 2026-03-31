import { z } from "zod";
import { isValidCAS } from "@/lib/cas-validation";

// ─── Form values type (mirrors form fields, all strings for inputs) ─────────

export const productFormSchema = z.object({
  // Step 1: Identity
  name: z.string().min(1, "Product name is required").max(500),
  casNumber: z.string(),
  molecularFormula: z.string(),
  synonyms: z.string(), // comma-separated
  industryType: z.string().min(1, "Industry is required"),

  // Step 1: Supplier (auto-filled from org settings, editable per product)
  supplierName: z.string(),
  supplierAddress: z.string(),
  supplierPhone: z.string(),
  supplierEmail: z.string(),
  supplierFax: z.string(),
  emergencyPhone: z.string(),
  supplierWebsite: z.string(),

  // Step 2: Composition
  composition: z.array(
    z.object({
      name: z.string(),
      casNumber: z.string(),
      percentage: z.string(),
      role: z.string(),
    })
  ),

  // Step 3: Physical Properties (dynamic keys)
  properties: z.record(z.string(), z.string()),

  // Step 4: Handling & Storage (dynamic keys)
  handling: z.record(z.string(), z.string()),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

// ─── Per-step validation schemas ────────────────────────────────────────────

export const identityStepSchema = z.object({
  name: z.string().min(1, "Product name is required").max(500),
  casNumber: z
    .string()
    .optional()
    .refine(
      (val) => !val || isValidCAS(val),
      "Invalid CAS number format or checksum"
    ),
  molecularFormula: z.string().optional(),
  synonyms: z.string().optional(),
  industryType: z.string().min(1, "Please select an industry"),
});

export const compositionStepSchema = z.object({
  composition: z.array(
    z.object({
      name: z.string(),
      casNumber: z
        .string()
        .optional()
        .refine(
          (val) => !val || isValidCAS(val),
          "Invalid CAS number"
        ),
      percentage: z.string(),
      role: z.string(),
    })
  ),
});

// Steps 3 & 4 use permissive schemas (dynamic fields validated at submit)
export const propertiesStepSchema = z.object({
  properties: z.record(z.string(), z.string()),
});

export const handlingStepSchema = z.object({
  handling: z.record(z.string(), z.string()),
});

// ─── Step definitions ───────────────────────────────────────────────────────

export const FORM_STEPS = [
  { id: "identity", label: "Product Identity", number: 1 },
  { id: "composition", label: "Composition", number: 2 },
  { id: "properties", label: "Physical Properties", number: 3 },
  { id: "handling", label: "Handling & Storage", number: 4 },
] as const;

export type FormStepId = (typeof FORM_STEPS)[number]["id"];

// ─── Field label helpers ────────────────────────────────────────────────────

const FIELD_LABELS: Record<string, string> = {
  physicalState: "Physical State",
  color: "Color",
  odor: "Odor",
  taste: "Taste",
  meltingPoint: "Melting Point",
  boilingPoint: "Boiling Point",
  flashPoint: "Flash Point",
  density: "Density",
  solubility: "Solubility",
  pH: "pH",
  vaporPressure: "Vapor Pressure",
  autoIgnitionTemp: "Auto-Ignition Temperature",
  decompositionTemp: "Decomposition Temperature",
  viscosity: "Viscosity",
  partitionCoefficient: "Partition Coefficient",
  evaporationRate: "Evaporation Rate",
  flammabilityLimits: "Flammability Limits",
  particleSize: "Particle Size",
  bulkDensity: "Bulk Density",
  moisture: "Moisture",
  ashContent: "Ash Content",
  specificRotation: "Specific Rotation",
  // Dye-specific
  dyeClass: "Dye Class",
  colorStrength: "Color Strength",
  lightFastness: "Light Fastness",
  washFastness: "Wash Fastness",
  rubFastness: "Rub Fastness",
  sublimationFastness: "Sublimation Fastness",
  compatibleFibers: "Compatible Fibers",
  applicationMethod: "Application Method",
  exhaustionTemperature: "Exhaustion Temperature",
  fixationRate: "Fixation Rate",
  colorIndex: "Color Index",
  // Food-specific
  eNumber: "E-Number",
  purityGrade: "Purity Grade",
  intendedUse: "Intended Use",
  maxUsageLevel: "Maximum Usage Level",
  allergenDeclaration: "Allergen Declaration",
  regulatoryApprovals: "Regulatory Approvals",
  kosherStatus: "Kosher Status",
  halalStatus: "Halal Status",
  gmoDeclaration: "GMO Declaration",
  organicCertification: "Organic Certification",
  veganSuitable: "Vegan Suitable",
  glutenFree: "Gluten Free",
  heavyMetalsLimits: "Heavy Metals Limits",
  microbiologicalLimits: "Microbiological Limits",
  adiValue: "ADI Value",
  insNumber: "INS Number",
  shelfLife: "Shelf Life",
  // First aid
  firstAidInhalation: "Inhalation",
  firstAidSkin: "Skin Contact",
  firstAidEyes: "Eye Contact",
  firstAidIngestion: "Ingestion",
  medicalAttention: "Medical Attention",
  // Firefighting
  extinguishingMedia: "Suitable Extinguishing Media",
  unsuitableMedia: "Unsuitable Extinguishing Media",
  fireHazards: "Special Hazards from Fire",
  fireProtectiveEquipment: "Protective Equipment for Firefighters",
  // Accidental release
  spillPersonalPrecautions: "Personal Precautions",
  spillEnvironmentalPrecautions: "Environmental Precautions",
  spillContainment: "Containment Methods",
  spillCleanup: "Cleanup Procedures",
  // Handling & storage
  handlingPrecautions: "Handling Precautions",
  storageConditions: "Storage Conditions",
  incompatibleMaterials: "Incompatible Materials",
  // Additional sections
  occupationalExposureLimits: "Occupational Exposure Limits",
  engineeringControls: "Engineering Controls",
  ppe: "Personal Protective Equipment (PPE)",
  stability: "Stability",
  hazardousDecomposition: "Hazardous Decomposition Products",
  routesOfExposure: "Routes of Exposure",
  acuteToxicity: "Acute Toxicity",
  chronicEffects: "Chronic Effects",
  carcinogenicity: "Carcinogenicity",
  reproductiveToxicity: "Reproductive Toxicity",
  sensitization: "Sensitization",
  ecotoxicity: "Ecotoxicity",
  persistence: "Persistence",
  bioaccumulation: "Bioaccumulation",
  mobility: "Mobility",
  otherAdverseEffects: "Other Adverse Effects",
  disposalMethods: "Disposal Methods",
  wasteCode: "Waste Code",
  unNumber: "UN Number",
  properShippingName: "Proper Shipping Name",
  hazardClass: "Hazard Class",
  packingGroup: "Packing Group",
  environmentalHazards: "Environmental Hazards",
  transportPrecautions: "Special Transport Precautions",
  contaminatedPackaging: "Contaminated Packaging",
  hazardousPolymerization: "Polymerization Hazard",
  conditionsToAvoid: "Conditions to Avoid",
  respiratoryProtection: "Respiratory Protection",
  handProtection: "Hand Protection",
  eyeProtection: "Eye Protection",
  skinProtection: "Skin Protection",
  aquaticToxicity: "Aquatic Toxicity",
  biodegradability: "Biodegradability",
  reachStatus: "REACH Status",
  oekoTexCompliance: "OEKO-TEX Compliance",
  azoFreeDeclaration: "Azo-Free Declaration",
  oralToxicity: "Oral Toxicity",
  noael: "NOAEL",
};

export function getFieldLabel(fieldName: string): string {
  return FIELD_LABELS[fieldName] ?? fieldName.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();
}

// ─── Unit hints from validation rules ───────────────────────────────────────

const FIELD_UNITS: Record<string, string> = {
  meltingPoint: "°C",
  boilingPoint: "°C",
  flashPoint: "°C",
  autoIgnitionTemp: "°C",
  decompositionTemp: "°C",
  exhaustionTemperature: "°C",
  density: "g/cm³",
  bulkDensity: "g/cm³",
  vaporPressure: "mmHg",
  maxUsageLevel: "mg/kg",
  colorStrength: "%",
  purityGrade: "%",
  adiValue: "mg/kg bw/day",
};

export function getFieldUnit(fieldName: string): string | undefined {
  return FIELD_UNITS[fieldName];
}

// ─── Sections to show on each step ─────────────────────────────────────────

/** Sections from IndustrySchema that map to Step 3 (Physical Properties) */
export const PROPERTIES_SECTIONS = [
  "physicalProperties",
  "dyeProperties",
  "foodSafety",
];

/** Sections from IndustrySchema that map to Step 4 (Handling & Storage) */
export const HANDLING_SECTIONS = [
  "firstAid",
  "firefighting",
  "accidentalRelease",
  "handlingAndStorage",
  "exposureControls",
  "stabilityReactivity",
  "toxicological",
  "ecological",
  "disposal",
  "transport",
  "regulatory",
];

/** Default fields for SDS sections not always in the industry schema */
export const DEFAULT_SECTION_FIELDS: Record<string, string[]> = {
  firstAid: [
    "firstAidInhalation",
    "firstAidSkin",
    "firstAidEyes",
    "firstAidIngestion",
    "medicalAttention",
  ],
  firefighting: [
    "extinguishingMedia",
    "unsuitableMedia",
    "fireHazards",
    "fireProtectiveEquipment",
  ],
  accidentalRelease: [
    "spillPersonalPrecautions",
    "spillEnvironmentalPrecautions",
    "spillContainment",
    "spillCleanup",
  ],
  handlingAndStorage: [
    "handlingPrecautions",
    "storageConditions",
    "incompatibleMaterials",
  ],
  exposureControls: [
    "occupationalExposureLimits",
    "engineeringControls",
    "ppe",
    "respiratoryProtection",
    "handProtection",
    "eyeProtection",
    "skinProtection",
  ],
  stabilityReactivity: [
    "stability",
    "conditionsToAvoid",
    "incompatibleMaterials",
    "hazardousDecomposition",
    "hazardousPolymerization",
  ],
  toxicological: [
    "routesOfExposure",
    "acuteToxicity",
    "chronicEffects",
    "carcinogenicity",
    "reproductiveToxicity",
    "sensitization",
  ],
  ecological: [
    "ecotoxicity",
    "persistence",
    "bioaccumulation",
    "mobility",
    "otherAdverseEffects",
  ],
  disposal: [
    "disposalMethods",
    "wasteCode",
    "contaminatedPackaging",
  ],
  transport: [
    "unNumber",
    "properShippingName",
    "hazardClass",
    "packingGroup",
    "environmentalHazards",
    "transportPrecautions",
  ],
  regulatory: [
    "reachStatus",
    "oekoTexCompliance",
    "azoFreeDeclaration",
  ],
};

/** Sections that are part of Step 1 (handled by fixed form fields) */
export const IDENTITY_SECTIONS = ["productIdentity", "composition"];

/** Sections handled by GHS classification (US-006), not this form */
export const CLASSIFICATION_SECTIONS = ["hazardIdentification"];

// ─── Default form values ────────────────────────────────────────────────────

export const DEFAULT_FORM_VALUES: ProductFormValues = {
  name: "",
  casNumber: "",
  molecularFormula: "",
  synonyms: "",
  industryType: "",
  supplierName: "",
  supplierAddress: "",
  supplierPhone: "",
  supplierEmail: "",
  supplierFax: "",
  emergencyPhone: "",
  supplierWebsite: "",
  composition: [{ name: "", casNumber: "", percentage: "", role: "" }],
  properties: {},
  handling: {},
};
