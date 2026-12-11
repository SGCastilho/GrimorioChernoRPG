begin;

alter table public.entity_types
  add column plural text not null default '' check(length(plural)<=160),
  add column description text not null default '' check(length(description)<=2000),
  add column icon text not null default '✦' check(icon in ('✦','♙','☀','⌖','⚑','♞','◇','☄','✧','❖','▤','➳')),
  add column color text not null default '#caa766' check(color ~ '^#[0-9a-fA-F]{6}$'),
  add column position integer not null default 0,
  add column template_key text,
  add column version integer not null default 1;

create table public.tags (
  id uuid primary key default gen_random_uuid(), world_id uuid not null references public.worlds,
  name text not null check(length(trim(name)) between 1 and 100),
  slug text not null check(length(slug)<=96 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  color text not null check(color ~ '^#[0-9a-fA-F]{6}$'), archived boolean not null default false,
  version integer not null default 1, unique(world_id,id), unique(world_id,slug)
);
create unique index wiki_tag_name on public.tags(world_id,lower(trim(name)));

create table public.entity_type_fields (
  id uuid primary key default gen_random_uuid(), world_id uuid not null, type_id uuid not null,
  owner_id uuid, name text not null check(length(trim(name)) between 1 and 160),
  slug text not null check(length(slug)<=96 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  help text not null default '' check(length(help)<=2000), format text not null
    check(format in ('short','long','integer','decimal','date','boolean','single','multi','reference')),
  options jsonb not null default '[]' check(jsonb_typeof(options)='array'),
  initial jsonb, required boolean not null default false, private boolean not null default false,
  archived boolean not null default false, position integer not null default 0,
  preset text, unique nulls not distinct(type_id,owner_id,slug), unique(type_id,preset),
  unique(world_id,type_id,id),
  foreign key(world_id,type_id) references public.entity_types(world_id,id),
  foreign key(world_id,owner_id) references public.entities(world_id,id)
);

alter table public.entity_revisions add unique(world_id,id);
create table public.revision_types (
  id uuid primary key, world_id uuid not null, type_id uuid not null, name text not null, slug text not null,
  icon text not null, color text not null,
  unique(world_id,id,type_id),
  foreign key(world_id,id) references public.entity_revisions(world_id,id),
  foreign key(world_id,type_id) references public.entity_types(world_id,id)
);
create table public.entity_attributes (
  id uuid primary key default gen_random_uuid(), world_id uuid not null, revision_id uuid not null,
  type_id uuid not null, field_id uuid not null, target_id uuid, value jsonb not null, definition jsonb not null,
  unique(revision_id,field_id), foreign key(world_id,revision_id,type_id) references public.revision_types(world_id,id,type_id),
  foreign key(world_id,type_id,field_id) references public.entity_type_fields(world_id,type_id,id),
  foreign key(world_id,target_id) references public.entities(world_id,id),
  check((definition->>'format'='reference' and value<>'null')=(target_id is not null)),
  check(target_id is null or value=to_jsonb(target_id))
);
create table public.entity_secondary_types (
  id uuid primary key default gen_random_uuid(), world_id uuid not null, revision_id uuid not null,
  primary_id uuid not null, type_id uuid not null, name text not null, slug text not null,
  unique(revision_id,type_id), check(primary_id<>type_id),
  foreign key(world_id,revision_id,primary_id) references public.revision_types(world_id,id,type_id),
  foreign key(world_id,type_id) references public.entity_types(world_id,id)
);
create table public.entity_tags (
  id uuid primary key default gen_random_uuid(), world_id uuid not null, revision_id uuid not null,
  tag_id uuid not null, name text not null, slug text not null, color text not null,
  unique(revision_id,tag_id), foreign key(world_id,revision_id) references public.entity_revisions(world_id,id),
  foreign key(world_id,tag_id) references public.tags(world_id,id)
);

create function public.wiki_value_valid(fmt text,v jsonb,opts jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare s text:=v#>>'{}';
begin
  if v is null or v='null'::jsonb then return true; end if;
  case fmt
    when 'short' then return jsonb_typeof(v)='string' and length(s)<=500;
    when 'long' then return jsonb_typeof(v)='string' and length(s)<=8000;
    when 'integer' then return jsonb_typeof(v)='number' and s::numeric=trunc(s::numeric) and abs(s::numeric)<=9007199254740991;
    when 'decimal' then return jsonb_typeof(v)='number';
    when 'boolean' then return jsonb_typeof(v)='boolean';
    when 'date' then return jsonb_typeof(v)='string' and s ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and (s::date)::text=s;
    when 'single' then return jsonb_typeof(v)='string' and opts ? s;
    when 'multi' then return jsonb_typeof(v)='array' and opts @> v and
      (select count(*)=count(distinct val) from jsonb_array_elements(v) x(val));
    when 'reference' then return jsonb_typeof(v)='string' and (s::uuid)::text=lower(s);
    else return false;
  end case;
exception when data_exception then return false;
end; $$;

create function public.wiki_type_definition(w uuid,k uuid) returns jsonb language sql stable set search_path='' as $$
 select to_jsonb(t) || jsonb_build_object('fields',coalesce((select jsonb_agg(to_jsonb(f) order by f.position,f.name,f.id)
 from public.entity_type_fields f where f.type_id=t.id and f.owner_id is null),'[]')) from public.entity_types t where t.world_id=w and t.id=k;
$$;
create function public.wiki_init_type_style(w uuid) returns void language sql set search_path='' as $$
  update public.entity_types t set template_key=p.slug,plural=p.plural,icon=p.icon
  from (values ('personagem','Personagens','♙'),
  ('divindade','Divindades','☀'),
  ('local','Locais','⌖'),
  ('organizacao','Organizações','⚑'),
  ('criatura','Criaturas','♞'),
  ('item','Itens','◇'),
  ('evento','Eventos','☄'),
  ('raca','Raças','❖'),
  ('conceito','Conceitos','✧'),
  ('resumo-de-sessao','Resumos de sessão','▤'),
  ('rota','Rotas','➳')) p(slug,plural,icon)
  where t.world_id=w and t.slug=p.slug and t.template_key is null;
$$;
alter table public.entity_types disable trigger touch_type;
select public.wiki_init_type_style(id) from public.worlds;
alter table public.entity_types enable trigger touch_type;
-- Guarde a classificação pública anterior à primeira personalização do tipo.
insert into public.revision_types(id,world_id,type_id,name,slug,icon,color)
select e.published_revision_id,e.world_id,t.id,t.name,t.slug,t.icon,t.color from public.entities e
join public.entity_types t on t.id=e.primary_type_id where e.published_revision_id is not null;
alter function public.wiki_seed_types(uuid) rename to wiki_seed_base;
create function public.wiki_seed_types(w uuid) returns void language plpgsql set search_path='' as $$
begin perform public.wiki_seed_base(w); perform public.wiki_init_type_style(w); end; $$;

alter table public.entity_type_fields add column initial_target uuid generated always as
  (case when format='reference' then (initial#>>'{}')::uuid end) stored,
  add foreign key(world_id,initial_target) references public.entities(world_id,id),
  add check(public.wiki_value_valid(format,initial,options));

create function public.wiki_config_save(w uuid,op text,d jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare k uuid:=(d->>'type')::uuid; obj uuid:=(d->>'id')::uuid; previous public.entity_type_fields;
  b public.entity_types; required_version integer:=(d->>'version')::integer; new_id uuid;
begin
  perform from public.worlds where id=w for update;
  if not found then raise sqlstate 'P0002'; end if;
  if op='tag' then
    if obj is null and required_version=0 then
      insert into public.tags(world_id,name,slug,color,archived) values(w,trim(d->>'name'),d->>'slug',d->>'color',(d->>'archived')::boolean) returning id into obj;
    else
      update public.tags set name=trim(d->>'name'),slug=d->>'slug',color=d->>'color',archived=(d->>'archived')::boolean,version=version+1
      where world_id=w and id=obj and version=required_version;
      if not found then raise sqlstate '40001'; end if;
    end if;
    return obj;
  end if;
  if op='type' and obj is null and required_version=0 then
    insert into public.entity_types(world_id,name,plural,slug,description,icon,color,position,archived_at)
    values(w,d->>'name',d->>'plural',d->>'slug',d->>'description',d->>'icon',d->>'color',(d->>'position')::int,
      case when (d->>'archived')::boolean then now() end) returning id into obj;
    return obj;
  end if;
  select * into b from public.entity_types where world_id=w and id=case when op='type' then obj else k end for update;
  if not found or b.version is distinct from required_version then raise sqlstate '40001'; end if;
  if op='type' then
    update public.entity_types set name=d->>'name',plural=d->>'plural',slug=d->>'slug',description=d->>'description',icon=d->>'icon',
      color=d->>'color',position=(d->>'position')::int,archived_at=case when (d->>'archived')::boolean then now() end where id=b.id;
  elsif op='duplicate' then
    insert into public.entity_types(world_id,name,plural,slug,description,icon,color,position,template_key)
    values(w,d->>'name',b.plural,d->>'slug',b.description,b.icon,b.color,b.position,b.template_key) returning id into new_id;
    insert into public.entity_type_fields(world_id,type_id,name,slug,help,format,options,initial,required,private,archived,position,preset)
      select w,new_id,name,slug,help,format,options,initial,required,private,archived,position,preset from public.entity_type_fields where type_id=k and owner_id is null;
    return new_id;
  elsif op='templates' then
    insert into public.entity_type_fields(world_id,type_id,name,slug,format,position,preset)
    select w,k,p.name,p.slug,p.fmt,p.pos,p.slug from (values
    ('personagem','Idade','idade','integer',1),
    ('personagem','Altura','altura','decimal',2),
    ('personagem','Raça','raca','reference',3),
    ('personagem','Ocupação','ocupacao','short',4),
    ('personagem','Alinhamento','alinhamento','short',5),
    ('personagem','Afiliação','afiliacao','reference',6),
    ('personagem','Status','status','short',7),
    ('divindade','Domínio','dominio','short',1),
    ('divindade','Alinhamento','alinhamento','short',2),
    ('divindade','Símbolo','simbolo','short',3),
    ('divindade','Categoria','categoria','short',4),
    ('divindade','Adoradores','adoradores','long',5),
    ('divindade','Plano','plano','short',6),
    ('local','Região','regiao','short',1),
    ('local','População','populacao','integer',2),
    ('local','Governo','governo','short',3),
    ('local','Clima','clima','short',4),
    ('organizacao','Líder','lider','reference',1),
    ('organizacao','Sede','sede','reference',2),
    ('organizacao','Membros','membros','long',3),
    ('organizacao','Objetivo','objetivo','long',4),
    ('criatura','Categoria','categoria','short',1),
    ('criatura','Habitat','habitat','short',2),
    ('criatura','Tamanho','tamanho','short',3),
    ('criatura','Comportamento','comportamento','long',4),
    ('item','Raridade','raridade','short',1),
    ('item','Origem','origem','short',2),
    ('item','Propriedades','propriedades','long',3),
    ('item','Portador','portador','reference',4),
    ('evento','Data narrativa','data-narrativa','short',1),
    ('evento','Duração','duracao','short',2),
    ('evento','Participantes','participantes','long',3),
    ('evento','Consequências','consequencias','long',4),
    ('raca','Origem','origem','short',1),
    ('raca','Longevidade','longevidade','short',2),
    ('raca','Tamanho','tamanho','short',3),
    ('raca','Idiomas','idiomas','short',4),
    ('raca','Características','caracteristicas','long',5),
    ('conceito','Categoria','categoria','short',1),
    ('conceito','Origem','origem','short',2),
    ('conceito','Natureza','natureza','short',3),
    ('resumo-de-sessao','Número da sessão','numero-da-sessao','integer',1),
    ('resumo-de-sessao','Data','data','short',2),
    ('resumo-de-sessao','Participantes','participantes','long',3),
    ('resumo-de-sessao','Eventos importantes','eventos-importantes','long',4),
    ('rota','Origem','origem','reference',1),
    ('rota','Destino','destino','reference',2),
    ('rota','Distância','distancia','decimal',3),
    ('rota','Duração','duracao','short',4),
    ('rota','Condições','condicoes','long',5)) p(template,name,slug,fmt,pos)
    where p.template=b.template_key on conflict do nothing;
    if not found then return k; end if;
  elsif op='field' then
    if d->>'format' in ('single','multi') then
      if jsonb_array_length(d->'options') not between 1 and 100 or exists(select from jsonb_array_elements(d->'options') x(v)
        where jsonb_typeof(v)<>'string' or length(trim(v#>>'{}')) not between 1 and 160) or
        (select count(*)<>count(distinct v) from jsonb_array_elements(d->'options') x(v)) then raise sqlstate '22023'; end if;
    elsif d->'options'<>'[]' then raise sqlstate '22023'; end if;
    if obj is not null then
      select * into previous from public.entity_type_fields where id=obj and world_id=w and type_id=k;
      if not found or previous.owner_id is distinct from (d->>'owner_id')::uuid then raise sqlstate '22023'; end if;
      if exists(select from public.entity_attributes a where a.field_id=obj and
        a.value<>'null' and (previous.format<>d->>'format' or not public.wiki_value_valid(d->>'format',a.value,d->'options')))
      then raise exception 'Formato ou opções incompatíveis com valores existentes.' using errcode='23514'; end if;
    elsif d->>'owner_id' is not null and not exists(select from public.entities e where e.world_id=w and e.id=(d->>'owner_id')::uuid and coalesce(e.draft_type_id,e.primary_type_id)=k)
    then raise sqlstate '22023'; end if;
    obj:=coalesce(obj,gen_random_uuid());
    insert into public.entity_type_fields(id,world_id,type_id,owner_id,name,slug,help,format,options,initial,required,private,archived,position)
    values(obj,w,k,(d->>'owner_id')::uuid,d->>'name',d->>'slug',d->>'help',d->>'format',d->'options',nullif(d->'initial','null'),
      (d->>'required')::boolean,(d->>'private')::boolean,(d->>'archived')::boolean,(d->>'position')::int)
    on conflict(id) do update set name=excluded.name,slug=excluded.slug,help=excluded.help,format=excluded.format,options=excluded.options,
      initial=excluded.initial,required=excluded.required,private=excluded.private,archived=excluded.archived,position=excluded.position;
  else raise sqlstate '22023'; end if;
  update public.entity_types set version=version+1 where id=b.id;
  return coalesce(obj,k);
end; $$;
create function public.wiki_record_fields(w uuid,e uuid,r uuid,k uuid,prior uuid,m jsonb,publishing boolean)
returns void language plpgsql set search_path='' as $$
declare f public.entity_type_fields; v jsonb; ids jsonb; item uuid; settings jsonb:=coalesce(m->'values','{}');
begin
  insert into public.revision_types(id,world_id,type_id,name,slug,icon,color) select r,w,k,t.name,t.slug,t.icon,t.color from public.entity_types t where t.id=k and t.world_id=w;
  if exists(select from jsonb_object_keys(settings) x(key) where not exists(select from public.entity_type_fields allowed
    where allowed.id=x.key::uuid and allowed.world_id=w and allowed.type_id=k and (allowed.owner_id is null or allowed.owner_id=e) and not allowed.archived))
  then raise sqlstate '22023'; end if;
  for f in select * from public.entity_type_fields d where d.world_id=w and d.type_id=k and (d.owner_id is null or d.owner_id=e) loop
    select a.value into v from public.entity_attributes a where a.revision_id=prior and a.field_id=f.id;
    v:=coalesce(settings->f.id::text,v,case when not f.archived then f.initial end);
    if publishing and f.required and not f.archived and (v is null or v in ('null','[]') or (jsonb_typeof(v)='string' and trim(v#>>'{}')=''))
    then raise exception 'Atributo obrigatório incompleto.' using errcode='23502'; end if;
    if v is not null then
      if not public.wiki_value_valid(f.format,v,f.options) then raise sqlstate '22023'; end if;
      insert into public.entity_attributes(world_id,revision_id,type_id,field_id,value,target_id,definition)
        values(w,r,k,f.id,v,case when f.format='reference' then (v#>>'{}')::uuid end,
          jsonb_build_object('name',f.name,'format',f.format,'private',f.private,'position',f.position,'archived',f.archived));
    end if;
  end loop;
  ids:=coalesce(m->'secondary',(select jsonb_agg(type_id) from public.entity_secondary_types where revision_id=prior and type_id<>k),'[]');
  for item in select value::uuid from jsonb_array_elements_text(ids) loop
    insert into public.entity_secondary_types(world_id,revision_id,primary_id,type_id,name,slug)
    select w,r,k,t.id,t.name,t.slug from public.entity_types t where t.id=item and t.world_id=w and
      (t.archived_at is null or exists(select from public.entity_secondary_types where revision_id=prior and type_id=item));
    if not found then raise sqlstate '22023'; end if;
  end loop;
  ids:=coalesce(m->'tags',(select jsonb_agg(tag_id) from public.entity_tags where revision_id=prior),'[]');
  for item in select value::uuid from jsonb_array_elements_text(ids) loop
    insert into public.entity_tags(world_id,revision_id,tag_id,name,slug,color)
    select w,r,t.id,t.name,t.slug,t.color from public.tags t where t.id=item and t.world_id=w and
      (not t.archived or exists(select from public.entity_tags where revision_id=prior and tag_id=item));
    if not found then raise sqlstate '22023'; end if;
  end loop;
end; $$;

alter function public.wiki_draft_save(uuid,uuid,integer,uuid,text,text,text,jsonb,text) rename to wiki_draft_base;
create or replace function public.wiki_draft_base(w uuid,e uuid,expected integer,kind uuid,title text,handle text,blurb text,doc jsonb,notes text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rev uuid; saved_version integer;
begin
  if doc is null or jsonb_typeof(doc->'text') is distinct from 'string' or
    doc is distinct from jsonb_build_object('version',1,'text',doc->>'text') or
    length(doc->>'text')>40000 or length(notes)>8000 then raise sqlstate '22023'; end if;
  perform from public.worlds where id=w for update;
  if not found or not exists(select from public.entity_types where world_id=w and id=kind and (archived_at is null or exists(select from public.entities a where a.world_id=w and a.id=e and coalesce(a.draft_type_id,a.primary_type_id)=kind))) then raise sqlstate '22023'; end if;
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


create function public.wiki_draft_save(w uuid,e uuid,expected integer,kind uuid,title text,handle text,blurb text,doc jsonb,notes text,metadata jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare prior uuid; r uuid; saved jsonb;
begin
  perform from public.worlds where id=w for update;
  if metadata is not null and not exists(select from public.entity_types t where t.world_id=w and t.id=kind and t.version=(metadata->>'version')::int)
  then raise sqlstate '40001'; end if;
  select coalesce(draft_revision_id,published_revision_id) into prior from public.entities where world_id=w and id=e;
  saved:=public.wiki_draft_base(w,e,expected,kind,title,handle,blurb,doc,notes);
  e:=(saved->>'id')::uuid;
  select draft_revision_id into r from public.entities where world_id=w and id=e;
  perform public.wiki_record_fields(w,e,r,kind,prior,metadata,false);
  return saved;
end; $$;

alter function public.wiki_visibility(uuid,uuid,integer,text) rename to wiki_visibility_base;
create function public.wiki_visibility(w uuid,e uuid,expected integer,state text) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.entities;
begin
  perform from public.worlds where id=w for update;
  perform public.wiki_visibility_base(w,e,expected,state);
  if state='published' then
    select * into strict a from public.entities where world_id=w and id=e;
    perform public.wiki_record_fields(w,e,a.published_revision_id,a.primary_type_id,a.draft_revision_id,null,true);
  end if;
  return e;
end; $$;

alter function public.wiki_admin_read(text,uuid,uuid,integer,integer) rename to wiki_admin_base;
create function public.wiki_admin_read(op text,w uuid default null,e uuid default null,skip_rows integer default 0,take_rows integer default 20)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb; r uuid;
begin
  if op='settings' or op='types' then
    select coalesce(jsonb_agg(public.wiki_type_definition(w,t.id) order by t.position,t.name,t.id),'[]') into base
    from public.entity_types t where world_id=w and (op='settings' or t.archived_at is null);
    if op='types' then return base; end if;
    return jsonb_build_object('types',base,'tags',(select coalesce(jsonb_agg(to_jsonb(t) order by t.name),'[]') from public.tags t where world_id=w));
  end if;
  base:=public.wiki_admin_base(op,w,e,skip_rows,take_rows);
  if op='edit' then
    select coalesce(draft_revision_id,published_revision_id) into r from public.entities where id=e and world_id=w;
    base:=base || jsonb_build_object('values',(select coalesce(jsonb_object_agg(field_id,value),'{}') from public.entity_attributes where revision_id=r),
      'secondary',(select coalesce(jsonb_agg(type_id),'[]') from public.entity_secondary_types where revision_id=r),
      'tags',(select coalesce(jsonb_agg(tag_id),'[]') from public.entity_tags where revision_id=r),
      'exclusive',(select coalesce(jsonb_agg(to_jsonb(f) order by position,name),'[]') from public.entity_type_fields f where owner_id=e and world_id=w));
  end if;
  return base;
end; $$;

create function public.wiki_public_attributes(r uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('name',a.definition->>'name','value',
   case when a.target_id is null then a.value else to_jsonb(target.title) end)
   order by (a.definition->>'position')::int,a.definition->>'name',a.field_id),'[]')
 from public.entity_attributes a join public.entity_type_fields f on f.id=a.field_id
 left join public.wiki_visible_articles target on target.id=a.target_id and target.world_id=a.world_id
 where a.revision_id=r and a.value<>'null' and not f.private and not (a.definition->>'private')::boolean
 and not (a.definition->>'archived')::boolean and (a.target_id is null or target.id is not null);
$$;

create function public.wiki_revision_tags(r uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',tag_id,'name',name,'slug',slug,'color',color) order by name,tag_id),'[]')
 from public.entity_tags where revision_id=r;
$$;

alter function public.wiki_public_read(text,text,text,uuid,text,text,integer,integer) rename to wiki_public_base;
create function public.wiki_public_read(op text,w text default '',article text default '',article_id uuid default null,
  q text default '',kind text default '',skip_rows integer default 0,take_rows integer default 20)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb; r uuid; t public.revision_types;
begin
  if op='catalog' then return public.wiki_catalog_page('reader',w,q,kind,'','asc',skip_rows,take_rows); end if;
  base:=public.wiki_public_base(op,w,article,article_id,q,kind,skip_rows,take_rows);
  if op='article' then
    select published_revision_id into strict r from public.entities where id=(base->>'id')::uuid;
    select * into t from public.revision_types where id=r;
    base:=base || jsonb_build_object('type',coalesce(t.slug,base->>'type'),'type_name',coalesce(t.name,base->>'type_name'),
      'attributes',public.wiki_public_attributes(r),'tags',public.wiki_revision_tags(r),
      'secondary',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'slug',slug) order by name),'[]') from public.entity_secondary_types where revision_id=r));
  end if;
  return base;
end; $$;

drop function public.wiki_catalog_page(text,text,text,text,text,text,integer,integer);
create function public.wiki_catalog_page(
  audience text, world_key text, q text, type_key text, state text,
  sort_order text, skip_rows integer, take_rows integer, tag_filter jsonb default '[]'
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
    select a.id,a.title,a.slug,a.summary,coalesce(rt.slug,a.type) as type,coalesce(rt.name,a.type_name) as type_name,e.published_revision_id as rev,
      rt.icon,rt.color,null::text as status,null::timestamptz as updated_at
    from public.wiki_visible_articles a join public.entities e on e.id=a.id
    left join public.revision_types rt on rt.id=e.published_revision_id where audience='reader' and a.world=world_key
    union all
    select e.id,coalesce(r.title,e.slug),coalesce(e.draft_slug,e.slug),coalesce(r.summary,''),
      t.slug,t.name,coalesce(e.draft_revision_id,e.published_revision_id),t.icon,t.color,e.status,e.updated_at
    from public.entities e
    join public.entity_types t on (t.world_id,t.id)=(e.world_id,coalesce(e.draft_type_id,e.primary_type_id))
    left join public.entity_revisions r on (r.world_id,r.entity_id,r.id)=
      (e.world_id,e.id,coalesce(e.draft_revision_id,e.published_revision_id))
    where audience='editor' and e.world_id=editor_world
  ), filtered as (
    select * from records where (type_key='' or type=type_key or exists(select from public.entity_secondary_types s join public.entity_types t on t.id=s.type_id where s.revision_id=rev and (case when audience='reader' then s.slug else t.slug end)=type_key))
      and not exists(select from jsonb_array_elements_text(tag_filter) wanted(id) where not exists(select from public.entity_tags et where et.revision_id=rev and et.tag_id=wanted.id::uuid))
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
      'type_name',type_name,'icon',icon,'color',color,'tags',public.wiki_revision_tags(rev),'status',status,'updated_at',updated_at)) order by ordinal) from page),'[]'::jsonb),
    'tags',coalesce((select jsonb_agg(to_jsonb(x) order by name) from (select distinct on (et.tag_id) et.tag_id as id,et.name from records join public.entity_tags et on et.revision_id=records.rev order by et.tag_id,et.name) x),'[]'),
    'types',case when audience='reader' then
      coalesce((select jsonb_agg(to_jsonb(t) order by name)
        from (select distinct type as slug,type_name as name from records union select s.slug,s.name from records join public.entity_secondary_types s on s.revision_id=records.rev) t),'[]'::jsonb)
      else '[]'::jsonb end
  ) into result;
  return result;
end;
$$;

alter table public.entity_type_fields enable row level security;
revoke all on public.entity_type_fields from public,anon,authenticated,service_role;
alter table public.tags enable row level security;
revoke all on public.tags from public,anon,authenticated,service_role;
alter table public.entity_attributes enable row level security;
revoke all on public.entity_attributes from public,anon,authenticated,service_role;
create trigger immutable_snapshot before update or delete on public.entity_attributes for each row execute function public.wiki_protect_approved_revision();
alter table public.revision_types enable row level security;
revoke all on public.revision_types from public,anon,authenticated,service_role;
create trigger immutable_snapshot before update or delete on public.revision_types for each row execute function public.wiki_protect_approved_revision();
alter table public.entity_secondary_types enable row level security;
revoke all on public.entity_secondary_types from public,anon,authenticated,service_role;
create trigger immutable_snapshot before update or delete on public.entity_secondary_types for each row execute function public.wiki_protect_approved_revision();
alter table public.entity_tags enable row level security;
revoke all on public.entity_tags from public,anon,authenticated,service_role;
create trigger immutable_snapshot before update or delete on public.entity_tags for each row execute function public.wiki_protect_approved_revision();
do $$ declare fn record; begin
  for fn in select oid::regprocedure as signature,proname from pg_proc where pronamespace='public'::regnamespace and proname in ('wiki_public_read','wiki_admin_read','wiki_world_save','wiki_visibility','wiki_catalog_page','wiki_draft_save','wiki_config_save','wiki_seed_base','wiki_seed_types','wiki_init_type_style','wiki_type_definition','wiki_value_valid','wiki_record_fields','wiki_visibility_base','wiki_draft_base','wiki_public_base','wiki_admin_base','wiki_public_attributes','wiki_revision_tags') loop
    execute format('revoke all on function %s from public,anon,authenticated,service_role',fn.signature);
    if fn.proname in ('wiki_public_read','wiki_admin_read','wiki_world_save','wiki_visibility','wiki_catalog_page','wiki_draft_save','wiki_config_save') then execute format('grant execute on function %s to service_role',fn.signature); end if;
  end loop;
end; $$;
commit;
