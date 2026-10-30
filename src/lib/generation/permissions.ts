export function mayGenerate(
  source: {
    rights_status: string;
    reviewer: string | null;
    owner_source: string;
    evidence: string;
    transformation_scope: string;
    provider_processing_scope: string;
    recognizable_review: string;
    expires_at: string | null;
    source_key?: string | null;
    input_hash?: string | null;
  } | null,
  input?: { key: string; hash: string },
): boolean {
  return Boolean(
    source &&
    source.rights_status === "approved" &&
    source.reviewer &&
    source.owner_source.trim().length >= 3 &&
    source.evidence.trim().length >= 20 &&
    source.transformation_scope.trim().length >= 10 &&
    source.provider_processing_scope.trim().length >= 20 &&
    source.recognizable_review.trim().length >= 20 &&
    (!input || (source.source_key === input.key && source.input_hash === input.hash)) &&
    (!source.expires_at || new Date(source.expires_at).getTime() > Date.now()),
  );
}
