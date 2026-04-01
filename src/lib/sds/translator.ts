import type { SdsContentJson } from "@/types";

// Fields that should NOT be translated (codes, numbers, structure, booleans)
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
  "allProperties",
  // Supplier fields — preserve as entered by user
  "supplierName",
  "supplierAddress",
  "supplierPhone",
  "supplierFax",
  "supplierEmail",
  "supplierWebsite",
  "emergencyPhone",
  // Organization info
  "preparedBy",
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
  "packingGroup",
  "transportHazardClass",
]);

/**
 * Translate SDS content JSON to Chinese for CHINA_GB regulation.
 * Uses LLM to translate text fields while preserving structure and codes.
 */
export async function translateSdsToZh(
  contentJson: SdsContentJson,
): Promise<SdsContentJson> {
  const textsToTranslate: { path: string; text: string }[] = [];

  for (const [sectionKey, sectionData] of Object.entries(contentJson)) {
    if (sectionKey === "metadata" || !sectionData) continue;
    const section = sectionData as Record<string, unknown>;

    for (const [fieldKey, value] of Object.entries(section)) {
      if (SKIP_FIELDS.has(fieldKey) || CODE_FIELDS.has(fieldKey)) continue;

      // Top-level string fields
      if (typeof value === "string" && value.trim() && value !== "No data available") {
        textsToTranslate.push({
          path: `${sectionKey}.${fieldKey}`,
          text: value,
        });
      }

      // Nested arrays: hazardStatements [{code, text}], precautionaryStatements, classifications, components
      if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i++) {
          const item = value[i];
          if (!item || typeof item !== "object") continue;

          // Translate text fields in array items (hazardStatement, hazardClass, etc.)
          for (const [itemKey, itemValue] of Object.entries(item as Record<string, unknown>)) {
            if (typeof itemValue === "string" && itemValue.trim() && !CODE_FIELDS.has(itemKey)) {
              // Skip code-like values (H-codes, P-codes, pictogram codes)
              if (/^[HP]\d{3}/.test(itemValue) || /^GHS\d{2}/.test(itemValue)) continue;
              // Skip CAS numbers in arrays
              if (/^\d{2,7}-\d{2}-\d$/.test(itemValue)) continue;
              // Skip signal words (already translated by builder)
              if (itemKey === "signalWord") continue;
              // Skip pure numeric values
              if (/^\d+(\.\d+)?$/.test(itemValue)) continue;

              textsToTranslate.push({
                path: `${sectionKey}.${fieldKey}[${i}].${itemKey}`,
                text: itemValue,
              });
            }
          }
        }
      }

      // Nested objects with sub-groups (precautionaryStatements: {prevention: [], response: [], ...})
      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        fieldKey === "precautionaryStatements"
      ) {
        const groups = value as Record<string, unknown>;
        for (const [groupKey, groupItems] of Object.entries(groups)) {
          if (!Array.isArray(groupItems)) continue;
          for (let i = 0; i < groupItems.length; i++) {
            const item = groupItems[i] as Record<string, unknown> | undefined;
            if (item?.text && typeof item.text === "string" && item.text.trim()) {
              textsToTranslate.push({
                path: `${sectionKey}.${fieldKey}.${groupKey}[${i}].text`,
                text: item.text,
              });
            }
          }
        }
      }
    }
  }

  if (textsToTranslate.length === 0) return contentJson;

  // Batch translate via LLM
  const translated = await batchTranslate(textsToTranslate);

  // Apply translations back to a deep clone
  const result = JSON.parse(JSON.stringify(contentJson)) as SdsContentJson;

  for (const item of translated) {
    applyTranslation(result, item.path, item.translated);
  }

  return result;
}

// ─── Apply Translation to Nested Path ──────────────────────────────────────

function applyTranslation(obj: SdsContentJson, path: string, value: string) {
  // Parse path like "section2.classifications[0].hazardClass" or "section2.precautionaryStatements.prevention[0].text"
  const parts: (string | number)[] = [];
  for (const segment of path.split(".")) {
    const arrayMatch = segment.match(/^(.+)\[(\d+)\]$/);
    if (arrayMatch) {
      parts.push(arrayMatch[1], parseInt(arrayMatch[2], 10));
    } else {
      parts.push(segment);
    }
  }

  let current: unknown = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (current == null) return;
    current = (current as Record<string, unknown>)[parts[i] as string];
  }

  if (current != null) {
    const lastKey = parts[parts.length - 1];
    (current as Record<string, unknown>)[lastKey as string] = value;
  }
}

// ─── Batch Translation ─────────────────────────────────────────────────────

interface TranslationItem {
  path: string;
  text: string;
  translated: string;
}

async function batchTranslate(
  items: { path: string; text: string }[],
): Promise<TranslationItem[]> {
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
- Translate hazard class names (e.g., "Serious Eye Damage" → "严重眼损伤")
- Translate hazard category names (e.g., "Category 1" → "类别1")
- Translate hazard statements (e.g., "Causes serious eye damage" → "造成严重眼损伤")
- Do NOT translate company names, addresses, phone numbers, emails, or URLs
- Return ONLY the numbered translations, no explanations`;

  try {
    const response = await callLLMForTranslation(systemPrompt, prompt);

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
          translated: items[i].text,
        });
      }
    }

    return result;
  } catch (err) {
    console.error("SDS translation failed:", err);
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
