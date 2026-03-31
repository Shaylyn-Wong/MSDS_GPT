import OpenAI from "openai";
import type { LLMProvider, ExtractionResult, GapFillContext } from "../types";
import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
  GAP_FILL_SYSTEM_PROMPT,
  buildGapFillUserPrompt,
} from "../prompts";

export class OpenAIProvider implements LLMProvider {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: process.env.LLM_API_KEY });
  }

  async extract(text: string): Promise<ExtractionResult> {
    const response = await this.client.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
        { role: "user", content: buildExtractionUserPrompt(text) },
      ],
      temperature: 0.1,
      max_tokens: 16384,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned an empty response");
    }

    try {
      return JSON.parse(content) as ExtractionResult;
    } catch {
      throw new Error(
        `Failed to parse OpenAI response as JSON: ${content.slice(0, 200)}`,
      );
    }
  }

  async fillGaps(context: GapFillContext): Promise<Partial<ExtractionResult>> {
    const response = await this.client.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: GAP_FILL_SYSTEM_PROMPT },
        { role: "user", content: buildGapFillUserPrompt(context) },
      ],
      temperature: 0.2,
      max_tokens: 16384,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned an empty response for gap-fill");
    }

    try {
      return JSON.parse(content) as Partial<ExtractionResult>;
    } catch {
      throw new Error(
        `Failed to parse OpenAI gap-fill response as JSON: ${content.slice(0, 200)}`,
      );
    }
  }
}
