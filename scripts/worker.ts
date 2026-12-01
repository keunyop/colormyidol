import { randomUUID } from "node:crypto";
import { mayGenerate } from "../src/lib/generation/permissions";
import { serviceClient } from "../src/lib/supabase/service";
import { readPrivate, putPrivate, storePrepared } from "../src/lib/assets/storage";
import { sanitizeRaster, hash } from "../src/lib/assets/raster";
import { prepareAssets } from "../src/lib/assets/pipeline";
import {
  OpenAIImageEditor,
  retryDecision,
  generationSettingsSchema,
  ProviderUnavailable,
} from "../src/lib/generation/provider";
const db = serviceClient();
const once = process.argv.includes("--once");
const recoverOnly = process.argv.includes("--recover-only");
async function check<T extends { error: unknown }>(result: PromiseLike<T>) {
  const r = await result;
  if (r.error) throw new Error("Database operation failed. Check database availability.");
  return r;
}
await check(db.rpc("recover_jobs"));
if (recoverOnly) {
  console.log("Expired leases recovered; ambiguous paid operations require operator review.");
  process.exit(0);
}
let stopping = false;
process.on("SIGINT", () => {
  stopping = true;
});
process.on("SIGTERM", () => {
  stopping = true;
});
do {
  const token = randomUUID();
  const claim = await check(db.rpc("claim_job", { p_token: token }));
  const job = claim.data?.[0];
  if (!job) {
    if (once) break;
    await new Promise((r) => setTimeout(r, 5000));
    continue;
  }
  let paidStarted = false;
  const update = (values: Record<string, unknown>) =>
    check(
      db
        .from("generation_jobs")
        .update(values)
        .eq("id", job.id)
        .eq("claim_token", token)
        .eq("status", "running"),
    );
  try {
    const { data: page } = await check(
      db.from("pages").select("status").eq("id", job.page_id).single(),
    );
    if (!page || page.status === "published" || page.status === "archived")
      throw new Error("Unpublish or restore the page before processing assets.");
    const { data: rights } = await check(
      db.from("sources").select("*").eq("page_id", job.page_id).single(),
    );
    if (
      job.kind === "generate" &&
      !mayGenerate(rights, { key: job.input_key, hash: job.input_hash })
    ) {
      throw new ProviderUnavailable(
        "The queued source must still match the current reviewed source and provider-processing permission. Review changes and queue a new job.",
      );
    }
    if (job.kind === "prepare" && rights?.line_art_key !== job.input_key) {
      throw new ProviderUnavailable(
        "The imported line art changed after this job was queued. Prepare the current import instead.",
      );
    }
    let output: Buffer;
    if (job.output_key) {
      output = await readPrivate(job.output_key);
    } else if (job.kind === "generate") {
      if (!process.env.OPENAI_API_KEY)
        throw new ProviderUnavailable(
          "Generation is unconfigured: set OPENAI_API_KEY or import line art.",
        );
      const input = await readPrivate(job.input_key);
      if (hash(input) !== job.input_hash) throw new Error("Input hash mismatch.");
      const settings = generationSettingsSchema.parse(job.settings);
      await update({ provider_started_at: new Date().toISOString() });
      paidStarted = true;
      const generated = await new OpenAIImageEditor().edit(input, settings);
      const safe = await sanitizeRaster(generated.png, 32 * 1024 * 1024);
      output = safe.png;
      const outputKey = `jobs/${job.id}/output.png`;
      await putPrivate(outputKey, output, "image/png");
      // Persist the paid result before preparing exports so retries reuse it.
      await update({
        output_key: outputKey,
        output_width: safe.width,
        output_height: safe.height,
        provider_request_id: generated.requestId,
        cost_usd: generated.costUsd,
        cost_basis: generated.costBasis,
        usage: generated.usage,
      });
      paidStarted = false;
    } else {
      output = await readPrivate(job.input_key);
      if (hash(output) !== job.input_hash) throw new Error("Input hash mismatch.");
    }
    const manifest = await storePrepared(
      job.page_id,
      await prepareAssets(
        output,
        rights?.attribution || "",
        rights?.colored_key ? await readPrivate(rights.colored_key) : undefined,
        rights?.share_original && rights.source_key
          ? await readPrivate(rights.source_key)
          : undefined,
      ),
    );
    await check(
      db.rpc("finish_job", {
        p_job: job.id,
        p_token: token,
        p_manifest: manifest,
        p_attribution: rights?.attribution || "",
      }),
    );
    console.log(
      `Job ${job.id} prepared a draft (${manifest.dpi.letter} DPI Letter / ${manifest.dpi.a4} DPI A4). Human review is required.`,
    );
  } catch (error) {
    const decision = retryDecision(error, job.attempts, paidStarted);
    await update({
      status: decision.retry ? "pending" : "failed",
      ambiguous: decision.ambiguous,
      error: decision.message,
      available_at: new Date(
        Date.now() + Math.min(300, 30 * 2 ** job.attempts) * 1000,
      ).toISOString(),
      finished_at: decision.retry ? null : new Date().toISOString(),
      claim_token: null,
    });
    console.error(`Job ${job.id}: ${decision.message}`);
  }
} while (!once && !stopping);
