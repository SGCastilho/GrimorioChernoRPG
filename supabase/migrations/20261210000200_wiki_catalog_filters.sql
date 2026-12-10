begin;

create function public.wiki_catalog_page(
  audience text, world_key text, q text, type_key text, state text,
  sort_order text, skip_rows integer, take_rows integer
) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; editor_world uuid;
begin
  if audience is null or audience not in ('reader','editor')
    or sort_order is null or sort_order not in ('asc','desc','updated')
    or skip_rows is null or skip_rows not between 0 and 500000
    or take_rows is null or take_rows not between 1 and 50
    or length(q)>160 or length(type_key)>96
    or (state<>'' and state not in ('draft','published','private','archived'))
    or (audience='reader' and (state<>'' or sort_order='updated'))
  then raise sqlstate '22023'; end if;

  if audience='reader' and not exists(select from public.worlds where slug=world_key and status='published')
  then raise sqlstate 'P0002'; end if;
  if audience='editor' then editor_world := world_key::uuid; end if;

  with records as (
    select a.id,a.title,a.slug,a.summary,a.type,a.type_name,
      null::text as status,null::timestamptz as updated_at
    from public.wiki_visible_articles a where audience='reader' and a.world=world_key
    union all
    select e.id,coalesce(r.title,e.slug),coalesce(e.draft_slug,e.slug),coalesce(r.summary,''),
      t.slug,t.name,e.status,e.updated_at
    from public.entities e
    join public.entity_types t on (t.world_id,t.id)=(e.world_id,coalesce(e.draft_type_id,e.primary_type_id))
    left join public.entity_revisions r on (r.world_id,r.entity_id,r.id)=
      (e.world_id,e.id,coalesce(e.draft_revision_id,e.published_revision_id))
    where audience='editor' and e.world_id=editor_world
  ), filtered as (
    select * from records where (type_key='' or type=type_key)
      and (state='' or status=state)
      and (strpos(lower(title),lower(q))>0 or (audience='reader' and strpos(lower(summary),lower(q))>0))
  ), ordered as (
    select *,row_number() over(order by
      case when sort_order='updated' then updated_at end desc nulls last,
      case when sort_order='desc' then lower(title) end desc,
      case when sort_order<>'desc' then lower(title) end asc,id) as ordinal
    from filtered
  ), page as (
    select * from ordered order by ordinal offset skip_rows limit take_rows
  )
  select jsonb_build_object(
    'total',(select count(*) from filtered),
    'items',coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id',id,'title',title,'slug',slug,'summary',summary,'type',type,
      'type_name',type_name,'status',status,'updated_at',updated_at)) order by ordinal) from page),'[]'::jsonb),
    'types',case when audience='reader' then
      coalesce((select jsonb_agg(to_jsonb(t) order by name)
        from (select distinct type as slug,type_name as name from records) t),'[]'::jsonb)
      else '[]'::jsonb end
  ) into result;
  return result;
end;
$$;

revoke all on function public.wiki_catalog_page(text,text,text,text,text,text,integer,integer)
  from public,anon,authenticated,service_role;
grant execute on function public.wiki_catalog_page(text,text,text,text,text,text,integer,integer)
  to service_role;
commit;
