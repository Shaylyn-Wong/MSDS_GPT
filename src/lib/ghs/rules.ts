// GHS classification rules — signal word resolution, pictogram precedence, H-code derivation

import type { RegulationType, SignalWord } from "@/types";
import { H_PHRASES, H_TO_P_MAP, type HPhrase } from "./phrases";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DerivedClassification {
  hazardClass: string;
  hazardCategory: string;
  hazardStatement: string;
  precautionaryStatement: string;
  pictogramCodes: string[];
  signalWord: SignalWord;
  sourceHCodes: string[];
}

// ---------------------------------------------------------------------------
// Signal word resolution — DANGER > WARNING > NONE
// ---------------------------------------------------------------------------

const SIGNAL_WORD_PRIORITY: Record<string, number> = {
  DANGER: 3,
  WARNING: 2,
  NONE: 1,
};

export function resolveSignalWord(
  words: (SignalWord | string)[],
): SignalWord {
  if (words.length === 0) return "NONE" as SignalWord;

  let highest: SignalWord = "NONE" as SignalWord;
  let highestPriority = 0;

  for (const w of words) {
    const priority = SIGNAL_WORD_PRIORITY[w] ?? 0;
    if (priority > highestPriority) {
      highestPriority = priority;
      highest = w as SignalWord;
    }
  }

  return highest;
}

// ---------------------------------------------------------------------------
// Pictogram precedence (GHS Rev.10 Section 1.4.10.5.3.3)
// ---------------------------------------------------------------------------
// - GHS06 (skull) takes precedence over GHS07 (exclamation) for acute toxicity
// - GHS05 (corrosion) takes precedence over GHS07 for skin/eye
// - GHS08 (health hazard) takes precedence over GHS07 for respiratory sensitization

export function resolvePictogramPrecedence(codes: string[]): string[] {
  const codeSet = new Set(codes);

  // If GHS06 is present, remove GHS07 (skull takes priority over exclamation mark)
  if (codeSet.has("GHS06") && codeSet.has("GHS07")) {
    codeSet.delete("GHS07");
  }

  // If GHS05 is present, remove GHS07 (corrosion takes priority over exclamation mark)
  if (codeSet.has("GHS05") && codeSet.has("GHS07")) {
    codeSet.delete("GHS07");
  }

  // If GHS08 is present, remove GHS07 for respiratory sensitization
  if (codeSet.has("GHS08") && codeSet.has("GHS07")) {
    codeSet.delete("GHS07");
  }

  // Sort for consistent ordering (GHS01 through GHS09)
  return Array.from(codeSet).sort();
}

// ---------------------------------------------------------------------------
// Derive classifications from a set of H-codes
// ---------------------------------------------------------------------------

export function deriveClassificationFromHCodes(
  hCodes: string[],
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _regulation: RegulationType,
): DerivedClassification[] {
  // Group H-codes by hazard class to produce one classification per class
  const classMap = new Map<
    string,
    { phrase: HPhrase; codes: string[] }
  >();

  for (const code of hCodes) {
    const phrase = H_PHRASES[code];
    if (!phrase) continue;

    const key = phrase.hazardClass;
    const existing = classMap.get(key);
    if (existing) {
      existing.codes.push(code);
      // Keep the most severe category (lowest number / highest priority)
      if (
        SIGNAL_WORD_PRIORITY[phrase.signalWord] >
        SIGNAL_WORD_PRIORITY[existing.phrase.signalWord]
      ) {
        existing.phrase = phrase;
      }
    } else {
      classMap.set(key, { phrase, codes: [code] });
    }
  }

  const results: DerivedClassification[] = [];

  for (const [, { phrase, codes }] of classMap) {
    // Collect all H-statement texts for this hazard class
    const hStatementParts = codes
      .map((c) => {
        const p = H_PHRASES[c];
        return p ? `${c}: ${p.text}` : c;
      })
      .join("; ");

    // Derive P-codes from all H-codes in this class
    const pCodeSet = new Set<string>();
    for (const hCode of codes) {
      const pCodes = H_TO_P_MAP[hCode] ?? [];
      for (const pc of pCodes) pCodeSet.add(pc);
    }
    const pStatementParts = Array.from(pCodeSet)
      .sort()
      .join(", ");

    // Collect pictograms from all H-codes in this class
    const pictogramSet = new Set<string>();
    for (const hCode of codes) {
      const p = H_PHRASES[hCode];
      if (p) {
        for (const pic of p.pictograms) pictogramSet.add(pic);
      }
    }

    results.push({
      hazardClass: phrase.hazardClass,
      hazardCategory: phrase.hazardCategory,
      hazardStatement: hStatementParts,
      precautionaryStatement: pStatementParts,
      pictogramCodes: Array.from(pictogramSet).sort(),
      signalWord: phrase.signalWord as SignalWord,
      sourceHCodes: codes,
    });
  }

  return results;
}
