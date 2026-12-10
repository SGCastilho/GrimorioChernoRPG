-- Projeto Supabase dedicado à Wiki. Sem dados de exemplo e sem escrita pela Data API.
begin;

create table public.worlds (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (length(slug) <= 96 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) between 1 and 160),
  description text not null default '' check (length(description) <= 2000),
  status text not null default 'draft' check (status in ('draft', 'published', 'private', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index worlds_public_slug on public.worlds (slug) where status = 'published';

create table public.entity_types (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds (id) on delete restrict,
  slug text not null check (length(slug) <= 96 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) between 1 and 160),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (world_id, id),
  unique (world_id, slug)
);

create table public.entities (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds (id) on delete restrict,
  primary_type_id uuid not null,
  slug text not null check (length(slug) <= 96 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'private', 'archived')),
  display_order integer not null default 0,
  published_revision_id uuid,
  -- A constante participa da FK. Até uma revisão da própria entidade precisa estar aprovada.
  required_approval boolean generated always as (true) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (world_id, id),
  unique (world_id, slug),
  foreign key (world_id, primary_type_id) references public.entity_types (world_id, id) on delete restrict,
  check ((status = 'published') = (published_revision_id is not null))
);
create index entities_by_type on public.entities (world_id, primary_type_id);
create index entities_catalog on public.entities (world_id, display_order, slug) where status = 'published';

create table public.entity_revisions (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null,
  entity_id uuid not null,
  title text not null check (length(btrim(title)) between 1 and 240),
  summary text not null default '' check (length(summary) <= 4000),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (world_id, entity_id) references public.entities (world_id, id) on delete restrict,
  unique (world_id, entity_id, id, approved)
);
create index revisions_history on public.entity_revisions (world_id, entity_id, created_at desc);
alter table public.entities add constraint entities_approved_revision
  foreign key (world_id, id, published_revision_id, required_approval)
  references public.entity_revisions (world_id, entity_id, id, approved) on delete restrict;

create table public.entity_private_notes (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null,
  entity_id uuid not null,
  body text not null check (length(btrim(body)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (world_id, entity_id) references public.entities (world_id, id) on delete restrict
);
create index notes_by_entity on public.entity_private_notes (world_id, entity_id);

create function public.wiki_touch_updated_at() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create function public.wiki_protect_approved_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  raise exception 'Revisão aprovada é imutável.' using errcode = '23514';
end;
$$;
create trigger immutable_revision before update or delete on public.entity_revisions
  for each row when (old.approved) execute function public.wiki_protect_approved_revision();

create trigger touch_world before update on public.worlds
  for each row execute function public.wiki_touch_updated_at();
create trigger touch_type before update on public.entity_types
  for each row execute function public.wiki_touch_updated_at();
create trigger touch_entity before update on public.entities
  for each row execute function public.wiki_touch_updated_at();
create trigger touch_revision before update on public.entity_revisions
  for each row execute function public.wiki_touch_updated_at();
create trigger touch_note before update on public.entity_private_notes
  for each row execute function public.wiki_touch_updated_at();

-- Sem políticas permissivas. Bloquear inclusive privilégios automáticos do projeto.
alter table public.worlds enable row level security;
alter table public.entity_types enable row level security;
alter table public.entities enable row level security;
alter table public.entity_revisions enable row level security;
alter table public.entity_private_notes enable row level security;
revoke all on public.worlds, public.entity_types, public.entities, public.entity_revisions,
  public.entity_private_notes from public, anon, authenticated, service_role;
revoke all on function public.wiki_touch_updated_at(), public.wiki_protect_approved_revision()
  from public, anon, authenticated, service_role;

-- service_role ignora RLS. Conceder só as colunas já lidas pelas funções.
grant usage on schema public to service_role;
grant select (id, slug, name, description, status, updated_at) on public.worlds to service_role;

commit;
