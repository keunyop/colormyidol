create schema colormyidol;
grant usage on schema colormyidol to anon,authenticated,service_role;
-- ColorMyIdol Phase 1. Private records have no browser-facing grants.
create table colormyidol.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table colormyidol.collections (
  id uuid primary key default gen_random_uuid(), slug text not null unique,
  title text not null, description text not null, category text not null check (category in ('kpop','pop')),
  aliases text[] not null default '{}'
);
create table colormyidol.pages (
  id uuid primary key default gen_random_uuid(), slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null, description text not null,
  difficulty text not null check (difficulty in ('Easy','Medium','Detailed')),
  style text not null check (style in ('Chibi','Portrait','Stage Scene')),
  member text not null default '', tags text[] not null default '{}', aliases text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','approved','published','archived')),
  asset_version text, attribution text not null default '', is_demo boolean not null default false,
  published_at timestamptz, availability_end_at timestamptz, updated_at timestamptz not null default now()
);
create index published_pages on colormyidol.pages(published_at desc) where status='published' and not is_demo;
create table colormyidol.page_collections (
  page_id uuid not null references colormyidol.pages(id) on delete cascade,
  collection_id uuid not null references colormyidol.collections(id) on delete cascade,
  primary key(page_id,collection_id)
);
create index collection_pages on colormyidol.page_collections(collection_id,page_id);
create table colormyidol.sources (
  page_id uuid primary key references colormyidol.pages(id) on delete cascade,
  owner_source text not null default '', evidence text not null default '',
  transformation_scope text not null default '', distribution_scope text not null default '', monetization_scope text not null default '',
  provider_processing_scope text not null default '', attribution text not null default '' check (length(attribution)<=200),
  expires_at timestamptz, territory text not null default '',
  recognizable_review text not null default '', rights_status text not null default 'pending' check(rights_status in ('pending','approved','rejected')),
  reviewer uuid references auth.users(id), reviewed_at timestamptz,
  source_key text, input_hash text, line_art_key text
);
create table colormyidol.asset_versions (
  id uuid primary key default gen_random_uuid(), page_id uuid not null references colormyidol.pages(id) on delete cascade,
  version text not null, manifest jsonb not null, attribution text not null default '',
  content_checks jsonb not null default '{}', reviewed_by uuid references auth.users(id), reviewed_at timestamptz,
  created_at timestamptz not null default now(), unique(page_id,version)
);
create table colormyidol.generation_jobs (
  id uuid primary key default gen_random_uuid(), page_id uuid not null references colormyidol.pages(id),
  kind text not null check(kind in ('generate','prepare')), status text not null default 'pending' check(status in ('pending','running','succeeded','failed')),
  idempotency_key text not null unique, requested_by uuid not null references auth.users(id),
  settings jsonb not null, input_key text not null, input_hash text not null,
  prompt_version text not null default 'coloring-v1', provider text, model text,
  attempts integer not null default 0, max_attempts integer not null default 3 check(max_attempts between 1 and 3),
  available_at timestamptz not null default now(), claimed_at timestamptz, claim_token uuid,
  provider_started_at timestamptz, provider_request_id text, output_key text, output_width integer, output_height integer,
  cost_usd numeric, cost_basis text, usage jsonb, error text, ambiguous boolean not null default false,
  created_at timestamptz not null default now(), finished_at timestamptz
);
create index claimable_jobs on colormyidol.generation_jobs(available_at,created_at) where status='pending';
create unique index one_active_job_per_page on colormyidol.generation_jobs(page_id) where status in ('pending','running');
create table colormyidol.daily_counters (
  day date not null, page_id uuid not null references colormyidol.pages(id),
  authorizations bigint not null default 0, responses_prepared bigint not null default 0,
  primary key(day,page_id)
);
create table colormyidol.security_limits (
  key_hash text primary key, window_start timestamptz not null, hits integer not null,
  expires_at timestamptz not null
);
create index expired_limits on colormyidol.security_limits(expires_at);

alter table colormyidol.admin_users enable row level security;
alter table colormyidol.collections enable row level security;
alter table colormyidol.pages enable row level security;
alter table colormyidol.page_collections enable row level security;
alter table colormyidol.sources enable row level security;
alter table colormyidol.asset_versions enable row level security;
alter table colormyidol.generation_jobs enable row level security;
alter table colormyidol.daily_counters enable row level security;
alter table colormyidol.security_limits enable row level security;

revoke all on colormyidol.admin_users,colormyidol.collections,colormyidol.pages,colormyidol.page_collections,colormyidol.sources,colormyidol.asset_versions,colormyidol.generation_jobs,colormyidol.daily_counters,colormyidol.security_limits from anon,authenticated;
grant select on colormyidol.pages,colormyidol.collections,colormyidol.page_collections to anon,authenticated;
grant select on colormyidol.admin_users to authenticated;
grant all on colormyidol.admin_users,colormyidol.collections,colormyidol.pages,colormyidol.page_collections,colormyidol.sources,colormyidol.asset_versions,colormyidol.generation_jobs,colormyidol.daily_counters,colormyidol.security_limits to service_role;
create policy own_admin_membership on colormyidol.admin_users for select to authenticated using (user_id=(select auth.uid()));
create policy published_pages on colormyidol.pages for select to anon,authenticated using (status='published' and not is_demo and (availability_end_at is null or availability_end_at>now()));
create policy visible_relationships on colormyidol.page_collections for select to anon,authenticated using (exists(select 1 from colormyidol.pages p where p.id=page_id));
create policy useful_collections on colormyidol.collections for select to anon,authenticated using (exists(select 1 from colormyidol.page_collections pc where pc.collection_id=id));

create function colormyidol.enforce_publication() returns trigger language plpgsql set search_path='' as $$
declare s colormyidol.sources; a colormyidol.asset_versions;
begin
  new.updated_at=now();
  if tg_op='UPDATE' and old.status='published' and
    (new.title,new.slug,new.description,new.difficulty,new.style,new.member,new.tags,new.aliases,new.asset_version,new.attribution,new.is_demo)
    is distinct from (old.title,old.slug,old.description,old.difficulty,old.style,old.member,old.tags,old.aliases,old.asset_version,old.attribution,old.is_demo) then
    raise exception 'Unpublish before editing published content';
  end if;
  if tg_op='UPDATE' and (new.title,new.slug,new.description,new.difficulty,new.style,new.member,new.tags,new.aliases)
    is distinct from (old.title,old.slug,old.description,old.difficulty,old.style,old.member,old.tags,old.aliases)
    and exists(select 1 from colormyidol.generation_jobs where page_id=new.id and status in ('pending','running')) then
    raise exception 'Wait for the active job before editing metadata';
  end if;
  if new.status in ('approved','published') then
    select * into s from colormyidol.sources where page_id=new.id;
    select * into a from colormyidol.asset_versions where page_id=new.id and version=new.asset_version;
    if s.page_id is null or s.rights_status<>'approved' or s.reviewer is null
      or length(trim(s.owner_source))<3 or length(trim(s.evidence))<20
      or length(trim(s.transformation_scope))<10 or length(trim(s.distribution_scope))<10
      or length(trim(s.monetization_scope))<5 or length(trim(s.recognizable_review))<20
      or s.territory<>'Worldwide' or (s.expires_at is not null and s.expires_at<=now()) then
      raise exception 'Recorded rights evidence, scope, worldwide clearance and recognizable-subject review are required';
    end if;
    if a.id is null or a.reviewed_by is null or a.attribution<>s.attribution
      or not coalesce(a.manifest->'files' ?& array['master.png','free.png','clean-letter.pdf','clean-a4.pdf','free-letter.pdf','free-a4.pdf','preview.webp','og.png'],false)
      or not (a.content_checks @> '{"likeness":true,"anatomy":true,"clothing":true,"closed_shapes":true,"margins":true,"print_quality":true}') then
      raise exception 'Current assets, required attribution, and all six human content checks are required';
    end if;
    if length(new.description)<40 or not exists(select 1 from colormyidol.page_collections where page_id=new.id) then
      raise exception 'A useful description and a collection are required';
    end if;
    new.attribution=s.attribution;
    new.availability_end_at=s.expires_at;
    if new.status='published' then new.published_at=coalesce(new.published_at,now()); end if;
  end if;
  return new;
end $$;
create trigger publication_guard before insert or update on colormyidol.pages for each row execute function colormyidol.enforce_publication();

create function colormyidol.guard_source_edit() returns trigger language plpgsql set search_path='' as $$
begin
  perform 1 from colormyidol.pages where id=new.page_id for update;
  if exists(select 1 from colormyidol.pages where id=new.page_id and status='published') then raise exception 'Unpublish before editing source or rights'; end if;
  if exists(select 1 from colormyidol.generation_jobs where page_id=new.page_id and status in ('pending','running')) then raise exception 'Wait for the active job before editing source or rights'; end if;
  update colormyidol.pages set status='draft' where id=new.page_id;
  update colormyidol.asset_versions set reviewed_by=null,reviewed_at=null,content_checks='{}' where page_id=new.page_id;
  return new;
end $$;
create trigger source_edit_guard before update on colormyidol.sources for each row execute function colormyidol.guard_source_edit();

create function colormyidol.guard_relationship_edit() returns trigger language plpgsql set search_path='' as $$
declare target uuid;
begin
  target=case when tg_op='DELETE' then old.page_id else new.page_id end;
  perform 1 from colormyidol.pages where id=target for update;
  if exists(select 1 from colormyidol.pages where id=target and status='published') or exists(select 1 from colormyidol.generation_jobs where page_id=target and status in ('pending','running')) then
    raise exception 'Unpublish and finish active jobs before changing collections';
  end if;
  update colormyidol.pages set status='draft' where id=target and status='approved';
  return case when tg_op='DELETE' then old else new end;
end $$;
create trigger relationship_edit_guard before insert or update or delete on colormyidol.page_collections for each row execute function colormyidol.guard_relationship_edit();

create function colormyidol.guard_job_insert() returns trigger language plpgsql set search_path='' as $$
begin
  perform 1 from colormyidol.pages where id=new.page_id and status not in ('published','archived') for update;
  if not found then raise exception 'Only editable drafts may queue jobs'; end if;
  if not exists(select 1 from colormyidol.admin_users where user_id=new.requested_by) then raise exception 'Admin required'; end if;
  return new;
end $$;
create trigger queue_guard before insert on colormyidol.generation_jobs for each row execute function colormyidol.guard_job_insert();

create function colormyidol.finish_job(p_job uuid,p_token uuid,p_manifest jsonb,p_attribution text) returns void language plpgsql set search_path='' as $$
declare j colormyidol.generation_jobs;
begin
  select * into j from colormyidol.generation_jobs where id=p_job and claim_token=p_token and status='running' for update;
  if j.id is null then raise exception 'Worker no longer owns this job'; end if;
  perform 1 from colormyidol.pages where id=j.page_id and status not in ('published','archived') for update;
  if not found then raise exception 'Page was archived or published while preparing'; end if;
  insert into colormyidol.asset_versions(page_id,version,manifest,attribution)
    values(j.page_id,p_manifest->>'version',p_manifest,p_attribution)
    on conflict(page_id,version) do update set manifest=excluded.manifest,attribution=excluded.attribution,content_checks='{}',reviewed_by=null,reviewed_at=null;
  update colormyidol.pages set asset_version=p_manifest->>'version',status='draft' where id=j.page_id;
  update colormyidol.generation_jobs set status='succeeded',error=null,finished_at=now(),output_width=(p_manifest->>'width')::integer,output_height=(p_manifest->>'height')::integer where id=j.id;
  if j.output_key is not null then update colormyidol.sources set line_art_key=j.output_key where page_id=j.page_id; end if;
end $$;

-- These functions are invoker-rights and executable only by the trusted backend.
create function colormyidol.transition_page(p_page uuid,p_actor uuid,p_status text) returns void language plpgsql set search_path='' as $$
begin
  if not exists(select 1 from colormyidol.admin_users where user_id=p_actor) then raise exception 'Admin required'; end if;
  if p_status not in ('draft','approved','published','archived') then raise exception 'Invalid state'; end if;
  perform 1 from colormyidol.pages where id=p_page for update;
  if not found then raise exception 'Page not found'; end if;
  if p_status in ('approved','published') and exists(select 1 from colormyidol.generation_jobs where page_id=p_page and status in ('pending','running')) then raise exception 'Wait for active jobs'; end if;
  update colormyidol.pages set status=p_status where id=p_page;
end $$;

create function colormyidol.claim_job(p_token uuid) returns setof colormyidol.generation_jobs language plpgsql set search_path='' as $$
begin
  return query update colormyidol.generation_jobs set status='running',claimed_at=now(),claim_token=p_token,attempts=attempts+1
    where id=(select id from colormyidol.generation_jobs where status='pending' and available_at<=now() and attempts<max_attempts order by created_at for update skip locked limit 1)
    returning *;
end $$;
create function colormyidol.recover_jobs() returns integer language plpgsql set search_path='' as $$
declare n integer;
begin
  -- Ambiguous paid operations never auto-retry, even after a worker crash.
  update colormyidol.generation_jobs set
    status=case when (kind='generate' and provider_started_at is not null and output_key is null) or attempts>=max_attempts then 'failed' else 'pending' end,
    ambiguous=(kind='generate' and provider_started_at is not null and output_key is null),
    error='Worker lease expired; inspect provider usage before retrying an ambiguous generation.',
    claim_token=null,available_at=now(),finished_at=case when attempts>=max_attempts or (kind='generate' and provider_started_at is not null and output_key is null) then now() else null end
    where status='running' and claimed_at<now()-interval '20 minutes';
  get diagnostics n=row_count;
  delete from colormyidol.security_limits where expires_at<now();
  return n;
end $$;
create function colormyidol.consume_limit(p_key text,p_max integer,p_seconds integer) returns boolean language plpgsql set search_path='' as $$
declare n integer;
begin
  delete from colormyidol.security_limits where expires_at<now();
  insert into colormyidol.security_limits as l(key_hash,window_start,hits,expires_at)
    values(p_key,now(),1,now()+make_interval(secs=>p_seconds))
    on conflict(key_hash) do update set
      hits=case when l.expires_at<=now() then 1 else l.hits+1 end,
      window_start=case when l.expires_at<=now() then now() else l.window_start end,
      expires_at=case when l.expires_at<=now() then now()+make_interval(secs=>p_seconds) else l.expires_at end returning hits into n;
  return n<=p_max;
end $$;
create function colormyidol.count_download(p_page uuid,p_prepared boolean) returns void language plpgsql set search_path='' as $$
begin
  insert into colormyidol.daily_counters as c(day,page_id,authorizations,responses_prepared)
    values(current_date,p_page,case when p_prepared then 0 else 1 end,case when p_prepared then 1 else 0 end)
    on conflict(day,page_id) do update set authorizations=c.authorizations+excluded.authorizations,responses_prepared=c.responses_prepared+excluded.responses_prepared;
end $$;

revoke all on function colormyidol.enforce_publication(),colormyidol.guard_source_edit(),colormyidol.guard_relationship_edit(),colormyidol.guard_job_insert(),colormyidol.finish_job(uuid,uuid,jsonb,text),colormyidol.transition_page(uuid,uuid,text),colormyidol.claim_job(uuid),colormyidol.recover_jobs(),colormyidol.consume_limit(text,integer,integer),colormyidol.count_download(uuid,boolean) from public,anon,authenticated;
grant execute on function colormyidol.finish_job(uuid,uuid,jsonb,text),colormyidol.transition_page(uuid,uuid,text),colormyidol.claim_job(uuid),colormyidol.recover_jobs(),colormyidol.consume_limit(text,integer,integer),colormyidol.count_download(uuid,boolean) to service_role;
