import { PrismaClient, IndustryType } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const chemicalManufacturing = {
  industryType: IndustryType.CHEMICAL_MANUFACTURING,
  requiredFieldsJson: {
    productIdentity: ["name", "casNumber", "molecularFormula"],
    composition: [
      "components",
      "components.casNumber",
      "components.percentage",
    ],
    physicalProperties: [
      "physicalState",
      "color",
      "odor",
      "meltingPoint",
      "boilingPoint",
      "flashPoint",
      "density",
      "solubility",
      "pH",
      "vaporPressure",
    ],
    handlingAndStorage: [
      "handlingPrecautions",
      "storageConditions",
      "incompatibleMaterials",
    ],
    hazardIdentification: [
      "ghsClassification",
      "signalWord",
      "hazardStatements",
      "precautionaryStatements",
    ],
    exposureControls: [
      "occupationalExposureLimits",
      "engineeringControls",
      "ppe",
    ],
    stabilityReactivity: [
      "stability",
      "incompatibleMaterials",
      "hazardousDecomposition",
    ],
    toxicological: ["routesOfExposure", "acuteToxicity"],
    ecological: ["ecotoxicity", "persistence", "bioaccumulation"],
    disposal: ["disposalMethods", "wasteCode"],
    transport: [
      "unNumber",
      "properShippingName",
      "hazardClass",
      "packingGroup",
    ],
  },
  optionalFieldsJson: {
    productIdentity: [
      "synonyms",
      "molecularWeight",
      "ecNumber",
      "reachRegistration",
    ],
    physicalProperties: [
      "autoIgnitionTemp",
      "decompositionTemp",
      "viscosity",
      "partitionCoefficient",
      "evaporationRate",
      "flammabilityLimits",
    ],
    stabilityReactivity: ["polymerizationHazard"],
    toxicological: [
      "chronicEffects",
      "carcinogenicity",
      "reproductiveToxicity",
      "sensitization",
    ],
    ecological: ["mobility", "otherAdverseEffects"],
  },
  validationRulesJson: {
    casNumber: { format: "CAS", required: true },
    "components.percentage": {
      type: "number",
      min: 0,
      max: 100,
      sumTo: 100,
    },
    flashPoint: { type: "number", unit: "celsius" },
    pH: { type: "number", min: 0, max: 14 },
    boilingPoint: { type: "number", unit: "celsius" },
    meltingPoint: { type: "number", unit: "celsius" },
    density: { type: "number", unit: "g/cm3" },
  },
};

const textileDye = {
  industryType: IndustryType.TEXTILE_DYE,
  requiredFieldsJson: {
    productIdentity: ["name", "casNumber", "colorIndex"],
    composition: [
      "components",
      "components.casNumber",
      "components.percentage",
    ],
    physicalProperties: [
      "physicalState",
      "color",
      "odor",
      "pH",
      "solubility",
      "density",
    ],
    dyeProperties: [
      "dyeClass",
      "colorStrength",
      "lightFastness",
      "washFastness",
    ],
    handlingAndStorage: ["handlingPrecautions", "storageConditions"],
    hazardIdentification: [
      "ghsClassification",
      "signalWord",
      "hazardStatements",
      "precautionaryStatements",
    ],
    exposureControls: ["occupationalExposureLimits", "ppe"],
  },
  optionalFieldsJson: {
    productIdentity: ["synonyms", "molecularFormula", "molecularWeight"],
    physicalProperties: [
      "meltingPoint",
      "boilingPoint",
      "flashPoint",
      "vaporPressure",
    ],
    dyeProperties: [
      "rubFastness",
      "sublimationFastness",
      "compatibleFibers",
      "applicationMethod",
      "exhaustionTemperature",
      "fixationRate",
    ],
    ecological: ["aquaticToxicity", "biodegradability", "bioaccumulation"],
    regulatory: [
      "reachStatus",
      "oekoTexCompliance",
      "azoFreeDeclaration",
    ],
  },
  validationRulesJson: {
    casNumber: { format: "CAS", required: true },
    "components.percentage": {
      type: "number",
      min: 0,
      max: 100,
      sumTo: 100,
    },
    pH: { type: "number", min: 0, max: 14 },
    colorStrength: { type: "number", min: 0, max: 100, unit: "percent" },
    lightFastness: {
      type: "number",
      min: 1,
      max: 8,
      description: "ISO 105-B02 scale",
    },
    washFastness: {
      type: "number",
      min: 1,
      max: 5,
      description: "ISO 105-C06 scale",
    },
  },
};

const foodBeverage = {
  industryType: IndustryType.FOOD_BEVERAGE,
  requiredFieldsJson: {
    productIdentity: ["name", "casNumber", "eNumber"],
    composition: [
      "components",
      "components.casNumber",
      "components.percentage",
      "purityGrade",
    ],
    physicalProperties: [
      "physicalState",
      "color",
      "odor",
      "taste",
      "pH",
      "solubility",
      "density",
    ],
    foodSafety: [
      "intendedUse",
      "maxUsageLevel",
      "allergenDeclaration",
      "regulatoryApprovals",
    ],
    handlingAndStorage: ["storageConditions", "shelfLife"],
    hazardIdentification: [
      "ghsClassification",
      "signalWord",
      "hazardStatements",
      "precautionaryStatements",
    ],
  },
  optionalFieldsJson: {
    productIdentity: [
      "synonyms",
      "molecularFormula",
      "molecularWeight",
      "insNumber",
    ],
    physicalProperties: [
      "meltingPoint",
      "boilingPoint",
      "particleSize",
      "bulkDensity",
      "moisture",
      "ashContent",
      "specificRotation",
    ],
    foodSafety: [
      "kosherStatus",
      "halalStatus",
      "gmoDeclaration",
      "organicCertification",
      "veganSuitable",
      "glutenFree",
      "heavyMetalsLimits",
      "microbiologicalLimits",
      "adiValue",
    ],
    toxicological: ["oralToxicity", "noael"],
  },
  validationRulesJson: {
    casNumber: { format: "CAS", required: true },
    "components.percentage": {
      type: "number",
      min: 0,
      max: 100,
      sumTo: 100,
    },
    pH: { type: "number", min: 0, max: 14 },
    maxUsageLevel: { type: "number", min: 0, unit: "mg/kg" },
    purityGrade: { type: "number", min: 0, max: 100, unit: "percent" },
    eNumber: { format: "regex", pattern: "^E\\d{3,4}[a-z]?$" },
  },
};

const schemas = [chemicalManufacturing, textileDye, foodBeverage];

async function main() {
  for (const schema of schemas) {
    await prisma.industrySchema.upsert({
      where: { industryType: schema.industryType },
      update: {
        requiredFieldsJson: schema.requiredFieldsJson,
        optionalFieldsJson: schema.optionalFieldsJson,
        validationRulesJson: schema.validationRulesJson,
      },
      create: {
        industryType: schema.industryType,
        requiredFieldsJson: schema.requiredFieldsJson,
        optionalFieldsJson: schema.optionalFieldsJson,
        validationRulesJson: schema.validationRulesJson,
      },
    });
  }

  console.log("Seeded 3 industry schemas");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
