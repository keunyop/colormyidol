alter table colormyidol.collections drop constraint collections_category_check;
alter table colormyidol.collections add check (category in ('kpop','pop','sports','babies','pets','animals'));

create table colormyidol.creator_accounts (
  user_id uuid primary key references auth.users on delete cascade,
  points integer not null default 0 check (points >= 0),
  free_used boolean not null default false
);
create table colormyidol.creations (
  id uuid primary key, owner_id uuid not null references auth.users on delete cascade,
  title text not null, visibility text not null check (visibility in ('private','public')),
  public_consent boolean not null, check (visibility='private' or public_consent),
  status text not null default 'processing' check (status in ('processing','ready','failed')),
  charge text not null check (charge in ('free','subscription','point')),
  manifest jsonb, created_at timestamptz not null default now()
);
create index creations_owner on colormyidol.creations(owner_id, created_at desc);
create index creations_public on colormyidol.creations(created_at desc) where status='ready' and visibility='public';
create table colormyidol.artwork_unlocks (
  user_id uuid references auth.users on delete cascade, artwork uuid not null, primary key(user_id,artwork)
);
create table colormyidol.point_purchases (
  session_id text primary key, user_id uuid not null references auth.users on delete cascade
);
create table colormyidol.creator_subscriptions (
  subscription_id text primary key, customer_id text not null, user_id uuid not null references auth.users on delete cascade,
  valid_until timestamptz not null, event_time bigint not null
);
create index creator_subscriptions_owner on colormyidol.creator_subscriptions(user_id,valid_until);
alter table colormyidol.creator_accounts enable row level security;
alter table colormyidol.creations enable row level security;
alter table colormyidol.artwork_unlocks enable row level security;
alter table colormyidol.point_purchases enable row level security;
alter table colormyidol.creator_subscriptions enable row level security;
revoke all on colormyidol.creator_accounts,colormyidol.creations,colormyidol.artwork_unlocks,colormyidol.point_purchases,colormyidol.creator_subscriptions from anon,authenticated,public;
grant all on colormyidol.creator_accounts,colormyidol.creations,colormyidol.artwork_unlocks,colormyidol.point_purchases,colormyidol.creator_subscriptions to service_role;

create function colormyidol.reserve_creation(p_user uuid,p_id uuid,p_title text,p_visibility text,p_consent boolean)
returns text language plpgsql set search_path=colormyidol as $$
declare account creator_accounts; existing creations; cost text;
begin
  insert into creator_accounts(user_id) values(p_user) on conflict do nothing;
  select * into account from creator_accounts where user_id=p_user for update;
  -- Recover abandoned requests after the maximum function execution time.
  for existing in select * from creations where owner_id=p_user and status='processing' and created_at<now()-interval '15 minutes' for update loop
    perform finish_creation(p_user,existing.id,null);
  end loop;
  select * into account from creator_accounts where user_id=p_user;
  select * into existing from creations where id=p_id;
  if found then
    if existing.owner_id<>p_user then return 'invalid'; end if;
    return existing.status;
  end if;
  if exists(select 1 from creations where owner_id=p_user and status='processing') then return 'busy'; end if;
  if not account.free_used then
    update creator_accounts set free_used=true where user_id=p_user;
    cost='free';
  elsif exists(select 1 from creator_subscriptions where user_id=p_user and valid_until>now()) then cost='subscription';
  elsif account.points>0 then
    update creator_accounts set points=points-1 where user_id=p_user;
    cost='point';
  else return 'insufficient';
  end if;
  insert into creations(id,owner_id,title,visibility,public_consent,charge) values(p_id,p_user,p_title,p_visibility,p_consent,cost);
  return 'reserved';
end $$;

create function colormyidol.finish_creation(p_user uuid,p_id uuid,p_manifest jsonb)
returns boolean language plpgsql set search_path=colormyidol as $$
declare reserved text;
begin
  perform 1 from creator_accounts where user_id=p_user for update;
  update creations set manifest=p_manifest,status=case when p_manifest is null then 'failed' else 'ready' end
    where id=p_id and owner_id=p_user and status='processing' returning charge into reserved;
  if not found then return false; end if;
  if p_manifest is null then
    update creator_accounts set free_used=case when reserved='free' then false else free_used end,
      points=points+case when reserved='point' then 1 else 0 end where user_id=p_user;
  end if;
  return true;
end $$;

create function colormyidol.clean_access(p_user uuid,p_art uuid,p_spend boolean)
returns boolean language plpgsql set search_path=colormyidol as $$
begin
  insert into creator_accounts(user_id) values(p_user) on conflict do nothing;
  perform 1 from creator_accounts where user_id=p_user for update;
  if exists(select 1 from creator_subscriptions where user_id=p_user and valid_until>now())
    or exists(select 1 from artwork_unlocks where user_id=p_user and artwork=p_art) then return true; end if;
  if not p_spend then return false; end if;
  update creator_accounts set points=points-1 where user_id=p_user and points>0;
  if not found then return false; end if;
  insert into artwork_unlocks values(p_user,p_art);
  return true;
end $$;

create function colormyidol.credit_purchase(p_user uuid,p_session text,p_points integer)
returns void language plpgsql set search_path=colormyidol as $$
begin
  if p_points<1 or p_points>10000 then raise exception 'Invalid pack'; end if;
  insert into point_purchases values(p_session,p_user) on conflict do nothing;
  if found then
    insert into creator_accounts(user_id,points) values(p_user,p_points)
      on conflict(user_id) do update set points=creator_accounts.points+excluded.points;
  end if;
end $$;
create function colormyidol.sync_subscription(p_sub text,p_customer text,p_user uuid,p_until timestamptz,p_time bigint)
returns void language sql set search_path=colormyidol as $$
  insert into creator_subscriptions values(p_sub,p_customer,p_user,p_until,p_time)
    on conflict(subscription_id) do update set valid_until=excluded.valid_until,event_time=excluded.event_time
    where creator_subscriptions.event_time<=excluded.event_time and creator_subscriptions.user_id=excluded.user_id;
$$;
revoke all on function colormyidol.reserve_creation(uuid,uuid,text,text,boolean),colormyidol.finish_creation(uuid,uuid,jsonb),colormyidol.clean_access(uuid,uuid,boolean),colormyidol.credit_purchase(uuid,text,integer),colormyidol.sync_subscription(text,text,uuid,timestamptz,bigint) from public,anon,authenticated;
grant execute on function colormyidol.reserve_creation(uuid,uuid,text,text,boolean),colormyidol.finish_creation(uuid,uuid,jsonb),colormyidol.clean_access(uuid,uuid,boolean),colormyidol.credit_purchase(uuid,text,integer),colormyidol.sync_subscription(text,text,uuid,timestamptz,bigint) to service_role;


alter table colormyidol.pages add column has_colored boolean not null default false, add column has_original boolean not null default false;
create function colormyidol.refresh_variant_flags() returns trigger language plpgsql set search_path=colormyidol as $$
declare files jsonb;
begin
 select manifest->'files' into files from asset_versions where page_id=new.id and version=new.asset_version;
 new.has_colored=coalesce(files ? 'colored-preview.webp',false);
 new.has_original=coalesce(files ? 'original-preview.webp',false);
 return new;
end $$;
create trigger refresh_variant_flags before insert or update of asset_version on colormyidol.pages for each row execute function colormyidol.refresh_variant_flags();

revoke execute on function colormyidol.refresh_variant_flags() from public,anon,authenticated;
