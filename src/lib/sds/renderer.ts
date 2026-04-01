// Handlebars template renderer — compiles SDS templates to HTML

import Handlebars from "handlebars";
import { readFileSync } from "fs";
import path from "path";
import type { RegulationType, SdsContentJson } from "@/types";

// ─── Constants ──────────────────────────────────────────────────────────────

const TEMPLATE_DIR = path.join(process.cwd(), "src/lib/sds/templates");

const TEMPLATE_FILES: Record<string, string> = {
  OSHA_HAZCOM_2012: "osha-hazcom-2012.hbs",
  EU_CLP: "eu-clp.hbs",
  CHINA_GB: "china-gb.hbs",
  GHS_REV10: "ghs-rev10.hbs",
};

const PARTIAL_NAMES = ["header", "footer", "pictograms", "phrase-table"];

// ─── Cache ──────────────────────────────────────────────────────────────────

let initialized = false;
const compiledTemplates = new Map<string, HandlebarsTemplateDelegate>();
let stylesCache: string | null = null;

// ─── Helpers Registration ───────────────────────────────────────────────────

function registerHelpers() {
  // Equality check: {{#if (eq a b)}}
  Handlebars.registerHelper("eq", (a: unknown, b: unknown) => a === b);

  // Join array: {{join array ", "}}
  Handlebars.registerHelper(
    "join",
    (arr: unknown[], separator: string) => {
      if (!Array.isArray(arr)) return "";
      return arr.join(typeof separator === "string" ? separator : ", ");
    },
  );

  // Uppercase: {{uppercase str}}
  Handlebars.registerHelper("uppercase", (str: unknown) =>
    typeof str === "string" ? str.toUpperCase() : "",
  );

  // Default value: {{default value "fallback"}}
  Handlebars.registerHelper(
    "default",
    (value: unknown, fallback: unknown) => value || fallback,
  );

  // Format property with unit: {{formatProp prop}}
  // Falls back to section's noDataText (supports Chinese "无可用数据" for CHINA_GB)
  Handlebars.registerHelper(
    "formatProp",
    function (this: Record<string, unknown>, prop: { value: string; unit: string | null } | null) {
      if (!prop) return (this as { noDataText?: string }).noDataText ?? "No data available";
      return prop.unit ? `${prop.value} ${prop.unit}` : prop.value;
    },
  );

  // Inline SVG from public directory: {{{inlineSvg path}}}
  Handlebars.registerHelper("inlineSvg", (svgPath: string) => {
    if (!svgPath) return "";
    try {
      const fullPath = path.join(process.cwd(), "public", svgPath);
      const content = readFileSync(fullPath, "utf-8");
      return new Handlebars.SafeString(content);
    } catch {
      return "";
    }
  });
}

// ─── Initialization ─────────────────────────────────────────────────────────

function initialize() {
  if (initialized) return;

  registerHelpers();

  // Register partials
  const partialsDir = path.join(TEMPLATE_DIR, "partials");
  for (const name of PARTIAL_NAMES) {
    const content = readFileSync(
      path.join(partialsDir, `${name}.hbs`),
      "utf-8",
    );
    Handlebars.registerPartial(name, content);
  }

  // Load styles
  stylesCache = readFileSync(path.join(TEMPLATE_DIR, "styles.css"), "utf-8");

  // Compile templates
  for (const [regulation, filename] of Object.entries(TEMPLATE_FILES)) {
    const source = readFileSync(path.join(TEMPLATE_DIR, filename), "utf-8");
    compiledTemplates.set(regulation, Handlebars.compile(source));
  }

  initialized = true;
}

// ─── Render ─────────────────────────────────────────────────────────────────

export function renderSds(
  content: SdsContentJson,
  regulationType: RegulationType,
): string {
  initialize();

  const template = compiledTemplates.get(regulationType);
  if (!template) {
    throw new Error(`No template found for regulation type: ${regulationType}`);
  }

  // Enrich pictogram data with inline SVGs for PDF rendering
  const section2 = content.section2_hazardIdentification as Record<
    string,
    unknown
  >;
  if (section2?.pictograms && Array.isArray(section2.pictograms)) {
    section2.pictograms = (
      section2.pictograms as Array<{
        code: string;
        name: string;
        svgPath: string;
        description: string;
        svgContent?: string;
      }>
    ).map((p) => {
      try {
        const fullPath = path.join(process.cwd(), "public", p.svgPath);
        const svgContent = readFileSync(fullPath, "utf-8");
        return { ...p, svgContent };
      } catch {
        return p;
      }
    });
  }

  // Build template context with computed flags
  const pStatements = section2?.precautionaryStatements as
    | Record<string, unknown[]>
    | undefined;
  const hasPrecautionary =
    pStatements &&
    (pStatements.prevention?.length ||
      pStatements.response?.length ||
      pStatements.storage?.length ||
      pStatements.disposal?.length ||
      pStatements.general?.length);

  const context = {
    ...content,
    styles: stylesCache,
    regulationType,
    noDataText: regulationType === "CHINA_GB" ? "无可用数据" : "No data available",
    section2_hazardIdentification: {
      ...section2,
      hasPrecautionary: !!hasPrecautionary,
    },
  };

  return template(context);
}
