import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const admin = "30000000-0000-4000-8000-000000000001";
const member = "30000000-0000-4000-8000-000000000002";
const id = "40000000-0000-4000-8000-000000000001";
let db: PGlite;
before(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
    alter table storage.objects enable row level security;
    grant usage on schema public,auth,storage to anon,authenticated,service_role;
    grant select,insert,update,delete on storage.objects to anon,authenticated,service_role;`);
  await db.exec(await readFile("supabase/migrations/20261030225548_phase_one.sql", "utf8"));
  await db.exec(await readFile("supabase/migrations/20261130203400_creator_accounts.sql", "utf8"));
  await db.exec(await readFile("supabase/migrations/20261130205031_studio_variants.sql", "utf8"));
  await db.exec("set search_path=colormyidol,public");
  await db.exec(`insert into auth.users values('${admin}'),('${member}');insert into colormyidol.admin_users(user_id) values('${admin}');
    insert into colormyidol.collections(id,slug,title,description,category) values('20000000-0000-4000-8000-000000000001','studio','Studio','An original useful collection introduction for the catalog.','pop');
    insert into colormyidol.pages(id,slug,title,description,difficulty,style) values('${id}','test-art','Test art','An original detailed description with useful coloring guidance.','Easy','Portrait');
    insert into colormyidol.sources(page_id) values('${id}');
    insert into colormyidol.page_collections values('${id}','20000000-0000-4000-8000-000000000001');`);
});
after(async () => {
  await db.close();
});
async function role<T>(name: string, user: string, fn: () => Promise<T>) {
  await db.exec(`set role ${name};`);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  try {
    return await fn();
  } finally {
    await db.exec("reset role;");
  }
}
test("anonymous and non-admin cannot see drafts, private records, or mutate data", async () => {
  for (const name of ["anon", "authenticated"]) {
    await role(name, member, async () => {
      assert.equal((await db.query("select * from pages")).rows.length, 0);
      assert.equal((await db.query("select * from collections")).rows.length, 0);
      for (const table of [
        "sources",
        "asset_versions",
        "generation_jobs",
        "daily_counters",
        "security_limits",
      ])
        await assert.rejects(db.query(`select * from ${table}`), /permission denied/);
      await assert.rejects(db.query("update pages set status='published'"), /permission denied/);
      await assert.rejects(
        db.query("select transition_page($1,$2,'published')", [id, admin]),
        /permission denied/,
      );
      assert.equal((await db.query("select * from storage.objects")).rows.length, 0);
      await assert.rejects(
        db.query(
          "insert into storage.objects(bucket_id,name) values('artwork-private','clean-letter.pdf')",
        ),
        /row-level security/,
      );
    });
  }
});
test("membership is live and user metadata cannot grant administrator access", async () => {
  await role("authenticated", member, async () =>
    assert.equal((await db.query("select * from admin_users")).rows.length, 0),
  );
  await role("authenticated", admin, async () =>
    assert.equal((await db.query("select * from admin_users")).rows.length, 1),
  );
  await assert.rejects(
    db.query("select transition_page($1,$2,'published')", [id, member]),
    /Admin required/,
  );
});
test("publication refuses missing evidence and missing output assets", async () => {
  await assert.rejects(
    db.query("select transition_page($1,$2,'published')", [id, admin]),
    /rights evidence/,
  );
  await db.query(
    `update sources set owner_source='Original test source',evidence='Test-only evidence fixture, not a real permission record.',transformation_scope='Permitted test transformation',distribution_scope='Permitted test distribution',monetization_scope='No commercialization',recognizable_review='Fictional original subject; no real recognizable person.',territory='Worldwide',rights_status='approved',reviewer=$2 where page_id=$1`,
    [id, admin],
  );
  await assert.rejects(
    db.query("select transition_page($1,$2,'published')", [id, admin]),
    /Current assets/,
  );
  await db.query(
    `insert into asset_versions(page_id,version,manifest,reviewed_by,content_checks) values($1,'test-v1','{}',$2,'{"likeness":true,"anatomy":true,"clothing":true,"closed_shapes":true,"margins":true,"print_quality":true}')`,
    [id, admin],
  );
  await db.query("update pages set asset_version='test-v1' where id=$1", [id]);
  await assert.rejects(
    db.query("select transition_page($1,$2,'published')", [id, admin]),
    /Current assets/,
  );
});
test("approved catalog appears and unpublishing removes every public relationship immediately", async () => {
  const files = Object.fromEntries(
    [
      "master.png",
      "free.png",
      "clean-letter.pdf",
      "clean-a4.pdf",
      "free-letter.pdf",
      "free-a4.pdf",
      "preview.webp",
      "og.png",
    ].map((n) => [n, `private/${n}`]),
  );
  await db.query("update asset_versions set manifest=$1 where page_id=$2", [{ files }, id]);
  await db.query("select transition_page($1,$2,'published')", [id, admin]);
  await role("anon", "", async () => {
    for (const t of ["pages", "collections", "page_collections"])
      assert.equal((await db.query(`select * from ${t}`)).rows.length, 1);
  });
  await assert.rejects(
    db.query("update sources set attribution='changed' where page_id=$1", [id]),
    /Unpublish/,
  );
  await assert.rejects(
    db.query("update pages set title='Sneaky change' where id=$1", [id]),
    /Unpublish/,
  );
  await db.query("select transition_page($1,$2,'draft')", [id, admin]);
  await role("anon", "", async () => {
    for (const t of ["pages", "collections", "page_collections"])
      assert.equal((await db.query(`select * from ${t}`)).rows.length, 0);
  });
});
test("demo records stay invisible even if internally published", async () => {
  await db.query("update pages set is_demo=true where id=$1", [id]);
  await db.query("select transition_page($1,$2,'published')", [id, admin]);
  await role("anon", "", async () =>
    assert.equal((await db.query("select * from pages")).rows.length, 0),
  );
  await db.query("select transition_page($1,$2,'draft')", [id, admin]);
  await db.query("update pages set is_demo=false where id=$1", [id]);
});
test("rights edits invalidate content review; expired or restricted rights block publishing", async () => {
  await db.query("update sources set territory='Canada' where page_id=$1", [id]);
  assert.equal(
    (
      await db.query<{ reviewed_by: string | null }>(
        "select reviewed_by from asset_versions where page_id=$1",
        [id],
      )
    ).rows[0].reviewed_by,
    null,
  );
  await assert.rejects(
    db.query("select transition_page($1,$2,'published')", [id, admin]),
    /rights evidence/,
  );
  await db.query(
    "update sources set territory='Worldwide',expires_at=now()-interval '1 day' where page_id=$1",
    [id],
  );
  await assert.rejects(
    db.query("select transition_page($1,$2,'published')", [id, admin]),
    /rights evidence/,
  );
});
test("job claims are exclusive, idempotent, and expired paid jobs fail without retry", async () => {
  const job = "50000000-0000-4000-8000-000000000001";
  const token = "60000000-0000-4000-8000-000000000001";
  await db.query(
    "insert into generation_jobs(id,page_id,kind,idempotency_key,requested_by,settings,input_key,input_hash) values($1,$2,'generate','unique-input',$3,'{}','private/source.png','hash')",
    [job, id, admin],
  );
  await assert.rejects(
    db.query(
      "insert into generation_jobs(page_id,kind,idempotency_key,requested_by,settings,input_key,input_hash) values($1,'generate','unique-input',$2,'{}','x','h')",
      [id, admin],
    ),
    /unique/,
  );
  assert.equal((await db.query("select * from claim_job($1)", [token])).rows.length, 1);
  assert.equal((await db.query("select * from claim_job($1)", [token])).rows.length, 0);
  await db.query(
    "update generation_jobs set claimed_at=now()-interval '30 minutes',provider_started_at=now()-interval '29 minutes' where id=$1",
    [job],
  );
  await db.query("select recover_jobs()");
  const row = (
    await db.query<{ status: string; ambiguous: boolean }>(
      "select status,ambiguous from generation_jobs where id=$1",
      [job],
    )
  ).rows[0];
  assert.equal(row.status, "failed");
  assert.equal(row.ambiguous, true);
  assert.equal((await db.query("select * from claim_job($1)", [token])).rows.length, 0);
});
test("worker completion is atomic and active jobs freeze input edits", async () => {
  const job = "50000000-0000-4000-8000-000000000002";
  const token = "60000000-0000-4000-8000-000000000002";
  await db.query(
    "insert into generation_jobs(id,page_id,kind,idempotency_key,requested_by,settings,input_key,input_hash) values($1,$2,'prepare','second-input',$3,'{}','private/import.png','hash')",
    [job, id, admin],
  );
  await db.query("select * from claim_job($1)", [token]);
  await assert.rejects(
    db.query("update pages set title='Changed during job' where id=$1", [id]),
    /active job/,
  );
  await assert.rejects(
    db.query("update sources set evidence='Changed during job' where page_id=$1", [id]),
    /active job/,
  );
  await assert.rejects(
    db.query("delete from page_collections where page_id=$1", [id]),
    /active jobs/,
  );
  await assert.rejects(
    db.query("select finish_job($1,$2,'{}','')", [job, admin]),
    /no longer owns/,
  );
  const manifest = {
    version: "finished-v2",
    width: 2400,
    height: 3132,
    files: { "free-letter.pdf": "private/free-letter.pdf" },
  };
  await role("service_role", "", async () => {
    await db.query("select finish_job($1,$2,$3,'')", [job, token, manifest]);
  });
  const page = (
    await db.query<{ status: string; asset_version: string }>(
      "select status,asset_version from pages where id=$1",
      [id],
    )
  ).rows[0];
  assert.equal(page.status, "draft");
  assert.equal(page.asset_version, "finished-v2");
  assert.equal(
    (await db.query<{ status: string }>("select status from generation_jobs where id=$1", [job]))
      .rows[0].status,
    "succeeded",
  );
});
test("database abuse limits are atomic and counters separate authorization from preparation", async () => {
  assert.equal(
    (await db.query<{ ok: boolean }>("select consume_limit('daily-hmac',2,600) as ok")).rows[0].ok,
    true,
  );
  assert.equal(
    (await db.query<{ ok: boolean }>("select consume_limit('daily-hmac',2,600) as ok")).rows[0].ok,
    true,
  );
  assert.equal(
    (await db.query<{ ok: boolean }>("select consume_limit('daily-hmac',2,600) as ok")).rows[0].ok,
    false,
  );
  await db.query("select count_download($1,false)", [id]);
  await db.query("select count_download($1,false)", [id]);
  await db.query("select count_download($1,true)", [id]);
  const row = (
    await db.query<{ authorizations: number; responses_prepared: number }>(
      "select * from daily_counters",
    )
  ).rows[0];
  assert.equal(Number(row.authorizations), 2);
  assert.equal(Number(row.responses_prepared), 1);
  assert.equal((await db.query("select id from storage.buckets")).rows.length, 0);
});
test("credit reservations, refunds, subscription expiry and permanent unlocks", async () => {
  const first = "90000000-0000-4000-8000-000000000001",
    second = "90000000-0000-4000-8000-000000000002";
  async function value(sql: string, args: unknown[] = []) {
    return (await db.query<{ v: unknown }>(sql, args)).rows[0].v;
  }
  const reserve = (key: string) =>
    value("select reserve_creation($1,$2,'My pet','private',false) v", [member, key]);
  assert.equal(await reserve(first), "reserved");
  assert.equal(await reserve(first), "processing");
  assert.equal(await reserve(second), "busy");
  assert.equal(await value("select finish_creation($1,$2,null) v", [member, first]), true);
  assert.equal(await reserve(second), "reserved");
  await value("select finish_creation($1,$2,'{}') v", [member, second]);
  assert.equal(await reserve("90000000-0000-4000-8000-000000000003"), "insufficient");
  await db.query(
    "select credit_purchase($1,'session-test',2),credit_purchase($1,'session-test',2)",
    [member],
  );
  assert.equal(await value("select points v from creator_accounts where user_id=$1", [member]), 2);
  for (const spend of [false, true, true])
    assert.equal(await value("select clean_access($1,$2,$3) v", [member, first, spend]), spend);
  assert.equal(await value("select points v from creator_accounts where user_id=$1", [member]), 1);
  await db.query("select sync_subscription('a','b',$1,now()+interval '1 hour',2)", [member]);
  assert.equal(await value("select clean_access($1,$2,false) v", [member, second]), true);
  await db.query("select sync_subscription('a','b',$1,now()-interval '1 hour',3)", [member]);
  assert.equal(await value("select clean_access($1,$2,false) v", [member, second]), false);
  for (const r of ["anon", "authenticated"])
    await role(r, member, async () => {
      await assert.rejects(db.query("select * from creations"), /permission denied/);
      await assert.rejects(
        db.query("select credit_purchase($1,'fake',999)", [member]),
        /permission denied/,
      );
    });
});
