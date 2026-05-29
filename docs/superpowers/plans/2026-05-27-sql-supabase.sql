-- ============================================================
-- PERDCOMP CONTROL — Script SQL completo
-- Cole no SQL Editor do Supabase e execute
-- ============================================================

-- Extensões
create extension if not exists "uuid-ossp";

-- ─── Enums ───────────────────────────────────────────────────

create type regime_tributario as enum ('SIMPLES', 'LUCRO_PRESUMIDO', 'LUCRO_REAL');
create type perfil_usuario    as enum ('ADMIN', 'SENIOR', 'ASSISTENTE');
create type status_apuracao   as enum ('RASCUNHO', 'FECHADA', 'RETIFICADA');
create type tipo_impacto_nf   as enum ('DEBITO', 'RETENCAO', 'INSS');
create type tipo_credito      as enum ('RETENCAO', 'SALDO_NEGATIVO', 'ESTIMATIVA', 'PAGAMENTO_INDEVIDO');
create type tributo_perdcomp  as enum ('PIS', 'COFINS', 'PIS_COFINS');
create type status_perdcomp   as enum ('ELABORACAO', 'TRANSMITIDA', 'EM_ANALISE', 'HOMOLOGADA', 'INDEFERIDA', 'NECESSITA_REVISAO', 'CANCELADA');
create type status_inss       as enum ('ABERTO', 'RECOLHIDO', 'RETIFICADO');
create type acao_audit        as enum ('CRIAR', 'EDITAR', 'FECHAR', 'RETIFICAR', 'CANCELAR');

-- ─── Tabelas ─────────────────────────────────────────────────

create table usuario (
  id         uuid primary key default uuid_generate_v4(),
  email      text unique not null,
  nome       text not null,
  senha_hash text not null,
  perfil     perfil_usuario not null,
  ativo      boolean default true,
  created_at timestamptz default now()
);

create table empresa (
  id                  uuid primary key default uuid_generate_v4(),
  razao_social        text not null,
  cnpj                text unique not null,
  regime_tributario   regime_tributario not null,
  responsavel_interno text not null,
  ativa               boolean default true,
  created_at          timestamptz default now()
);

create table apuracao_mensal (
  id          uuid primary key default uuid_generate_v4(),
  empresa_id  uuid references empresa(id) not null,
  competencia text not null,  -- YYYY-MM
  versao      int default 1 not null,
  status      status_apuracao default 'RASCUNHO',

  -- PIS/COFINS (saldo_devedor e valor_recolher calculados na app)
  debito_apurado      numeric(15,2) default 0,
  credito_retencao    numeric(15,2) default 0,
  creditos_anteriores numeric(15,2) default 0,
  valor_compensado    numeric(15,2) default 0,

  -- INSS (inss_recolher calculado na app)
  inss_devido numeric(15,2) default 0,
  inss_retido numeric(15,2) default 0,

  motivo_retificacao text,
  fechado_por_id     uuid references usuario(id),
  fechado_em         timestamptz,
  created_at         timestamptz default now(),
  updated_at         timestamptz default now(),

  unique(empresa_id, competencia, versao)
);
create index idx_apuracao_empresa_comp on apuracao_mensal(empresa_id, competencia);

create table perdcomp (
  id          uuid primary key default uuid_generate_v4(),
  empresa_id  uuid references empresa(id) not null,
  apuracao_id uuid references apuracao_mensal(id) not null,
  usuario_id  uuid references usuario(id) not null,

  competencia      text not null,
  tributo          tributo_perdcomp not null,
  protocolo        text,
  data_transmissao timestamptz,

  debito           numeric(15,2) not null,
  credito_utilizado numeric(15,2) not null,

  -- Versionamento imutável
  versao      int default 1,
  original_id uuid references perdcomp(id),
  motivo      text,

  status              status_perdcomp default 'ELABORACAO',
  necessita_revisao   boolean default false,
  data_despacho       timestamptz,
  num_despacho        text,
  motivo_indeferimento text,

  created_at timestamptz default now()
);
create index idx_perdcomp_empresa_comp on perdcomp(empresa_id, competencia);
create index idx_perdcomp_original    on perdcomp(original_id);

create table par_nota_fiscal (
  id           uuid primary key default uuid_generate_v4(),
  empresa_id   uuid references empresa(id) not null,
  criado_por_id uuid references usuario(id) not null,
  descricao    text,

  -- NF Cancelada
  num_cancelada         text not null,
  data_cancelada        date not null,
  comp_cancelada        text not null,
  receita_cancelada     numeric(15,2) not null,
  deb_pis_cof_cancelada  numeric(15,2) not null,
  ret_pis_cof_cancelada  numeric(15,2) not null,
  inss_retido_cancelada  numeric(15,2) not null,

  -- NF Substituta
  num_substituta         text not null,
  data_substituta        date not null,
  comp_substituta        text not null,
  receita_substituta     numeric(15,2) not null,
  deb_pis_cof_substituta  numeric(15,2) not null,
  ret_pis_cof_substituta  numeric(15,2) not null,
  inss_retido_substituta  numeric(15,2) not null,

  -- Deltas (calculados ao salvar)
  delta_debito   numeric(15,2) not null,
  delta_retencao numeric(15,2) not null,
  delta_inss     numeric(15,2) not null,

  created_at timestamptz default now()
);
create index idx_par_nf_empresa on par_nota_fiscal(empresa_id);

create table impacto_nf (
  id         uuid primary key default uuid_generate_v4(),
  par_nf_id  uuid references par_nota_fiscal(id) not null,
  apuracao_id uuid references apuracao_mensal(id) not null,
  tipo       tipo_impacto_nf not null,
  delta      numeric(15,2) not null,
  aplicado   boolean default false,
  created_at timestamptz default now()
);
create index idx_impacto_par_nf  on impacto_nf(par_nf_id);
create index idx_impacto_apuracao on impacto_nf(apuracao_id);

create table credito_tributario (
  id                uuid primary key default uuid_generate_v4(),
  empresa_id        uuid references empresa(id) not null,
  competencia_origem text not null,
  tipo              tipo_credito not null,
  valor_original    numeric(15,2) not null,
  saldo_disponivel  numeric(15,2) not null,
  descricao         text,
  created_at        timestamptz default now()
);
create index idx_credito_empresa on credito_tributario(empresa_id);

create table credito_utilizacao (
  id             uuid primary key default uuid_generate_v4(),
  credito_id     uuid references credito_tributario(id) not null,
  perdcomp_id    uuid references perdcomp(id) not null,
  valor          numeric(15,2) not null,
  data_utilizacao timestamptz default now()
);
create index idx_util_credito  on credito_utilizacao(credito_id);
create index idx_util_perdcomp on credito_utilizacao(perdcomp_id);

create table controle_inss (
  id               uuid primary key default uuid_generate_v4(),
  empresa_id       uuid references empresa(id) not null,
  apuracao_id      uuid references apuracao_mensal(id) unique not null,
  competencia      text not null,
  status           status_inss default 'ABERTO',
  data_recolhimento timestamptz,
  observacao       text,
  updated_at       timestamptz default now()
);
create index idx_inss_empresa on controle_inss(empresa_id);

create table audit_log (
  id          uuid primary key default uuid_generate_v4(),
  usuario_id  uuid references usuario(id) not null,
  acao        acao_audit not null,
  entidade    text not null,
  entidade_id text not null,
  dados_antes  jsonb,
  dados_depois jsonb,
  ip          text,
  created_at  timestamptz default now()
);
create index idx_audit_entidade on audit_log(entidade, entidade_id);
create index idx_audit_usuario  on audit_log(usuario_id);

-- ─── Função de cascata ────────────────────────────────────────
-- Registra um par de NFs e propaga os impactos automaticamente
-- Chamada via supabase.rpc('registrar_par_nf', {...})

create or replace function registrar_par_nf(
  p_empresa_id          uuid,
  p_criado_por_id       uuid,
  p_descricao           text,
  p_num_cancelada       text,
  p_data_cancelada      date,
  p_comp_cancelada      text,
  p_receita_cancelada   numeric,
  p_deb_pis_cof_cancelada  numeric,
  p_ret_pis_cof_cancelada  numeric,
  p_inss_retido_cancelada  numeric,
  p_num_substituta      text,
  p_data_substituta     date,
  p_comp_substituta     text,
  p_receita_substituta  numeric,
  p_deb_pis_cof_substituta numeric,
  p_ret_pis_cof_substituta numeric,
  p_inss_retido_substituta numeric
) returns jsonb
language plpgsql
as $$
declare
  v_par_id         uuid;
  v_delta_debito   numeric;
  v_delta_retencao numeric;
  v_delta_inss     numeric;
  v_ap_canc        record;
  v_ap_subst       record;
begin
  -- 1. Calcular deltas
  v_delta_debito   := p_deb_pis_cof_substituta - p_deb_pis_cof_cancelada;
  v_delta_retencao := p_ret_pis_cof_substituta - p_ret_pis_cof_cancelada;
  v_delta_inss     := p_inss_retido_substituta - p_inss_retido_cancelada;

  -- 2. Inserir o par
  insert into par_nota_fiscal (
    empresa_id, criado_por_id, descricao,
    num_cancelada, data_cancelada, comp_cancelada,
    receita_cancelada, deb_pis_cof_cancelada, ret_pis_cof_cancelada, inss_retido_cancelada,
    num_substituta, data_substituta, comp_substituta,
    receita_substituta, deb_pis_cof_substituta, ret_pis_cof_substituta, inss_retido_substituta,
    delta_debito, delta_retencao, delta_inss
  ) values (
    p_empresa_id, p_criado_por_id, p_descricao,
    p_num_cancelada, p_data_cancelada, p_comp_cancelada,
    p_receita_cancelada, p_deb_pis_cof_cancelada, p_ret_pis_cof_cancelada, p_inss_retido_cancelada,
    p_num_substituta, p_data_substituta, p_comp_substituta,
    p_receita_substituta, p_deb_pis_cof_substituta, p_ret_pis_cof_substituta, p_inss_retido_substituta,
    v_delta_debito, v_delta_retencao, v_delta_inss
  ) returning id into v_par_id;

  -- 3. Propagar impactos
  if p_comp_cancelada = p_comp_substituta then
    -- Mesma competência: delta líquido
    select * into v_ap_canc
    from apuracao_mensal
    where empresa_id = p_empresa_id and competencia = p_comp_cancelada
    order by versao desc limit 1;

    if v_ap_canc.id is not null then
      update apuracao_mensal set
        debito_apurado   = debito_apurado   + v_delta_debito,
        credito_retencao = credito_retencao + v_delta_retencao,
        inss_retido      = inss_retido      + v_delta_inss,
        status     = case when status = 'FECHADA' then 'RETIFICADA'::status_apuracao else status end,
        updated_at = now()
      where id = v_ap_canc.id;

      insert into impacto_nf (par_nf_id, apuracao_id, tipo, delta, aplicado) values
        (v_par_id, v_ap_canc.id, 'DEBITO',   v_delta_debito,   true),
        (v_par_id, v_ap_canc.id, 'RETENCAO', v_delta_retencao, true),
        (v_par_id, v_ap_canc.id, 'INSS',     v_delta_inss,     true);

      update perdcomp set necessita_revisao = true, status = 'NECESSITA_REVISAO'
      where apuracao_id = v_ap_canc.id and status not in ('CANCELADA', 'HOMOLOGADA');

      if v_delta_inss <> 0 then
        update controle_inss set status = 'RETIFICADO', updated_at = now()
        where apuracao_id = v_ap_canc.id;
      end if;
    end if;

  else
    -- Competências diferentes: aplicar separadamente

    -- Competência da cancelada: remove os valores da NF cancelada
    select * into v_ap_canc
    from apuracao_mensal
    where empresa_id = p_empresa_id and competencia = p_comp_cancelada
    order by versao desc limit 1;

    if v_ap_canc.id is not null then
      update apuracao_mensal set
        debito_apurado   = debito_apurado   - p_deb_pis_cof_cancelada,
        credito_retencao = credito_retencao - p_ret_pis_cof_cancelada,
        inss_retido      = inss_retido      - p_inss_retido_cancelada,
        status     = case when status = 'FECHADA' then 'RETIFICADA'::status_apuracao else status end,
        updated_at = now()
      where id = v_ap_canc.id;

      insert into impacto_nf (par_nf_id, apuracao_id, tipo, delta, aplicado) values
        (v_par_id, v_ap_canc.id, 'DEBITO',   -p_deb_pis_cof_cancelada,  true),
        (v_par_id, v_ap_canc.id, 'RETENCAO', -p_ret_pis_cof_cancelada,  true),
        (v_par_id, v_ap_canc.id, 'INSS',     -p_inss_retido_cancelada, true);

      update perdcomp set necessita_revisao = true, status = 'NECESSITA_REVISAO'
      where apuracao_id = v_ap_canc.id and status not in ('CANCELADA', 'HOMOLOGADA');

      if p_inss_retido_cancelada <> 0 then
        update controle_inss set status = 'RETIFICADO', updated_at = now()
        where apuracao_id = v_ap_canc.id;
      end if;
    end if;

    -- Competência da substituta: adiciona os valores da NF substituta
    select * into v_ap_subst
    from apuracao_mensal
    where empresa_id = p_empresa_id and competencia = p_comp_substituta
    order by versao desc limit 1;

    if v_ap_subst.id is not null then
      update apuracao_mensal set
        debito_apurado   = debito_apurado   + p_deb_pis_cof_substituta,
        credito_retencao = credito_retencao + p_ret_pis_cof_substituta,
        inss_retido      = inss_retido      + p_inss_retido_substituta,
        status     = case when status = 'FECHADA' then 'RETIFICADA'::status_apuracao else status end,
        updated_at = now()
      where id = v_ap_subst.id;

      insert into impacto_nf (par_nf_id, apuracao_id, tipo, delta, aplicado) values
        (v_par_id, v_ap_subst.id, 'DEBITO',   p_deb_pis_cof_substituta,  true),
        (v_par_id, v_ap_subst.id, 'RETENCAO', p_ret_pis_cof_substituta,  true),
        (v_par_id, v_ap_subst.id, 'INSS',     p_inss_retido_substituta, true);

      update perdcomp set necessita_revisao = true, status = 'NECESSITA_REVISAO'
      where apuracao_id = v_ap_subst.id and status not in ('CANCELADA', 'HOMOLOGADA');

      if p_inss_retido_substituta <> 0 then
        update controle_inss set status = 'RETIFICADO', updated_at = now()
        where apuracao_id = v_ap_subst.id;
      end if;
    end if;
  end if;

  return jsonb_build_object('id', v_par_id, 'ok', true);
end;
$$;

-- ─── RLS — desabilitado para ferramenta interna ───────────────
-- (habilitar por tabela se quiser segurança por row depois)
alter table usuario           disable row level security;
alter table empresa           disable row level security;
alter table apuracao_mensal   disable row level security;
alter table perdcomp          disable row level security;
alter table par_nota_fiscal   disable row level security;
alter table impacto_nf        disable row level security;
alter table credito_tributario disable row level security;
alter table credito_utilizacao disable row level security;
alter table controle_inss     disable row level security;
alter table audit_log         disable row level security;

-- ─── Usuário admin inicial ────────────────────────────────────
-- Senha: admin123 (bcrypt hash) — troque após o primeiro login
insert into usuario (email, nome, senha_hash, perfil) values (
  'admin@escritorio.com',
  'Administrador',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK3kZbhWO',
  'ADMIN'
);
