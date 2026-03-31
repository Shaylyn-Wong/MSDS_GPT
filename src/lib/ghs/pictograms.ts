// GHS pictogram code to metadata mapping

export interface GhsPictogram {
  code: string;
  name: string;
  svgPath: string;
  description: string;
}

export const GHS_PICTOGRAMS: Record<string, GhsPictogram> = {
  GHS01: { code: "GHS01", name: "Exploding Bomb", svgPath: "/ghs/GHS01.svg", description: "Explosive substances and mixtures" },
  GHS02: { code: "GHS02", name: "Flame", svgPath: "/ghs/GHS02.svg", description: "Flammable substances and mixtures" },
  GHS03: { code: "GHS03", name: "Flame Over Circle", svgPath: "/ghs/GHS03.svg", description: "Oxidizing substances and mixtures" },
  GHS04: { code: "GHS04", name: "Gas Cylinder", svgPath: "/ghs/GHS04.svg", description: "Gases under pressure" },
  GHS05: { code: "GHS05", name: "Corrosion", svgPath: "/ghs/GHS05.svg", description: "Corrosive substances and mixtures" },
  GHS06: { code: "GHS06", name: "Skull and Crossbones", svgPath: "/ghs/GHS06.svg", description: "Acutely toxic substances" },
  GHS07: { code: "GHS07", name: "Exclamation Mark", svgPath: "/ghs/GHS07.svg", description: "Irritant, sensitizer, narcotic, or other hazard" },
  GHS08: { code: "GHS08", name: "Health Hazard", svgPath: "/ghs/GHS08.svg", description: "Carcinogen, mutagen, reproductive toxicant, or organ toxicant" },
  GHS09: { code: "GHS09", name: "Environment", svgPath: "/ghs/GHS09.svg", description: "Hazardous to the aquatic environment" },
};

export function getPictogram(code: string): GhsPictogram | undefined {
  return GHS_PICTOGRAMS[code];
}

export function getPictogramsForHCodes(hCodes: string[]): GhsPictogram[] {
  // Import here would be circular; instead accept pictogram codes directly
  // This is a convenience that deduplicates pictogram codes from a list
  const seen = new Set<string>();
  const result: GhsPictogram[] = [];
  for (const code of hCodes) {
    if (!seen.has(code) && GHS_PICTOGRAMS[code]) {
      seen.add(code);
      result.push(GHS_PICTOGRAMS[code]);
    }
  }
  return result;
}

export function getPictogramsForCodes(codes: string[]): GhsPictogram[] {
  const seen = new Set<string>();
  const result: GhsPictogram[] = [];
  for (const code of codes) {
    if (!seen.has(code) && GHS_PICTOGRAMS[code]) {
      seen.add(code);
      result.push(GHS_PICTOGRAMS[code]);
    }
  }
  return result;
}
