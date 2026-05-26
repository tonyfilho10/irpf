-- Garante unicidade de CPF por ano (apenas CPFs não vazios)
-- Permite múltiplos clientes sem CPF no mesmo ano
CREATE UNIQUE INDEX clientes_cpf_ano_unique
  ON clientes (cpf, ano_referencia)
  WHERE cpf IS NOT NULL AND cpf != '';
