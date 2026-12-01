import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin, AccessError } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase/service";
import { hash, sanitizeRaster, MAX_UPLOAD } from "@/lib/assets/raster";
import { putPrivate } from "@/lib/assets/storage";
import { configuredSettings, PROMPT_VERSION } from "@/lib/generation/provider";
import { list, metadataSchema, uuid } from "@/lib/validation";
import { generationConfigured, site } from "@/lib/config";
import { privateHeaders } from "@/lib/downloads";
import { z } from "zod";
import { mayGenerate } from "@/lib/generation/permissions";
export const runtime = "nodejs";
async function checked<T extends { error: unknown }>(promise: PromiseLike<T>) {
  const r = await promise;
  if (r.error)
    throw new Error(
      typeof r.error === "object" && r.error && "message" in r.error
        ? String(r.error.message)
        : "The operation could not be saved.",
    );
  return r;
}
export async function POST(request: Request) {
  let id = "";
  try {
    const admin = await requireAdmin();
    const origin = request.headers.get("origin");
    if (!origin || (origin !== new URL(request.url).origin && origin !== site.url))
      throw new AccessError(403, "Invalid request origin.");
    if (Number(request.headers.get("content-length") || 0) > MAX_UPLOAD + 128 * 1024)
      throw new AccessError(413, "The upload is too large.");
    const form = await request.formData();
    const action = String(form.get("action") || "");
    const db = serviceClient();
    if (action === "create-collection") {
      const data = z
        .object({
          title: z.string().min(3).max(100),
          slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
          description: z.string().min(40).max(1200),
          category: z.enum(["kpop", "pop", "sports", "babies", "pets", "animals"]),
        })
        .parse(Object.fromEntries(form));
      await checked(db.from("collections").insert({ ...data, aliases: list(form.get("aliases")) }));
    } else if (action === "create") {
      const title = z.string().trim().min(4).max(140).parse(form.get("title"));
      id = randomUUID();
      const slug = `${
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 75) || "coloring-page"
      }-${id.slice(0, 8)}`;
      await checked(
        db
          .from("pages")
          .insert({ id, title, slug, description: "", difficulty: "Easy", style: "Portrait" }),
      );
      await checked(db.from("sources").insert({ page_id: id }));
    } else {
      id = uuid.parse(form.get("page_id"));
      const { data: page } = await checked(db.from("pages").select("*").eq("id", id).single());
      if (!page) throw new AccessError(404, "Page not found.");
      if (["publish", "approve", "unpublish", "archive", "restore"].includes(action)) {
        const status = {
          publish: "published",
          approve: "approved",
          unpublish: "draft",
          archive: "archived",
          restore: "draft",
        }[action];
        await checked(
          db.rpc("transition_page", { p_page: id, p_actor: admin.id, p_status: status }),
        );
      } else {
        if (page.status === "published" || page.status === "archived")
          throw new Error("Unpublish or restore this page before editing it.");
        const { data: active } = await checked(
          db
            .from("generation_jobs")
            .select("id")
            .eq("page_id", id)
            .in("status", ["pending", "running"])
            .limit(1),
        );
        if (active?.length)
          throw new Error("Wait for the active job to finish before editing this page.");
        if (action === "metadata") {
          const parsed = metadataSchema.parse({
            ...Object.fromEntries(form),
            tags: list(form.get("tags")),
            aliases: list(form.get("aliases")),
          });
          const collectionIds = form.getAll("collections").map((v) => uuid.parse(v));
          await checked(
            db
              .from("pages")
              .update({ ...parsed, status: "draft" })
              .eq("id", id),
          );
          await checked(
            db
              .from("asset_versions")
              .update({ reviewed_by: null, reviewed_at: null, content_checks: {} })
              .eq("page_id", id),
          );
          await checked(db.from("page_collections").delete().eq("page_id", id));
          if (collectionIds.length)
            await checked(
              db
                .from("page_collections")
                .insert(collectionIds.map((collection_id) => ({ page_id: id, collection_id }))),
            );
        } else if (action === "rights") {
          const fields = [
            "owner_source",
            "evidence",
            "transformation_scope",
            "distribution_scope",
            "monetization_scope",
            "provider_processing_scope",
            "attribution",
            "territory",
            "recognizable_review",
          ];
          const values = Object.fromEntries(
            fields.map((key) => [
              key,
              z
                .string()
                .max(key === "attribution" ? 200 : 10000)
                .parse(String(form.get(key) || ""))
                .trim(),
            ]),
          );
          const status = z
            .enum(["pending", "approved", "rejected"])
            .parse(form.get("rights_status"));
          const expires = String(form.get("expires_at") || "");
          if (expires && !Number.isFinite(Date.parse(expires)))
            throw new Error("Invalid expiry date.");
          await checked(
            db
              .from("sources")
              .update({
                ...values,
                share_original: form.get("share_original") === "on",
                expires_at: expires ? new Date(expires).toISOString() : null,
                rights_status: status,
                reviewer: status === "approved" ? admin.id : null,
                reviewed_at: status === "approved" ? new Date().toISOString() : null,
              })
              .eq("page_id", id),
          );
        } else if (
          action === "upload-source" ||
          action === "import-line-art" ||
          action === "upload-colored"
        ) {
          const file = form.get("file");
          if (!(file instanceof File)) throw new Error("Choose an image to upload.");
          if (file.size > MAX_UPLOAD) throw new Error("Upload must be 4 MB or smaller.");
          const raster = await sanitizeRaster(Buffer.from(await file.arrayBuffer()));
          const key = `sources/${id}/${action}/${raster.inputHash}.png`;
          await putPrivate(key, raster.png, "image/png");
          await checked(
            db
              .from("sources")
              .update(
                action === "upload-source"
                  ? {
                      source_key: key,
                      share_original: false,
                      input_hash: raster.inputHash,
                      rights_status: "pending",
                      reviewer: null,
                      reviewed_at: null,
                    }
                  : action === "upload-colored"
                    ? { colored_key: key }
                    : { line_art_key: key },
              )
              .eq("page_id", id),
          );
          if (action === "import-line-art") await enqueue("prepare", key, raster.inputHash);
        } else if (action === "generate" || action === "prepare") {
          const { data: source } = await checked(
            db.from("sources").select("*").eq("page_id", id).single(),
          );
          if (action === "generate") {
            if (!generationConfigured)
              throw new Error(
                "Generation is unavailable: OPENAI_API_KEY is not configured. Import line art instead.",
              );
            if (!source?.source_key || !mayGenerate(source))
              throw new Error(
                "Review source rights and permission to send the image to the provider first.",
              );
            await enqueue("generate", source.source_key, source.input_hash);
          } else {
            if (!source?.line_art_key) throw new Error("Import line art before preparing it.");
            const { readPrivate } = await import("@/lib/assets/storage");
            const data = await readPrivate(source.line_art_key);
            await enqueue("prepare", source.line_art_key, hash(data));
          }
        } else if (action === "review") {
          if (!page.asset_version) throw new Error("Prepare assets before reviewing them.");
          const checks = Object.fromEntries(
            ["likeness", "anatomy", "clothing", "closed_shapes", "margins", "print_quality"].map(
              (key) => [key, form.get(key) === "on"],
            ),
          );
          if (!Object.values(checks).every(Boolean))
            throw new Error("Complete all six content checks before recording approval.");
          await checked(
            db
              .from("asset_versions")
              .update({
                content_checks: checks,
                reviewed_by: admin.id,
                reviewed_at: new Date().toISOString(),
              })
              .eq("page_id", id)
              .eq("version", page.asset_version),
          );
        } else throw new Error("Unknown operation.");
        async function enqueue(kind: "generate" | "prepare", key: string, inputHash: string) {
          const { data: source } = await checked(
            db
              .from("sources")
              .select("attribution,share_original,source_key,colored_key")
              .eq("page_id", id)
              .single(),
          );
          const settings = configuredSettings(page.difficulty, page.style);
          const idem = hash(
            JSON.stringify({
              id,
              kind,
              key,
              inputHash,
              settings,
              sourceVariants: source,
              attribution: source?.attribution,
              prompt: PROMPT_VERSION,
            }),
          );
          const { data: existing } = await checked(
            db
              .from("generation_jobs")
              .select("id,status")
              .eq("idempotency_key", idem)
              .maybeSingle(),
          );
          if (existing)
            throw new Error(
              `This exact job already exists (${existing.status}). Inspect its result before retrying; use the operator retry command after reviewing any ambiguous charge.`,
            );
          await checked(
            db.from("generation_jobs").insert({
              page_id: id,
              kind,
              idempotency_key: idem,
              requested_by: admin.id,
              input_key: key,
              input_hash: inputHash,
              settings,
              prompt_version: PROMPT_VERSION,
              provider: kind === "generate" ? "openai" : null,
              model: kind === "generate" ? settings.model : null,
            }),
          );
          await checked(db.from("pages").update({ status: "draft" }).eq("id", id));
        }
      }
    }
    revalidatePath("/", "layout");
    return Response.redirect(
      new URL(`/admin${id ? `/pages/${id}` : ""}?notice=saved`, request.url),
      303,
    );
  } catch (error) {
    if (error instanceof AccessError)
      return Response.json(
        { error: error.message },
        { status: error.status, headers: privateHeaders },
      );
    const message =
      error instanceof z.ZodError
        ? "Some fields are missing or invalid. Check the form and try again."
        : error instanceof Error
          ? error.message
          : "The operation failed.";
    return Response.redirect(
      new URL(
        `/admin${uuid.safeParse(id).success ? `/pages/${id}` : ""}?error=${encodeURIComponent(message.slice(0, 350))}`,
        request.url,
      ),
      303,
    );
  }
}
