-- Limpeza exclusiva das quatro fixtures identificadas, após autorização do responsável.
begin;
do $$
declare
  affected integer;
begin
  delete from public.worlds w
  using (values (1,'published'), (2,'draft'), (3,'private'), (4,'archived')) s(n,state)
  where w.id = ('600b0000-0000-4000-8000-00000000000' || s.n)::uuid
    and w.slug = 'wiki-600b-' || s.state and w.status = s.state
    and w.name = 'Homologação fictícia ' || s.state and w.description = 'Teste Wiki 6.0.0 B';
  get diagnostics affected = row_count;
  if affected <> 4 then
    raise exception 'Carga ausente ou alterada. A limpeza foi cancelada.';
  end if;
end;
$$;
commit;
