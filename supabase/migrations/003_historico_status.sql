CREATE TABLE historico_status (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id      uuid NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  status_anterior text,
  status_novo     text NOT NULL,
  usuario_id      uuid REFERENCES auth.users(id),
  observacao      text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ON historico_status (cliente_id, created_at DESC);
