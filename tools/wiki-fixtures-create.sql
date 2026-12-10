-- Exclusivo do projeto de homologação, após autorização para a carga fictícia.
begin;
lock table public.worlds in share row exclusive mode;
do $$
begin
  if exists (select 1 from public.worlds) then
    raise exception 'A carga de homologação requer uma lista de mundos vazia.';
  end if;
end;
$$;
insert into public.worlds (id, slug, name, description, status)
select ('600b0000-0000-4000-8000-00000000000' || n)::uuid,
       'wiki-600b-' || state, 'Homologação fictícia ' || state, 'Teste Wiki 6.0.0 B', state
from (values (1,'published'), (2,'draft'), (3,'private'), (4,'archived')) s(n,state);
commit;
