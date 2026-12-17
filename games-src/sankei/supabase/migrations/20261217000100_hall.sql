-- Projeto Supabase dedicado a Cherno Survivals. Não aplicar no projeto da Wiki.
begin;
create schema hall;
revoke all on schema hall from public, anon, authenticated;
create table hall.seasons(
 rules text primary key, version text not null, starts timestamptz not null default now(),
 ends timestamptz, active boolean not null default true, check(ends is null or ends>starts)
);
insert into hall.seasons(rules,version) values ('sankei-1','0.8.0');
create table hall.players(
 player uuid primary key references auth.users(id) on delete cascade,
 nickname text, blocked boolean not null default false,
 created timestamptz not null default now(), updated timestamptz not null default now(),
 window_start timestamptz not null default now(), requests int not null default 0
);
create table hall.sessions(
 id uuid primary key default gen_random_uuid(), player uuid not null references hall.players on delete cascade,
 rules text not null references hall.seasons, version text not null, hero text not null,
 blessed boolean not null, tier smallint not null check(tier between 0 and 4), mode text not null check(mode in ('normal','turbo')),
 category text not null check(category in ('free','competitive')), map text not null check(map='santuario'),
 started timestamptz not null default now(), finished timestamptz, unique(id,player)
);
create index sessions_owner on hall.sessions(player,started desc);
create table hall.results(
 id uuid primary key default gen_random_uuid(), session_id uuid unique not null, player uuid not null,
 foreign key(session_id,player) references hall.sessions(id,player) on delete cascade,
 summary jsonb not null, score numeric(30) not null, damage numeric(30) not null,
 dps numeric(30) not null, kills bigint not null, level bigint not null, ascensions bigint not null,
 skill bigint not null, equipment bigint not null, victory boolean not null, ascended boolean not null,
 registered timestamptz not null default now(), validation text not null default 'basic',
 status text not null default 'visible' check(status in ('visible','review','hidden','invalid'))
);
create index sessions_filters on hall.sessions(rules,category,hero,tier,mode);
create index results_points on hall.results(score desc,registered,id) where status='visible';
create index results_owner on hall.results(player,score desc);
create index results_date on hall.results(registered desc);
create index results_progress on hall.results(ascended,victory,registered);
create table hall.audit(
 at timestamptz default now(), actor text not null, target uuid, operation text not null, reason text not null
);
create table hall.catalog(hero text primary key, items jsonb not null);
do $$
declare t text;
begin
 foreach t in array array['players','sessions','results','seasons','audit','catalog'] loop
   execute format('alter table hall.%I enable row level security',t);
   execute format('create policy closed on hall.%I as restrictive for all to anon,authenticated using(false) with check(false)',t);
 end loop;
end $$;
revoke all on all tables in schema hall from public,anon,authenticated;

-- Números recebidos somente como inteiros JSON exatos no domínio do cliente.
create function hall.uint(v jsonb) returns bigint language plpgsql immutable set search_path='' as $$
begin
 if jsonb_typeof(v) is distinct from 'number' or v::text !~ '^[0-9]{1,16}$' or v::numeric>9007199254740991
 then raise exception 'invalid_number'; end if;
 return v::bigint;
end $$;

create function hall.check_build(who text, b jsonb, lvl bigint)
returns table(n bigint, skill bigint, equipment bigint)
language plpgsql stable set search_path='' as $$
declare allowed jsonb; item record; spec jsonb; m record; base bigint; extra bigint;
 slots int:=0; spent bigint:=0; stack jsonb; knowledge int:=0;
begin
 select items into allowed from hall.catalog where hero=who;
 if allowed is null or jsonb_typeof(b) is distinct from 'object' or
    b-array['banned','items','knowledge','forms','redKills'] <> '{}' or
    jsonb_typeof(b->'banned') is distinct from 'array' or
    exists(select from jsonb_array_elements(b->'banned') x where jsonb_typeof(x)<>'string' or not allowed?(x#>>'{}')) or
    jsonb_typeof(b->'items') is distinct from 'object' or
    not (b->'items' ? (select key from jsonb_each(allowed) where value->>'index'='0')) or
    jsonb_typeof(b->'knowledge') is distinct from 'array' or jsonb_array_length(b->'knowledge')<>(case when who='vaelan' then 6 else 0 end)
 then raise exception 'invalid_build'; end if;
 for stack in select * from jsonb_array_elements(b->'knowledge') loop
   knowledge:=knowledge+hall.uint(stack);
 end loop;
 if knowledge>5 then raise exception 'invalid_knowledge'; end if;
 n:=0; skill:=0; equipment:=0;
 for item in select * from jsonb_each(b->'items') loop
   spec:=allowed->item.key;
   if spec is null or jsonb_typeof(item.value) <> 'object' or
      item.value-array['base','evolved','mods']<>'{}' or
      jsonb_typeof(item.value->'mods') is distinct from 'object' or
      jsonb_typeof(item.value->'evolved') is distinct from 'boolean' then raise exception 'invalid_item'; end if;
   base:=hall.uint(item.value->'base');
   if base not between 1 and (spec->>'max')::int then raise exception 'invalid_level'; end if;
   if (item.value->>'evolved')::boolean and
     (base<>8 or not coalesce((b->'items') ? (spec->>'pair'),false)) then raise exception 'invalid_evolution'; end if;
   extra:=0;
   for m in select * from jsonb_each(item.value->'mods') loop
     if not (spec->'mods' ? m.key) or hall.uint(m.value) not between 1 and (spec->'mods'->>m.key)::bigint
      or (m.key='duration' and who='hinako' and spec->>'index' in ('2','5') and item.value->'evolved'='false')
     then raise exception 'invalid_upgrade'; end if;
     extra:=extra+hall.uint(m.value);
   end loop;
   if extra>0 and (base<>(spec->>'max')::int or (b->'banned') ? item.key) then raise exception 'invalid_upgrade'; end if;
   spent:=spent+base; n:=n+extra;
   if (spec->>'max')::int=8 then skill:=greatest(skill,base+extra);
   else slots:=slots+1; equipment:=greatest(equipment,base+extra); end if;
 end loop;
 if n>0 and exists(
    select from jsonb_each(allowed) a where not ((b->'banned') ? a.key)
    and coalesce((b->'items'->a.key->>'base')::int,0)<(a.value->>'max')::int
    and ((a.value->>'index')::int<6 or (b->'items') ? a.key or slots<6))
   then raise exception 'unfinished_progression'; end if;
 if slots>6 or spent+n>lvl then raise exception 'invalid_progression'; end if;
 return next;
end $$;

-- Consulta com ordenação limitada a sete colunas, desempate cronológico e por UUID.
create function hall.board(uid uuid, q jsonb) returns jsonb language plpgsql stable set search_path='' as $$
declare sort_key text:=coalesce(q->>'sort','score'); start_at int:=coalesce((q->>'page')::int,0)*10;
 answer jsonb;
begin
 if sort_key not in ('score','kills','damage','dps','level','ascensions','skill') or start_at<0
   or coalesce(q->>'period','all') not in ('all','week','month') then raise exception 'invalid_filter'; end if;
 execute format($query$
  with ranked as (
    select r.id, r.player=$1 as mine, row_number() over(order by r.%I desc,r.registered,r.id) as pos
    from hall.results r join hall.sessions s on r.session_id=s.id
    where r.status='visible' and s.rules=coalesce($2->>'rules','sankei-1')
      and (not $2?'hero' or s.hero=$2->>'hero') and (not $2?'tier' or s.tier=($2->>'tier')::int)
      and (not $2?'mode' or s.mode=$2->>'mode') and (not $2?'map' or s.map=$2->>'map')
      and s.category=coalesce($2->>'category','free')
      and (not $2?'victory' or r.victory=($2->>'victory')::boolean)
      and (not $2?'ascended' or r.ascended=($2->>'ascended')::boolean)
      and r.registered>=case $2->>'period' when 'week' then date_trunc('week',now(),'UTC')
        when 'month' then date_trunc('month',now(),'UTC') else '-infinity'::timestamptz end
  ), selected as (
    select a.pos,a.mine, p.nickname,s.hero,s.tier,s.mode,s.map,s.category,s.rules,s.version,
    r.id,r.registered,r.score::text,r.damage::text,r.dps::text,r.kills,r.level,r.ascensions,r.skill,r.equipment,
    r.ascended,r.victory,r.validation,r.summary
    from ranked a join hall.results r using(id) join hall.sessions s on s.id=r.session_id join hall.players p on p.player=r.player
    where a.pos between $3+1 and $3+10 or a.pos=(select min(pos) from ranked where mine)
  )
  select jsonb_build_object('total',(select count(*) from ranked),
    'best',(select to_jsonb(b) from selected b where mine order by pos limit 1),
    'rows',coalesce((select jsonb_agg(to_jsonb(b) order by pos) from selected b where pos between $3+1 and $3+10),'[]'))
 $query$,sort_key) into answer using uid,q,start_at;
 return answer;
end $$;

create function public.survivors(action text, body jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' set statement_timeout='5s' as $$
declare uid uuid:=auth.uid(); p hall.players; s hall.sessions; res hall.results; params jsonb;
 nick text; issues text:=''; elapsed_ms bigint; kills bigint; elites bigint; bosses bigint; dmg numeric;
 lvl bigint; got_win boolean; build record; points numeric; place bigint; seen boolean; d jsonb;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>24000 then raise exception 'invalid_request'; end if;
 insert into hall.players(player) values(uid) on conflict do nothing;
 select * into p from hall.players where player=uid for update;
 if p.window_start<now()-interval '1 minute' then
   update hall.players set window_start=now(),requests=1 where player=uid;
 elsif p.requests>=90 then return '{"error":"rate_limit"}';
 else update hall.players set requests=requests+1 where player=uid; end if;
 begin
 if action='board' then return hall.board(uid,body); end if;
 if action='profile' then return jsonb_build_object('nickname',p.nickname); end if;
 if p.blocked then return '{"error":"blocked"}'; end if;
 if action='rename' then
    nick:=btrim(regexp_replace(body->>'name',' +',' ','g'));
    if jsonb_typeof(body->'name') is distinct from 'string' or char_length(nick) not between 3 and 24
       or nick !~ '^[a-zA-ZÀ-ÖØ-öø-ÿ0-9 ._-]+$' or nick !~ '[a-zA-ZÀ-ÖØ-öø-ÿ0-9]'
       or lower(regexp_replace(nick,'[ ._-]','','g')) ~ '(admin|moderador|nazista|porra|caralho|merda|puta)' then
       return '{"error":"nickname"}'; end if;
    update hall.players set nickname=nick,updated=now() where player=uid;
    return jsonb_build_object('nickname',nick);
 end if;
 if action='start' then
    if body-array['debug','tier','version','rules','hero','mode','map','category','blessed']<>'{}'
      or jsonb_typeof(body->'blessed') is distinct from 'boolean' or body->'debug' is distinct from 'false' or not exists(select from hall.catalog where hero=body->>'hero')
      or not exists(select from hall.seasons where active and rules=body->>'rules' and version=body->>'version'
        and starts<=now() and (ends is null or ends>now()))
      or (body->>'category'='competitive' and body->'blessed' is distinct from 'false')
    then raise exception 'invalid_rules'; end if;
    if (select count(*) from hall.sessions where player=uid and started>now()-interval '1 minute')>=12
       then return '{"error":"rate_limit"}'; end if;
    insert into hall.sessions(player,rules,version,hero,blessed,tier,mode,category,map)
    values(uid,body->>'rules',body->>'version',body->>'hero',(body->>'blessed')::boolean,hall.uint(body->'tier'),
      body->>'mode',body->>'category',body->>'map') returning * into s;
    return jsonb_build_object('id',s.id,'started',s.started);
 end if;
 if action<>'finish' or action is null then raise exception 'invalid_operation'; end if;
 if p.nickname is null then return '{"error":"nickname"}'; end if;
 select * into s from hall.sessions where id=(body->>'session')::uuid and player=uid for update;
 if not found then raise exception 'invalid_session'; end if;
 params:=body->'config'; d:=body->'summary';
 if params is distinct from jsonb_build_object('hero',s.hero,'tier',s.tier,'map',s.map,'mode',s.mode,
 'rules',s.rules,'version',s.version,'category',s.category,'debug',false,'blessed',s.blessed)
    or jsonb_typeof(params->'blessed') is distinct from 'boolean' or
    (s.category='competitive' and params->'blessed'<>'false') then raise exception 'invalid_session'; end if;
 select * into res from hall.results where session_id=s.id;
 seen:=found;
 if seen then
   if res.summary is distinct from d then raise exception 'duplicate'; end if;
 else
   if now()-s.started>interval '1 day' or not exists(select from hall.seasons where active and rules=s.rules
     and version=s.version and starts<=now() and (ends is null or ends>now())) then raise exception 'expired'; end if;
   if jsonb_typeof(d) is distinct from 'object' or d-array['ms','kills','damage','level','elites','bosses','jade',
    'revivals','victory','build','ascended']<>'{}' or jsonb_typeof(d->'victory') is distinct from 'boolean'
    or jsonb_typeof(d->'ascended') is distinct from 'boolean' then raise exception 'invalid_summary'; end if;
   elapsed_ms:=hall.uint(d->'ms'); kills:=hall.uint(d->'kills'); dmg:=hall.uint(d->'damage');
   lvl:=hall.uint(d->'level'); bosses:=hall.uint(d->'bosses'); elites:=hall.uint(d->'elites');
   got_win:=(d->>'victory')::boolean;
   if elapsed_ms<1 or elapsed_ms>extract(epoch from now()-s.started)*1000+5000 or
     (got_win and (bosses<1 or elapsed_ms<(case when s.mode='normal' then 1199900 else 599900 end)))
     or bosses>3 or elites+bosses>kills or lvl<1 or dmg<kills
     or hall.uint(d->'revivals')>(case when s.category='competitive' then 0 else 1 end)
     or hall.uint(d->'jade')<0 or hall.uint(d->'build'->'forms')>elapsed_ms/100+1
     or hall.uint(d->'build'->'redKills')>(case when s.hero='kimi' then kills else 0 end)
     then raise exception 'invalid_run'; end if;
   select * into build from hall.check_build(s.hero,d->'build',lvl);
   if jsonb_array_length(d->'build'->'banned') > (case when s.category='competitive' then 1 else 5 end)
     then raise exception 'invalid_ban'; end if;
   if build.n>0 and d->'ascended'<>'true' then raise exception 'invalid_progression'; end if;
   if kills>1000+elapsed_ms/2 or lvl>50+elapsed_ms/100 or dmg>1000000000000::numeric+elapsed_ms*100000000::numeric
     or bosses>0 and elapsed_ms<(case when s.mode='turbo' then 149900 else 299900 end)
     then issues:='Revisar progressão, dano ou cronologia'; end if;
   points:=floor((elapsed_ms*2+dmg)/1000)+kills+elites*25+bosses*500+case when got_win then 50000 else 0 end;
   insert into hall.results(session_id,player,summary,score,damage,dps,kills,level,ascensions,skill,equipment,victory,ascended,status)
    values(s.id,uid,d,points,dmg,round(dmg*1000/elapsed_ms),kills,lvl,build.n,build.skill,build.equipment,got_win,
    (d->>'ascended')::boolean,case when issues='' then 'visible' else 'review' end) returning * into res;
   update hall.sessions set finished=now() where id=s.id;
   if issues<>'' then insert into hall.audit values(now(),uid::text,res.id,'review',issues); end if;
 end if;
 if res.status='visible' then
   select 1+count(*) into place from hall.results r join hall.sessions t on r.session_id=t.id
   where t.category=s.category and t.rules=s.rules and r.status='visible'
   and (-r.score,r.registered,r.id)<(-res.score,res.registered,res.id);
 end if;
 return jsonb_build_object('id',res.id,'score',res.score::text,'position',place,'status',res.status,'date',res.registered,'retry',seen);
 exception when data_exception or integrity_constraint_violation or raise_exception then
   insert into hall.audit values(now(),uid::text,s.id,coalesce(left(action,24),'?'),case when sqlstate='P0001' then sqlerrm else sqlstate end);
   return jsonb_build_object('error',case when sqlstate='P0001' then sqlerrm else 'invalid_data' end);
 end;
end $$;

-- Operação somente pelo proprietário no console SQL, fora da API.
create function hall.moderate(target_id uuid, command text, reason text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if coalesce(length(btrim(reason)),0)<4 then raise exception 'reason_required'; end if;
 if command in ('block','unblock') then
    update hall.players set blocked=(command='block') where player=target_id;
 elsif command in ('hidden','invalid','visible') then
    update hall.results set status=command where id=target_id;
 else raise exception 'invalid_operation'; end if;
 if not found then raise exception 'not_found'; end if;
 insert into hall.audit values(now(),session_user,target_id,command,reason);
end $$;
revoke all on all functions in schema hall from public,anon,authenticated;
revoke all on function public.survivors(text,jsonb) from public,anon,authenticated;
grant execute on function public.survivors(text,jsonb) to authenticated;
commit;
