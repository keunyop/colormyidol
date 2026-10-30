import { z } from "zod";
import { difficulties, styles } from "./types";
export const uuid = z.string().uuid();
export const sizeSchema = z.enum(["letter", "a4"]);
export const metadataSchema = z.object({
  title: z.string().trim().min(4).max(140),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100),
  description: z.string().trim().min(40).max(1200),
  difficulty: z.enum(difficulties),
  style: z.enum(styles),
  member: z.string().trim().max(120),
  tags: z.array(z.string().max(60)).max(20),
  aliases: z.array(z.string().max(100)).max(20),
});
export function list(value: FormDataEntryValue | null): string[] {
  return String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
export function safeFilename(slug: string, size: string) {
  return `${slug.replace(/[^a-z0-9-]/gi, "-").slice(0, 100)}-${size}-colormyidol.pdf`;
}
