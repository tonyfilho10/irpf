ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_status ENABLE ROW LEVEL SECURITY;

-- Profiles: each user reads their own; admin reads all
CREATE POLICY "Usuário lê próprio perfil"
  ON profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admin lê todos os perfis"
  ON profiles FOR SELECT USING (is_admin());

CREATE POLICY "Admin atualiza perfis"
  ON profiles FOR UPDATE USING (is_admin());

-- Clientes: any authenticated user can read/write
CREATE POLICY "Autenticado lê clientes"
  ON clientes FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Autenticado insere clientes"
  ON clientes FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Autenticado atualiza clientes"
  ON clientes FOR UPDATE USING (auth.role() = 'authenticated');

-- History: any authenticated user can read/insert
CREATE POLICY "Autenticado lê histórico"
  ON historico_status FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Autenticado insere histórico"
  ON historico_status FOR INSERT WITH CHECK (auth.role() = 'authenticated');
