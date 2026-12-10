begin;
alter table public.worlds add column version integer not null default 1;
alter table public.entities
  add column version integer not null default 1,
  add column draft_slug text check (length(draft_slug)<=96 and draft_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add column draft_type_id uuid,
  add column draft_revision_id uuid,
  add foreign key (world_id,draft_type_id) references public.entity_types(world_id,id);
alter table public.entity_revisions add unique(world_id,entity_id,id);
alter table public.entities add foreign key (world_id,id,draft_revision_id)
  references public.entity_revisions(world_id,entity_id,id);
create unique index wiki_unique_draft_slug on public.entities(world_id,draft_slug);

-- Recupera a última revisão de trabalho de entidades anteriores à 6.1.
-- A revisão aprovada e seu ponteiro público continuam intactos.
update public.entities a set draft_revision_id=coalesce(
  (select r.id from public.entity_revisions r where r.world_id=a.world_id and r.entity_id=a.id
    order by r.created_at desc,r.id desc limit 1),a.published_revision_id);

create function public.wiki_seed_types(w uuid) returns void
language sql set search_path='' as $$
  insert into public.entity_types(world_id,slug,name) select w,s,n from (values
    ('personagem','Personagem'),('divindade','Divindade'),('local','Local'),
    ('organizacao','Organização'),('criatura','Criatura'),('item','Item'),('evento','Evento'),
    ('conceito','Conceito'),('raca','Raça'),('resumo-de-sessao','Resumo de sessão'),('rota','Rota')) types(s,n)
  on conflict(world_id,slug) do nothing;
$$;
select public.wiki_seed_types(id) from public.worlds;

-- Expõe somente o snapshot aprovado e os metadados efetivamente publicados.
create view public.wiki_visible_articles as
  select w.id as world_id,w.slug as world,w.name as world_name,e.id,e.slug,
    t.slug as type,t.name as type_name,r.title,r.summary,
    jsonb_build_object('version',1,'text',case
      when r.content->'version'='1'::jsonb and jsonb_typeof(r.content->'text')='string'
      then r.content->>'text' else '' end) as content
  from public.entities e join public.worlds w on w.id=e.world_id
  join public.entity_types t on (t.world_id,t.id)=(e.world_id,e.primary_type_id)
  join public.entity_revisions r on (r.world_id,r.entity_id,r.id)=(e.world_id,e.id,e.published_revision_id)
  where w.status='published' and e.status='published' and r.approved;
revoke all on public.wiki_visible_articles from public,anon,authenticated,service_role;

create function public.wiki_public_read(op text,w text default '',article text default '',article_id uuid default null,
  q text default '',kind text default '',skip_rows integer default 0,take_rows integer default 20)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if skip_rows is null or take_rows is null or skip_rows not between 0 and 500000 or take_rows not between 1 and 50 or length(q)>160 then raise sqlstate '22023'; end if;
  if op='article' then
    select to_jsonb(a)-'world_id' into result from public.wiki_visible_articles a where
      (article_id is not null and a.id=article_id) or (article_id is null and a.world=w and a.slug=article);
  elsif op='world' then
    select jsonb_build_object('slug',slug,'name',name,'description',description) into result
    from public.worlds where slug=w and status='published';
  elsif op='catalog' then
    if not exists(select from public.worlds where slug=w and status='published') then raise sqlstate 'P0002'; end if;
    with filtered as (
      select id,slug,title,summary,type,type_name from public.wiki_visible_articles a where a.world=w
      and (kind='' or a.type=kind) and (strpos(lower(title),lower(q))>0 or strpos(lower(summary),lower(q))>0)
    ), page as (select * from filtered order by lower(title),id offset skip_rows limit take_rows)
    select jsonb_build_object('total',(select count(*) from filtered),
      'items',coalesce((select jsonb_agg(to_jsonb(p) order by lower(title),id) from page p),'[]'::jsonb),
      'types',coalesce((select jsonb_agg(to_jsonb(t) order by name) from
        (select distinct type as slug,type_name as name from public.wiki_visible_articles where world=w) t),'[]'::jsonb)) into result;
  else raise sqlstate '22023'; end if;
  if result is null then raise sqlstate 'P0002'; end if;
  return result;
end; $$;

create function public.wiki_world_save(w uuid,expected integer,title text,handle text,blurb text,state text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
  if w is null then
    if expected is distinct from 0 then raise sqlstate '40001'; end if;
    insert into public.worlds(name,slug,description,status) values(title,handle,blurb,state) returning id into w;
    perform public.wiki_seed_types(w);
  else
    update public.worlds set name=title,slug=handle,description=blurb,status=state,version=version+1
    where id=w and version=expected;
    if not found then raise sqlstate '40001'; end if;
  end if;
  return w;
end; $$;

create function public.wiki_admin_read(op text,w uuid default null,e uuid default null,skip_rows integer default 0,take_rows integer default 20)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if skip_rows is null or take_rows is null or take_rows not between 1 and 50 or skip_rows not between 0 and 500000 then raise sqlstate '22023'; end if;
  if op='worlds' then
    select jsonb_build_object('total',(select count(*) from public.worlds),'items',coalesce(jsonb_agg(to_jsonb(p) order by slug),'[]')) into result from
      (select id,name,slug,description,status,version,created_at,updated_at from public.worlds order by slug offset skip_rows limit take_rows) p;
  elsif op='types' then
    select coalesce(jsonb_agg(to_jsonb(p) order by name),'[]') into result from
      (select id,slug,name from public.entity_types where world_id=w and archived_at is null) p;
  elsif op='entities' then
    select jsonb_build_object('total',(select count(*) from public.entities where world_id=w),'items',coalesce(jsonb_agg(to_jsonb(p) order by title,id),'[]')) into result from
      (select a.id,a.status,coalesce(r.title,a.slug) as title from public.entities a
       left join public.entity_revisions r on r.id=coalesce(a.draft_revision_id,a.published_revision_id)
       where a.world_id=w order by title,a.id offset skip_rows limit take_rows) p;
  elsif op='edit' then
    select jsonb_build_object('id',a.id,'world',w,'type',coalesce(a.draft_type_id,a.primary_type_id),
      'slug',coalesce(a.draft_slug,a.slug),'title',coalesce(r.title,a.slug),'summary',coalesce(r.summary,''),
      'content',coalesce(r.content,'{"version":1,"text":""}'),'notes',coalesce((select string_agg(n.body,chr(10) order by n.created_at,n.id)
       from public.entity_private_notes n where n.entity_id=e and n.world_id=w),''),
      'status',a.status,'version',a.version,'created_at',a.created_at,'updated_at',a.updated_at) into result
      from public.entities a left join public.entity_revisions r on r.id=coalesce(a.draft_revision_id,a.published_revision_id)
      where a.id=e and a.world_id=w;
  else raise sqlstate '22023'; end if;
  if result is null then raise sqlstate 'P0002'; end if;
  return result;
end; $$;

create function public.wiki_draft_save(w uuid,e uuid,expected integer,kind uuid,title text,handle text,blurb text,doc jsonb,notes text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rev uuid; saved_version integer;
begin
  if doc is null or jsonb_typeof(doc->'text') is distinct from 'string' or
    doc is distinct from jsonb_build_object('version',1,'text',doc->>'text') or
    length(doc->>'text')>40000 or length(notes)>8000 then raise sqlstate '22023'; end if;
  perform from public.worlds where id=w for update;
  if not found or not exists(select from public.entity_types where world_id=w and id=kind and archived_at is null) then raise sqlstate '22023'; end if;
  if exists(select from public.entities a where a.world_id=w and a.id is distinct from e and handle in (a.slug,a.draft_slug)) then raise sqlstate '23505'; end if;
  if e is null then
    if expected is distinct from 0 then raise sqlstate '40001'; end if;
    insert into public.entities(world_id,primary_type_id,slug) values(w,kind,handle) returning id into e;
  else
    perform from public.entities where id=e and world_id=w and version=expected for update;
    if not found then raise sqlstate '40001'; end if;
  end if;
  insert into public.entity_revisions(world_id,entity_id,title,summary,content) values(w,e,title,blurb,doc) returning id into rev;
  update public.entities set draft_revision_id=rev,draft_slug=handle,draft_type_id=kind,version=version+1 where id=e and world_id=w
    returning version into saved_version;
  delete from public.entity_private_notes where world_id=w and entity_id=e;
  if length(btrim(notes))>0 then insert into public.entity_private_notes(world_id,entity_id,body) values(w,e,notes); end if;
  return jsonb_build_object('id',e,'version',saved_version);
end; $$;

create function public.wiki_visibility(w uuid,e uuid,expected integer,state text)
returns uuid language plpgsql security definer set search_path='' as $$
declare a public.entities; rev uuid;
begin
  if state not in ('published','private','draft','archived') or state is null then raise sqlstate '22023'; end if;
  select * into a from public.entities where world_id=w and id=e for update;
  if not found or a.version is distinct from expected then raise sqlstate '40001'; end if;
  if state='published' then
    insert into public.entity_revisions(world_id,entity_id,title,summary,content,approved)
      select w,e,r.title,r.summary,r.content,true from public.entity_revisions r
      where r.id=coalesce(a.draft_revision_id,a.published_revision_id) and r.world_id=w and r.entity_id=e returning id into rev;
    if not found then raise sqlstate '22023'; end if;
  end if;
  update public.entities set status=state,published_revision_id=rev,version=version+1,
    draft_revision_id=coalesce(draft_revision_id,a.published_revision_id),
    slug=case when rev is null then slug else coalesce(draft_slug,slug) end,
    primary_type_id=case when rev is null then primary_type_id else coalesce(draft_type_id,primary_type_id) end
    where world_id=w and id=e;
  return e;
end; $$;

revoke all on function public.wiki_seed_types(uuid) from public,anon,authenticated,service_role;
do $$
declare fn regprocedure;
begin
  foreach fn in array array[
    'public.wiki_public_read(text,text,text,uuid,text,text,integer,integer)'::regprocedure,
    'public.wiki_admin_read(text,uuid,uuid,integer,integer)'::regprocedure,
    'public.wiki_world_save(uuid,integer,text,text,text,text)'::regprocedure,
    'public.wiki_draft_save(uuid,uuid,integer,uuid,text,text,text,jsonb,text)'::regprocedure,
    'public.wiki_visibility(uuid,uuid,integer,text)'::regprocedure] loop
    execute format('revoke all on function %s from public,anon,authenticated,service_role',fn);
    execute format('grant execute on function %s to service_role',fn);
  end loop;
end; $$;
commit;
