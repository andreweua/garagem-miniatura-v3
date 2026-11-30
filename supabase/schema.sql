-- ============================================================================
-- Garagem em Miniatura v3.0 — Schema Multi-Usuário Supabase (PereiraLabs)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- 1. TABELA DE COLEÇÕES (Motor Multi-Coleção)
create table if not exists public.collections (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  template_id text not null default 'diecast',
  name text not null,
  description text not null default '',
  categories jsonb not null default '[]'::jsonb,
  custom_fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_collections_owner on public.collections(owner_id);

-- 2. TABELA DE ITENS DAS COLEÇÕES
create table if not exists public.collection_items (
  id uuid primary key,
  collection_id uuid not null references public.collections(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  category text not null,
  status text not null default 'owned',
  condition text not null default '',
  purchase_price numeric(12, 2),
  estimated_value numeric(12, 2),
  currency text not null default 'BRL',
  purchase_location text not null default '',
  acquired_at text not null default '',
  rating integer not null default 0,
  story text not null default '',
  notes text not null default '',
  tags jsonb not null default '[]'::jsonb,
  attributes jsonb not null default '{}'::jsonb,
  primary_photo_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_items_owner on public.collection_items(owner_id);
create index if not exists idx_items_collection on public.collection_items(collection_id);

-- 3. TABELA DE METADADOS DE FOTOS
create table if not exists public.item_photos (
  id uuid primary key,
  item_id uuid not null references public.collection_items(id) on delete cascade,
  collection_id uuid not null references public.collections(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  mime_type text not null default 'image/webp',
  width integer not null default 800,
  height integer not null default 600,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_photos_owner on public.item_photos(owner_id);
create index if not exists idx_photos_item on public.item_photos(item_id);

-- 4. PERMISSÕES DE TABELA + ROW LEVEL SECURITY (RLS) — Isolamento estrito por colecionador
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.collections to authenticated;
grant select, insert, update, delete on table public.collection_items to authenticated;
grant select, insert, update, delete on table public.item_photos to authenticated;

alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.item_photos enable row level security;

drop policy if exists "Usuário gerencia apenas suas coleções" on public.collections;
create policy "Usuário gerencia apenas suas coleções"
  on public.collections
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Usuário gerencia apenas seus itens" on public.collection_items;
create policy "Usuário gerencia apenas seus itens"
  on public.collection_items
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Usuário gerencia apenas suas fotos" on public.item_photos;
create policy "Usuário gerencia apenas suas fotos"
  on public.item_photos
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 5. BUCKET PRIVADO DE FOTOS NO STORAGE
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'collection-photos',
  'collection-photos',
  false,
  5242880,
  array['image/jpeg', 'image/webp', 'image/png']
)
on conflict (id) do nothing;

create policy "Colecionador acessa apenas sua pasta no Storage"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'collection-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'collection-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 6. FUNÇÃO DE EXCLUSÃO DEFINITIVA DE CONTA (Conformidade Google Play Store)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth, storage
as $$
declare
  current_uid uuid := auth.uid();
begin
  if current_uid is null then
    raise exception 'Não autenticado';
  end if;

  -- Remove objetos de mídia do usuário no Storage
  delete from storage.objects
  where bucket_id = 'collection-photos'
    and (storage.foldername(name))[1] = current_uid::text;

  -- As tabelas collections, collection_items e item_photos possuem ON DELETE CASCADE
  delete from auth.users where id = current_uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
