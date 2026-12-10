-- Complementa wiki-grants.sql após a migration da Functional Wiki.
with functions as (
  select p.oid, p.proname, p.prosecdef, p.proconfig
  from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in
    ('wiki_public_read','wiki_world_save','wiki_admin_read','wiki_draft_save','wiki_visibility','wiki_seed_types','wiki_catalog_page')
), roles(role_name) as (values ('anon'),('authenticated'),('service_role'))
select (select count(*)=7 and count(*) filter(where prosecdef)=6 from functions) as expected_functions,
  not exists(select from functions f cross join roles r where has_function_privilege(r.role_name,f.oid,'execute')
    is distinct from (r.role_name='service_role' and f.proname<>'wiki_seed_types')) as execute_grants,
  not exists(select from functions where not coalesce('search_path=""'=any(proconfig),false)) as fixed_path,
  not exists(select from roles where has_any_column_privilege(role_name,'public.wiki_visible_articles','SELECT,INSERT,UPDATE,REFERENCES')
    or has_table_privilege(role_name,'public.wiki_visible_articles','DELETE,TRIGGER,TRUNCATE')) as private_view;
