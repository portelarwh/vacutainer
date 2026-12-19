-- Esquema PESSOAL (uma pessoa, vários aparelhos). Postgres/Supabase.
-- Troque "meuapp_" pelo prefixo do app (até 10 letras + "_"). Seguro rodar de novo.
-- Princípios: RLS ligada em toda tabela · dono = user_id · ausência é NULL (nunca 0)
--             exclusão lógica · id gerado no cliente (idempotência) · origem de cada registro.

create table if not exists public.meuapp_config (
  user_id uuid primary key references auth.users(id) on delete cascade,
  valores jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.meuapp_registros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cliente_id uuid not null,                          -- gerado no aparelho: reenviar não duplica
  ocorreu_em timestamptz not null default now(),     -- quando aconteceu (UTC; exibir em America/Sao_Paulo)
  tipo text not null,
  qtd numeric check (qtd is null or qtd >= 0),       -- NULL = não medido. 0 = medido e deu zero
  unidade text,
  obs text,
  origem text not null default 'manual' check (origem in ('manual','claude','importado')),
  ai_note text,                                      -- observação da IA, separada do que a pessoa digitou
  versao int not null default 1,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em timestamptz,                           -- exclusão lógica; permite "Desfazer"
  unique (user_id, cliente_id)
);
create index if not exists meuapp_registros_user_data
  on public.meuapp_registros (user_id, ocorreu_em desc) where excluido_em is null;

-- atualizado_em e versao sempre corretos, mesmo se o app esquecer
create or replace function public.meuapp_toca() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  if tg_table_name = 'meuapp_registros' then new.versao := old.versao + 1; end if;
  return new;
end $$;
drop trigger if exists meuapp_registros_toca on public.meuapp_registros;
create trigger meuapp_registros_toca before update on public.meuapp_registros
  for each row execute function public.meuapp_toca();
drop trigger if exists meuapp_config_toca on public.meuapp_config;
create trigger meuapp_config_toca before update on public.meuapp_config
  for each row execute function public.meuapp_toca();

-- RLS: cada pessoa só enxerga e mexe no que é dela. (select auth.uid()) avalia uma vez por consulta.
do $$ declare t text; begin
  foreach t in array array['meuapp_config','meuapp_registros'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono on public.%I', t);
    execute format($p$create policy dono on public.%I for all to authenticated
      using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()))$p$, t);
    -- App de uma pessoa só? Restrinja também ao e-mail dela e desligue cadastros novos no painel:
    --   and (select auth.jwt()->>'email') = 'DONO@EMAIL'
  end loop;
end $$;

-- Tempo real: uma tabela por vez, nunca o schema inteiro. Sem erro se já estiver ligado.
do $$ declare t text; begin
  foreach t in array array['meuapp_registros'] loop
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
       and not exists (select 1 from pg_publication_tables
                       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
