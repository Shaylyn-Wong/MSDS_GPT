// ─── Confidence ────────────────────────────────────────────────────────────

export type ConfidenceLevel = "high" | "medium" | "low";

export interface ExtractedField<T> {
  value: T;
  confidence: ConfidenceLevel;
}

// ─── Extraction Result ─────────────────────────────────────────────────────

export interface ExtractedComposition {
  name: string;
  casNumber?: string;
  percentage: number;
  role?: string;
}

export interface ExtractedClassification {
  hazardClass: string;
  hazardCategory: string;
  hazardStatement: string;
  precautionaryStatement: string;
  pictogramCodes: string[];
  signalWord: string;
}

export interface ExtractedProperty {
  propertyName: string;
  value: string;
  unit?: string;
}

export interface ExtractionResult {
  productName: ExtractedField<string>;
  casNumber: ExtractedField<string | null>;
  molecularFormula: ExtractedField<string | null>;
  synonyms: ExtractedField<string[]>;
  composition: ExtractedField<ExtractedComposition[]>;
  hazardClassifications: ExtractedField<ExtractedClassification[]>;
  physicalProperties: ExtractedField<ExtractedProperty[]>;
  // Sections 4–15 (keyed text fields mapped to chemicalProperty rows)
  firstAidMeasures?: ExtractedField<Record<string, string>>;
  firefightingMeasures?: ExtractedField<Record<string, string>>;
  accidentalRelease?: ExtractedField<Record<string, string>>;
  handlingStorage?: ExtractedField<Record<string, string>>;
  exposureControls?: ExtractedField<Record<string, string>>;
  stabilityReactivity?: ExtractedField<Record<string, string>>;
  toxicologicalInfo?: ExtractedField<Record<string, string>>;
  ecologicalInfo?: ExtractedField<Record<string, string>>;
  disposalConsiderations?: ExtractedField<Record<string, string>>;
  transportInfo?: ExtractedField<Record<string, string>>;
  regulatoryInfo?: ExtractedField<Record<string, string>>;
}

// ─── Gap-Fill Context ─────────────────────────────────────────────────────

export interface GapFillContext {
  productName: string;
  casNumber?: string;
  composition: ExtractedComposition[];
  hazardClassifications: ExtractedClassification[];
  knownProperties: ExtractedProperty[];
  missingSections: string[];
}

// ─── LLM Provider Interface ────────────────────────────────────────────────

export interface LLMProvider {
  extract(text: string): Promise<ExtractionResult>;
  fillGaps(context: GapFillContext): Promise<Partial<ExtractionResult>>;
}

// ─── Job Types ─────────────────────────────────────────────────────────────

export interface ExtractionJobPayload {
  s3Key: string;
  originalFilename: string;
  mimeType: string;
  productId: string;
  userId: string;
  orgId: string;
}

export type ExtractionJobStatus =
  | "waiting"
  | "active"
  | "completed"
  | "failed";

export interface ExtractionJobResponse {
  jobId: string;
  status: ExtractionJobStatus;
  result?: ExtractionResult;
  error?: string;
  progress?: number;
}
