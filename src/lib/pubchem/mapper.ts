import type {
  PubChemCompoundResponse,
  PubChemPropertyRow,
  PubChemViewResponse,
  PubChemViewSection,
  NormalizedChemical,
  NormalizedGhsData,
  PubChemFormFields,
} from "@/types/pubchem";

// ─── CID Extraction ─────────────────────────────────────────────────────────

/** Extract PubChem CID from compound response */
export function extractCidFromCompound(
  response: PubChemCompoundResponse,
): number | null {
  const compound = response.PC_Compounds?.[0];
  return compound?.id?.id?.cid ?? null;
}

// ─── Synonym Extraction ─────────────────────────────────────────────────────

/** Extract synonyms from compound props (label: "IUPAC Name" and others) */
function extractPropValue(
  response: PubChemCompoundResponse,
  label: string,
  name?: string,
): string | undefined {
  const props = response.PC_Compounds?.[0]?.props;
  if (!props) return undefined;

  for (const prop of props) {
    if (
      prop.urn.label === label &&
      (!name || prop.urn.name === name)
    ) {
      return prop.value.sval ?? prop.value.fval?.toString() ?? prop.value.ival?.toString();
    }
  }
  return undefined;
}

// ─── GHS Extraction ─────────────────────────────────────────────────────────

/** Recursively find a section by TOCHeading */
function findSection(
  sections: PubChemViewSection[],
  heading: string,
): PubChemViewSection | undefined {
  for (const section of sections) {
    if (section.TOCHeading === heading) return section;
    if (section.Section) {
      const found = findSection(section.Section, heading);
      if (found) return found;
    }
  }
  return undefined;
}

/** Extract string values from a PUG View section's Information array */
function extractInfoStrings(section: PubChemViewSection): string[] {
  const strings: string[] = [];
  if (!section.Information) return strings;

  for (const info of section.Information) {
    if (info.Value.StringWithMarkup) {
      for (const item of info.Value.StringWithMarkup) {
        if (item.String) strings.push(item.String);
      }
    }
  }
  return strings;
}

/** Extract GHS classification data from PUG View response */
export function extractGhsData(
  viewResponse: PubChemViewResponse,
): NormalizedGhsData | undefined {
  const sections = viewResponse.Record?.Section;
  if (!sections) return undefined;

  const ghsSection = findSection(sections, "GHS Classification");
  if (!ghsSection?.Section) return undefined;

  const pictogramCodes: string[] = [];
  const hazardStatements: string[] = [];
  const precautionaryStatements: string[] = [];
  let signalWord = "";

  for (const sub of ghsSection.Section) {
    const heading = sub.TOCHeading;

    if (heading === "Pictogram(s)") {
      // Pictogram codes are in the markup or string values
      const strings = extractInfoStrings(sub);
      for (const s of strings) {
        // Extract GHS pictogram codes like "GHS05", "GHS07"
        const matches = s.match(/GHS\d{2}/g);
        if (matches) pictogramCodes.push(...matches);
      }
    } else if (heading === "Signal") {
      const strings = extractInfoStrings(sub);
      if (strings.length > 0) signalWord = strings[0];
    } else if (heading === "GHS Hazard Statements") {
      const strings = extractInfoStrings(sub);
      for (const s of strings) {
        // Extract H-codes like "H302", "H315+H320"
        const matches = s.match(/H\d{3}(?:\+H\d{3})*/g);
        if (matches) hazardStatements.push(...matches);
      }
    } else if (heading === "Precautionary Statement Codes") {
      const strings = extractInfoStrings(sub);
      for (const s of strings) {
        const matches = s.match(/P\d{3}(?:\+P\d{3})*/g);
        if (matches) precautionaryStatements.push(...matches);
      }
    }
  }

  // Only return if we actually found some data
  if (
    pictogramCodes.length === 0 &&
    hazardStatements.length === 0 &&
    !signalWord
  ) {
    return undefined;
  }

  return {
    pictogramCodes: [...new Set(pictogramCodes)],
    signalWord,
    hazardStatements: [...new Set(hazardStatements)],
    precautionaryStatements: [...new Set(precautionaryStatements)],
  };
}

// ─── Main Mapper ────────────────────────────────────────────────────────────

/** Transform raw PubChem responses into a NormalizedChemical */
export function mapCompoundResponse(
  compound: PubChemCompoundResponse,
  properties: PubChemPropertyRow,
  ghsView: PubChemViewResponse | null,
): NormalizedChemical {
  const cid = extractCidFromCompound(compound) ?? properties.CID;

  // Extract synonyms from compound props
  const synonyms: string[] = [];
  const iupacTraditional = extractPropValue(compound, "IUPAC Name", "Preferred");
  const iupacAllowed = extractPropValue(compound, "IUPAC Name", "Allowed");
  const iupacCas = extractPropValue(compound, "IUPAC Name", "CAS-like Style");
  if (iupacTraditional) synonyms.push(iupacTraditional);
  if (iupacAllowed && !synonyms.includes(iupacAllowed)) synonyms.push(iupacAllowed);
  if (iupacCas && !synonyms.includes(iupacCas)) synonyms.push(iupacCas);

  // Physical properties from PUG View (if available)
  const physicalProperties: Record<string, string> = {};

  if (ghsView?.Record?.Section) {
    const physSection = findSection(
      ghsView.Record.Section,
      "Chemical and Physical Properties",
    );
    if (physSection?.Section) {
      const expSection = findSection(
        physSection.Section,
        "Experimental Properties",
      );
      if (expSection?.Section) {
        for (const sub of expSection.Section) {
          const values = extractInfoStrings(sub);
          if (values.length === 0) continue;
          const val = values[0];

          switch (sub.TOCHeading) {
            case "Boiling Point":
              physicalProperties.boilingPoint = val;
              break;
            case "Melting Point":
              physicalProperties.meltingPoint = val;
              break;
            case "Flash Point":
              physicalProperties.flashPoint = val;
              break;
            case "Density":
              physicalProperties.density = val;
              break;
            case "Solubility":
              physicalProperties.solubility = val;
              break;
            case "Vapor Pressure":
              physicalProperties.vaporPressure = val;
              break;
            case "Auto-Ignition":
            case "Autoignition Temperature":
              physicalProperties.autoIgnitionTemp = val;
              break;
            case "Decomposition":
              physicalProperties.decompositionTemp = val;
              break;
            case "Viscosity":
              physicalProperties.viscosity = val;
              break;
            case "LogP":
            case "Partition Coefficient":
              physicalProperties.partitionCoefficient = val;
              break;
            case "pH":
              physicalProperties.pH = val;
              break;
            case "Color/Form":
            case "Physical Description":
              // Try to extract color and physical state
              physicalProperties.physicalState = val;
              break;
          }
        }
      }
    }
  }

  const ghs = ghsView ? extractGhsData(ghsView) : undefined;

  return {
    cid,
    name: properties.IUPACName ?? extractPropValue(compound, "IUPAC Name", "Preferred") ?? "",
    iupacName: properties.IUPACName,
    molecularFormula: properties.MolecularFormula,
    molecularWeight: properties.MolecularWeight,
    inchiKey: properties.InChIKey,
    synonyms,
    physicalProperties,
    ghsClassification: ghs,
    source: "pubchem",
    fetchedAt: new Date().toISOString(),
  };
}

// ─── Form Field Mapping ─────────────────────────────────────────────────────

/** Map NormalizedChemical to product form field values */
export function mapToFormFields(chemical: NormalizedChemical): PubChemFormFields {
  return {
    identity: {
      name: chemical.name,
      molecularFormula: chemical.molecularFormula,
      synonyms: chemical.synonyms.slice(0, 5).join(", "),
    },
    properties: {
      ...(chemical.molecularWeight != null
        ? { molecularWeight: chemical.molecularWeight.toString() }
        : {}),
      ...chemical.physicalProperties,
    },
  };
}
