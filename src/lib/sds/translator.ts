import { getLLMProvider } from "@/lib/extraction/providers";
import type { SdsContentJson } from "@/types";

// Fields that should NOT be translated (codes, numbers, structure)
const SKIP_FIELDS = new Set([
  "sectionTitle",
  "labels",
  "noDataText",
  "signalWordRaw",
  "hasSignalWord",
  "hasClassifications",
  "isMixture",
  "isSubstance",
  "hasComposition",
  "regulationType",
  "regulationLabel",
  "generatedAt",
  "templateVersion",
  "language",
  "version",
  "organizationLogo",
  "pictograms",
  "classifications",
  "allProperties",
]);

// Fields that are codes/identifiers (never translate)
const CODE_FIELDS = new Set([
  "casNumber",
  "productCas",
  "productFormula",
  "molecularFormula",
  "unNumber",
  "wasteCode",
  "ufi",
  "revisionDate",
  "regulationReference",
]);

/**
 * Translate SDS content JSON to Chinese for CHINA_GB regulation.
 * Uses LLM to translate text fields while preserving structure and codes.
 */
export async function translateSdsToZh(
  contentJson: SdsContentJson,
): Promise<SdsContentJson> {
  // Collect all translatable text from all sections
  const textsToTranslate: { path: string; text: string }[] = [];

  for (const [sectionKey, sectionData] of Object.entries(contentJson)) {
    if (sectionKey === "metadata" || !sectionData) continue;
    const section = sectionData as Record<string, unknown>;

    for (const [fieldKey, value] of Object.entries(section)) {
      if (SKIP_FIELDS.has(fieldKey) || CODE_FIELDS.has(fieldKey)) continue;
      if (typeof value === "string" && value.trim() && value !== "No data available") {
        textsToTranslate.push({
          path: `${sectionKey}.${fieldKey}`,
          text: value,
        });
      }
    }
  }

  if (textsToTranslate.length === 0) return contentJson;

  // Batch translate via LLM
  const provider = getLLMProvider();
  const translated = await batchTranslate(provider, textsToTranslate);

  // Apply translations back to a deep clone
  const result = JSON.parse(JSON.stringify(contentJson)) as SdsContentJson;

  for (const item of translated) {
    const [sectionKey, fieldKey] = item.path.split(".");
    const section = result[sectionKey as keyof SdsContentJson] as
      | Record<string, unknown>
      | undefined;
    if (section && fieldKey) {
      section[fieldKey] = item.translated;
    }
  }

  return result;
}

// ─── Batch Translation ─────────────────────────────────────────────────────

interface TranslationItem {
  path: string;
  text: string;
  translated: string;
}

async function batchTranslate(
  provider: { fillGaps: Function },
  items: { path: string; text: string }[],
): Promise<TranslationItem[]> {
  // Build a numbered list for the LLM to translate
  const prompt = items
    .map((item, i) => `[${i}] ${item.text}`)
    .join("\n");

  const systemPrompt = `You are a professional translator specializing in chemical safety documents (SDS/MSDS). Translate the following English text items to Simplified Chinese (简体中文).

RULES:
- Translate each numbered item [N] and return the translations in the same format: [N] translated text
- Keep chemical names in their commonly used Chinese names (e.g., "Sodium Hydroxide" → "氢氧化钠")
- Keep CAS numbers, UN numbers, H-codes, P-codes, GHS codes as-is (do not translate)
- Use standard GB/T 16483-2008 terminology
- Maintain technical accuracy — this is safety-critical content
- Keep numeric values and units as-is
- Translate "No data available" as "无可用数据"
- Return ONLY the numbered translations, no explanations`;

  try {
    // Use OpenAI/Anthropic directly for translation
    const response = await callLLMForTranslation(systemPrompt, prompt);

    // Parse the numbered response
    const lines = response.split("\n").filter((l) => l.trim());
    const result: TranslationItem[] = [];

    for (const line of lines) {
      const match = line.match(/^\[(\d+)\]\s*(.+)$/);
      if (match) {
        const index = parseInt(match[1], 10);
        if (index >= 0 && index < items.length) {
          result.push({
            path: items[index].path,
            text: items[index].text,
            translated: match[2].trim(),
          });
        }
      }
    }

    // Fill in any missing translations with originals
    for (let i = 0; i < items.length; i++) {
      if (!result.find((r) => r.path === items[i].path)) {
        result.push({
          path: items[i].path,
          text: items[i].text,
          translated: items[i].text, // fallback to original
        });
      }
    }

    return result;
  } catch (err) {
    console.error("SDS translation failed:", err);
    // Return originals on failure
    return items.map((item) => ({
      ...item,
      translated: item.text,
    }));
  }
}

// ─── LLM Call ──────────────────────────────────────────────────────────────

async function callLLMForTranslation(
  systemPrompt: string,
  userPrompt: string,
): Promise<string> {
  // Use the configured LLM provider (OpenAI or Anthropic)
  const providerName = process.env.LLM_PROVIDER ?? "openai";

  if (providerName === "anthropic") {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const client = new Anthropic({ apiKey: process.env.LLM_API_KEY });
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16384,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });
    const block = response.content.find((b) => b.type === "text");
    return block?.type === "text" ? block.text : "";
  }

  // Default: OpenAI
  const OpenAI = (await import("openai")).default;
  const client = new OpenAI({ apiKey: process.env.LLM_API_KEY });
  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.1,
    max_tokens: 16384,
  });
  return response.choices[0]?.message?.content ?? "";
}
