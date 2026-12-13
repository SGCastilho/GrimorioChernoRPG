-- 6.1 experimental. API de dados: somente RPCs específicas, sem grants amplos nas tabelas.
begin;
create function public.wiki_catalog(p_world text, p_query text, p_type text, p_offset integer, p_limit integer, p_admin boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare wid uuid; result jsonb;
begin
  if p_offset < 0 or p_limit not between 1 and 50 or length(p_query)>120 then raise exception 'invalid' using errcode='22023'; end if;
  select w.id into wid from public.worlds w where (case when p_admin then w.id::text=p_world else w.slug=p_world and w.status='published' end);
  if wid is null then return null; end if;
  with records as (
    select e.id,e.slug,e.status,e.updated_at,t.slug as type_slug,t.name as type_name,r.id as revision_id,r.title,r.summary
    from public.entities e join public.entity_types t on t.world_id=e.world_id and t.id=e.primary_type_id
    join lateral (select rr.id,rr.title,rr.summary from public.entity_revisions rr where rr.world_id=e.world_id and rr.entity_id=e.id and (p_admin or (rr.id=e.published_revision_id and rr.approved)) order by rr.created_at desc,rr.id desc limit 1) r on true
    where e.world_id=wid and (p_admin or (e.status='published' and t.archived_at is null))
    and (p_type='' or t.slug=p_type) and (p_query='' or strpos(lower(r.title||' '||r.summary),lower(p_query))>0)
    order by lower(r.title),e.slug offset p_offset limit p_limit+1
  ), items as (select * from records order by lower(title),slug limit p_limit)
  select jsonb_build_object('entities',coalesce((select jsonb_agg(case when p_admin then jsonb_build_object('id',id,'slug',slug,'status',status,'updatedAt',updated_at,'revisionId',revision_id,'title',title,'summary',summary,'type',type_slug,'typeName',type_name) else jsonb_build_object('slug',slug,'title',title,'summary',summary,'type',type_slug,'typeName',type_name) end order by lower(title),slug) from items),'[]'::jsonb),'hasMore',(select count(*)>p_limit from records)) into result;
  return result || jsonb_build_object('types',coalesce((select jsonb_agg(case when p_admin then jsonb_build_object('id',t.id,'slug',t.slug,'name',t.name) else jsonb_build_object('slug',t.slug,'name',t.name) end order by t.name,t.slug) from public.entity_types t where t.world_id=wid and t.archived_at is null and (p_admin or exists(select 1 from public.entities e where e.world_id=wid and e.primary_type_id=t.id and e.status='published'))),'[]'::jsonb));
end; $$;
create function public.wiki_entity(p_world text,p_entity text,p_admin boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 select case when p_admin then jsonb_build_object('id',e.id,'worldId',w.id,'typeId',t.id,'slug',e.slug,'status',e.status,'updatedAt',e.updated_at,'revisionId',r.id,'title',r.title,'summary',r.summary,'body',coalesce(r.content->>'body',''),'typeName',t.name) else jsonb_build_object('slug',e.slug,'title',r.title,'summary',r.summary,'body',coalesce(r.content->>'body',''),'typeName',t.name) end into result
 from public.worlds w join public.entities e on e.world_id=w.id join public.entity_types t on t.world_id=w.id and t.id=e.primary_type_id
 join lateral (select rr.* from public.entity_revisions rr where rr.world_id=w.id and rr.entity_id=e.id and (p_admin or (rr.id=e.published_revision_id and rr.approved)) order by rr.created_at desc,rr.id desc limit 1) r on true
 where (case when p_admin then w.id::text=p_world and e.id::text=p_entity else w.slug=p_world and e.slug=p_entity and w.status='published' and e.status='published' and t.archived_at is null end);
 return result;
end; $$;
create function public.wiki_command(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a text:=p->>'action'; wid uuid; eid uuid; rid uuid; current_revision uuid; e public.entities%rowtype; w public.worlds%rowtype; new_status text;
begin
 case a
 when 'world.create' then
   insert into public.worlds(slug,name,description,status) values(p->>'slug',p->>'name',p->>'description',p->>'status') returning id into wid;
   insert into public.entity_types(world_id,slug,name) select wid,v.slug,v.name from (values ('personagem','Personagem'),('divindade','Divindade'),('local','Local'),('organizacao','Organização'),('criatura','Criatura'),('item','Item'),('evento','Evento'),('conceito','Conceito'),('raca','Raça'),('resumo-de-sessao','Resumo de sessão'),('rota','Rota')) v(slug,name);
   return jsonb_build_object('id',wid);
 when 'world.update' then
   select * into w from public.worlds where id=(p->>'id')::uuid for update;
   if not found then raise exception 'not found' using errcode='P0002'; end if;
   if w.updated_at is distinct from (p->>'expectedUpdatedAt')::timestamptz then raise exception 'conflict' using errcode='40001'; end if;
   update public.worlds set name=p->>'name',description=p->>'description',status=p->>'status' where id=w.id;
   return jsonb_build_object('id',w.id);
 when 'type.create' then
   wid:=(p->>'worldId')::uuid;
   if not exists(select 1 from public.worlds where id=wid) then raise exception 'not found' using errcode='P0002'; end if;
   insert into public.entity_types(world_id,slug,name) values(wid,p->>'slug',p->>'name') returning id into eid;
   return jsonb_build_object('id',eid);
 when 'entity.create' then
   wid:=(p->>'worldId')::uuid;
   if not exists(select 1 from public.entity_types where world_id=wid and id=(p->>'typeId')::uuid and archived_at is null) then raise exception 'not found' using errcode='P0002'; end if;
   insert into public.entities(world_id,primary_type_id,slug) values(wid,(p->>'typeId')::uuid,p->>'slug') returning id into eid;
 when 'entity.save','entity.state' then
   wid:=(p->>'worldId')::uuid; eid:=(p->>'id')::uuid;
   select * into e from public.entities where world_id=wid and id=eid for update;
   if not found then raise exception 'not found' using errcode='P0002'; end if;
   select id into current_revision from public.entity_revisions where world_id=wid and entity_id=eid order by created_at desc,id desc limit 1;
   if current_revision is distinct from (p->>'expectedRevisionId')::uuid then raise exception 'conflict' using errcode='40001'; end if;
   if a='entity.state' then
     if e.updated_at is distinct from (p->>'expectedUpdatedAt')::timestamptz then raise exception 'conflict' using errcode='40001'; end if;
     new_status:=p->>'status';
     if new_status='published' then
       update public.entity_revisions set approved=true where id=current_revision and not approved;
       update public.entities set status=new_status,published_revision_id=current_revision where id=eid;
     else update public.entities set status=new_status,published_revision_id=null where id=eid; end if;
     return jsonb_build_object('id',eid,'revisionId',current_revision);
   end if;
 else raise exception 'invalid' using errcode='22023';
 end case;
 if length(p->>'body')>20000 or p->>'body' is null then raise exception 'invalid' using errcode='22023'; end if;
 insert into public.entity_revisions(world_id,entity_id,title,summary,content,created_at) values(wid,eid,p->>'title',p->>'summary',jsonb_build_object('body',p->>'body'),clock_timestamp()) returning id into rid;
 update public.entities set updated_at=clock_timestamp() where id=eid;
 return jsonb_build_object('id',eid,'revisionId',rid);
end; $$;
revoke all on function public.wiki_catalog(text,text,text,integer,integer,boolean),public.wiki_entity(text,text,boolean),public.wiki_command(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.wiki_catalog(text,text,text,integer,integer,boolean),public.wiki_entity(text,text,boolean),public.wiki_command(jsonb) to service_role;
commit;
