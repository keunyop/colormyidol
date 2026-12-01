import OpenAI, { toFile } from "openai";
import { z } from "zod";
import type { ArtStyle, Difficulty } from "../types";
export const PROMPT_VERSION = "coloring-v1";
export const generationSettingsSchema = z.object({
  difficulty: z.enum(["Easy", "Medium", "Detailed"]),
  style: z.enum(["Chibi", "Portrait", "Stage Scene"]),
  model: z.string().min(1),
  quality: z.enum(["low", "medium", "high", "auto"]),
  size: z.string().regex(/^\d{3,4}x\d{3,4}$/),
});
export type GenerationSettings = z.infer<typeof generationSettingsSchema>;
export function configuredSettings(difficulty: Difficulty, style: ArtStyle): GenerationSettings {
  return generationSettingsSchema.parse({
    difficulty,
    style,
    model: process.env.IMAGE_MODEL || "gpt-image-2.5-sunburst",
    quality: process.env.IMAGE_QUALITY || "high",
    size: process.env.IMAGE_SIZE || "1024x1536",
  });
}
export function transformationPrompt(settings: GenerationSettings) {
  return `Turn this permitted source photograph into a printable black-and-white coloring-page illustration. Keep the reviewed subject recognizable. Use clean continuous contours, white fill areas, and white background. Simplify texture and background. Avoid grayscale shading, large filled-black areas, crosshatching, text, logos, and decorative watermarks. Preserve natural anatomy and facial features. Leave generous printable margins. Difficulty: ${settings.difficulty}. Style: ${settings.style}. ${settings.difficulty === "Easy" ? "Use broad regions and few details." : settings.difficulty === "Detailed" ? "Retain useful outline detail without noisy photographic edge extraction." : "Use moderate detail with clear, spacious coloring regions."} ${settings.style === "Chibi" ? "Simplify proportions consistently, with a large head and compact body." : "Keep anatomy and facial proportions natural."}`;
}
export interface ImageEditingProvider {
  edit(
    input: Buffer,
    settings: GenerationSettings,
  ): Promise<{
    png: Buffer;
    requestId?: string | null;
    usage: unknown;
    costUsd: number | null;
    costBasis: string;
  }>;
}
export class ProviderUnavailable extends Error {}
export class OpenAIImageEditor implements ImageEditingProvider {
  async edit(
    input: Buffer,
    settings: GenerationSettings,
    prompt = transformationPrompt(settings),
    timeout = 300_000,
  ) {
    if (!process.env.OPENAI_API_KEY)
      throw new ProviderUnavailable(
        "OPENAI_API_KEY is missing. Import line art instead, or configure the provider.",
      );
    // Disable SDK retries: a timeout may already have incurred a paid generation.
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      maxRetries: 0,
      timeout,
    });
    const { data, request_id } = await client.images
      .edit({
        model: settings.model,
        image: await toFile(input, "permitted-source.png", { type: "image/png" }),
        prompt,
        quality: settings.quality,
        size: settings.size,
        output_format: "png",
        n: 1,
      })
      .withResponse();
    const encoded = data.data?.[0]?.b64_json;
    if (!encoded)
      throw new Error("Provider returned no image. Inspect the provider request before retrying.");
    const estimate = process.env.IMAGE_ESTIMATED_COST_USD
      ? Number(process.env.IMAGE_ESTIMATED_COST_USD)
      : NaN;
    const basis = process.env.IMAGE_COST_BASIS?.trim();
    return {
      png: Buffer.from(encoded, "base64"),
      requestId: request_id,
      usage: data.usage || null,
      costUsd: Number.isFinite(estimate) && estimate >= 0 && basis ? estimate : null,
      costBasis:
        Number.isFinite(estimate) && basis
          ? `Operator estimate: ${basis}`
          : "Unknown; provider usage is recorded when returned. Reconcile with provider billing.",
    };
  }
}
export function retryDecision(
  error: unknown,
  attempts: number,
  paidStarted: boolean,
): { retry: boolean; ambiguous: boolean; message: string } {
  if (error instanceof ProviderUnavailable)
    return { retry: false, ambiguous: false, message: error.message };
  if (error instanceof OpenAI.APIError && error.status === 429)
    return {
      retry: attempts < 3,
      ambiguous: false,
      message: "Provider rate limit (429). Bounded retry scheduled if attempts remain.",
    };
  if (error instanceof OpenAI.APIError && error.status && error.status >= 400 && error.status < 500)
    return {
      retry: false,
      ambiguous: false,
      message: `Provider rejected request (${error.status}). Check configuration and permissions.`,
    };
  return {
    retry: !paidStarted && attempts < 3,
    ambiguous: paidStarted,
    message: paidStarted
      ? "Provider outcome is ambiguous. Do not retry until provider usage has been reviewed."
      : "Preparation failed; a bounded retry is allowed.",
  };
}
