-- Mesmas regras de pontuação e catálogo. Aplicar após encerrar as sessões da 0.8.0.
do $$
begin
  update hall.seasons set version = '0.8.1'
    where rules = 'sankei-1' and version = '0.8.0';
  if not found then
    raise exception 'Temporada sankei-1 na versão 0.8.0 não encontrada';
  end if;
end $$;
