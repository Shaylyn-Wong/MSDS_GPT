// ─── Raw PubChem API Response Types ─────────────────────────────────────────

/** PubChem Autocomplete API response */
export interface PubChemAutocompleteResponse {
  dictionary_terms: {
    compound: string[];
  };
}

/** PubChem Compound JSON (from /compound/name/{cas}/JSON) */
export interface PubChemCompoundResponse {
  PC_Compounds: PubChemCompound[];
}

export interface PubChemCompound {
  id: { id: { cid: number } };
  props?: PubChemProp[];
}

export interface PubChemProp {
  urn: {
    label: string;
    name?: string;
    datatype?: number;
    source?: string;
  };
  value: {
    sval?: string;
    fval?: number;
    ival?: number;
  };
}

/** PubChem Property API response (from /compound/cid/{cid}/property/...) */
export interface PubChemPropertyResponse {
  PropertyTable: {
    Properties: PubChemPropertyRow[];
  };
}

export interface PubChemPropertyRow {
  CID: number;
  MolecularFormula?: string;
  MolecularWeight?: number;
  IUPACName?: string;
  InChIKey?: string;
}

/** PubChem PUG View response (for GHS data) */
export interface PubChemViewResponse {
  Record: {
    RecordType: string;
    RecordNumber: number;
    Section: PubChemViewSection[];
  };
}

export interface PubChemViewSection {
  TOCHeading: string;
  Description?: string;
  Section?: PubChemViewSection[];
  Information?: PubChemViewInformation[];
}

export interface PubChemViewInformation {
  Name?: string;
  Description?: string;
  Value: {
    StringWithMarkup?: Array<{ String: string; Markup?: unknown[] }>;
    Number?: number[];
  };
}

// ─── Normalized Application Types ───────────────────────────────────────────

/** GHS hazard classification data extracted from PubChem */
export interface NormalizedGhsData {
  pictogramCodes: string[];
  signalWord: string;
  hazardStatements: string[];
  precautionaryStatements: string[];
}

/** Normalized chemical data stored in ChemicalCache.responseJson and returned to UI */
export interface NormalizedChemical {
  cid: number;
  name: string;
  iupacName?: string;
  casNumber?: string;
  molecularFormula?: string;
  molecularWeight?: number;
  inchiKey?: string;
  synonyms: string[];
  physicalProperties: Record<string, string>;
  ghsClassification?: NormalizedGhsData;
  source: "pubchem";
  fetchedAt: string;
}

/** Full chemical lookup result returned by /api/chemicals/[cas] */
export interface ChemicalLookupResult {
  found: boolean;
  chemical?: NormalizedChemical;
  cached: boolean;
  error?: string;
}

/** Mapped form fields from PubChem data */
export interface PubChemFormFields {
  identity: {
    name?: string;
    molecularFormula?: string;
    synonyms?: string;
  };
  properties: Record<string, string>;
}
