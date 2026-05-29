# Sistema de Controle de IR — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicação web para controlar o status das declarações de Imposto de Renda de 100+ clientes, com multi-usuário, troca de status inline, histórico de alterações e importação CSV.

**Architecture:** React SPA (Vite) hospedado no Netlify. Supabase fornece autenticação (email/senha) e banco PostgreSQL com Row Level Security. O cliente busca dados diretamente via `supabase-js` — sem backend intermediário. Estado de UI fica em hooks React; estado persistente fica no Supabase.

**Tech Stack:** React 18, Vite 5, Tailwind CSS 3, Supabase JS v2, React Router v6, PapaParse (CSV), Vitest, @testing-library/react

---

## Mapa de Arquivos

```
/
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.example
├── .env.local                        # NÃO commitar — criado manualmente
├── netlify.toml
├── package.json
├── supabase/
│   └── migrations/
│       ├── 001_profiles.sql          # tabela de perfis + trigger
│       ├── 002_clientes.sql          # tabela principal de clientes
│       ├── 003_historico_status.sql  # log de mudanças de status
│       └── 004_rls_policies.sql      # Row Level Security
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx
    ├── constants/
    │   └── statuses.js               # chaves, labels, cores dos 7 status
    ├── lib/
    │   └── supabase.js               # cliente Supabase singleton
    ├── context/
    │   └── AuthContext.jsx           # provider de auth + perfil do usuário
    ├── hooks/
    │   ├── useAuth.js                # login, logout, user, isAdmin
    │   └── useClientes.js            # fetch, filtro, updateStatus, histórico
    ├── components/
    │   ├── ProtectedRoute.jsx        # redirect se não autenticado
    │   ├── StatusBadge.jsx           # pill colorida com label do status
    │   ├── CardResumo.jsx            # card clicável com contagem por status
    │   ├── FiltroBar.jsx             # busca + filtro de status + responsável
    │   ├── ClienteRow.jsx            # linha da tabela com dropdown de status
    │   └── PainelLateral.jsx         # painel slide-in: detalhes + histórico + obs
    ├── pages/
    │   ├── Login.jsx
    │   ├── Dashboard.jsx
    │   ├── Importacao.jsx
    │   └── Equipe.jsx
    └── tests/
        ├── setup.js
        ├── mocks/
        │   └── supabase.js           # vi.mock do cliente Supabase
        └── components/
            ├── StatusBadge.test.jsx
            ├── CardResumo.test.jsx
            ├── ClienteRow.test.jsx
            └── PainelLateral.test.jsx
```

---

## Task 1: Scaffolding do Projeto

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Create: `index.html`
- Create: `src/index.css`
- Create: `src/main.jsx`

- [ ] **Step 1: Criar o projeto Vite**

```bash
cd "/Users/tonyfilho/Documents/Claude Code"
npm create vite@latest . -- --template react
```

Quando perguntar se quer sobrescrever o diretório: confirmar com `y`.

- [ ] **Step 2: Instalar dependências**

```bash
npm install @supabase/supabase-js react-router-dom papaparse
npm install -D tailwindcss postcss autoprefixer vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 3: Inicializar Tailwind**

```bash
npx tailwindcss init -p
```

- [ ] **Step 4: Configurar `tailwind.config.js`**

Substituir o conteúdo por:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

- [ ] **Step 5: Configurar `src/index.css`**

Substituir o conteúdo por:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Configurar `vite.config.js`**

Substituir o conteúdo por:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
  },
})
```

- [ ] **Step 7: Atualizar `index.html`**

Substituir o conteúdo por:

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Controle IR</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 8: Substituir `src/main.jsx`**

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 9: Verificar que o projeto compila**

```bash
npm run build
```

Esperado: saída de build sem erros na pasta `dist/`.

- [ ] **Step 10: Commit**

```bash
git init
git add index.html vite.config.js tailwind.config.js postcss.config.js package.json package-lock.json src/main.jsx src/index.css
git commit -m "feat: scaffolding React + Vite + Tailwind"
```

---

## Task 2: Cliente Supabase + Variáveis de Ambiente

**Files:**
- Create: `src/lib/supabase.js`
- Create: `.env.example`
- Create: `.gitignore` (garantir que `.env.local` está ignorado)

- [ ] **Step 1: Criar `.env.example`**

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

- [ ] **Step 2: Criar `.env.local` com as credenciais reais**

Copiar `.env.example` para `.env.local` e preencher com a URL e anon key do projeto Supabase (encontradas em Settings → API no dashboard do Supabase).

```bash
cp .env.example .env.local
```

- [ ] **Step 3: Verificar `.gitignore`**

Confirmar que `.env.local` está no `.gitignore`. Adicionar se não estiver:

```
.env.local
dist/
node_modules/
```

- [ ] **Step 4: Criar `src/lib/supabase.js`**

```js
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/supabase.js .env.example .gitignore
git commit -m "feat: supabase client singleton"
```

---

## Task 3: Migrações do Banco de Dados

**Files:**
- Create: `supabase/migrations/001_profiles.sql`
- Create: `supabase/migrations/002_clientes.sql`
- Create: `supabase/migrations/003_historico_status.sql`
- Create: `supabase/migrations/004_rls_policies.sql`

**Nota:** Executar esses SQLs no editor SQL do dashboard do Supabase (SQL Editor → New query), em ordem.

- [ ] **Step 1: Criar `supabase/migrations/001_profiles.sql`**

```sql
CREATE TABLE profiles (
  id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome  text NOT NULL,
  role  text NOT NULL CHECK (role IN ('admin', 'membro')) DEFAULT 'membro',
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Cria perfil automaticamente quando um usuário é criado no Supabase Auth
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, nome, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'nome', new.email),
    COALESCE(new.raw_user_meta_data->>'role', 'membro')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Função auxiliar para checar se o usuário logado é admin (SECURITY DEFINER ignora RLS)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  )
$$ LANGUAGE sql SECURITY DEFINER;
```

- [ ] **Step 2: Criar `supabase/migrations/002_clientes.sql`**

```sql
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
```

- [ ] **Step 3: Criar `supabase/migrations/003_historico_status.sql`**

```sql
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
```

- [ ] **Step 4: Criar `supabase/migrations/004_rls_policies.sql`**

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_status ENABLE ROW LEVEL SECURITY;

-- Profiles: cada usuário lê o próprio; admin lê todos
CREATE POLICY "Usuário lê próprio perfil"
  ON profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admin lê todos os perfis"
  ON profiles FOR SELECT USING (is_admin());

CREATE POLICY "Admin atualiza perfis"
  ON profiles FOR UPDATE USING (is_admin());

-- Clientes: qualquer autenticado lê e escreve
CREATE POLICY "Autenticado lê clientes"
  ON clientes FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Autenticado insere clientes"
  ON clientes FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Autenticado atualiza clientes"
  ON clientes FOR UPDATE USING (auth.role() = 'authenticated');

-- Histórico: qualquer autenticado lê e insere
CREATE POLICY "Autenticado lê histórico"
  ON historico_status FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Autenticado insere histórico"
  ON historico_status FOR INSERT WITH CHECK (auth.role() = 'authenticated');
```

- [ ] **Step 5: Executar as migrations no Supabase**

No dashboard do Supabase → SQL Editor:
1. Executar `001_profiles.sql`
2. Executar `002_clientes.sql`
3. Executar `003_historico_status.sql`
4. Executar `004_rls_policies.sql`

Verificar que nenhuma query retornou erro.

- [ ] **Step 6: Criar o primeiro usuário admin**

No Supabase → Authentication → Users → Add user:
- Email: email do contador principal
- Password: senha segura
- Após criar: no SQL Editor, rodar:

```sql
UPDATE profiles SET role = 'admin' WHERE id = '<uuid-do-usuário-criado>';
```

- [ ] **Step 7: Commit**

```bash
mkdir -p supabase/migrations
git add supabase/
git commit -m "feat: database migrations — profiles, clientes, historico, RLS"
```

---

## Task 4: Constantes de Status

**Files:**
- Create: `src/constants/statuses.js`

- [ ] **Step 1: Criar `src/constants/statuses.js`**

```js
export const STATUSES = [
  { key: 'aguardando_documentacao',    label: 'Aguardando Documentação',    color: 'bg-gray-100 text-gray-700 border-gray-200' },
  { key: 'documentacao_incompleta',    label: 'Documentação Incompleta',    color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { key: 'lancada_com_pendencia',      label: 'Lançada com Pendência',      color: 'bg-orange-100 text-orange-800 border-orange-200' },
  { key: 'concluida_para_conferencia', label: 'Concluída para Conferência', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { key: 'conferencia_ok',             label: 'Conferência OK',             color: 'bg-teal-100 text-teal-800 border-teal-200' },
  { key: 'transmitida',                label: 'Transmitida',                color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { key: 'enviada_ao_cliente',         label: 'Enviada ao Cliente',         color: 'bg-green-100 text-green-800 border-green-200' },
]

export const STATUS_MAP = Object.fromEntries(STATUSES.map(s => [s.key, s]))
```

- [ ] **Step 2: Commit**

```bash
git add src/constants/statuses.js
git commit -m "feat: status constants with labels and colors"
```

---

## Task 5: Infraestrutura de Testes

**Files:**
- Create: `src/tests/setup.js`
- Create: `src/tests/mocks/supabase.js`

- [ ] **Step 1: Criar `src/tests/setup.js`**

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 2: Criar `src/tests/mocks/supabase.js`**

```js
import { vi } from 'vitest'

export const mockFrom = vi.fn()
export const mockSelect = vi.fn()
export const mockEq = vi.fn()
export const mockOr = vi.fn()
export const mockOrder = vi.fn()
export const mockInsert = vi.fn()
export const mockUpdate = vi.fn()
export const mockSingle = vi.fn()

const chainable = {
  select: mockSelect,
  eq: mockEq,
  or: mockOr,
  order: mockOrder,
  insert: mockInsert,
  update: mockUpdate,
  single: mockSingle,
}

Object.values(chainable).forEach(fn => fn.mockReturnValue(chainable))
mockFrom.mockReturnValue(chainable)

export const mockSupabase = {
  from: mockFrom,
  auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } } }),
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn().mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    }),
  },
}

vi.mock('../../lib/supabase', () => ({ supabase: mockSupabase }))
```

- [ ] **Step 3: Verificar que o setup funciona**

```bash
npx vitest run --reporter=verbose
```

Esperado: `No test files found` (sem erro de configuração).

- [ ] **Step 4: Commit**

```bash
git add src/tests/
git commit -m "feat: vitest + testing-library setup"
```

---

## Task 6: Componente StatusBadge (TDD)

**Files:**
- Create: `src/tests/components/StatusBadge.test.jsx`
- Create: `src/components/StatusBadge.jsx`

- [ ] **Step 1: Escrever o teste com falha**

`src/tests/components/StatusBadge.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { StatusBadge } from '../../components/StatusBadge'

describe('StatusBadge', () => {
  it('renderiza o label para status conhecido', () => {
    render(<StatusBadge status="aguardando_documentacao" />)
    expect(screen.getByText('Aguardando Documentação')).toBeInTheDocument()
  })

  it('renderiza nada para status desconhecido', () => {
    const { container } = render(<StatusBadge status="nao_existe" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renderiza Conferência OK', () => {
    render(<StatusBadge status="conferencia_ok" />)
    expect(screen.getByText('Conferência OK')).toBeInTheDocument()
  })

  it('renderiza Enviada ao Cliente', () => {
    render(<StatusBadge status="enviada_ao_cliente" />)
    expect(screen.getByText('Enviada ao Cliente')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Verificar que o teste falha**

```bash
npx vitest run src/tests/components/StatusBadge.test.jsx
```

Esperado: FAIL — `Cannot find module '../../components/StatusBadge'`

- [ ] **Step 3: Implementar `src/components/StatusBadge.jsx`**

```jsx
import { STATUS_MAP } from '../constants/statuses'

export function StatusBadge({ status }) {
  const s = STATUS_MAP[status]
  if (!s) return null
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${s.color}`}>
      {s.label}
    </span>
  )
}
```

- [ ] **Step 4: Verificar que os testes passam**

```bash
npx vitest run src/tests/components/StatusBadge.test.jsx
```

Esperado: 4 testes PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/StatusBadge.jsx src/tests/components/StatusBadge.test.jsx
git commit -m "feat: StatusBadge component"
```

---

## Task 7: Componente CardResumo (TDD)

**Files:**
- Create: `src/tests/components/CardResumo.test.jsx`
- Create: `src/components/CardResumo.jsx`

- [ ] **Step 1: Escrever o teste com falha**

`src/tests/components/CardResumo.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { CardResumo } from '../../components/CardResumo'

describe('CardResumo', () => {
  it('exibe contagem e label do status', () => {
    render(<CardResumo statusKey="transmitida" count={42} onClick={vi.fn()} ativo={false} />)
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('Transmitida')).toBeInTheDocument()
  })

  it('chama onClick ao ser clicado', () => {
    const onClick = vi.fn()
    render(<CardResumo statusKey="transmitida" count={5} onClick={onClick} ativo={false} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('aplica classe border-blue-500 quando ativo=true', () => {
    render(<CardResumo statusKey="transmitida" count={5} onClick={vi.fn()} ativo={true} />)
    expect(screen.getByRole('button')).toHaveClass('border-blue-500')
  })

  it('retorna null para status desconhecido', () => {
    const { container } = render(<CardResumo statusKey="nao_existe" count={0} onClick={vi.fn()} ativo={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})
```

- [ ] **Step 2: Verificar que falha**

```bash
npx vitest run src/tests/components/CardResumo.test.jsx
```

Esperado: FAIL — `Cannot find module '../../components/CardResumo'`

- [ ] **Step 3: Implementar `src/components/CardResumo.jsx`**

```jsx
import { STATUS_MAP } from '../constants/statuses'

export function CardResumo({ statusKey, count, onClick, ativo }) {
  const s = STATUS_MAP[statusKey]
  if (!s) return null
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center p-3 rounded-lg border-2 transition-all w-full
        ${ativo ? 'border-blue-500 shadow-md' : 'border-gray-200 hover:border-gray-300'}
        ${s.color}`}
    >
      <span className="text-2xl font-bold">{count}</span>
      <span className="text-xs text-center mt-1 font-medium leading-tight">{s.label}</span>
    </button>
  )
}
```

- [ ] **Step 4: Verificar que passa**

```bash
npx vitest run src/tests/components/CardResumo.test.jsx
```

Esperado: 4 testes PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/CardResumo.jsx src/tests/components/CardResumo.test.jsx
git commit -m "feat: CardResumo component"
```

---

## Task 8: Componente ClienteRow (TDD)

**Files:**
- Create: `src/tests/components/ClienteRow.test.jsx`
- Create: `src/components/ClienteRow.jsx`

- [ ] **Step 1: Escrever o teste com falha**

`src/tests/components/ClienteRow.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ClienteRow } from '../../components/ClienteRow'

const cliente = {
  id: 'abc-123',
  nome: 'João Silva',
  cpf: '123.456.789-00',
  acesso_gov_br: 'senha',
  status: 'aguardando_documentacao',
  profiles: { nome: 'Ana' },
}

const wrap = (ui) => render(<table><tbody>{ui}</tbody></table>)

describe('ClienteRow', () => {
  it('exibe nome e CPF do cliente', () => {
    wrap(<ClienteRow cliente={cliente} onStatusChange={vi.fn()} onAbrirPainel={vi.fn()} />)
    expect(screen.getByText('João Silva')).toBeInTheDocument()
    expect(screen.getByText('123.456.789-00')).toBeInTheDocument()
  })

  it('chama onStatusChange com id e novo status ao mudar dropdown', () => {
    const onStatusChange = vi.fn()
    wrap(<ClienteRow cliente={cliente} onStatusChange={onStatusChange} onAbrirPainel={vi.fn()} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'transmitida' } })
    expect(onStatusChange).toHaveBeenCalledWith('abc-123', 'transmitida')
  })

  it('chama onAbrirPainel com o cliente ao clicar em detalhes', () => {
    const onAbrirPainel = vi.fn()
    wrap(<ClienteRow cliente={cliente} onStatusChange={vi.fn()} onAbrirPainel={onAbrirPainel} />)
    fireEvent.click(screen.getByTitle('Ver detalhes'))
    expect(onAbrirPainel).toHaveBeenCalledWith(cliente)
  })

  it('exibe nome do responsável', () => {
    wrap(<ClienteRow cliente={cliente} onStatusChange={vi.fn()} onAbrirPainel={vi.fn()} />)
    expect(screen.getByText('Ana')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Verificar que falha**

```bash
npx vitest run src/tests/components/ClienteRow.test.jsx
```

Esperado: FAIL — `Cannot find module '../../components/ClienteRow'`

- [ ] **Step 3: Implementar `src/components/ClienteRow.jsx`**

```jsx
import { STATUSES } from '../constants/statuses'

const ACESSO_LABEL = { senha: 'Senha', certificado: 'Certificado', nao_tem: '—' }

export function ClienteRow({ cliente, onStatusChange, onAbrirPainel }) {
  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3 text-sm text-gray-600 font-mono">{cliente.cpf}</td>
      <td className="px-4 py-3 text-sm font-medium text-gray-900">{cliente.nome}</td>
      <td className="px-4 py-3 text-sm text-gray-500">{ACESSO_LABEL[cliente.acesso_gov_br] ?? '—'}</td>
      <td className="px-4 py-3">
        <select
          value={cliente.status}
          onChange={e => onStatusChange(cliente.id, e.target.value)}
          className="text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {STATUSES.map(s => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{cliente.profiles?.nome ?? '—'}</td>
      <td className="px-4 py-3">
        <button
          onClick={() => onAbrirPainel(cliente)}
          title="Ver detalhes"
          className="text-gray-400 hover:text-gray-700 text-xl leading-none font-bold"
        >
          ⋯
        </button>
      </td>
    </tr>
  )
}
```

- [ ] **Step 4: Verificar que passa**

```bash
npx vitest run src/tests/components/ClienteRow.test.jsx
```

Esperado: 4 testes PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/ClienteRow.jsx src/tests/components/ClienteRow.test.jsx
git commit -m "feat: ClienteRow component with inline status dropdown"
```

---

## Task 9: Componente PainelLateral (TDD)

**Files:**
- Create: `src/tests/components/PainelLateral.test.jsx`
- Create: `src/components/PainelLateral.jsx`

- [ ] **Step 1: Escrever o teste com falha**

`src/tests/components/PainelLateral.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { PainelLateral } from '../../components/PainelLateral'

const cliente = {
  id: 'abc-123',
  nome: 'Maria Santos',
  cpf: '987.654.321-00',
  observacoes: 'Pendência 2023',
}

describe('PainelLateral', () => {
  it('renderiza o nome do cliente', () => {
    render(
      <PainelLateral
        cliente={cliente}
        onFechar={vi.fn()}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn().mockResolvedValue([])}
      />
    )
    expect(screen.getByText('Maria Santos')).toBeInTheDocument()
  })

  it('chama onFechar ao clicar no botão fechar', () => {
    const onFechar = vi.fn()
    render(
      <PainelLateral
        cliente={cliente}
        onFechar={onFechar}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn().mockResolvedValue([])}
      />
    )
    fireEvent.click(screen.getByText('×'))
    expect(onFechar).toHaveBeenCalledOnce()
  })

  it('retorna null quando cliente é null', () => {
    const { container } = render(
      <PainelLateral
        cliente={null}
        onFechar={vi.fn()}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('exibe as observações existentes', () => {
    render(
      <PainelLateral
        cliente={cliente}
        onFechar={vi.fn()}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn().mockResolvedValue([])}
      />
    )
    expect(screen.getByDisplayValue('Pendência 2023')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Verificar que falha**

```bash
npx vitest run src/tests/components/PainelLateral.test.jsx
```

Esperado: FAIL — `Cannot find module '../../components/PainelLateral'`

- [ ] **Step 3: Implementar `src/components/PainelLateral.jsx`**

```jsx
import { useEffect, useState } from 'react'
import { STATUS_MAP } from '../constants/statuses'

export function PainelLateral({ cliente, onFechar, onUpdateObservacoes, fetchHistorico }) {
  const [historico, setHistorico] = useState([])
  const [obs, setObs] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!cliente) return
    setObs(cliente.observacoes ?? '')
    fetchHistorico(cliente.id).then(setHistorico)
  }, [cliente])

  if (!cliente) return null

  async function handleSalvar() {
    setSalvando(true)
    await onUpdateObservacoes(cliente.id, obs)
    setSalvando(false)
  }

  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-white shadow-xl border-l border-gray-200 flex flex-col z-50">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 truncate">{cliente.nome}</h2>
        <button onClick={onFechar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">CPF</p>
          <p className="text-sm font-mono text-gray-800">{cliente.cpf}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Observações</p>
          <textarea
            value={obs}
            onChange={e => setObs(e.target.value)}
            rows={4}
            className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <button
            onClick={handleSalvar}
            disabled={salvando}
            className="mt-2 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>

        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Histórico de Status</p>
          {historico.length === 0 && (
            <p className="text-sm text-gray-400">Nenhuma alteração registrada.</p>
          )}
          <ul className="space-y-3">
            {historico.map(h => (
              <li key={h.id} className="text-sm border-l-2 border-gray-200 pl-3">
                <p className="text-gray-900 font-medium">{STATUS_MAP[h.status_novo]?.label}</p>
                {h.status_anterior && (
                  <p className="text-gray-400 text-xs">de: {STATUS_MAP[h.status_anterior]?.label}</p>
                )}
                <p className="text-gray-500 text-xs mt-0.5">
                  {h.profiles?.nome} ·{' '}
                  {new Date(h.created_at).toLocaleDateString('pt-BR', {
                    day: '2-digit', month: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </p>
                {h.observacao && <p className="text-gray-600 text-xs mt-1 italic">{h.observacao}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Verificar que passa**

```bash
npx vitest run src/tests/components/PainelLateral.test.jsx
```

Esperado: 4 testes PASS.

- [ ] **Step 5: Rodar todos os testes**

```bash
npx vitest run
```

Esperado: todos PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/PainelLateral.jsx src/tests/components/PainelLateral.test.jsx
git commit -m "feat: PainelLateral component with history and notes"
```

---

## Task 10: AuthContext + Hook useAuth

**Files:**
- Create: `src/context/AuthContext.jsx`
- Create: `src/hooks/useAuth.js`

- [ ] **Step 1: Criar `src/context/AuthContext.jsx`**

```jsx
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
    setLoading(false)
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin: profile?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuthContext = () => useContext(AuthContext)
```

- [ ] **Step 2: Criar `src/hooks/useAuth.js`**

```js
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthContext } from '../context/AuthContext'

export function useAuth() {
  const { user, profile, loading, isAdmin } = useAuthContext()
  const [authError, setAuthError] = useState(null)

  async function login(email, password) {
    setAuthError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
    return !error
  }

  async function logout() {
    await supabase.auth.signOut()
  }

  return { user, profile, loading, isAdmin, authError, login, logout }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/context/AuthContext.jsx src/hooks/useAuth.js
git commit -m "feat: AuthContext provider and useAuth hook"
```

---

## Task 11: Hook useClientes

**Files:**
- Create: `src/hooks/useClientes.js`

- [ ] **Step 1: Criar `src/hooks/useClientes.js`**

```js
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useClientes({ ano = 2026, status = null, responsavelId = null, busca = '' } = {}) {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchClientes = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('clientes')
      .select('*, profiles(nome)')
      .eq('ano_referencia', ano)
      .order('nome')

    if (status) query = query.eq('status', status)
    if (responsavelId) query = query.eq('responsavel_id', responsavelId)
    if (busca.trim()) query = query.or(`nome.ilike.%${busca}%,cpf.ilike.%${busca}%`)

    const { data, error: fetchError } = await query
    setClientes(data ?? [])
    setError(fetchError)
    setLoading(false)
  }, [ano, status, responsavelId, busca])

  useEffect(() => { fetchClientes() }, [fetchClientes])

  async function updateStatus(clienteId, novoStatus) {
    const { data: { user } } = await supabase.auth.getUser()
    const cliente = clientes.find(c => c.id === clienteId)

    await supabase.from('clientes')
      .update({ status: novoStatus, updated_at: new Date().toISOString() })
      .eq('id', clienteId)

    await supabase.from('historico_status').insert({
      cliente_id: clienteId,
      status_anterior: cliente?.status ?? null,
      status_novo: novoStatus,
      usuario_id: user.id,
    })

    await fetchClientes()
  }

  async function fetchHistorico(clienteId) {
    const { data } = await supabase
      .from('historico_status')
      .select('*, profiles(nome)')
      .eq('cliente_id', clienteId)
      .order('created_at', { ascending: false })
    return data ?? []
  }

  async function updateObservacoes(clienteId, observacoes) {
    await supabase.from('clientes')
      .update({ observacoes, updated_at: new Date().toISOString() })
      .eq('id', clienteId)
    await fetchClientes()
  }

  return { clientes, loading, error, updateStatus, fetchHistorico, updateObservacoes, refetch: fetchClientes }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/hooks/useClientes.js
git commit -m "feat: useClientes hook with fetch, updateStatus, history"
```

---

## Task 12: ProtectedRoute + Roteamento

**Files:**
- Create: `src/components/ProtectedRoute.jsx`
- Create: `src/App.jsx`

- [ ] **Step 1: Criar `src/components/ProtectedRoute.jsx`**

```jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-400 text-sm">
        Carregando...
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />

  return children
}
```

- [ ] **Step 2: Criar `src/App.jsx`**

```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Importacao from './pages/Importacao'
import Equipe from './pages/Equipe'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/importacao" element={<ProtectedRoute><Importacao /></ProtectedRoute>} />
          <Route path="/equipe" element={<ProtectedRoute adminOnly><Equipe /></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/ProtectedRoute.jsx src/App.jsx
git commit -m "feat: ProtectedRoute and app routing"
```

---

## Task 13: Página Login

**Files:**
- Create: `src/pages/Login.jsx`

- [ ] **Step 1: Criar `src/pages/Login.jsx`**

```jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const { login, authError } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    const ok = await login(email, senha)
    if (ok) navigate('/')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-md p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Controle IR</h1>
        <p className="text-sm text-gray-500 text-center mb-8">Faça login para continuar</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
            <input
              type="password"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {authError && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded px-3 py-2">
              {authError}
            </p>
          )}
          <button
            type="submit"
            className="w-full py-2 px-4 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Entrar
          </button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Login.jsx
git commit -m "feat: Login page"
```

---

## Task 14: Componente FiltroBar + Página Dashboard

**Files:**
- Create: `src/components/FiltroBar.jsx`
- Create: `src/pages/Dashboard.jsx`

- [ ] **Step 1: Criar `src/components/FiltroBar.jsx`**

```jsx
import { STATUSES } from '../constants/statuses'

export function FiltroBar({ busca, onBusca, statusFiltro, onStatusFiltro, responsaveis, responsavelFiltro, onResponsavelFiltro }) {
  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <input
        type="text"
        placeholder="Buscar por nome ou CPF..."
        value={busca}
        onChange={e => onBusca(e.target.value)}
        className="flex-1 min-w-48 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <select
        value={statusFiltro}
        onChange={e => onStatusFiltro(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Todos os status</option>
        {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <select
        value={responsavelFiltro}
        onChange={e => onResponsavelFiltro(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Todos os responsáveis</option>
        {responsaveis.map(r => <option key={r.id} value={r.id}>{r.nome}</option>)}
      </select>
    </div>
  )
}
```

- [ ] **Step 2: Criar `src/pages/Dashboard.jsx`**

```jsx
import { useState } from 'react'
import { STATUSES } from '../constants/statuses'
import { useClientes } from '../hooks/useClientes'
import { useAuth } from '../hooks/useAuth'
import { CardResumo } from '../components/CardResumo'
import { FiltroBar } from '../components/FiltroBar'
import { ClienteRow } from '../components/ClienteRow'
import { PainelLateral } from '../components/PainelLateral'

export default function Dashboard() {
  const [ano, setAno] = useState(2026)
  const [busca, setBusca] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('')
  const [responsavelFiltro, setResponsavelFiltro] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const { logout, isAdmin } = useAuth()

  const { clientes, loading, updateStatus, fetchHistorico, updateObservacoes } = useClientes({
    ano,
    status: statusFiltro || null,
    responsavelId: responsavelFiltro || null,
    busca,
  })

  const contagemPorStatus = STATUSES.reduce((acc, s) => {
    acc[s.key] = clientes.filter(c => c.status === s.key).length
    return acc
  }, {})

  const responsaveis = [
    ...new Map(
      clientes
        .filter(c => c.responsavel_id && c.profiles)
        .map(c => [c.responsavel_id, { id: c.responsavel_id, nome: c.profiles.nome }])
    ).values(),
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold text-gray-900">Controle IR</h1>
          <select
            value={ano}
            onChange={e => setAno(Number(e.target.value))}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm"
          >
            {[2026, 2025, 2024].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <nav className="flex items-center gap-4">
          <a href="/importacao" className="text-sm text-gray-600 hover:text-gray-900">Importar CSV</a>
          {isAdmin && <a href="/equipe" className="text-sm text-gray-600 hover:text-gray-900">Equipe</a>}
          <button onClick={logout} className="text-sm text-red-500 hover:text-red-700">Sair</button>
        </nav>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
          {STATUSES.map(s => (
            <CardResumo
              key={s.key}
              statusKey={s.key}
              count={contagemPorStatus[s.key] ?? 0}
              onClick={() => setStatusFiltro(f => f === s.key ? '' : s.key)}
              ativo={statusFiltro === s.key}
            />
          ))}
        </div>

        <FiltroBar
          busca={busca}
          onBusca={setBusca}
          statusFiltro={statusFiltro}
          onStatusFiltro={setStatusFiltro}
          responsaveis={responsaveis}
          responsavelFiltro={responsavelFiltro}
          onResponsavelFiltro={setResponsavelFiltro}
        />

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-400 text-sm">Carregando...</div>
          ) : clientes.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Nenhum cliente encontrado.</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['CPF', 'Nome', 'Acesso GOV.BR', 'Status', 'Responsável', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {clientes.map(c => (
                  <ClienteRow
                    key={c.id}
                    cliente={c}
                    onStatusChange={updateStatus}
                    onAbrirPainel={setClienteSelecionado}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {clienteSelecionado && (
        <PainelLateral
          cliente={clienteSelecionado}
          onFechar={() => setClienteSelecionado(null)}
          onUpdateObservacoes={updateObservacoes}
          fetchHistorico={fetchHistorico}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/FiltroBar.jsx src/pages/Dashboard.jsx
git commit -m "feat: Dashboard page with summary cards, filters, and status table"
```

---

## Task 15: Página de Importação CSV

**Files:**
- Create: `src/pages/Importacao.jsx`

- [ ] **Step 1: Criar `src/pages/Importacao.jsx`**

```jsx
import { useState, useRef } from 'react'
import Papa from 'papaparse'
import { supabase } from '../lib/supabase'

function normalizeAcesso(val) {
  if (!val) return 'nao_tem'
  const v = val.toUpperCase().trim()
  if (v.includes('CERT')) return 'certificado'
  if (v.includes('SENHA') || v.includes('GOV') || v.includes('SENHA')) return 'senha'
  return 'nao_tem'
}

export default function Importacao() {
  const [rows, setRows] = useState([])
  const [headers, setHeaders] = useState([])
  const [mapa, setMapa] = useState({ nome: '', cpf: '', acesso: '' })
  const [importando, setImportando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const fileRef = useRef()

  function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const fields = meta.fields ?? []
        setHeaders(fields)
        setRows(data)
        setMapa({
          nome: fields.find(f => /cliente|nome/i.test(f)) ?? '',
          cpf: fields.find(f => /cpf/i.test(f)) ?? '',
          acesso: fields.find(f => /acesso|gov/i.test(f)) ?? '',
        })
      },
    })
  }

  async function handleImportar() {
    if (!mapa.nome || !mapa.cpf) return
    setImportando(true)

    const registros = rows
      .filter(r => r[mapa.nome]?.trim())
      .map(r => ({
        nome: r[mapa.nome].trim(),
        cpf: r[mapa.cpf]?.trim() ?? '',
        acesso_gov_br: normalizeAcesso(mapa.acesso ? r[mapa.acesso] : ''),
        ano_referencia: 2026,
        status: 'aguardando_documentacao',
      }))

    let ok = 0
    let erros = 0

    for (let i = 0; i < registros.length; i += 50) {
      const { error } = await supabase.from('clientes').insert(registros.slice(i, i + 50))
      if (error) erros += Math.min(50, registros.length - i)
      else ok += Math.min(50, registros.length - i)
    }

    setResultado({ ok, erros })
    setImportando(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">← Voltar</a>
          <h1 className="text-xl font-bold text-gray-900">Importar CSV</h1>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
          <div>
            <p className="text-sm text-gray-600 mb-4">
              Exporte a planilha Google Sheets como CSV (Arquivo → Fazer download → CSV) e selecione abaixo.
              Todos os clientes serão importados com status <strong>Aguardando Documentação</strong>.
            </p>
            <label className="block text-sm font-medium text-gray-700 mb-2">Arquivo CSV</label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              onChange={handleFile}
              className="text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700 file:text-sm file:font-medium hover:file:bg-blue-100"
            />
          </div>

          {headers.length > 0 && (
            <>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Mapeamento de colunas</p>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { campo: 'nome', label: 'Nome do Cliente *' },
                    { campo: 'cpf', label: 'CPF *' },
                    { campo: 'acesso', label: 'Acesso GOV.BR' },
                  ].map(({ campo, label }) => (
                    <div key={campo}>
                      <label className="block text-xs text-gray-500 mb-1">{label}</label>
                      <select
                        value={mapa[campo]}
                        onChange={e => setMapa(m => ({ ...m, [campo]: e.target.value }))}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                      >
                        <option value="">— selecionar —</option>
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Preview — primeiros 5 de {rows.length} registros
                </p>
                <div className="overflow-x-auto border border-gray-200 rounded">
                  <table className="text-xs w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Nome', 'CPF', 'Acesso'].map(h => (
                          <th key={h} className="px-3 py-2 text-left text-gray-500 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rows.slice(0, 5).map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2">{r[mapa.nome] ?? '—'}</td>
                          <td className="px-3 py-2 font-mono">{r[mapa.cpf] ?? '—'}</td>
                          <td className="px-3 py-2">{mapa.acesso ? r[mapa.acesso] : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {resultado ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-800 font-medium">Importação concluída</p>
                  <p className="text-sm text-green-700 mt-1">
                    {resultado.ok} importados com sucesso · {resultado.erros} erros
                  </p>
                  <a href="/" className="mt-3 inline-block text-sm text-blue-600 hover:underline">
                    Ver dashboard →
                  </a>
                </div>
              ) : (
                <button
                  onClick={handleImportar}
                  disabled={importando || !mapa.nome || !mapa.cpf}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {importando ? 'Importando...' : `Importar ${rows.length} registros`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Importacao.jsx
git commit -m "feat: CSV import page with column mapping and preview"
```

---

## Task 16: Página de Equipe (admin)

**Files:**
- Create: `src/pages/Equipe.jsx`

**Nota:** A criação de novos usuários é feita pelo admin diretamente no dashboard do Supabase (Authentication → Users → Add user), informando nome em `User metadata: { "nome": "...", "role": "membro" }`. O trigger `handle_new_user` cria o perfil automaticamente. Esta página gerencia apenas membros existentes (ativar/desativar).

- [ ] **Step 1: Criar `src/pages/Equipe.jsx`**

```jsx
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Navigate } from 'react-router-dom'

export default function Equipe() {
  const { isAdmin, loading } = useAuth()
  const [membros, setMembros] = useState([])

  useEffect(() => { fetchMembros() }, [])

  async function fetchMembros() {
    const { data } = await supabase.from('profiles').select('*').order('nome')
    setMembros(data ?? [])
  }

  async function toggleAtivo(membro) {
    await supabase.from('profiles').update({ ativo: !membro.ativo }).eq('id', membro.id)
    fetchMembros()
  }

  if (loading) return null
  if (!isAdmin) return <Navigate to="/" replace />

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">← Voltar</a>
          <h1 className="text-xl font-bold text-gray-900">Equipe</h1>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            <strong>Para adicionar um novo membro:</strong> acesse o dashboard do Supabase →
            Authentication → Users → Add user. Preencha o e-mail, senha e em <em>User metadata</em> adicione:
          </p>
          <pre className="mt-2 text-xs bg-blue-100 rounded p-2 font-mono">
            {`{ "nome": "Nome do Membro", "role": "membro" }`}
          </pre>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Nome', 'Papel', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {membros.map(m => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{m.nome}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 capitalize">{m.role}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      m.ativo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {m.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {m.role !== 'admin' && (
                      <button
                        onClick={() => toggleAtivo(m)}
                        className="text-xs text-gray-500 hover:text-gray-800 underline"
                      >
                        {m.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Equipe.jsx
git commit -m "feat: Equipe page for member management"
```

---

## Task 17: Configuração Netlify + Deploy

**Files:**
- Create: `netlify.toml`

- [ ] **Step 1: Criar `netlify.toml`**

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

- [ ] **Step 2: Rodar todos os testes e confirmar que passam**

```bash
npx vitest run
```

Esperado: todos os testes PASS.

- [ ] **Step 3: Build de produção**

```bash
npm run build
```

Esperado: pasta `dist/` gerada sem erros.

- [ ] **Step 4: Commit final**

```bash
git add netlify.toml
git commit -m "feat: netlify config for SPA routing"
```

- [ ] **Step 5: Deploy no Netlify**

1. Acessar [app.netlify.com](https://app.netlify.com)
2. "Add new site" → "Import an existing project" → conectar o repositório GitHub
3. Em "Build settings": confirmar `npm run build` e `dist`
4. Em "Environment variables": adicionar `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
5. Clicar "Deploy site"

- [ ] **Step 6: Configurar URL do Netlify no Supabase**

No Supabase → Authentication → URL Configuration:
- Site URL: `https://seu-site.netlify.app`
- Redirect URLs: `https://seu-site.netlify.app/**`

- [ ] **Step 7: Smoke test**

1. Abrir a URL do Netlify
2. Login com o admin criado na Task 3
3. Verificar que o dashboard abre com os cards de status
4. Importar o CSV da planilha 2026
5. Verificar que os clientes aparecem na tabela
6. Mudar o status de um cliente e verificar que o histórico registra a mudança
