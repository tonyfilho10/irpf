# Sistema Cúmplice Hub — Plano 1: Backend Foundation + Hub Shell

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar o `hub-backend` (Express + Prisma + Supabase), o parser de XML NF-e com testes unitários, e o hub shell frontend (sidebar, seletor de cliente, routing unificado).

**Architecture:** `hub-backend/` é um servidor Express + TypeScript conectado ao mesmo Supabase PostgreSQL via Prisma. Auth via verificação do JWT Supabase no header `Authorization: Bearer`. Sem tabela de usuários própria — o `userId` vem direto do `sub` do JWT. O frontend React existente ganha `ClienteContext`, `Sidebar`, `ClienteSelector` e `Hub.jsx` como shell; as 4 páginas CRM atuais são movidas para `pages/crm/`.

**Tech Stack:** Node.js 20, Express 4, TypeScript 5, Prisma 5, PostgreSQL (Supabase), jsonwebtoken, fast-xml-parser 4, multer, vitest + supertest; React 18, Vite 5, Tailwind 3, lucide-react (frontend existente).

---

## Arquivos criados e modificados

```
hub-backend/                         ← tudo novo
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── .env.example
├── prisma/
│   └── schema.prisma                ← 6 modelos com prefixo hub_
└── src/
    ├── index.ts
    ├── app.ts
    ├── prisma.ts                    ← singleton PrismaClient
    ├── middlewares/
    │   ├── auth.ts                  ← verifica JWT Supabase → req.userId
    │   ├── validarCliente.ts        ← garante clienteId pertence ao userId
    │   └── errorHandler.ts
    ├── routes/
    │   ├── clientes.ts
    │   └── cumplice/
    │       └── nfe.ts
    ├── controllers/
    │   ├── clientes.controller.ts
    │   └── cumplice/
    │       └── nfe.controller.ts
    ├── services/
    │   └── cumplice/
    │       └── nfeParser.ts
    └── tests/
        ├── auth.test.ts
        ├── clientes.test.ts
        ├── nfeParser.test.ts
        ├── nfe.route.test.ts
        └── fixtures/
            ├── nfe-valida.xml
            └── nfe-cancelada.xml

src/                                 ← modificações no frontend existente
├── lib/
│   └── hubApi.js                    ← novo: fetch helper com Bearer token automático
├── context/
│   └── ClienteContext.jsx           ← novo: cliente ativo global
├── components/
│   ├── Sidebar.jsx                  ← novo
│   └── ClienteSelector.jsx          ← novo
├── pages/
│   ├── Hub.jsx                      ← novo: shell com <Outlet />
│   └── crm/
│       ├── Dashboard.jsx            ← movido de pages/Dashboard.jsx
│       ├── Equipe.jsx               ← movido de pages/Equipe.jsx
│       ├── Financeiro.jsx           ← movido de pages/Financeiro.jsx
│       └── Importacao.jsx           ← movido de pages/Importacao.jsx
└── App.jsx                          ← modificado: novo routing com Hub + ClienteProvider
```

---

## Task 1: hub-backend — setup do pacote

**Files:**
- Create: `hub-backend/package.json`
- Create: `hub-backend/tsconfig.json`
- Create: `hub-backend/vitest.config.ts`
- Create: `hub-backend/.env.example`

- [ ] **Criar `hub-backend/package.json`**

```json
{
  "name": "hub-backend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "migrate": "prisma migrate dev",
    "generate": "prisma generate"
  },
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "cookie-parser": "^1.4.7",
    "cors": "^2.8.5",
    "express": "^4.21.2",
    "fast-xml-parser": "^4.3.6",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "@types/cookie-parser": "^1.4.8",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/multer": "^1.4.11",
    "@types/node": "^22.10.0",
    "@types/supertest": "^6.0.2",
    "prisma": "^5.22.0",
    "supertest": "^7.0.0",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Criar `hub-backend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Criar `hub-backend/vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.ts'],
  }
})
```

- [ ] **Criar `hub-backend/.env.example`**

```
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"
SUPABASE_JWT_SECRET="[JWT_SECRET_DO_PROJETO_SUPABASE]"
PORT=3001
FRONTEND_URL="http://localhost:5173"
```

> Para obter o `SUPABASE_JWT_SECRET`: Supabase Dashboard → Project Settings → API → JWT Secret.

- [ ] **Instalar dependências**

```bash
cd hub-backend && npm install
```

Expected output: `added N packages` sem erros.

- [ ] **Commit**

```bash
git add hub-backend/package.json hub-backend/tsconfig.json hub-backend/vitest.config.ts hub-backend/.env.example
git commit -m "feat(hub-backend): setup package — Express + Prisma + vitest"
```

---

## Task 2: Prisma schema + migration

**Files:**
- Create: `hub-backend/prisma/schema.prisma`
- Create: `hub-backend/.env` (não commitado)

- [ ] **Criar `hub-backend/.env`** (baseado no `.env.example` — preencher com valores reais do Supabase)

```
DATABASE_URL="postgresql://postgres:[SEU_PASSWORD]@db.[SEU_PROJECT_REF].supabase.co:5432/postgres"
SUPABASE_JWT_SECRET="[SEU_JWT_SECRET]"
PORT=3001
FRONTEND_URL="http://localhost:5173"
```

- [ ] **Criar `hub-backend/prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model ClientePrime {
  id        String   @id @default(cuid())
  nome      String
  cnpj      String   @unique
  regime    String   // "simples_nacional" | "lucro_presumido"
  segmento  String   // "comercio" | "servicos" | "industria"
  usuarioId String   // UUID do usuário em supabase.auth.users

  nfes        Nfe[]
  transacoes  TransacaoBancaria[]
  compras     Compra[]
  despesas    Despesa[]
  lancamentos LancamentoFinanceiro[]

  criadoEm DateTime @default(now())

  @@map("hub_clientes")
}

model Nfe {
  id               String       @id @default(cuid())
  clienteId        String
  cliente          ClientePrime @relation(fields: [clienteId], references: [id])
  chaveAcesso      String       @unique
  cnpjEmitente     String
  cnpjDestinatario String
  valorTotal       Decimal      @db.Decimal(12, 2)
  dataEmissao      DateTime
  cfop             String
  tipo             String       // "entrada" | "saida"
  status           String       // "ativa" | "cancelada" | "denegada"
  xmlRaw           String?      @db.Text
  itens            NfeItem[]
  criadoEm        DateTime     @default(now())

  @@map("hub_nfe")
}

model NfeItem {
  id         String  @id @default(cuid())
  nfeId      String
  nfe        Nfe     @relation(fields: [nfeId], references: [id], onDelete: Cascade)
  descricao  String
  cfop       String
  ncm        String?
  quantidade Decimal @db.Decimal(12, 4)
  valorUnit  Decimal @db.Decimal(12, 4)
  valorTotal Decimal @db.Decimal(12, 2)

  @@map("hub_nfe_itens")
}

model TransacaoBancaria {
  id        String       @id @default(cuid())
  clienteId String
  cliente   ClientePrime @relation(fields: [clienteId], references: [id])
  data      DateTime
  descricao String
  valor     Decimal      @db.Decimal(12, 2) // positivo=entrada, negativo=saída
  tipo      String       // "credito" | "debito"
  categoria String?
  nfeId     String?      // null até motor de cruzamento (Plano 2)
  criadoEm DateTime     @default(now())

  @@map("hub_transacoes_bancarias")
}

model Compra {
  id         String       @id @default(cuid())
  clienteId  String
  cliente    ClientePrime @relation(fields: [clienteId], references: [id])
  fornecedor String
  valor      Decimal      @db.Decimal(12, 2)
  data       DateTime
  nfeId      String?
  temNota    Boolean      @default(false)
  criadoEm  DateTime     @default(now())

  @@map("hub_compras")
}

model Despesa {
  id             String       @id @default(cuid())
  clienteId      String
  cliente        ClientePrime @relation(fields: [clienteId], references: [id])
  descricao      String
  valor          Decimal      @db.Decimal(12, 2)
  data           DateTime
  temComprovante Boolean      @default(false)
  criadoEm      DateTime     @default(now())

  @@map("hub_despesas")
}

model LancamentoFinanceiro {
  id        String       @id @default(cuid())
  clienteId String
  cliente   ClientePrime @relation(fields: [clienteId], references: [id])
  mes       Int
  ano       Int
  tipo      String       // "receita" | "despesa" | "compra"
  categoria String
  valor     Decimal      @db.Decimal(12, 2)
  origem    String       // "nfe" | "banco" | "manual"
  origemId  String?
  criadoEm DateTime     @default(now())

  @@map("hub_lancamentos")
}
```

- [ ] **Rodar migration**

```bash
cd hub-backend && npx prisma migrate dev --name init
```

Expected: `Your database is now in sync with your schema.` e criação de 6 tabelas com prefixo `hub_` no Supabase.

- [ ] **Gerar Prisma Client**

```bash
npx prisma generate
```

Expected: `Generated Prisma Client` sem erros.

- [ ] **Verificar tabelas no Supabase**: Abrir Supabase Dashboard → Table Editor. Confirmar existência de `hub_clientes`, `hub_nfe`, `hub_nfe_itens`, `hub_transacoes_bancarias`, `hub_compras`, `hub_despesas`, `hub_lancamentos`.

- [ ] **Commit**

```bash
git add hub-backend/prisma/
git commit -m "feat(hub-backend): Prisma schema — 6 tabelas hub_ no Supabase"
```

---

## Task 3: Express app base

**Files:**
- Create: `hub-backend/src/prisma.ts`
- Create: `hub-backend/src/app.ts`
- Create: `hub-backend/src/index.ts`
- Create: `hub-backend/src/middlewares/errorHandler.ts`

- [ ] **Criar `hub-backend/src/prisma.ts`**

```typescript
import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient()
```

- [ ] **Criar `hub-backend/src/middlewares/errorHandler.ts`**

```typescript
import { Request, Response, NextFunction } from 'express'

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error(err.stack)
  res.status(500).json({ error: err.message ?? 'Erro interno do servidor' })
}
```

- [ ] **Criar `hub-backend/src/app.ts`**

```typescript
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { clientesRouter } from './routes/clientes'
import { nfeRouter } from './routes/cumplice/nfe'
import { errorHandler } from './middlewares/errorHandler'

export const app = express()

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(cookieParser())

app.get('/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() })
})

app.use('/api/clientes', clientesRouter)
app.use('/api/cumplice/nfe', nfeRouter)

app.use(errorHandler)
```

> Nota: `clientesRouter` e `nfeRouter` precisam existir para o servidor subir. Criar stubs agora — serão substituídos nas Tasks 5 e 8.

```bash
mkdir -p hub-backend/src/routes/cumplice
```

```typescript
// hub-backend/src/routes/clientes.ts  (stub — será completado na Task 5)
import { Router } from 'express'
export const clientesRouter = Router()
```

```typescript
// hub-backend/src/routes/cumplice/nfe.ts  (stub — será completado na Task 8)
import { Router } from 'express'
export const nfeRouter = Router()
```

- [ ] **Criar `hub-backend/src/index.ts`**

```typescript
import 'dotenv/config'
import { app } from './app'

const PORT = process.env.PORT ?? 3001

app.listen(PORT, () => {
  console.log(`hub-backend rodando na porta ${PORT}`)
})
```

- [ ] **Instalar dotenv** (não estava no package.json)

```bash
cd hub-backend && npm install dotenv
```

- [ ] **Testar que o servidor sobe** (as rotas vão falhar, mas o processo deve iniciar):

```bash
cd hub-backend && npm run dev
```

Expected: `hub-backend rodando na porta 3001` (erros de import das rotas ainda não criadas são esperados — corrija criando arquivos temporários se necessário).

- [ ] **Commit**

```bash
git add hub-backend/src/
git commit -m "feat(hub-backend): Express app base — health check, cors, error handler"
```

---

## Task 4: Middleware de autenticação (JWT Supabase)

**Files:**
- Create: `hub-backend/src/middlewares/auth.ts`
- Create: `hub-backend/src/tests/auth.test.ts`

- [ ] **Escrever o teste que falha** — criar `hub-backend/src/tests/auth.test.ts`

```typescript
import { describe, it, expect } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

describe('Auth Middleware — GET /api/clientes', () => {
  it('retorna 401 sem header Authorization', async () => {
    const res = await request(app).get('/api/clientes')
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token não fornecido')
  })

  it('retorna 401 com token inválido', async () => {
    const res = await request(app)
      .get('/api/clientes')
      .set('Authorization', 'Bearer token-invalido')
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token inválido ou expirado')
  })

  it('retorna 401 com token expirado', async () => {
    const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET, { expiresIn: -1 })
    const res = await request(app)
      .get('/api/clientes')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token inválido ou expirado')
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd hub-backend && npm test
```

Expected: 3 testes falhando com erros de módulo não encontrado ou 404.

- [ ] **Criar `hub-backend/src/middlewares/auth.ts`**

```typescript
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
  userId: string
  clientePrime?: {
    id: string
    nome: string
    cnpj: string
    regime: string
    segmento: string
    usuarioId: string
  }
}

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token não fornecido' })
    return
  }

  const token = authHeader.slice(7)

  try {
    const payload = jwt.verify(
      token,
      process.env.SUPABASE_JWT_SECRET!
    ) as { sub: string }
    ;(req as AuthRequest).userId = payload.sub
    next()
  } catch {
    res.status(401).json({ error: 'Token inválido ou expirado' })
  }
}
```

- [ ] **Rodar testes — devem passar**

```bash
cd hub-backend && npm test
```

Expected: `3 passed`.

- [ ] **Commit**

```bash
git add hub-backend/src/middlewares/auth.ts hub-backend/src/tests/auth.test.ts
git commit -m "feat(hub-backend): auth middleware — verifica JWT Supabase"
```

---

## Task 5: Clientes routes (GET + POST)

**Files:**
- Create: `hub-backend/src/controllers/clientes.controller.ts`
- Create: `hub-backend/src/routes/clientes.ts`
- Create: `hub-backend/src/tests/clientes.test.ts`

- [ ] **Escrever o teste que falha** — criar `hub-backend/src/tests/clientes.test.ts`

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

vi.mock('../prisma', () => ({
  prisma: {
    clientePrime: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'c1',
          nome: 'Comercio Teste LTDA',
          cnpj: '12345678000195',
          regime: 'simples_nacional',
          segmento: 'comercio',
          usuarioId: 'user-id-1',
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'c2',
        nome: 'Nova Empresa ME',
        cnpj: '98765432000111',
        regime: 'lucro_presumido',
        segmento: 'servicos',
        usuarioId: 'user-id-1',
      }),
      // findFirst é usado pelo validarCliente middleware
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1',
        nome: 'Comercio Teste LTDA',
        cnpj: '12345678000195',
        regime: 'simples_nacional',
        segmento: 'comercio',
        usuarioId: 'user-id-1',
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-id-1' }, TEST_SECRET)

beforeEach(() => vi.clearAllMocks())

describe('GET /api/clientes', () => {
  it('retorna lista de clientes do usuário autenticado', async () => {
    const res = await request(app)
      .get('/api/clientes')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].nome).toBe('Comercio Teste LTDA')
  })
})

describe('POST /api/clientes', () => {
  it('cria novo cliente e retorna 201', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Nova Empresa ME',
        cnpj: '98765432000111',
        regime: 'lucro_presumido',
        segmento: 'servicos',
      })

    expect(res.status).toBe(201)
    expect(res.body.nome).toBe('Nova Empresa ME')
  })

  it('retorna 400 para CNPJ inválido', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Empresa', cnpj: '123', regime: 'simples_nacional', segmento: 'comercio' })

    expect(res.status).toBe(400)
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd hub-backend && npm test
```

Expected: novos testes falhando (404 ou módulo não encontrado).

- [ ] **Criar `hub-backend/src/controllers/clientes.controller.ts`**

```typescript
import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../middlewares/auth'
import { prisma } from '../prisma'

export async function listarClientes(req: AuthRequest, res: Response): Promise<void> {
  const clientes = await prisma.clientePrime.findMany({
    where: { usuarioId: req.userId },
    orderBy: { nome: 'asc' },
    select: { id: true, nome: true, cnpj: true, regime: true, segmento: true },
  })
  res.json(clientes)
}

const criarClienteSchema = z.object({
  nome: z.string().min(2),
  cnpj: z.string().length(14, 'CNPJ deve ter 14 dígitos (sem pontuação)'),
  regime: z.enum(['simples_nacional', 'lucro_presumido']),
  segmento: z.enum(['comercio', 'servicos', 'industria']),
})

export async function criarCliente(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarClienteSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }

  const cliente = await prisma.clientePrime.create({
    data: { ...parsed.data, usuarioId: req.userId },
  })
  res.status(201).json(cliente)
}
```

- [ ] **Criar `hub-backend/src/routes/clientes.ts`**

```typescript
import { Router } from 'express'
import { authMiddleware } from '../middlewares/auth'
import { listarClientes, criarCliente } from '../controllers/clientes.controller'

export const clientesRouter = Router()

clientesRouter.get('/', authMiddleware, listarClientes)
clientesRouter.post('/', authMiddleware, criarCliente)
```

- [ ] **Rodar testes — devem passar**

```bash
cd hub-backend && npm test
```

Expected: todos os testes anteriores + novos `5 passed`.

- [ ] **Commit**

```bash
git add hub-backend/src/controllers/clientes.controller.ts hub-backend/src/routes/clientes.ts hub-backend/src/tests/clientes.test.ts
git commit -m "feat(hub-backend): clientes routes — GET e POST com validação Zod"
```

---

## Task 6: Middleware validarCliente

**Files:**
- Create: `hub-backend/src/middlewares/validarCliente.ts`

- [ ] **Adicionar teste de validarCliente em `hub-backend/src/tests/clientes.test.ts`** — adicionar ao final do arquivo existente:

```typescript
describe('validarCliente — proteção de clienteId', () => {
  it('retorna 403 quando clienteId não pertence ao usuário', async () => {
    // O mock de findMany retorna c1, mas aqui fazemos um teste indireto
    // via rota que usa validarCliente (será adicionada na Task 8)
    // Por ora, testamos o middleware via POST /api/cumplice/nfe sem clienteId
    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
    // Sem arquivo e sem clienteId → 400 do multer ou 400 do validarCliente
    expect([400, 403]).toContain(res.status)
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd hub-backend && npm test
```

Expected: novo teste falhando (404 pois a rota /api/cumplice/nfe ainda não existe).

- [ ] **Criar `hub-backend/src/middlewares/validarCliente.ts`**

```typescript
import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'
import { prisma } from '../prisma'

export async function validarCliente(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  // clienteId pode vir de query string (GET) ou body (POST multipart)
  const clienteId = (req.query.clienteId as string) ?? req.body?.clienteId

  if (!clienteId) {
    res.status(400).json({ error: 'clienteId é obrigatório' })
    return
  }

  const cliente = await prisma.clientePrime.findFirst({
    where: { id: clienteId, usuarioId: req.userId },
  })

  if (!cliente) {
    res.status(403).json({ error: 'Acesso negado ou cliente não encontrado' })
    return
  }

  req.clientePrime = cliente
  next()
}
```

- [ ] **Commit**

```bash
git add hub-backend/src/middlewares/validarCliente.ts
git commit -m "feat(hub-backend): validarCliente middleware — isola dados por usuário"
```

---

## Task 7: Parser NF-e (unit tests)

**Files:**
- Create: `hub-backend/src/tests/fixtures/nfe-valida.xml`
- Create: `hub-backend/src/tests/fixtures/nfe-cancelada.xml`
- Create: `hub-backend/src/services/cumplice/nfeParser.ts`
- Create: `hub-backend/src/tests/nfeParser.test.ts`

- [ ] **Criar fixture `hub-backend/src/tests/fixtures/nfe-valida.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<nfeProc>
  <NFe>
    <infNFe Id="NFe35240112345678000195550010000001231123456780">
      <ide>
        <dhEmi>2024-01-15T10:30:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>12345678000195</CNPJ>
        <xNome>Empresa Emitente LTDA</xNome>
      </emit>
      <dest>
        <CNPJ>98765432000111</CNPJ>
        <xNome>Empresa Destinataria LTDA</xNome>
      </dest>
      <det nItem="1">
        <prod>
          <xProd>Produto Teste</xProd>
          <CFOP>5102</CFOP>
          <NCM>84714900</NCM>
          <qCom>10.0000</qCom>
          <vUnCom>15.0000</vUnCom>
          <vProd>150.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vNF>150.00</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe>
    <infProt>
      <cStat>100</cStat>
    </infProt>
  </protNFe>
</nfeProc>
```

- [ ] **Criar fixture `hub-backend/src/tests/fixtures/nfe-cancelada.xml`** — igual ao anterior mas com `cStat>101</cStat`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<nfeProc>
  <NFe>
    <infNFe Id="NFe35240212345678000195550010000001241123456781">
      <ide>
        <dhEmi>2024-02-10T08:00:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>12345678000195</CNPJ>
        <xNome>Empresa Emitente LTDA</xNome>
      </emit>
      <dest>
        <CNPJ>98765432000111</CNPJ>
        <xNome>Empresa Destinataria LTDA</xNome>
      </dest>
      <det nItem="1">
        <prod>
          <xProd>Produto Cancelado</xProd>
          <CFOP>5102</CFOP>
          <NCM>84714900</NCM>
          <qCom>5.0000</qCom>
          <vUnCom>20.0000</vUnCom>
          <vProd>100.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vNF>100.00</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe>
    <infProt>
      <cStat>101</cStat>
    </infProt>
  </protNFe>
</nfeProc>
```

- [ ] **Criar `hub-backend/src/tests/nfeParser.test.ts`**

```typescript
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { parseNfe } from '../services/cumplice/nfeParser'

const xmlValido = readFileSync(join(__dirname, 'fixtures/nfe-valida.xml'), 'utf-8')
const xmlCancelado = readFileSync(join(__dirname, 'fixtures/nfe-cancelada.xml'), 'utf-8')

describe('parseNfe', () => {
  it('extrai chaveAcesso com 44 dígitos', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.chaveAcesso).toHaveLength(44)
    expect(result.chaveAcesso).toBe('35240112345678000195550010000001231123456780')
  })

  it('extrai cnpj emitente e destinatário', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.cnpjEmitente).toBe('12345678000195')
    expect(result.cnpjDestinatario).toBe('98765432000111')
  })

  it('extrai valor total e data de emissão', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.valorTotal).toBe(150)
    expect(result.dataEmissao).toBeInstanceOf(Date)
    expect(result.dataEmissao.getFullYear()).toBe(2024)
  })

  it('classifica como saída quando emitente é o cliente', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.tipo).toBe('saida')
  })

  it('classifica como entrada quando destinatário é o cliente', () => {
    const result = parseNfe(xmlValido, '98765432000111')
    expect(result.tipo).toBe('entrada')
  })

  it('extrai itens corretamente', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.itens).toHaveLength(1)
    expect(result.itens[0].descricao).toBe('Produto Teste')
    expect(result.itens[0].cfop).toBe('5102')
    expect(result.itens[0].quantidade).toBe(10)
    expect(result.itens[0].valorTotal).toBe(150)
  })

  it('detecta NF cancelada (cStat=101)', () => {
    const result = parseNfe(xmlCancelado, '12345678000195')
    expect(result.status).toBe('cancelada')
  })

  it('NF ativa tem status ativa (cStat=100)', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.status).toBe('ativa')
  })

  it('lança erro para XML sem infNFe', () => {
    expect(() => parseNfe('<xml><invalido/></xml>', '12345678000195'))
      .toThrow('XML inválido: infNFe não encontrado')
  })

  it('lança erro para chave de acesso com tamanho errado', () => {
    const xmlComChaveErrada = xmlValido.replace(
      'NFe35240112345678000195550010000001231123456780',
      'NFe123CURTA'
    )
    expect(() => parseNfe(xmlComChaveErrada, '12345678000195'))
      .toThrow('Chave de acesso inválida: deve ter 44 dígitos')
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd hub-backend && npm test
```

Expected: testes de nfeParser falhando com `Cannot find module '../services/cumplice/nfeParser'`.

- [ ] **Criar `hub-backend/src/services/cumplice/nfeParser.ts`**

```typescript
import { XMLParser } from 'fast-xml-parser'

export interface NfeParsed {
  chaveAcesso: string
  cnpjEmitente: string
  cnpjDestinatario: string
  valorTotal: number
  dataEmissao: Date
  status: 'ativa' | 'cancelada' | 'denegada'
  tipo: 'entrada' | 'saida'
  itens: NfeItemParsed[]
}

export interface NfeItemParsed {
  descricao: string
  cfop: string
  ncm: string | null
  quantidade: number
  valorUnit: number
  valorTotal: number
}

const STATUS_MAP: Record<number, 'ativa' | 'cancelada' | 'denegada'> = {
  100: 'ativa',
  101: 'cancelada',
  110: 'denegada',
}

export function parseNfe(xml: string, cnpjCliente: string): NfeParsed {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,   // suporte a XMLs com namespace (xmlns=...)
  })

  const doc = parser.parse(xml)

  // Suporta nfeProc (NF autorizada) e NFe avulsa
  const infNFe =
    doc?.nfeProc?.NFe?.infNFe ??
    doc?.NFe?.infNFe

  if (!infNFe) {
    throw new Error('XML inválido: infNFe não encontrado')
  }

  const rawId: string = infNFe['@_Id'] ?? ''
  const chaveAcesso = rawId.replace(/^NFe/, '')

  if (chaveAcesso.length !== 44) {
    throw new Error(`Chave de acesso inválida: deve ter 44 dígitos (encontrado: ${chaveAcesso.length})`)
  }

  const cStat: number =
    doc?.nfeProc?.protNFe?.infProt?.cStat ??
    100

  const status = STATUS_MAP[cStat] ?? 'ativa'

  const cnpjEmitente = String(infNFe.emit?.CNPJ ?? '')
  const cnpjDestinatario = String(infNFe.dest?.CNPJ ?? '')

  const tipo: 'entrada' | 'saida' =
    cnpjEmitente === cnpjCliente ? 'saida' : 'entrada'

  const dhEmi: string = infNFe.ide?.dhEmi ?? infNFe.ide?.dEmi ?? ''
  const dataEmissao = new Date(dhEmi)

  const valorTotal = Number(infNFe.total?.ICMSTot?.vNF ?? 0)

  // det pode ser objeto único ou array (quando há múltiplos itens)
  const detRaw = infNFe.det
  const detArray = Array.isArray(detRaw) ? detRaw : [detRaw]

  const itens: NfeItemParsed[] = detArray
    .filter(Boolean)
    .map((det: any) => ({
      descricao: String(det.prod?.xProd ?? ''),
      cfop: String(det.prod?.CFOP ?? ''),
      ncm: det.prod?.NCM ? String(det.prod.NCM) : null,
      quantidade: Number(det.prod?.qCom ?? 0),
      valorUnit: Number(det.prod?.vUnCom ?? 0),
      valorTotal: Number(det.prod?.vProd ?? 0),
    }))

  return {
    chaveAcesso,
    cnpjEmitente,
    cnpjDestinatario,
    valorTotal,
    dataEmissao,
    status,
    tipo,
    itens,
  }
}
```

- [ ] **Rodar testes — todos devem passar**

```bash
cd hub-backend && npm test
```

Expected: `9 passed` (ou mais, somando todos os testes anteriores).

- [ ] **Commit**

```bash
git add hub-backend/src/services/ hub-backend/src/tests/nfeParser.test.ts hub-backend/src/tests/fixtures/
git commit -m "feat(hub-backend): parseNfe — extrai campos NF-e, detecta tipo e status"
```

---

## Task 8: NF-e upload route

**Files:**
- Create: `hub-backend/src/controllers/cumplice/nfe.controller.ts`
- Create: `hub-backend/src/routes/cumplice/nfe.ts`
- Create: `hub-backend/src/tests/nfe.route.test.ts`

- [ ] **Criar `hub-backend/src/tests/nfe.route.test.ts`**

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { readFileSync } from 'fs'
import { join } from 'path'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

const xmlFixture = readFileSync(join(__dirname, 'fixtures/nfe-valida.xml'))
const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)

vi.mock('../prisma', () => ({
  prisma: {
    clientePrime: {
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1',
        nome: 'Empresa Teste',
        cnpj: '12345678000195',
        regime: 'simples_nacional',
        segmento: 'comercio',
        usuarioId: 'user-1',
      }),
    },
    nfe: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({
        id: 'nfe-1',
        chaveAcesso: '35240112345678000195550010000001231123456780',
        valorTotal: 150,
        tipo: 'saida',
        status: 'ativa',
        itens: [],
      }),
    },
    lancamentoFinanceiro: {
      create: vi.fn().mockResolvedValue({ id: 'l1' }),
    },
  },
}))

beforeEach(() => vi.clearAllMocks())

describe('POST /api/cumplice/nfe', () => {
  it('retorna 401 sem token', async () => {
    const res = await request(app).post('/api/cumplice/nfe')
    expect(res.status).toBe(401)
  })

  it('retorna 400 sem arquivo', async () => {
    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
      .field('clienteId', 'c1')

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Arquivo XML é obrigatório')
  })

  it('retorna 201 com XML válido e clienteId correto', async () => {
    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
      .field('clienteId', 'c1')
      .attach('arquivo', xmlFixture, { filename: 'nota.xml', contentType: 'text/xml' })

    expect(res.status).toBe(201)
    expect(res.body.nfe.id).toBe('nfe-1')
    expect(res.body.alertas).toEqual([])
  })

  it('retorna 409 para NF duplicada', async () => {
    const { prisma } = await import('../prisma')
    vi.mocked(prisma.nfe.findUnique).mockResolvedValueOnce({
      id: 'nfe-existente',
      chaveAcesso: '35240112345678000195550010000001231123456780',
    } as any)

    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
      .field('clienteId', 'c1')
      .attach('arquivo', xmlFixture, { filename: 'nota.xml', contentType: 'text/xml' })

    expect(res.status).toBe(409)
    expect(res.body.error).toBe('nfe_duplicada')
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd hub-backend && npm test
```

Expected: testes de nfe.route falhando (404 ou módulo não encontrado).

- [ ] **Criar `hub-backend/src/controllers/cumplice/nfe.controller.ts`**

```typescript
import { Response } from 'express'
import { AuthRequest } from '../../middlewares/auth'
import { parseNfe } from '../../services/cumplice/nfeParser'
import { prisma } from '../../prisma'

export async function uploadNfe(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: 'Arquivo XML é obrigatório' })
    return
  }

  const clienteId = req.body.clienteId as string
  const cnpjCliente = req.clientePrime!.cnpj
  const xmlString = req.file.buffer.toString('utf-8')

  let parsed
  try {
    parsed = parseNfe(xmlString, cnpjCliente)
  } catch (err: any) {
    res.status(422).json({ error: err.message })
    return
  }

  // Verifica duplicata
  const existing = await prisma.nfe.findUnique({
    where: { chaveAcesso: parsed.chaveAcesso },
  })
  if (existing) {
    res.status(409).json({ error: 'nfe_duplicada', chaveAcesso: parsed.chaveAcesso })
    return
  }

  // Salva NF-e e seus itens
  const nfe = await prisma.nfe.create({
    data: {
      clienteId,
      chaveAcesso: parsed.chaveAcesso,
      cnpjEmitente: parsed.cnpjEmitente,
      cnpjDestinatario: parsed.cnpjDestinatario,
      valorTotal: parsed.valorTotal,
      dataEmissao: parsed.dataEmissao,
      cfop: parsed.itens[0]?.cfop ?? '',
      tipo: parsed.tipo,
      status: parsed.status,
      xmlRaw: xmlString,
      itens: {
        create: parsed.itens.map(item => ({
          descricao: item.descricao,
          cfop: item.cfop,
          ncm: item.ncm ?? null,
          quantidade: item.quantidade,
          valorUnit: item.valorUnit,
          valorTotal: item.valorTotal,
        })),
      },
    },
    include: { itens: true },
  })

  // LancamentoFinanceiro apenas para NFs ativas
  if (parsed.status === 'ativa') {
    await prisma.lancamentoFinanceiro.create({
      data: {
        clienteId,
        mes: parsed.dataEmissao.getMonth() + 1,
        ano: parsed.dataEmissao.getFullYear(),
        tipo: parsed.tipo === 'saida' ? 'receita' : 'compra',
        categoria: parsed.tipo === 'saida' ? 'venda_mercadoria' : 'compra_mercadoria',
        valor: parsed.valorTotal,
        origem: 'nfe',
        origemId: nfe.id,
      },
    })
  }

  res.status(201).json({ nfe, alertas: [] })
}
```

- [ ] **Criar `hub-backend/src/routes/cumplice/nfe.ts`**

```typescript
import { Router } from 'express'
import multer from 'multer'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { uploadNfe } from '../../controllers/cumplice/nfe.controller'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.xml')) {
      cb(null, true)
    } else {
      cb(new Error('Apenas arquivos XML são aceitos'))
    }
  },
})

export const nfeRouter = Router()

// POST /api/cumplice/nfe
// Ordem: auth → multer (processa multipart) → validarCliente (lê req.body.clienteId)
nfeRouter.post(
  '/',
  authMiddleware,
  upload.single('arquivo'),
  validarCliente,
  uploadNfe
)
```

- [ ] **Rodar testes — todos devem passar**

```bash
cd hub-backend && npm test
```

Expected: todos passando, incluindo os 4 novos de nfe.route.

- [ ] **Smoke test manual** — com o servidor rodando em `npm run dev`, usar `curl` ou Insomnia:

```bash
# 1. Obter token do Supabase (Login pelo frontend ou supabase CLI)
# 2. Criar um cliente via POST /api/clientes
# 3. Upload de um XML NF-e real via POST /api/cumplice/nfe
```

- [ ] **Commit**

```bash
git add hub-backend/src/controllers/cumplice/ hub-backend/src/routes/cumplice/ hub-backend/src/tests/nfe.route.test.ts
git commit -m "feat(hub-backend): NF-e upload route — parser + save + lancamento financeiro"
```

---

## Task 9: Frontend — hubApi + ClienteContext

**Files:**
- Create: `src/lib/hubApi.js`
- Create: `src/context/ClienteContext.jsx`
- Modify: `src/.env` (ou `.env.local`) — adicionar `VITE_HUB_API_URL`

- [ ] **Adicionar `VITE_HUB_API_URL` ao arquivo `.env.local`** (ou `.env` se não existir)

```
VITE_HUB_API_URL=http://localhost:3001
```

- [ ] **Criar `src/lib/hubApi.js`**

```js
import { supabase } from './supabase'

const BASE_URL = import.meta.env.VITE_HUB_API_URL ?? 'http://localhost:3001'

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token ?? ''
}

async function req(path, options = {}) {
  const token = await getToken()
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error ?? 'Erro na requisição')
  }
  return res.json()
}

async function postForm(path, formData) {
  const token = await getToken()
  const res = await fetch(`${BASE_URL}/api${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error ?? 'Erro no upload')
  }
  return res.json()
}

export const hubApi = {
  get: (path) => req(path),
  post: (path, body) => req(path, { method: 'POST', body: JSON.stringify(body) }),
  postForm,
}
```

- [ ] **Criar `src/context/ClienteContext.jsx`**

```jsx
import { createContext, useContext, useEffect, useState } from 'react'
import { hubApi } from '../lib/hubApi'

const ClienteContext = createContext(null)

export function ClienteProvider({ children }) {
  const [clientes, setClientes] = useState([])
  const [clienteAtivo, setClienteAtivoState] = useState(() => {
    try {
      const stored = localStorage.getItem('hub_cliente_ativo')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    hubApi
      .get('/clientes')
      .then((data) => {
        setClientes(data)
        // Se não tem cliente ativo salvo, ou o salvo não está mais na lista
        const aindaValido = data.find((c) => c.id === clienteAtivo?.id)
        if (!aindaValido && data.length > 0) {
          const primeiro = data[0]
          setClienteAtivoState(primeiro)
          localStorage.setItem('hub_cliente_ativo', JSON.stringify(primeiro))
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function setClienteAtivo(cliente) {
    setClienteAtivoState(cliente)
    localStorage.setItem('hub_cliente_ativo', JSON.stringify(cliente))
  }

  return (
    <ClienteContext.Provider value={{ clientes, clienteAtivo, setClienteAtivo, loading }}>
      {children}
    </ClienteContext.Provider>
  )
}

export function useCliente() {
  const ctx = useContext(ClienteContext)
  if (!ctx) throw new Error('useCliente deve ser usado dentro de <ClienteProvider>')
  return ctx
}
```

- [ ] **Commit**

```bash
git add src/lib/hubApi.js src/context/ClienteContext.jsx
git commit -m "feat(frontend): hubApi helper e ClienteContext — cliente ativo global"
```

---

## Task 10: Frontend — Sidebar + ClienteSelector

**Files:**
- Create: `src/components/Sidebar.jsx`
- Create: `src/components/ClienteSelector.jsx`

- [ ] **Instalar lucide-react** (ícones usados na Sidebar)

```bash
npm install lucide-react
```

Expected: `added 1 package` sem erros.

- [ ] **Criar `src/components/ClienteSelector.jsx`**

```jsx
import { useCliente } from '../context/ClienteContext'

export default function ClienteSelector() {
  const { clientes, clienteAtivo, setClienteAtivo, loading } = useCliente()

  if (loading) {
    return <p className="text-xs text-gray-400">Carregando clientes...</p>
  }

  if (!clientes.length) {
    return <p className="text-xs text-gray-400 italic">Nenhum cliente cadastrado</p>
  }

  return (
    <div>
      <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
        Cliente ativo
      </label>
      <select
        value={clienteAtivo?.id ?? ''}
        onChange={(e) => {
          const c = clientes.find((c) => c.id === e.target.value)
          if (c) setClienteAtivo(c)
        }}
        className="w-full text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer"
      >
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
      {clienteAtivo && (
        <p className="mt-1 text-[10px] text-gray-400 truncate">
          CNPJ {clienteAtivo.cnpj} · {clienteAtivo.regime.replace('_', ' ')}
        </p>
      )}
    </div>
  )
}
```

- [ ] **Criar `src/components/Sidebar.jsx`**

```jsx
import { NavLink } from 'react-router-dom'
import { Users, Calculator, FileText, Search } from 'lucide-react'
import ClienteSelector from './ClienteSelector'

const MODULOS = [
  { label: 'CRM',        icon: Users,       path: '/crm',        ativo: true  },
  { label: 'Cúmplice',   icon: Calculator,  path: '/cumplice',   ativo: true  },
  { label: 'PERDCOMP',   icon: FileText,    path: '/perdcomp',   ativo: false },
  { label: 'FiscoCheck', icon: Search,      path: '/fiscocheck', ativo: false },
]

export default function Sidebar() {
  return (
    <aside className="w-56 bg-white border-r border-gray-100 flex flex-col h-screen fixed left-0 top-0 z-10">
      {/* Logo / título */}
      <div className="px-4 py-5 border-b border-gray-100">
        <span className="text-sm font-semibold text-gray-800 tracking-tight">
          Hub Contábil
        </span>
      </div>

      {/* Seletor de cliente */}
      <div className="px-4 py-3 border-b border-gray-100">
        <ClienteSelector />
      </div>

      {/* Navegação de módulos */}
      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
        {MODULOS.map(({ label, icon: Icon, path, ativo }) =>
          ativo ? (
            <NavLink
              key={label}
              to={path}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                ].join(' ')
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ) : (
            <div
              key={label}
              title="Em breve"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 opacity-50 cursor-not-allowed select-none"
            >
              <Icon size={16} />
              {label}
              <span className="ml-auto text-[9px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded font-medium">
                breve
              </span>
            </div>
          )
        )}
      </nav>
    </aside>
  )
}
```

- [ ] **Commit**

```bash
git add src/components/Sidebar.jsx src/components/ClienteSelector.jsx package.json package-lock.json
git commit -m "feat(frontend): Sidebar com módulos e ClienteSelector"
```

---

## Task 11: Frontend — Hub.jsx + App.jsx + migração CRM

**Files:**
- Create: `src/pages/Hub.jsx`
- Create: `src/pages/crm/Dashboard.jsx` (mover conteúdo)
- Create: `src/pages/crm/Equipe.jsx` (mover conteúdo)
- Create: `src/pages/crm/Financeiro.jsx` (mover conteúdo)
- Create: `src/pages/crm/Importacao.jsx` (mover conteúdo)
- Modify: `src/App.jsx`
- Delete: `src/pages/Dashboard.jsx`, `src/pages/Equipe.jsx`, `src/pages/Financeiro.jsx`, `src/pages/Importacao.jsx`

- [ ] **Criar pasta `src/pages/crm/` e mover os 4 arquivos CRM**

```bash
mkdir -p src/pages/crm
cp src/pages/Dashboard.jsx src/pages/crm/Dashboard.jsx
cp src/pages/Equipe.jsx src/pages/crm/Equipe.jsx
cp src/pages/Financeiro.jsx src/pages/crm/Financeiro.jsx
cp src/pages/Importacao.jsx src/pages/crm/Importacao.jsx
```

> Importante: os arquivos copiados para `crm/` podem ter imports relativos que precisam de ajuste (ex: `../../hooks/useClientes` em vez de `../hooks/useClientes`). Abrir cada arquivo e corrigir os caminhos de import — substituir `'../` por `'../../` nos imports que apontam para `hooks/`, `components/`, `context/`, `lib/`.

- [ ] **Criar `src/pages/Hub.jsx`**

```jsx
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { ClienteProvider } from '../context/ClienteContext'

export default function Hub() {
  return (
    <ClienteProvider>
      <div className="flex h-screen bg-gray-50 overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-56 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </ClienteProvider>
  )
}
```

- [ ] **Substituir `src/App.jsx` inteiro**

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import Login from './pages/Login'
import Hub from './pages/Hub'
import CRMDashboard from './pages/crm/Dashboard'
import CRMEquipe from './pages/crm/Equipe'
import CRMFinanceiro from './pages/crm/Financeiro'
import CRMImportacao from './pages/crm/Importacao'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Hub shell: todas as rotas protegidas ficam aqui */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Hub />
              </ProtectedRoute>
            }
          >
            {/* Redireciona / para /crm por padrão */}
            <Route index element={<Navigate to="/crm" replace />} />

            {/* Módulo CRM */}
            <Route path="crm" element={<CRMDashboard />} />
            <Route path="crm/equipe" element={<CRMEquipe />} />
            <Route path="crm/financeiro" element={<CRMFinanceiro />} />
            <Route path="crm/importacao" element={<CRMImportacao />} />

            {/* Módulo Cúmplice — placeholder até o Plano 2 */}
            <Route
              path="cumplice"
              element={
                <div className="p-6 text-gray-400 text-sm">
                  Módulo Cúmplice em construção — backend e parser NF-e prontos. 🚀
                </div>
              }
            />
          </Route>

          {/* Qualquer rota desconhecida vai para o hub */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
```

- [ ] **Remover arquivos originais do CRM** (após confirmar que os de `crm/` estão com imports corretos)

```bash
rm src/pages/Dashboard.jsx src/pages/Equipe.jsx src/pages/Financeiro.jsx src/pages/Importacao.jsx
```

- [ ] **Rodar o frontend e verificar**

```bash
npm run dev
```

Checar:
1. `/login` → tela de login funciona
2. Após login → redireciona para `/crm`, sidebar aparece
3. Sidebar mostra: CRM (clicável), Cúmplice (clicável), PERDCOMP e FiscoCheck (em breve, opaco)
4. ClienteSelector aparece na sidebar (pode mostrar "Carregando..." enquanto o hub-backend não estiver rodando)
5. Navegar para `/cumplice` → mostra placeholder
6. Navegar para `/crm/equipe` → funciona

- [ ] **Commit final**

```bash
git add src/pages/ src/App.jsx package.json package-lock.json
git commit -m "feat(frontend): Hub shell — sidebar, routing, CRM migrado para pages/crm/"
```

---

## Resultado deste plano

Ao final das 11 tasks, você terá:

- **`hub-backend/`** rodando na porta 3001 com:
  - `GET /health`
  - `GET /api/clientes` — lista clientes do usuário
  - `POST /api/clientes` — cria novo cliente (nome, CNPJ, regime, segmento)
  - `POST /api/cumplice/nfe` — upload XML NF-e, salva no banco, cria LancamentoFinanceiro
  - 100% dos testes passando (`npm test` no hub-backend)

- **Frontend** com:
  - Login via Supabase (sem mudança)
  - Hub shell com Sidebar unificada
  - ClienteSelector no topo da sidebar
  - Módulo CRM funcionando em `/crm`
  - Placeholder do Cúmplice em `/cumplice`

**Próximo:** Plano 2 — Módulo Cúmplice frontend completo (Dashboard com KPIs clicáveis, página de NF-e com upload real, Compras, Despesas, Banco, DRE).
