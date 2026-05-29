-- CRM Customer Success — tabela de dados
-- Execute este script no Supabase > SQL Editor

create table if not exists public.crm_data (
  key         text        primary key,
  value       jsonb       not null default '[]'::jsonb,
  updated_at  timestamptz not null default now()
);

-- Atualiza updated_at automaticamente
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create or replace trigger crm_data_updated_at
  before update on public.crm_data
  for each row execute function public.touch_updated_at();

-- Row Level Security: apenas usuários autenticados acessam
alter table public.crm_data enable row level security;

drop policy if exists "crm_authenticated_select" on public.crm_data;
drop policy if exists "crm_authenticated_insert" on public.crm_data;
drop policy if exists "crm_authenticated_update" on public.crm_data;

create policy "crm_authenticated_select"
  on public.crm_data for select to authenticated using (true);

create policy "crm_authenticated_insert"
  on public.crm_data for insert to authenticated with check (true);

create policy "crm_authenticated_update"
  on public.crm_data for update to authenticated using (true);

-- Habilita Realtime para sync entre abas/usuários
alter publication supabase_realtime add table public.crm_data;
