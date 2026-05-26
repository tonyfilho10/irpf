-- 1. Política de DELETE que faltava em clientes
CREATE POLICY "Autenticado deleta clientes"
  ON clientes FOR DELETE USING (auth.role() = 'authenticated');

-- 2. Tabela de responsáveis independente do auth (não precisa ter login)
CREATE TABLE responsaveis (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       text NOT NULL,
  ativo      boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE responsaveis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Autenticado lê responsáveis"
  ON responsaveis FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin insere responsáveis"
  ON responsaveis FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "Admin atualiza responsáveis"
  ON responsaveis FOR UPDATE USING (is_admin());
CREATE POLICY "Admin deleta responsáveis"
  ON responsaveis FOR DELETE USING (is_admin());

-- 3. Atualiza FK de clientes para apontar para responsaveis (não mais auth.users/profiles)
ALTER TABLE clientes DROP CONSTRAINT IF EXISTS clientes_responsavel_id_fkey;
ALTER TABLE clientes
  ADD CONSTRAINT clientes_responsavel_id_fkey
  FOREIGN KEY (responsavel_id) REFERENCES responsaveis(id) ON DELETE SET NULL;
