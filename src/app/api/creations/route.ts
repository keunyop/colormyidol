import sharp from "sharp";
import { currentUser, sameOrigin } from "@/lib/creator";
import { serviceClient } from "@/lib/supabase/service";
import { sanitizeRaster, MAX_UPLOAD } from "@/lib/assets/raster";
import { prepareAssets } from "@/lib/assets/pipeline";
import { storePrepared, putPrivate } from "@/lib/assets/storage";
import {
  configuredSettings,
  OpenAIImageEditor,
  transformationPrompt,
} from "@/lib/generation/provider";
import { consumeLimit } from "@/lib/downloads";
import { uuid } from "@/lib/validation";

export const maxDuration = 300;
const fail = (error: string, status: number) => Response.json({ error }, { status });
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Invalid origin.", 403);
  const user = await currentUser();
  if (!user) return fail("Sign in to create a page.", 401);
  if (!process.env.OPENAI_API_KEY || !process.env.AWS_S3_BUCKET)
    return fail("Photo conversion is not configured yet.", 503);
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD + 65536)
    return fail("Choose a photo under 4 MB.", 413);
  if (!(await consumeLimit(request, "create", 12, 600)))
    return fail("Please try again later.", 429);
  const form = await request.formData();
  const file = form.get("photo"),
    id = String(form.get("requestId") || ""),
    title = String(form.get("title") || "My coloring page").trim();
  const prompt = String(form.get("prompt") || "").trim(),
    visibility = form.get("visibility"),
    consent = form.get("publicConsent") === "yes";
  if (
    !(file instanceof File) ||
    file.size > MAX_UPLOAD ||
    !uuid.safeParse(id).success ||
    !title ||
    title.length > 100 ||
    !prompt ||
    prompt.length > 800 ||
    !["private", "public"].includes(String(visibility)) ||
    (visibility === "public" && !consent)
  )
    return fail("Check the photo, title, prompt and sharing permissions.", 400);
  let source: Buffer;
  try {
    source = (await sanitizeRaster(Buffer.from(await file.arrayBuffer()))).png;
  } catch {
    return fail(
      "Use one JPG, PNG or WebP image, at least 512 pixels per side and at most 40 megapixels.",
      400,
    );
  }
  const db = serviceClient();
  const { data, error } = await db.rpc("reserve_creation", {
    p_user: user.id,
    p_id: id,
    p_title: title,
    p_visibility: visibility,
    p_consent: consent,
  });
  if (error) return fail("Could not reserve a conversion.", 503);
  if (data === "ready") return Response.json({ url: "/creations/" + id });
  if (data === "insufficient")
    return fail(
      "Your free conversion has been used. Subscribe or add points in your account.",
      402,
    );
  if (data !== "reserved")
    return fail("Check your library for this request before starting another conversion.", 409);
  try {
    const settings = configuredSettings("Medium", "Portrait");
    const editor = new OpenAIImageEditor();
    const editingInput = await sharp(source)
      .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    const { png: line } = await editor.edit(
      editingInput,
      settings,
      transformationPrompt(settings) + " Requested details: " + prompt,
      210_000,
    );
    // Blend the source palette with the generated contours, retaining the three distinct versions.
    const { width, height } = await sharp(line).metadata();
    const colors = await sharp(source)
      .resize(width, height, { fit: "cover" })
      .median(5)
      .modulate({ saturation: 1.25 })
      .png()
      .toBuffer();
    const colored = await sharp(colors)
      .composite([{ input: line, blend: "multiply" }])
      .png()
      .toBuffer();
    await putPrivate("sources/" + id + "/original.png", source, "image/png");
    const manifest = await storePrepared(id, await prepareAssets(line, "", colored, source));
    const completed = await db.rpc("finish_creation", {
      p_user: user.id,
      p_id: id,
      p_manifest: manifest,
    });
    if (completed.error || !completed.data) throw new Error("Completion failed");
    return Response.json({ url: "/creations/" + id });
  } catch {
    await db.rpc("finish_creation", { p_user: user.id, p_id: id, p_manifest: null });
    return fail(
      "Conversion could not finish. Check your library before trying again. Failed conversions restore your credit.",
      503,
    );
  }
}
