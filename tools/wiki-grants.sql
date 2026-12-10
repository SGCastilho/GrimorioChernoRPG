-- Consulta de metadados somente leitura. Cada verificação deve retornar true.
with target(name) as (
  values ('worlds'), ('entity_types'), ('entities'), ('entity_revisions'), ('entity_private_notes')
), tables as (
  select t.name, c.oid, c.relrowsecurity
  from target t left join pg_class c on c.relname = t.name
    and c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
), roles(role_name) as (
  values ('anon'), ('authenticated'), ('service_role')
), permissions as (
  select r.role_name, t.name, a.attname, p.priv,
    has_column_privilege(r.role_name, t.oid, a.attnum, p.priv) as actual,
    (r.role_name = 'service_role' and t.name = 'worlds' and p.priv = 'SELECT'
      and a.attname in ('id','slug','name','description','status','updated_at')) as expected
  from roles r cross join tables t join pg_attribute a on a.attrelid = t.oid
  cross join (values ('SELECT'),('INSERT'),('UPDATE'),('REFERENCES')) p(priv)
  where a.attnum > 0 and not a.attisdropped
)
select
  (select count(oid) = 5 and bool_and(relrowsecurity) from tables) as tables_and_rls,
  not exists (select 1 from pg_policy where polrelid in (select oid from tables)) as no_policies,
  (select count(*) = 6 from permissions where expected and actual) as service_projection,
  not exists (select 1 from permissions where actual is distinct from expected) as column_grants,
  not exists (select 1 from roles r cross join tables t
    where has_table_privilege(r.role_name, t.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')) as table_grants;
