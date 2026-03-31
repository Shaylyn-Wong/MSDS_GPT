import Anthropic from "@anthropic-ai/sdk";
import type { LLMProvider, ExtractionResult, GapFillContext } from "../types";
import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
  GAP_FILL_SYSTEM_PROMPT,
  buildGapFillUserPrompt,
} from "../prompts";

export class AnthropicProvider implements LLMProvider {
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic({ apiKey: process.env.LLM_API_KEY });
  }

  async extract(text: string): Promise<ExtractionResult> {
    const response = await this.client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16384,
      system: EXTRACTION_SYSTEM_PROMPT,
      messages: [
        { role: "user", content: buildExtractionUserPrompt(text) },
      ],
    });

    const block = response.content.find((b) => b.type === "text");
    if (!block || block.type !== "text") {
      throw new Error("Anthropic returned no text content");
    }

    try {
      return JSON.parse(block.text) as ExtractionResult;
    } catch {
      throw new Error(
        `Failed to parse Anthropic response as JSON: ${block.text.slice(0, 200)}`,
      );
    }
  }

  async fillGaps(context: GapFillContext): Promise<Partial<ExtractionResult>> {
    const response = await this.client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16384,
      system: GAP_FILL_SYSTEM_PROMPT,
      messages: [
        { role: "user", content: buildGapFillUserPrompt(context) },
      ],
    });

    const block = response.content.find((b) => b.type === "text");
    if (!block || block.type !== "text") {
      throw new Error("Anthropic returned no text content for gap-fill");
    }

    try {
      return JSON.parse(block.text) as Partial<ExtractionResult>;
    } catch {
      throw new Error(
        `Failed to parse Anthropic gap-fill response as JSON: ${block.text.slice(0, 200)}`,
      );
    }
  }
}
