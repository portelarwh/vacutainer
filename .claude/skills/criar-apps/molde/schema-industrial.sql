-- Esquema INDUSTRIAL (várias pessoas, perfis, rastreabilidade). Postgres/Supabase.
-- Troque "ind_" pelo prefixo do app. Seguro rodar de novo.
-- Princípios: pessoa = ID do cadastro (nome é só rótulo) · apontamento é APPEND-ONLY
--             (corrige-se com novo registro que aponta o anterior) · tudo tem origem e quem gravou
--             · ausência é NULL · vigência de cadastro nunca é editada, só encerrada e recriada.

create table if not exists public.ind_perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  codigo text not null unique,                          -- ID estável da pessoa (matrícula/cadastro)
  nome text not null,                                   -- informativo; pode mudar
  perfil text not null check (perfil in ('operador','lider','supervisor','engenharia','gerente','admin')),
  ativo boolean not null default true
);

-- perfil do usuário logado; SECURITY DEFINER evita recursão de RLS na própria tabela de perfis
create or replace function public.ind_perfil() returns text
language sql stable security definer set search_path = '' as $$
  select perfil from public.ind_perfis where user_id = (select auth.uid()) and ativo
$$;
revoke all on function public.ind_perfil() from public, anon;
grant execute on function public.ind_perfil() to authenticated;

-- ID de quem está logado: as políticas exigem que o registro leve este código, e não um texto livre do cliente
create or replace function public.ind_codigo() returns text
language sql stable security definer set search_path = '' as $$
  select codigo from public.ind_perfis where user_id = (select auth.uid()) and ativo
$$;
revoke all on function public.ind_codigo() from public, anon;
grant execute on function public.ind_codigo() to authenticated;

-- cadastro com vigência: nunca UPDATE de valor já gravado; encerra (vigente_ate) e cria outro
create table if not exists public.ind_metas (
  id uuid primary key default gen_random_uuid(),
  linha text not null,
  indicador text not null,
  valor numeric not null,
  unidade text not null,
  vigente_de date not null,
  vigente_ate date,                                     -- NULL = em vigor
  criado_por text not null,
  criado_em timestamptz not null default now(),
  check (vigente_ate is null or vigente_ate >= vigente_de)
);

-- apontamento: append-only
create table if not exists public.ind_apontamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null unique,                      -- idempotência: fila offline pode reenviar
  linha text not null,
  turno text not null,                                  -- turno de INÍCIO (madrugada pertence ao turno que começou antes)
  ocorreu_em timestamptz not null,
  registrado_em timestamptz not null default now(),     -- quando chegou (pode ser bem depois, se estava offline)
  tipo text not null,
  motivo text,
  qtd numeric check (qtd is null or qtd >= 0),          -- NULL = não medido
  ordem text,                                           -- códigos e ordens como TEXTO (zeros à esquerda importam)
  lote text,
  equipamento text,
  origem text not null default 'manual' check (origem in ('manual','importado','sistema')),
  registrado_por text not null,                         -- ind_perfis.codigo, não o nome
  corrige_id uuid references public.ind_apontamentos(id),
  anulado boolean not null default false                -- só vale em linha de correção
);
create index if not exists ind_apont_linha_data on public.ind_apontamentos (linha, ocorreu_em desc);
create index if not exists ind_apont_ordem on public.ind_apontamentos (ordem) where ordem is not null;

create table if not exists public.ind_auditoria (
  id bigint generated always as identity primary key,
  em timestamptz not null default now(),
  por text not null,
  acao text not null,
  alvo text not null,
  detalhe jsonb
);

-- RLS
alter table public.ind_perfis enable row level security;
alter table public.ind_metas enable row level security;
alter table public.ind_apontamentos enable row level security;
alter table public.ind_auditoria enable row level security;

drop policy if exists perfis_ler on public.ind_perfis;
create policy perfis_ler on public.ind_perfis for select to authenticated
  using (user_id = (select auth.uid()) or (select public.ind_perfil()) in ('admin','gerente'));
drop policy if exists perfis_admin on public.ind_perfis;
create policy perfis_admin on public.ind_perfis for all to authenticated
  using ((select public.ind_perfil()) = 'admin') with check ((select public.ind_perfil()) = 'admin');

drop policy if exists metas_ler on public.ind_metas;
create policy metas_ler on public.ind_metas for select to authenticated using ((select public.ind_perfil()) is not null);
drop policy if exists metas_gravar on public.ind_metas;
create policy metas_gravar on public.ind_metas for insert to authenticated
  with check ((select public.ind_perfil()) in ('engenharia','gerente','admin') and criado_por = (select public.ind_codigo()));
-- sem policy de update/delete em metas: vigência gravada é imutável. Encerrar = função dedicada (fora deste molde).

drop policy if exists apont_ler on public.ind_apontamentos;
create policy apont_ler on public.ind_apontamentos for select to authenticated using ((select public.ind_perfil()) is not null);
drop policy if exists apont_inserir on public.ind_apontamentos;
create policy apont_inserir on public.ind_apontamentos for insert to authenticated
  with check ((select public.ind_perfil()) in ('operador','lider','supervisor','engenharia','gerente','admin')
    and registrado_por = (select public.ind_codigo()) and origem = 'manual');
-- fila offline em aparelho compartilhado: cada item sobe na sessão de quem registrou; se outra pessoa já entrou, o envio
-- é recusado (e derruba o lote inteiro). Envie por pessoa ou por um servidor que confira a autoria.
-- importação e integração (origem 'importado'/'sistema') gravam pelo servidor, com a service role.
-- sem policy de update/delete em apontamentos: histórico não se reescreve.

drop policy if exists audit_ler on public.ind_auditoria;
create policy audit_ler on public.ind_auditoria for select to authenticated using ((select public.ind_perfil()) in ('admin','gerente'));
drop policy if exists audit_inserir on public.ind_auditoria;
create policy audit_inserir on public.ind_auditoria for insert to authenticated with check (por = (select public.ind_codigo()));
