alter table colormyidol.sources add column colored_key text, add column share_original boolean not null default false;

create function colormyidol.invalidate_variants() returns trigger language plpgsql set search_path='' as $$
begin
  if (new.share_original,new.source_key,new.colored_key,new.line_art_key) is distinct from
     (old.share_original,old.source_key,old.colored_key,old.line_art_key) then
    update colormyidol.pages set asset_version=null where id=new.page_id and status='draft';
  end if;
  return new;
end $$;
-- The worker checkpoints newly generated line art after recording its manifest.
create trigger variants_changed after update of share_original,source_key,colored_key on colormyidol.sources
for each row execute function colormyidol.invalidate_variants();
revoke execute on function colormyidol.invalidate_variants() from public,anon,authenticated;

create function colormyidol.import_studio(p_page jsonb,p_source jsonb,p_manifest jsonb,p_collections uuid[])
returns boolean language plpgsql set search_path=colormyidol as $$
declare art uuid=(p_page->>'id')::uuid;
begin
  insert into pages(id,slug,title,description,difficulty,style,member,tags,aliases)
  values(art,p_page->>'slug',p_page->>'title',p_page->>'description',p_page->>'difficulty',p_page->>'style',
    coalesce(p_page->>'member',''),array(select jsonb_array_elements_text(p_page->'tags')),array(select jsonb_array_elements_text(p_page->'aliases')))
  on conflict(id) do nothing;
  if not found then return false; end if;
  insert into sources(page_id,owner_source,evidence,line_art_key,source_key,colored_key,share_original,input_hash,attribution)
    values(art,'ColorMyIdol original AI-generated studio artwork',p_source->>'evidence',p_source->>'line',p_source->>'original',p_source->>'colored',true,p_source->>'hash',p_page->>'attribution');
  insert into asset_versions(page_id,version,manifest,attribution) values(art,p_manifest->>'version',p_manifest,p_page->>'attribution');
  update pages set asset_version=p_manifest->>'version' where id=art;
  insert into page_collections select art,unnest(p_collections);
  return true;
end $$;
revoke all on function colormyidol.import_studio(jsonb,jsonb,jsonb,uuid[]) from public,anon,authenticated;
grant execute on function colormyidol.import_studio(jsonb,jsonb,jsonb,uuid[]) to service_role;
