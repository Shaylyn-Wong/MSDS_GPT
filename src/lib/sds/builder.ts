// SDS content builder — assembles 16-section SdsContentJson from product data

import type {
  Product,
  HazardClassification,
  ChemicalProperty,
  Organization,
  RegulationType,
  SdsContentJson,
  OrganizationSettings,
  CompositionComponent,
} from "@/types";
import { GHS_PICTOGRAMS } from "@/lib/ghs/pictograms";
import { P_PHRASES } from "@/lib/ghs/phrases";
import { getFieldLabel } from "@/lib/validations/product-form";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface BuilderInput {
  product: Product & {
    hazardClassifications: HazardClassification[];
    chemicalProperties: ChemicalProperty[];
    organization: Organization;
  };
  regulationType: RegulationType;
  language: string;
  version: number;
}

interface PictogramData {
  code: string;
  name: string;
  svgPath: string;
  description: string;
}

interface ParsedPhrase {
  code: string;
  text: string;
}

interface PropertyEntry {
  name: string;
  label: string;
  value: string;
  unit: string | null;
}

// ─── China GB Labels ────────────────────────────────────────────────────────

const CHINA_GB_SECTION_TITLES: Record<string, string> = {
  section1: "第1部分 化学品及企业标识",
  section2: "第2部分 危险性概述",
  section3: "第3部分 成分/组成信息",
  section4: "第4部分 急救措施",
  section5: "第5部分 消防措施",
  section6: "第6部分 泄漏应急处理",
  section7: "第7部分 操作处置与储存",
  section8: "第8部分 接触控制/个体防护",
  section9: "第9部分 理化特性",
  section10: "第10部分 稳定性和反应性",
  section11: "第11部分 毒理学信息",
  section12: "第12部分 生态学信息",
  section13: "第13部分 废弃处置",
  section14: "第14部分 运输信息",
  section15: "第15部分 法规信息",
  section16: "第16部分 其他信息",
};

const CHINA_GB_FIELD_LABELS: Record<string, string> = {
  productName: "化学品中文名称",
  casNumber: "CAS号",
  molecularFormula: "分子式",
  synonyms: "别名",
  supplierName: "供应商名称",
  supplierAddress: "供应商地址",
  supplierPhone: "电话",
  supplierEmail: "电子邮件",
  emergencyPhone: "应急电话",
  signalWord: "信号词",
  hazardStatements: "危险性说明",
  precautionaryStatements: "防范说明",
  pictograms: "象形图",
  componentName: "组分名称",
  percentage: "含量(%)",
  noDataAvailable: "无可用数据",
  danger: "危险",
  warning: "警告",
  revisionDate: "修订日期",
  version: "版本",
  regulation: "法规",
};

// ─── Regulation labels ──────────────────────────────────────────────────────

const REGULATION_FULL_LABELS: Record<string, string> = {
  OSHA_HAZCOM_2012: "OSHA Hazard Communication Standard (29 CFR 1910.1200)",
  EU_CLP: "Regulation (EC) No 1272/2008 (CLP)",
  CHINA_GB: "GB/T 16483-2008",
  GHS_REV10: "Globally Harmonized System of Classification and Labelling of Chemicals, Revision 10",
};

// ─── Section title defaults ─────────────────────────────────────────────────

const DEFAULT_SECTION_TITLES: Record<string, string> = {
  section1: "Identification of the substance/mixture and of the company/undertaking",
  section2: "Hazards identification",
  section3: "Composition/information on ingredients",
  section4: "First-aid measures",
  section5: "Fire-fighting measures",
  section6: "Accidental release measures",
  section7: "Handling and storage",
  section8: "Exposure controls/personal protection",
  section9: "Physical and chemical properties",
  section10: "Stability and reactivity",
  section11: "Toxicological information",
  section12: "Ecological information",
  section13: "Disposal considerations",
  section14: "Transport information",
  section15: "Regulatory information",
  section16: "Other information",
};

const OSHA_SECTION_TITLES: Record<string, string> = {
  ...DEFAULT_SECTION_TITLES,
  section1: "Identification",
  section2: "Hazard(s) identification",
  section3: "Composition/information on ingredients",
};

const EU_CLP_SECTION_TITLES: Record<string, string> = {
  ...DEFAULT_SECTION_TITLES,
  section1: "Identification of the substance/mixture and of the company/undertaking",
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function getProperty(
  properties: ChemicalProperty[],
  name: string,
): string | undefined {
  const prop = properties.find((p) => p.propertyName === name);
  return prop ? prop.value : undefined;
}

function getPropertyWithUnit(
  properties: ChemicalProperty[],
  name: string,
): { value: string; unit: string | null } | undefined {
  const prop = properties.find((p) => p.propertyName === name);
  return prop ? { value: prop.value, unit: prop.unit } : undefined;
}

function getHandlingProperty(
  properties: ChemicalProperty[],
  name: string,
): string | undefined {
  return getProperty(properties, `handling.${name}`);
}

function getPhysicalProperties(properties: ChemicalProperty[]): PropertyEntry[] {
  return properties
    .filter((p) => !p.propertyName.startsWith("handling."))
    .map((p) => ({
      name: p.propertyName,
      label: getFieldLabel(p.propertyName),
      value: p.value,
      unit: p.unit,
    }));
}

function resolvePictograms(codes: string[]): PictogramData[] {
  const seen = new Set<string>();
  const result: PictogramData[] = [];
  for (const code of codes) {
    if (!seen.has(code) && GHS_PICTOGRAMS[code]) {
      seen.add(code);
      result.push(GHS_PICTOGRAMS[code]);
    }
  }
  return result;
}

function parseHStatements(classifications: HazardClassification[]): ParsedPhrase[] {
  const seen = new Set<string>();
  const result: ParsedPhrase[] = [];
  for (const c of classifications) {
    // hazardStatement format: "H225: Highly flammable liquid and vapour"
    const match = c.hazardStatement.match(/^(H\d+):\s*(.+)$/);
    if (match && !seen.has(match[1])) {
      seen.add(match[1]);
      result.push({ code: match[1], text: match[2] });
    } else if (!match && !seen.has(c.hazardStatement)) {
      seen.add(c.hazardStatement);
      result.push({ code: "", text: c.hazardStatement });
    }
  }
  return result;
}

function parsePStatements(classifications: HazardClassification[]): {
  prevention: ParsedPhrase[];
  response: ParsedPhrase[];
  storage: ParsedPhrase[];
  disposal: ParsedPhrase[];
  general: ParsedPhrase[];
} {
  const seen = new Set<string>();
  const groups = {
    prevention: [] as ParsedPhrase[],
    response: [] as ParsedPhrase[],
    storage: [] as ParsedPhrase[],
    disposal: [] as ParsedPhrase[],
    general: [] as ParsedPhrase[],
  };

  for (const c of classifications) {
    const codes = c.precautionaryStatement.split(",").map((s) => s.trim());
    for (const code of codes) {
      if (!code || seen.has(code)) continue;
      seen.add(code);
      const phrase = P_PHRASES[code];
      if (phrase) {
        groups[phrase.type].push({ code: phrase.code, text: phrase.text });
      } else {
        groups.general.push({ code, text: code });
      }
    }
  }

  return groups;
}

function getSectionTitles(
  regulationType: RegulationType,
): Record<string, string> {
  switch (regulationType) {
    case "OSHA_HAZCOM_2012":
      return OSHA_SECTION_TITLES;
    case "EU_CLP":
      return EU_CLP_SECTION_TITLES;
    case "CHINA_GB":
      return CHINA_GB_SECTION_TITLES;
    default:
      return DEFAULT_SECTION_TITLES;
  }
}

function formatSignalWord(
  signalWord: string,
  regulationType: RegulationType,
): string {
  if (signalWord === "NONE") return "";
  const word = signalWord === "DANGER" ? "Danger" : "Warning";
  if (regulationType === "CHINA_GB") {
    return signalWord === "DANGER" ? "危险" : "警告";
  }
  return word;
}

const NO_DATA = "No data available";
const NO_DATA_ZH = "无可用数据";

function noData(regulationType: RegulationType): string {
  return regulationType === "CHINA_GB" ? NO_DATA_ZH : NO_DATA;
}

// ─── Main Builder ───────────────────────────────────────────────────────────

export function buildSdsContent(input: BuilderInput): SdsContentJson {
  const { product, regulationType, language, version } = input;
  const { hazardClassifications, chemicalProperties, organization } = product;
  const orgSettings = (organization.settingsJson as OrganizationSettings) ?? {};
  const titles = getSectionTitles(regulationType);
  const nd = noData(regulationType);
  const composition = (product.compositionJson as unknown as CompositionComponent[]) ?? [];

  // Resolve overall hazard data
  const allPictogramCodes = hazardClassifications.flatMap((c) => c.pictogramCodes);
  const pictograms = resolvePictograms(allPictogramCodes);
  const hStatements = parseHStatements(hazardClassifications);
  const pStatements = parsePStatements(hazardClassifications);

  // Determine overall signal word
  const hasSignalWord = hazardClassifications.some(
    (c) => c.signalWord !== "NONE",
  );
  const overallSignalWord = hazardClassifications.some(
    (c) => c.signalWord === "DANGER",
  )
    ? "DANGER"
    : hazardClassifications.some((c) => c.signalWord === "WARNING")
      ? "WARNING"
      : "NONE";

  // China GB labels injection
  const labels =
    regulationType === "CHINA_GB"
      ? { ...CHINA_GB_SECTION_TITLES, ...CHINA_GB_FIELD_LABELS }
      : undefined;

  return {
    section1_identification: {
      sectionTitle: titles.section1,
      productName: product.name,
      casNumber: product.casNumber ?? nd,
      molecularFormula: product.molecularFormula ?? nd,
      synonyms: product.synonyms.length > 0 ? product.synonyms.join(", ") : nd,
      recommendedUse: getProperty(chemicalProperties, "intendedUse") ?? nd,
      restrictionsOnUse: nd,
      supplierName: getProperty(chemicalProperties, "supplier.name") ?? organization.name,
      supplierAddress: getProperty(chemicalProperties, "supplier.address") ?? orgSettings.companyAddress ?? nd,
      supplierPhone: getProperty(chemicalProperties, "supplier.phone") ?? orgSettings.companyPhone ?? nd,
      supplierFax: getProperty(chemicalProperties, "supplier.fax") ?? orgSettings.companyFax ?? "",
      supplierEmail: getProperty(chemicalProperties, "supplier.email") ?? orgSettings.companyEmail ?? nd,
      supplierWebsite: getProperty(chemicalProperties, "supplier.website") ?? orgSettings.website ?? "",
      emergencyPhone: getProperty(chemicalProperties, "supplier.emergencyPhone") ?? orgSettings.emergencyPhone ?? nd,
      // OSHA-specific
      ...(regulationType === "OSHA_HAZCOM_2012" && {
        employerNote:
          "This Safety Data Sheet is prepared in accordance with OSHA Hazard Communication Standard, 29 CFR 1910.1200.",
      }),
      // EU CLP-specific
      ...(regulationType === "EU_CLP" && {
        ufi: nd,
        annex2Note:
          "Safety Data Sheet prepared in accordance with Annex II to Regulation (EC) No 1907/2006 (REACH), as amended.",
      }),
      // China GB-specific
      ...(regulationType === "CHINA_GB" && {
        gbNote: "本安全数据表依据GB/T 16483-2008编制。",
      }),
      labels,
    } as Record<string, unknown>,

    section2_hazardIdentification: {
      sectionTitle: titles.section2,
      signalWord: formatSignalWord(overallSignalWord, regulationType),
      signalWordRaw: overallSignalWord,
      hasSignalWord,
      pictograms,
      hazardStatements: hStatements,
      precautionaryStatements: pStatements,
      hasClassifications: hazardClassifications.length > 0,
      classifications: hazardClassifications.map((c) => ({
        hazardClass: c.hazardClass,
        hazardCategory: c.hazardCategory,
        hazardStatement: c.hazardStatement,
        precautionaryStatement: c.precautionaryStatement,
        pictogramCodes: c.pictogramCodes,
        signalWord: c.signalWord,
      })),
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section3_composition: {
      sectionTitle: titles.section3,
      isMixture: composition.length > 1,
      isSubstance: composition.length <= 1,
      components: composition.map((c) => ({
        name: c.name,
        casNumber: c.casNumber ?? nd,
        percentage: c.percentage,
        role: c.role ?? "",
      })),
      productCas: product.casNumber ?? nd,
      productFormula: product.molecularFormula ?? nd,
      hasComposition: composition.length > 0,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section4_firstAidMeasures: {
      sectionTitle: titles.section4,
      inhalation:
        getHandlingProperty(chemicalProperties, "firstAidInhalation") ??
        "Move to fresh air. If breathing is difficult, give oxygen. Get medical attention if symptoms persist.",
      skinContact:
        getHandlingProperty(chemicalProperties, "firstAidSkin") ??
        "Remove contaminated clothing. Wash skin with soap and water. Get medical attention if irritation persists.",
      eyeContact:
        getHandlingProperty(chemicalProperties, "firstAidEyes") ??
        "Rinse cautiously with water for several minutes. Remove contact lenses if present. Get medical attention.",
      ingestion:
        getHandlingProperty(chemicalProperties, "firstAidIngestion") ??
        "Rinse mouth. Do NOT induce vomiting. Get medical attention immediately.",
      symptoms:
        getProperty(chemicalProperties, "routesOfExposure") ?? nd,
      medicalAttention:
        getHandlingProperty(chemicalProperties, "medicalAttention") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section5_firefightingMeasures: {
      sectionTitle: titles.section5,
      extinguishingMedia:
        getHandlingProperty(chemicalProperties, "extinguishingMedia") ??
        "Use water spray, alcohol-resistant foam, dry chemical, or carbon dioxide.",
      unsuitable:
        getHandlingProperty(chemicalProperties, "unsuitableMedia") ?? nd,
      hazards:
        getHandlingProperty(chemicalProperties, "fireHazards") ?? nd,
      flashPoint: getPropertyWithUnit(chemicalProperties, "flashPoint") ?? null,
      autoIgnitionTemp:
        getPropertyWithUnit(chemicalProperties, "autoIgnitionTemp") ?? null,
      flammabilityLimits:
        getProperty(chemicalProperties, "flammabilityLimits") ?? nd,
      protectiveEquipment:
        getHandlingProperty(chemicalProperties, "fireProtectiveEquipment") ??
        "Wear self-contained breathing apparatus and full protective clothing.",
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section6_accidentalRelease: {
      sectionTitle: titles.section6,
      personalPrecautions:
        getHandlingProperty(chemicalProperties, "spillPersonalPrecautions") ??
        "Evacuate area. Ensure adequate ventilation. Use personal protective equipment.",
      environmentalPrecautions:
        getHandlingProperty(chemicalProperties, "spillEnvironmentalPrecautions") ??
        "Prevent entry into drains, sewers, and waterways.",
      containment:
        getHandlingProperty(chemicalProperties, "spillContainment") ??
        "Contain spill. Absorb with inert material. Collect for disposal.",
      cleanup:
        getHandlingProperty(chemicalProperties, "spillCleanup") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section7_handlingAndStorage: {
      sectionTitle: titles.section7,
      handlingPrecautions:
        getHandlingProperty(chemicalProperties, "handlingPrecautions") ?? nd,
      storageConditions:
        getHandlingProperty(chemicalProperties, "storageConditions") ?? nd,
      incompatibleMaterials:
        getHandlingProperty(chemicalProperties, "incompatibleMaterials") ?? nd,
      specificEndUses: getProperty(chemicalProperties, "intendedUse") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section8_exposureControls: {
      sectionTitle: titles.section8,
      occupationalExposureLimits:
        getHandlingProperty(chemicalProperties, "occupationalExposureLimits") ?? nd,
      engineeringControls:
        getHandlingProperty(chemicalProperties, "engineeringControls") ?? nd,
      ppe: getHandlingProperty(chemicalProperties, "ppe") ?? nd,
      respiratoryProtection:
        getHandlingProperty(chemicalProperties, "respiratoryProtection") ?? nd,
      handProtection:
        getHandlingProperty(chemicalProperties, "handProtection") ?? nd,
      eyeProtection:
        getHandlingProperty(chemicalProperties, "eyeProtection") ?? nd,
      skinProtection:
        getHandlingProperty(chemicalProperties, "skinProtection") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section9_physicalChemicalProperties: {
      sectionTitle: titles.section9,
      physicalState: getProperty(chemicalProperties, "physicalState") ?? nd,
      color: getProperty(chemicalProperties, "color") ?? nd,
      odor: getProperty(chemicalProperties, "odor") ?? nd,
      meltingPoint: getPropertyWithUnit(chemicalProperties, "meltingPoint") ?? null,
      boilingPoint: getPropertyWithUnit(chemicalProperties, "boilingPoint") ?? null,
      flashPoint: getPropertyWithUnit(chemicalProperties, "flashPoint") ?? null,
      density: getPropertyWithUnit(chemicalProperties, "density") ?? null,
      solubility: getProperty(chemicalProperties, "solubility") ?? nd,
      pH: getProperty(chemicalProperties, "pH") ?? nd,
      vaporPressure:
        getPropertyWithUnit(chemicalProperties, "vaporPressure") ?? null,
      autoIgnitionTemp:
        getPropertyWithUnit(chemicalProperties, "autoIgnitionTemp") ?? null,
      decompositionTemp:
        getPropertyWithUnit(chemicalProperties, "decompositionTemp") ?? null,
      viscosity: getPropertyWithUnit(chemicalProperties, "viscosity") ?? null,
      partitionCoefficient:
        getProperty(chemicalProperties, "partitionCoefficient") ?? nd,
      evaporationRate: getProperty(chemicalProperties, "evaporationRate") ?? nd,
      allProperties: getPhysicalProperties(chemicalProperties),
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section10_stabilityReactivity: {
      sectionTitle: titles.section10,
      stability: getHandlingProperty(chemicalProperties, "stability") ?? nd,
      conditionsToAvoid:
        getHandlingProperty(chemicalProperties, "conditionsToAvoid") ?? nd,
      incompatibleMaterials:
        getHandlingProperty(chemicalProperties, "incompatibleMaterials") ?? nd,
      hazardousDecomposition:
        getHandlingProperty(chemicalProperties, "hazardousDecomposition") ?? nd,
      hazardousPolymerization:
        getHandlingProperty(chemicalProperties, "hazardousPolymerization") ??
        "Will not occur.",
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section11_toxicologicalInfo: {
      sectionTitle: titles.section11,
      routesOfExposure:
        getHandlingProperty(chemicalProperties, "routesOfExposure") ??
        getProperty(chemicalProperties, "routesOfExposure") ?? nd,
      acuteToxicity:
        getHandlingProperty(chemicalProperties, "acuteToxicity") ??
        getProperty(chemicalProperties, "acuteToxicity") ?? nd,
      oralToxicity: getProperty(chemicalProperties, "oralToxicity") ?? nd,
      chronicEffects:
        getHandlingProperty(chemicalProperties, "chronicEffects") ??
        getProperty(chemicalProperties, "chronicEffects") ?? nd,
      carcinogenicity:
        getHandlingProperty(chemicalProperties, "carcinogenicity") ??
        getProperty(chemicalProperties, "carcinogenicity") ?? nd,
      reproductiveToxicity:
        getHandlingProperty(chemicalProperties, "reproductiveToxicity") ??
        getProperty(chemicalProperties, "reproductiveToxicity") ?? nd,
      sensitization:
        getHandlingProperty(chemicalProperties, "sensitization") ??
        getProperty(chemicalProperties, "sensitization") ?? nd,
      noael: getProperty(chemicalProperties, "noael") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section12_ecologicalInfo: {
      sectionTitle: titles.section12,
      ecotoxicity:
        getHandlingProperty(chemicalProperties, "ecotoxicity") ??
        getProperty(chemicalProperties, "ecotoxicity") ?? nd,
      aquaticToxicity:
        getProperty(chemicalProperties, "aquaticToxicity") ?? nd,
      persistence:
        getHandlingProperty(chemicalProperties, "persistence") ??
        getProperty(chemicalProperties, "persistence") ?? nd,
      biodegradability:
        getProperty(chemicalProperties, "biodegradability") ?? nd,
      bioaccumulation:
        getHandlingProperty(chemicalProperties, "bioaccumulation") ??
        getProperty(chemicalProperties, "bioaccumulation") ?? nd,
      mobility:
        getHandlingProperty(chemicalProperties, "mobility") ??
        getProperty(chemicalProperties, "mobility") ?? nd,
      otherAdverseEffects:
        getHandlingProperty(chemicalProperties, "otherAdverseEffects") ??
        getProperty(chemicalProperties, "otherAdverseEffects") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section13_disposalConsiderations: {
      sectionTitle: titles.section13,
      disposalMethods:
        getHandlingProperty(chemicalProperties, "disposalMethods") ??
        getProperty(chemicalProperties, "disposalMethods") ?? nd,
      wasteCode:
        getHandlingProperty(chemicalProperties, "wasteCode") ??
        getProperty(chemicalProperties, "wasteCode") ?? nd,
      contaminatedPackaging:
        getHandlingProperty(chemicalProperties, "contaminatedPackaging") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section14_transportInfo: {
      sectionTitle: titles.section14,
      unNumber:
        getHandlingProperty(chemicalProperties, "unNumber") ??
        getProperty(chemicalProperties, "unNumber") ?? nd,
      properShippingName:
        getHandlingProperty(chemicalProperties, "properShippingName") ??
        getProperty(chemicalProperties, "properShippingName") ?? nd,
      transportHazardClass:
        getHandlingProperty(chemicalProperties, "hazardClass") ??
        getProperty(chemicalProperties, "hazardClass") ?? nd,
      packingGroup:
        getHandlingProperty(chemicalProperties, "packingGroup") ??
        getProperty(chemicalProperties, "packingGroup") ?? nd,
      environmentalHazards:
        getHandlingProperty(chemicalProperties, "environmentalHazards") ?? nd,
      specialPrecautions:
        getHandlingProperty(chemicalProperties, "transportPrecautions") ?? nd,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section15_regulatoryInfo: {
      sectionTitle: titles.section15,
      regulationType,
      regulationLabel: REGULATION_FULL_LABELS[regulationType] ?? regulationType,
      reachStatus: getProperty(chemicalProperties, "reachStatus") ?? nd,
      oekoTexCompliance:
        getProperty(chemicalProperties, "oekoTexCompliance") ?? nd,
      azoFreeDeclaration:
        getProperty(chemicalProperties, "azoFreeDeclaration") ?? nd,
      // OSHA-specific
      ...(regulationType === "OSHA_HAZCOM_2012" && {
        oshaNote: "This product has been classified in accordance with the hazard criteria of the OSHA Hazard Communication Standard (29 CFR 1910.1200) and the Safety Data Sheet contains all the information required by that standard.",
      }),
      // EU CLP-specific
      ...(regulationType === "EU_CLP" && {
        clpNote: "This product has been classified and labelled in accordance with Regulation (EC) No 1272/2008 [CLP].",
        reachNote: "For further information on REACH, refer to Regulation (EC) No 1907/2006.",
      }),
      // China GB-specific
      ...(regulationType === "CHINA_GB" && {
        gbNote: "本产品依据《危险化学品安全管理条例》和GB/T 16483-2008进行分类和标签。",
      }),
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    section16_otherInfo: {
      sectionTitle: titles.section16,
      revisionDate: new Date().toISOString().split("T")[0],
      version,
      preparedBy: organization.name,
      disclaimer:
        regulationType === "CHINA_GB"
          ? "本安全数据表中的信息基于我们目前的知识和经验。本安全数据表描述的产品仅用于安全要求方面，不构成任何质量保证。"
          : "The information in this Safety Data Sheet is based on our present knowledge and experience. This SDS describes the product in terms of safety requirements only and does not constitute a guarantee of properties.",
      regulationReference: REGULATION_FULL_LABELS[regulationType] ?? regulationType,
      noDataText: nd,
      labels,
    } as Record<string, unknown>,

    metadata: {
      generatedAt: new Date().toISOString(),
      templateVersion: "1.0.0",
      regulationType,
      language,
      version,
      productName: product.name,
      organizationName: organization.name,
      organizationLogo: organization.logoUrl ?? "",
    },
  };
}
