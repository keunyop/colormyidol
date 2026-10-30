import { randomUUID } from "node:crypto";
import { serviceClient } from "../src/lib/supabase/service";
import { uuid } from "../src/lib/validation";
const id = uuid.parse(process.argv[2]);
if (!process.argv.includes("--reviewed-provider-outcome"))
  throw new Error(
    "Review provider usage and the failure reason, then pass --reviewed-provider-outcome. This may incur another generation charge.",
  );
const db = serviceClient();
const { data: job, error } = await db
  .from("generation_jobs")
  .select("*")
  .eq("id", id)
  .eq("status", "failed")
  .single();
if (error || !job) throw new Error("Failed job not found.");
// Deliberate new job; original failed audit history is retained. Never reset attempts in place.
const { error: insertError } = await db
  .from("generation_jobs")
  .insert({
    page_id: job.page_id,
    kind: job.kind,
    idempotency_key: `${job.idempotency_key}:reviewed-retry:${randomUUID()}`,
    requested_by: job.requested_by,
    settings: job.settings,
    input_key: job.input_key,
    input_hash: job.input_hash,
    prompt_version: job.prompt_version,
    provider: job.provider,
    model: job.model,
    output_key: job.output_key,
    cost_basis: `Manual retry of ${id}; operator reviewed provider outcome.`,
  });
if (insertError) throw new Error(insertError.message);
console.log("New audited job queued. Saved provider output will be reused if available.");
