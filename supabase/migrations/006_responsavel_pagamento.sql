-- Fix: responsavel_id agora aponta para profiles (não auth.users)
-- Sem isso PostgREST não consegue inferir o join
ALTER TABLE clientes DROP CONSTRAINT IF EXISTS clientes_responsavel_id_fkey;
ALTER TABLE clientes
  ADD CONSTRAINT clientes_responsavel_id_fkey
  FOREIGN KEY (responsavel_id) REFERENCES profiles(id) ON DELETE SET NULL;

-- Campos de controle financeiro
ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS valor_cobrado numeric(10,2),
  ADD COLUMN IF NOT EXISTS pago boolean NOT NULL DEFAULT false;
