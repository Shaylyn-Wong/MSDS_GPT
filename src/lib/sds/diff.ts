import type { SdsContentJson } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface FieldChange {
  field: string;
  oldValue: unknown;
  newValue: unknown;
}

export interface SectionDiff {
  sectionKey: string;
  sectionTitle: string;
  status: "unchanged" | "modified" | "added" | "removed";
  changes: FieldChange[];
}

export interface SdsDiffResult {
  sections: SectionDiff[];
  summary: {
    added: number;
    removed: number;
    modified: number;
    unchanged: number;
  };
}

// ─── Section Key → Title Map ───────────────────────────────────────────────

const SECTION_TITLES: Record<string, string> = {
  section1_identification: "1. Identification",
  section2_hazardIdentification: "2. Hazard Identification",
  section3_composition: "3. Composition / Information on Ingredients",
  section4_firstAidMeasures: "4. First-Aid Measures",
  section5_firefightingMeasures: "5. Firefighting Measures",
  section6_accidentalRelease: "6. Accidental Release Measures",
  section7_handlingAndStorage: "7. Handling and Storage",
  section8_exposureControls: "8. Exposure Controls / PPE",
  section9_physicalChemicalProperties: "9. Physical and Chemical Properties",
  section10_stabilityReactivity: "10. Stability and Reactivity",
  section11_toxicologicalInfo: "11. Toxicological Information",
  section12_ecologicalInfo: "12. Ecological Information",
  section13_disposalConsiderations: "13. Disposal Considerations",
  section14_transportInfo: "14. Transport Information",
  section15_regulatoryInfo: "15. Regulatory Information",
  section16_otherInfo: "16. Other Information",
};

const SECTION_KEYS = Object.keys(SECTION_TITLES);

// ─── Helpers ───────────────────────────────────────────────────────────────

function serialize(value: unknown): string {
  return JSON.stringify(value) ?? "undefined";
}

function diffFields(
  older: Record<string, unknown>,
  newer: Record<string, unknown>,
): FieldChange[] {
  const changes: FieldChange[] = [];
  const allKeys = new Set([...Object.keys(older), ...Object.keys(newer)]);

  for (const key of allKeys) {
    const oldVal = older[key];
    const newVal = newer[key];

    if (serialize(oldVal) !== serialize(newVal)) {
      changes.push({ field: key, oldValue: oldVal, newValue: newVal });
    }
  }

  return changes;
}

// ─── Main Diff Function ────────────────────────────────────────────────────

export function diffSdsContent(
  older: SdsContentJson,
  newer: SdsContentJson,
): SdsDiffResult {
  const sections: SectionDiff[] = [];
  const summary = { added: 0, removed: 0, modified: 0, unchanged: 0 };

  for (const key of SECTION_KEYS) {
    const title = SECTION_TITLES[key];
    const oldSection = (older as Record<string, unknown>)[key] as
      | Record<string, unknown>
      | undefined;
    const newSection = (newer as Record<string, unknown>)[key] as
      | Record<string, unknown>
      | undefined;

    if (!oldSection && !newSection) {
      sections.push({
        sectionKey: key,
        sectionTitle: title,
        status: "unchanged",
        changes: [],
      });
      summary.unchanged++;
      continue;
    }

    if (!oldSection && newSection) {
      sections.push({
        sectionKey: key,
        sectionTitle: title,
        status: "added",
        changes: Object.entries(newSection).map(([field, value]) => ({
          field,
          oldValue: undefined,
          newValue: value,
        })),
      });
      summary.added++;
      continue;
    }

    if (oldSection && !newSection) {
      sections.push({
        sectionKey: key,
        sectionTitle: title,
        status: "removed",
        changes: Object.entries(oldSection).map(([field, value]) => ({
          field,
          oldValue: value,
          newValue: undefined,
        })),
      });
      summary.removed++;
      continue;
    }

    // Both exist — compare fields
    const changes = diffFields(oldSection!, newSection!);
    const status = changes.length > 0 ? "modified" : "unchanged";

    sections.push({
      sectionKey: key,
      sectionTitle: title,
      status,
      changes,
    });

    if (status === "modified") summary.modified++;
    else summary.unchanged++;
  }

  return { sections, summary };
}
