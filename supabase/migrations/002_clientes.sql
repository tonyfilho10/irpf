CREATE TABLE clientes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome           text NOT NULL,
  cpf            text NOT NULL,
  acesso_gov_br  text NOT NULL DEFAULT 'nao_tem'
                   CHECK (acesso_gov_br IN ('senha', 'certificado', 'nao_tem')),
  ano_referencia integer NOT NULL DEFAULT 2026,
  status         text NOT NULL DEFAULT 'aguardando_documentacao'
                   CHECK (status IN (
                     'aguardando_documentacao',
                     'documentacao_incompleta',
                     'lancada_com_pendencia',
                     'concluida_para_conferencia',
                     'conferencia_ok',
                     'transmitida',
                     'enviada_ao_cliente'
                   )),
  observacoes    text,
  responsavel_id uuid REFERENCES auth.users(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ON clientes (ano_referencia, status);
CREATE INDEX ON clientes (nome);
