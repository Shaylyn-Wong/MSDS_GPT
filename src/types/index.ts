// Re-export Prisma enums for use throughout the app
export {
  IndustryType,
  RegulationType,
  SdsStatus,
  UserRole,
  OrgTier,
  SignalWord,
} from "@/generated/prisma/client";

// Re-export Prisma model types
export type {
  User,
  Organization,
  Product,
  HazardClassification,
  ChemicalProperty,
  SdsDocument,
  IndustrySchema,
} from "@/generated/prisma/client";

// ─── Application-specific types ──────────────────────────────────────────────

/** Session user — the subset of User exposed in the auth session (no passwordHash) */
export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: import("@/generated/prisma/client").UserRole;
  organizationId: string | null;
}

/** Typed composition JSON structure (stored in Product.compositionJson) */
export interface CompositionComponent {
  name: string;
  casNumber?: string;
  percentage: number;
  role?: string;
}

/** Industry schema field definitions — maps section names to field arrays */
export interface IndustryFieldDefinitions {
  [section: string]: string[];
}

/** Industry validation rule for a single field */
export interface IndustryValidationRule {
  type?: "number" | "string";
  format?: "CAS" | "regex";
  pattern?: string;
  required?: boolean;
  min?: number;
  max?: number;
  unit?: string;
  sumTo?: number;
  description?: string;
}

/** Typed industry validation rules map (fieldPath -> rule) */
export interface IndustryValidationRules {
  [fieldPath: string]: IndustryValidationRule;
}

/** SDS content JSON structure — the 16 standard GHS/SDS sections */
export interface SdsContentJson {
  section1_identification?: Record<string, unknown>;
  section2_hazardIdentification?: Record<string, unknown>;
  section3_composition?: Record<string, unknown>;
  section4_firstAidMeasures?: Record<string, unknown>;
  section5_firefightingMeasures?: Record<string, unknown>;
  section6_accidentalRelease?: Record<string, unknown>;
  section7_handlingAndStorage?: Record<string, unknown>;
  section8_exposureControls?: Record<string, unknown>;
  section9_physicalChemicalProperties?: Record<string, unknown>;
  section10_stabilityReactivity?: Record<string, unknown>;
  section11_toxicologicalInfo?: Record<string, unknown>;
  section12_ecologicalInfo?: Record<string, unknown>;
  section13_disposalConsiderations?: Record<string, unknown>;
  section14_transportInfo?: Record<string, unknown>;
  section15_regulatoryInfo?: Record<string, unknown>;
  section16_otherInfo?: Record<string, unknown>;
  metadata?: {
    generatedAt: string;
    templateVersion: string;
    regulationType: string;
    language?: string;
    version?: number;
    productName?: string;
    organizationName?: string;
    organizationLogo?: string;
  };
}

/** Organization settings JSON structure (stored in Organization.settingsJson) */
export interface OrganizationSettings {
  companyAddress?: string;
  companyPhone?: string;
  companyFax?: string;
  companyEmail?: string;
  emergencyPhone?: string;
  website?: string;
}

// ─── PubChem types ──────────────────────────────────────────────────────────

export type {
  NormalizedChemical,
  NormalizedGhsData,
  ChemicalLookupResult,
  PubChemFormFields,
} from "./pubchem";

// ─── GHS Classification types ────────────────────────────────────────────────

export type { HPhrase, PPhrase } from "@/lib/ghs/phrases";
export type { GhsPictogram } from "@/lib/ghs/pictograms";
export type { DerivedClassification } from "@/lib/ghs/rules";
export type {
  ClassificationInput,
  ClassificationResult,
  SuggestedClassification,
  ClassificationRationale,
} from "@/lib/ghs/classifier";

/** Standard API error response shape */
export interface ApiError {
  error: string;
  details?: unknown;
}

/** Paginated response wrapper */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}
