-- Retorna verdadeiro somente para a superfície de execução prevista na 6.2.
with api(name) as (values ('wiki_world_save'),('wiki_public_read'),('wiki_admin_read'),('wiki_draft_save'),
  ('wiki_config_save'),('wiki_catalog_page'),('wiki_visibility')),
functions as (
  select p.oid,p.proname,p.proconfig from pg_proc p
  where p.pronamespace='public'::regnamespace and starts_with(p.proname,'wiki_')
), roles(role_name) as (values ('service_role'),('anon'),('authenticated')),
relations as (
  select c.oid,c.relrowsecurity from pg_class c where c.relnamespace='public'::regnamespace
  and c.relname in ('entity_type_fields','tags','revision_types','entity_attributes','entity_secondary_types','entity_tags')
)
select (select count(*)=7 from functions join api on name=proname) as api,
  not exists(select from functions cross join roles where has_function_privilege(role_name,oid,'execute')
    is distinct from (role_name='service_role' and proname in (select name from api))) as execute_grants,
  not exists(select from functions where not coalesce('search_path=""'=any(proconfig),false)) as fixed_path,
  (select count(*)=6 and bool_and(relrowsecurity) from relations) and not exists(select from relations join pg_policy on polrelid=relations.oid) as rls,
  not exists(select from relations cross join roles where has_any_column_privilege(role_name,oid,'SELECT,INSERT,UPDATE,REFERENCES')
    or has_table_privilege(role_name,oid,'DELETE,TRUNCATE,TRIGGER')) as isolated;
