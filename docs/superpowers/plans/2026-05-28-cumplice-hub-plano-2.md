# Sistema Cúmplice Hub — Plano 2: Módulo Cúmplice Completo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o módulo Cúmplice completo — 5 endpoints REST no backend (NF-e list, Banco, Compras, Despesas, DRE) + 6 páginas frontend (Dashboard com KPIs clicáveis, NF-es, Banco, Compras, Despesas, DRE) com hooks e navegação na sidebar.

**Architecture:** Backend: novos controllers/routes em `hub-backend/src/` seguindo o padrão existente (authMiddleware → validarCliente → controller, testes com vi.mock('../prisma')). Frontend: hooks em `src/hooks/cumplice/` consomem `hubApi`, páginas leem filtros de URL params via `useSearchParams`, sidebar expandida com sub-nav do Cúmplice quando na rota `/cumplice/*`.

**Tech Stack:** Node.js 20 + Express 4 + TypeScript 5 + Prisma 5 + Zod + Vitest + supertest (backend); React 18 + Vite 5 + Tailwind 3 + React Router v6 + lucide-react (frontend existente).

---

## Arquivos criados e modificados

```
hub-backend/src/
├── app.ts                              ← modify: add 4 new router imports + app.use
├── controllers/cumplice/
│   ├── nfe.controller.ts               ← modify: add listarNfes function
│   ├── banco.controller.ts             ← new
│   ├── compras.controller.ts           ← new
│   ├── despesas.controller.ts          ← new
│   └── dre.controller.ts               ← new
├── routes/cumplice/
│   ├── nfe.ts                          ← modify: add GET / route
│   ├── banco.ts                        ← new
│   ├── compras.ts                      ← new
│   ├── despesas.ts                     ← new
│   └── dre.ts                          ← new
└── tests/
    ├── nfe.list.test.ts                ← new (3 tests)
    ├── banco.test.ts                   ← new (4 tests)
    ├── compras.test.ts                 ← new (4 tests)
    ├── despesas.test.ts                ← new (4 tests)
    └── dre.test.ts                     ← new (3 tests)

src/
├── App.jsx                             ← modify: add 6 cumplice routes
├── components/
│   ├── Sidebar.jsx                     ← modify: add cumplice sub-nav + end prop
│   └── KpiCard.jsx                     ← new
├── hooks/cumplice/
│   ├── useNfes.js                      ← new
│   ├── useBanco.js                     ← new
│   ├── useCompras.js                   ← new
│   ├── useDespesas.js                  ← new
│   └── useDre.js                       ← new
└── pages/cumplice/
    ├── CumpliceDashboard.jsx           ← new
    ├── Nfes.jsx                        ← new
    ├── Banco.jsx                       ← new
    ├── Compras.jsx                     ← new
    ├── Despesas.jsx                    ← new
    └── Dre.jsx                         ← new
```

---

## Task 1: Backend — GET /api/cumplice/nfe (listar NF-es)

**Files:**
- Modify: `hub-backend/src/controllers/cumplice/nfe.controller.ts`
- Modify: `hub-backend/src/routes/cumplice/nfe.ts`
- Create: `hub-backend/src/tests/nfe.list.test.ts`

- [ ] **Criar `hub-backend/src/tests/nfe.list.test.ts`** (teste que falha primeiro)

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
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1', nome: 'Empresa Teste', cnpj: '12345678000195',
        regime: 'simples_nacional', segmento: 'comercio', usuarioId: 'user-1',
      }),
    },
    nfe: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'nfe-1',
          chaveAcesso: '35240112345678000195550010000001231123456780',
          valorTotal: 150,
          tipo: 'saida',
          status: 'ativa',
          dataEmissao: new Date('2024-01-15T10:30:00.000Z'),
          itens: [],
        },
      ]),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/nfe', () => {
  it('retorna 401 sem token', async () => {
    const res = await request(app).get('/api/cumplice/nfe?clienteId=c1')
    expect(res.status).toBe(401)
  })

  it('retorna lista de NF-es do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/nfe?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].id).toBe('nfe-1')
  })

  it('passa clienteId validado para o Prisma', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/nfe?clienteId=c1&mes=1&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.nfe.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ clienteId: 'c1' }),
      })
    )
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test -- nfe.list 2>&1 | tail -10
```

Expected: FAIL — 404 (GET não existe no router ainda).

- [ ] **Adicionar `listarNfes` ao final de `hub-backend/src/controllers/cumplice/nfe.controller.ts`**

```typescript
export async function listarNfes(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { mes, ano, tipo, status } = req.query as Record<string, string | undefined>

  const where: Record<string, unknown> = { clienteId }
  if (tipo) where.tipo = tipo
  if (status) where.status = status
  if (mes && ano) {
    const m = Number(mes)
    const a = Number(ano)
    where.dataEmissao = {
      gte: new Date(a, m - 1, 1),
      lt: new Date(a, m, 1),
    }
  }

  const nfes = await prisma.nfe.findMany({
    where,
    include: { itens: true },
    orderBy: { dataEmissao: 'desc' },
  })
  res.json(nfes)
}
```

- [ ] **Adicionar GET route em `hub-backend/src/routes/cumplice/nfe.ts`** — adicionar antes do `nfeRouter.post(...)`:

```typescript
import { listarNfes, uploadNfe } from '../../controllers/cumplice/nfe.controller'
// ...após as importações existentes, adicionar na definição do router:
nfeRouter.get('/', authMiddleware, validarCliente, listarNfes)
```

O arquivo completo `hub-backend/src/routes/cumplice/nfe.ts` deve ficar:

```typescript
import { Router } from 'express'
import multer from 'multer'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarNfes, uploadNfe } from '../../controllers/cumplice/nfe.controller'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.xml')) {
      cb(null, true)
    } else {
      cb(new Error('Apenas arquivos XML são aceitos'))
    }
  },
})

export const nfeRouter = Router()

nfeRouter.get('/', authMiddleware, validarCliente, listarNfes)
nfeRouter.post('/', authMiddleware, upload.single('arquivo'), validarCliente, uploadNfe)
```

- [ ] **Rodar todos os testes**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test
```

Expected: 25 passed (22 existentes + 3 novos).

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend
git add src/controllers/cumplice/nfe.controller.ts src/routes/cumplice/nfe.ts src/tests/nfe.list.test.ts
git commit -m "feat(hub-backend): GET /api/cumplice/nfe — lista NF-es com filtros"
```

---

## Task 2: Backend — Banco routes (GET + POST)

**Files:**
- Create: `hub-backend/src/controllers/cumplice/banco.controller.ts`
- Create: `hub-backend/src/routes/cumplice/banco.ts`
- Create: `hub-backend/src/tests/banco.test.ts`
- Modify: `hub-backend/src/app.ts`

- [ ] **Criar `hub-backend/src/tests/banco.test.ts`**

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
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1', nome: 'Empresa Teste', cnpj: '12345678000195',
        regime: 'simples_nacional', segmento: 'comercio', usuarioId: 'user-1',
      }),
    },
    transacaoBancaria: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'tb1', clienteId: 'c1',
          data: new Date('2024-01-10T00:00:00.000Z'),
          descricao: 'Venda produto', valor: 500, tipo: 'credito', nfeId: null,
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'tb2', clienteId: 'c1',
        data: new Date('2024-01-15T00:00:00.000Z'),
        descricao: 'Compra insumo', valor: -200, tipo: 'debito', nfeId: null,
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/banco', () => {
  it('retorna lista de transações do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/banco?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].tipo).toBe('credito')
  })

  it('filtra nfeId=null (receita não declarada)', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/banco?clienteId=c1&nfeId=null')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.transacaoBancaria.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ nfeId: null }),
      })
    )
  })
})

describe('POST /api/cumplice/banco', () => {
  it('cria transação e retorna 201', async () => {
    const res = await request(app)
      .post('/api/cumplice/banco')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clienteId: 'c1',
        data: '2024-01-15',
        descricao: 'Compra insumo',
        valor: -200,
        tipo: 'debito',
      })
    expect(res.status).toBe(201)
    expect(res.body.id).toBe('tb2')
  })

  it('retorna 400 para dados inválidos (sem tipo)', async () => {
    const res = await request(app)
      .post('/api/cumplice/banco')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteId: 'c1', descricao: 'Sem tipo e valor' })
    expect(res.status).toBe(400)
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test -- banco 2>&1 | tail -10
```

Expected: FAIL — 404 (rotas não existem).

- [ ] **Criar `hub-backend/src/controllers/cumplice/banco.controller.ts`**

```typescript
import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'

export async function listarBanco(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { tipo, nfeId, dataInicio, dataFim } = req.query as Record<string, string | undefined>

  const where: Record<string, unknown> = { clienteId }
  if (tipo) where.tipo = tipo
  if (nfeId === 'null') where.nfeId = null
  if (dataInicio || dataFim) {
    const dataFilter: Record<string, Date> = {}
    if (dataInicio) dataFilter.gte = new Date(dataInicio)
    if (dataFim) dataFilter.lte = new Date(dataFim)
    where.data = dataFilter
  }

  const transacoes = await prisma.transacaoBancaria.findMany({
    where,
    orderBy: { data: 'desc' },
  })
  res.json(transacoes)
}

const criarTransacaoSchema = z.object({
  data: z.string().min(1, 'data é obrigatória'),
  descricao: z.string().min(1, 'descricao é obrigatória'),
  valor: z.number(),
  tipo: z.enum(['credito', 'debito']),
  categoria: z.string().optional(),
})

export async function criarTransacao(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarTransacaoSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const clienteId = req.clientePrime!.id
  const transacao = await prisma.transacaoBancaria.create({
    data: {
      clienteId,
      data: new Date(parsed.data.data),
      descricao: parsed.data.descricao,
      valor: parsed.data.valor,
      tipo: parsed.data.tipo,
      categoria: parsed.data.categoria ?? null,
    },
  })
  res.status(201).json(transacao)
}
```

- [ ] **Criar `hub-backend/src/routes/cumplice/banco.ts`**

```typescript
import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarBanco, criarTransacao } from '../../controllers/cumplice/banco.controller'

export const bancoRouter = Router()

bancoRouter.get('/', authMiddleware, validarCliente, listarBanco)
bancoRouter.post('/', authMiddleware, validarCliente, criarTransacao)
```

- [ ] **Adicionar bancoRouter ao `hub-backend/src/app.ts`**

Adicionar as linhas abaixo após a linha `import { nfeRouter } ...` e após `app.use('/api/cumplice/nfe', nfeRouter)`:

```typescript
// import adicional (junto com os outros imports no topo do arquivo):
import { bancoRouter } from './routes/cumplice/banco'

// app.use adicional (após app.use('/api/cumplice/nfe', nfeRouter)):
app.use('/api/cumplice/banco', bancoRouter)
```

O arquivo `hub-backend/src/app.ts` completo deve ficar:

```typescript
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { clientesRouter } from './routes/clientes'
import { nfeRouter } from './routes/cumplice/nfe'
import { bancoRouter } from './routes/cumplice/banco'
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
app.use('/api/cumplice/banco', bancoRouter)

app.use(errorHandler)
```

- [ ] **Rodar todos os testes**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test
```

Expected: 29 passed (25 + 4 novos).

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend
git add src/controllers/cumplice/banco.controller.ts src/routes/cumplice/banco.ts src/tests/banco.test.ts src/app.ts
git commit -m "feat(hub-backend): banco routes — GET com filtros e POST manual"
```

---

## Task 3: Backend — Compras routes (GET + POST)

**Files:**
- Create: `hub-backend/src/controllers/cumplice/compras.controller.ts`
- Create: `hub-backend/src/routes/cumplice/compras.ts`
- Create: `hub-backend/src/tests/compras.test.ts`
- Modify: `hub-backend/src/app.ts`

- [ ] **Criar `hub-backend/src/tests/compras.test.ts`**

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
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1', nome: 'Empresa Teste', cnpj: '12345678000195',
        regime: 'simples_nacional', segmento: 'comercio', usuarioId: 'user-1',
      }),
    },
    compra: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'cp1', clienteId: 'c1', fornecedor: 'Fornecedor ABC',
          valor: 300, data: new Date('2024-01-12T00:00:00.000Z'),
          temNota: false, nfeId: null,
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'cp2', clienteId: 'c1', fornecedor: 'Novo Fornecedor',
        valor: 150, data: new Date('2024-01-20T00:00:00.000Z'),
        temNota: false, nfeId: null,
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/compras', () => {
  it('retorna lista de compras do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/compras?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].fornecedor).toBe('Fornecedor ABC')
  })

  it('filtra temNota=false (compras sem nota)', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/compras?clienteId=c1&temNota=false')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.compra.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ temNota: false }),
      })
    )
  })
})

describe('POST /api/cumplice/compras', () => {
  it('cria compra e retorna 201', async () => {
    const res = await request(app)
      .post('/api/cumplice/compras')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clienteId: 'c1',
        fornecedor: 'Novo Fornecedor',
        valor: 150,
        data: '2024-01-20',
        temNota: false,
      })
    expect(res.status).toBe(201)
    expect(res.body.id).toBe('cp2')
  })

  it('retorna 400 para valor negativo', async () => {
    const res = await request(app)
      .post('/api/cumplice/compras')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteId: 'c1', fornecedor: 'X', valor: -10, data: '2024-01-20' })
    expect(res.status).toBe(400)
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test -- compras 2>&1 | tail -10
```

Expected: FAIL — 404.

- [ ] **Criar `hub-backend/src/controllers/cumplice/compras.controller.ts`**

```typescript
import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'

export async function listarCompras(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { temNota } = req.query as Record<string, string | undefined>

  const where: Record<string, unknown> = { clienteId }
  if (temNota === 'true') where.temNota = true
  if (temNota === 'false') where.temNota = false

  const compras = await prisma.compra.findMany({
    where,
    orderBy: { data: 'desc' },
  })
  res.json(compras)
}

const criarCompraSchema = z.object({
  fornecedor: z.string().min(1, 'fornecedor é obrigatório'),
  valor: z.number().positive('valor deve ser positivo'),
  data: z.string().min(1, 'data é obrigatória'),
  temNota: z.boolean().default(false),
  nfeId: z.string().optional(),
})

export async function criarCompra(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarCompraSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const clienteId = req.clientePrime!.id
  const compra = await prisma.compra.create({
    data: {
      clienteId,
      fornecedor: parsed.data.fornecedor,
      valor: parsed.data.valor,
      data: new Date(parsed.data.data),
      temNota: parsed.data.temNota,
      nfeId: parsed.data.nfeId ?? null,
    },
  })
  res.status(201).json(compra)
}
```

- [ ] **Criar `hub-backend/src/routes/cumplice/compras.ts`**

```typescript
import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarCompras, criarCompra } from '../../controllers/cumplice/compras.controller'

export const comprasRouter = Router()

comprasRouter.get('/', authMiddleware, validarCliente, listarCompras)
comprasRouter.post('/', authMiddleware, validarCliente, criarCompra)
```

- [ ] **Adicionar comprasRouter ao `hub-backend/src/app.ts`**

Adicionar import e app.use. O arquivo completo:

```typescript
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { clientesRouter } from './routes/clientes'
import { nfeRouter } from './routes/cumplice/nfe'
import { bancoRouter } from './routes/cumplice/banco'
import { comprasRouter } from './routes/cumplice/compras'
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
app.use('/api/cumplice/banco', bancoRouter)
app.use('/api/cumplice/compras', comprasRouter)

app.use(errorHandler)
```

- [ ] **Rodar todos os testes**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test
```

Expected: 33 passed (29 + 4 novos).

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend
git add src/controllers/cumplice/compras.controller.ts src/routes/cumplice/compras.ts src/tests/compras.test.ts src/app.ts
git commit -m "feat(hub-backend): compras routes — GET com filtro temNota e POST"
```

---

## Task 4: Backend — Despesas routes (GET + POST)

**Files:**
- Create: `hub-backend/src/controllers/cumplice/despesas.controller.ts`
- Create: `hub-backend/src/routes/cumplice/despesas.ts`
- Create: `hub-backend/src/tests/despesas.test.ts`
- Modify: `hub-backend/src/app.ts`

- [ ] **Criar `hub-backend/src/tests/despesas.test.ts`**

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
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1', nome: 'Empresa Teste', cnpj: '12345678000195',
        regime: 'simples_nacional', segmento: 'comercio', usuarioId: 'user-1',
      }),
    },
    despesa: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'dp1', clienteId: 'c1', descricao: 'Aluguel',
          valor: 2000, data: new Date('2024-01-05T00:00:00.000Z'),
          temComprovante: false,
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'dp2', clienteId: 'c1', descricao: 'Internet',
        valor: 200, data: new Date('2024-01-10T00:00:00.000Z'),
        temComprovante: true,
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/despesas', () => {
  it('retorna lista de despesas do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/despesas?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].descricao).toBe('Aluguel')
  })

  it('filtra temComprovante=false (despesas sem comprovante)', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/despesas?clienteId=c1&temComprovante=false')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.despesa.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ temComprovante: false }),
      })
    )
  })
})

describe('POST /api/cumplice/despesas', () => {
  it('cria despesa e retorna 201', async () => {
    const res = await request(app)
      .post('/api/cumplice/despesas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clienteId: 'c1',
        descricao: 'Internet',
        valor: 200,
        data: '2024-01-10',
        temComprovante: true,
      })
    expect(res.status).toBe(201)
    expect(res.body.id).toBe('dp2')
  })

  it('retorna 400 para valor negativo', async () => {
    const res = await request(app)
      .post('/api/cumplice/despesas')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteId: 'c1', descricao: 'X', valor: -50, data: '2024-01-10' })
    expect(res.status).toBe(400)
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test -- despesas 2>&1 | tail -10
```

Expected: FAIL — 404.

- [ ] **Criar `hub-backend/src/controllers/cumplice/despesas.controller.ts`**

```typescript
import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'

export async function listarDespesas(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { temComprovante } = req.query as Record<string, string | undefined>

  const where: Record<string, unknown> = { clienteId }
  if (temComprovante === 'true') where.temComprovante = true
  if (temComprovante === 'false') where.temComprovante = false

  const despesas = await prisma.despesa.findMany({
    where,
    orderBy: { data: 'desc' },
  })
  res.json(despesas)
}

const criarDespesaSchema = z.object({
  descricao: z.string().min(1, 'descricao é obrigatória'),
  valor: z.number().positive('valor deve ser positivo'),
  data: z.string().min(1, 'data é obrigatória'),
  temComprovante: z.boolean().default(false),
})

export async function criarDespesa(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarDespesaSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const clienteId = req.clientePrime!.id
  const despesa = await prisma.despesa.create({
    data: {
      clienteId,
      descricao: parsed.data.descricao,
      valor: parsed.data.valor,
      data: new Date(parsed.data.data),
      temComprovante: parsed.data.temComprovante,
    },
  })
  res.status(201).json(despesa)
}
```

- [ ] **Criar `hub-backend/src/routes/cumplice/despesas.ts`**

```typescript
import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarDespesas, criarDespesa } from '../../controllers/cumplice/despesas.controller'

export const despesasRouter = Router()

despesasRouter.get('/', authMiddleware, validarCliente, listarDespesas)
despesasRouter.post('/', authMiddleware, validarCliente, criarDespesa)
```

- [ ] **Adicionar despesasRouter ao `hub-backend/src/app.ts`**

```typescript
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { clientesRouter } from './routes/clientes'
import { nfeRouter } from './routes/cumplice/nfe'
import { bancoRouter } from './routes/cumplice/banco'
import { comprasRouter } from './routes/cumplice/compras'
import { despesasRouter } from './routes/cumplice/despesas'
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
app.use('/api/cumplice/banco', bancoRouter)
app.use('/api/cumplice/compras', comprasRouter)
app.use('/api/cumplice/despesas', despesasRouter)

app.use(errorHandler)
```

- [ ] **Rodar todos os testes**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test
```

Expected: 37 passed (33 + 4 novos).

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend
git add src/controllers/cumplice/despesas.controller.ts src/routes/cumplice/despesas.ts src/tests/despesas.test.ts src/app.ts
git commit -m "feat(hub-backend): despesas routes — GET com filtro temComprovante e POST"
```

---

## Task 5: Backend — DRE endpoint

**Files:**
- Create: `hub-backend/src/controllers/cumplice/dre.controller.ts`
- Create: `hub-backend/src/routes/cumplice/dre.ts`
- Create: `hub-backend/src/tests/dre.test.ts`
- Modify: `hub-backend/src/app.ts`

- [ ] **Criar `hub-backend/src/tests/dre.test.ts`**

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
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1', nome: 'Empresa Teste', cnpj: '12345678000195',
        regime: 'simples_nacional', segmento: 'comercio', usuarioId: 'user-1',
      }),
    },
    lancamentoFinanceiro: {
      findMany: vi.fn().mockResolvedValue([
        { tipo: 'receita', valor: 10000 },
        { tipo: 'receita', valor: 5000 },
        { tipo: 'compra', valor: 4000 },
        { tipo: 'despesa', valor: 2000 },
      ]),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/dre', () => {
  it('calcula DRE corretamente', async () => {
    const res = await request(app)
      .get('/api/cumplice/dre?clienteId=c1&mes=1&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.receitaTotal).toBe(15000)
    expect(res.body.totalCompras).toBe(4000)
    expect(res.body.totalDespesas).toBe(2000)
    expect(res.body.lucroBruto).toBe(9000)
    expect(res.body.margem).toBe(60)
  })

  it('retorna 400 sem mes e ano', async () => {
    const res = await request(app)
      .get('/api/cumplice/dre?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(400)
  })

  it('retorna margem 0 quando receitaTotal é 0', async () => {
    const { prisma } = await import('../prisma')
    vi.mocked(prisma.lancamentoFinanceiro.findMany).mockResolvedValueOnce([])
    const res = await request(app)
      .get('/api/cumplice/dre?clienteId=c1&mes=2&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.receitaTotal).toBe(0)
    expect(res.body.margem).toBe(0)
  })
})
```

- [ ] **Rodar para confirmar falha**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test -- dre 2>&1 | tail -10
```

Expected: FAIL — 404.

- [ ] **Criar `hub-backend/src/controllers/cumplice/dre.controller.ts`**

```typescript
import { Response } from 'express'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'

export async function getDre(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const mes = Number(req.query.mes)
  const ano = Number(req.query.ano)

  if (!mes || !ano || mes < 1 || mes > 12 || !Number.isInteger(mes) || !Number.isInteger(ano)) {
    res.status(400).json({ error: 'mes (1-12) e ano inteiros são obrigatórios' })
    return
  }

  const lancamentos = await prisma.lancamentoFinanceiro.findMany({
    where: { clienteId, mes, ano },
    select: { tipo: true, valor: true },
  })

  let receitaTotal = 0
  let totalCompras = 0
  let totalDespesas = 0

  for (const l of lancamentos) {
    const v = Number(l.valor)
    if (l.tipo === 'receita') receitaTotal += v
    else if (l.tipo === 'compra') totalCompras += v
    else if (l.tipo === 'despesa') totalDespesas += v
  }

  const lucroBruto = receitaTotal - totalCompras - totalDespesas
  const margem =
    receitaTotal > 0
      ? parseFloat(((lucroBruto / receitaTotal) * 100).toFixed(2))
      : 0

  res.json({ receitaTotal, totalCompras, totalDespesas, lucroBruto, margem })
}
```

- [ ] **Criar `hub-backend/src/routes/cumplice/dre.ts`**

```typescript
import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { getDre } from '../../controllers/cumplice/dre.controller'

export const dreRouter = Router()

dreRouter.get('/', authMiddleware, validarCliente, getDre)
```

- [ ] **Adicionar dreRouter ao `hub-backend/src/app.ts`** (versão final com todos os routers):

```typescript
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { clientesRouter } from './routes/clientes'
import { nfeRouter } from './routes/cumplice/nfe'
import { bancoRouter } from './routes/cumplice/banco'
import { comprasRouter } from './routes/cumplice/compras'
import { despesasRouter } from './routes/cumplice/despesas'
import { dreRouter } from './routes/cumplice/dre'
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
app.use('/api/cumplice/banco', bancoRouter)
app.use('/api/cumplice/compras', comprasRouter)
app.use('/api/cumplice/despesas', despesasRouter)
app.use('/api/cumplice/dre', dreRouter)

app.use(errorHandler)
```

- [ ] **Rodar todos os testes**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend && npm test
```

Expected: 40 passed (37 + 3 novos).

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code/hub-backend
git add src/controllers/cumplice/dre.controller.ts src/routes/cumplice/dre.ts src/tests/dre.test.ts src/app.ts
git commit -m "feat(hub-backend): DRE endpoint — agrega LancamentoFinanceiro por mes/ano"
```

---

## Task 6: Frontend — KpiCard component

**Files:**
- Create: `src/components/KpiCard.jsx`

Não há testes unitários para este componente (sem lógica de negócio).

- [ ] **Criar `src/components/KpiCard.jsx`**

```jsx
import { Link } from 'react-router-dom'

const COR_MAP = {
  indigo: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-100' },
  amber:  { bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-100'  },
  red:    { bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-100'    },
  green:  { bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-100'  },
}

export default function KpiCard({ titulo, valor, descricao, href, cor = 'indigo', loading = false }) {
  const c = COR_MAP[cor] ?? COR_MAP.indigo

  const inner = (
    <div
      className={`rounded-xl border ${c.border} ${c.bg} p-4 transition-shadow ${href ? 'hover:shadow-sm cursor-pointer' : ''}`}
    >
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{titulo}</p>
      {loading ? (
        <div className="mt-1 h-7 w-24 bg-gray-200 rounded animate-pulse" />
      ) : (
        <p className={`mt-1 text-2xl font-bold ${c.text}`}>{valor}</p>
      )}
      {descricao && <p className="mt-1 text-xs text-gray-400">{descricao}</p>}
    </div>
  )

  return href ? <Link to={href}>{inner}</Link> : inner
}
```

- [ ] **Verificar que o arquivo foi criado corretamente**

```bash
cat /Users/tonyfilho/Documents/Claude\ Code/src/components/KpiCard.jsx
```

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/components/KpiCard.jsx
git commit -m "feat(frontend): KpiCard — card clicável com href e cor variável"
```

---

## Task 7: Frontend — Hooks Cúmplice (useNfes, useBanco, useCompras, useDespesas, useDre)

**Files:**
- Create: `src/hooks/cumplice/useNfes.js`
- Create: `src/hooks/cumplice/useBanco.js`
- Create: `src/hooks/cumplice/useCompras.js`
- Create: `src/hooks/cumplice/useDespesas.js`
- Create: `src/hooks/cumplice/useDre.js`

Sem testes unitários (lógica é fetching puro, testado via integração no backend).

- [ ] **Criar pasta `src/hooks/cumplice/`**

```bash
mkdir -p /Users/tonyfilho/Documents/Claude\ Code/src/hooks/cumplice
```

- [ ] **Criar `src/hooks/cumplice/useNfes.js`**

```js
import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useNfes({ mes, ano, tipo, status } = {}) {
  const { clienteAtivo } = useCliente()
  const [nfes, setNfes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (mes) params.set('mes', String(mes))
    if (ano) params.set('ano', String(ano))
    if (tipo) params.set('tipo', tipo)
    if (status) params.set('status', status)
    hubApi.get(`/cumplice/nfe?${params}`)
      .then(data => { setNfes(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, mes, ano, tipo, status, trigger])

  return { nfes, loading, error, refetch: () => setTrigger(t => t + 1) }
}
```

- [ ] **Criar `src/hooks/cumplice/useBanco.js`**

```js
import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useBanco({ tipo, nfeId, dataInicio, dataFim } = {}) {
  const { clienteAtivo } = useCliente()
  const [transacoes, setTransacoes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (tipo) params.set('tipo', tipo)
    if (nfeId !== undefined) params.set('nfeId', nfeId)
    if (dataInicio) params.set('dataInicio', dataInicio)
    if (dataFim) params.set('dataFim', dataFim)
    hubApi.get(`/cumplice/banco?${params}`)
      .then(data => { setTransacoes(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, tipo, nfeId, dataInicio, dataFim, trigger])

  return { transacoes, loading, error, refetch: () => setTrigger(t => t + 1) }
}
```

- [ ] **Criar `src/hooks/cumplice/useCompras.js`**

```js
import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useCompras({ temNota } = {}) {
  const { clienteAtivo } = useCliente()
  const [compras, setCompras] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (temNota !== undefined) params.set('temNota', temNota)
    hubApi.get(`/cumplice/compras?${params}`)
      .then(data => { setCompras(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, temNota, trigger])

  return { compras, loading, error, refetch: () => setTrigger(t => t + 1) }
}
```

- [ ] **Criar `src/hooks/cumplice/useDespesas.js`**

```js
import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useDespesas({ temComprovante } = {}) {
  const { clienteAtivo } = useCliente()
  const [despesas, setDespesas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (temComprovante !== undefined) params.set('temComprovante', temComprovante)
    hubApi.get(`/cumplice/despesas?${params}`)
      .then(data => { setDespesas(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, temComprovante, trigger])

  return { despesas, loading, error, refetch: () => setTrigger(t => t + 1) }
}
```

- [ ] **Criar `src/hooks/cumplice/useDre.js`**

```js
import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useDre({ mes, ano } = {}) {
  const { clienteAtivo } = useCliente()
  const [dre, setDre] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!clienteAtivo || !mes || !ano) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({
      clienteId: clienteAtivo.id,
      mes: String(mes),
      ano: String(ano),
    })
    hubApi.get(`/cumplice/dre?${params}`)
      .then(data => { setDre(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, mes, ano])

  return { dre, loading, error }
}
```

- [ ] **Verificar que os 5 arquivos existem**

```bash
ls /Users/tonyfilho/Documents/Claude\ Code/src/hooks/cumplice/
```

Expected: `useBanco.js  useCompras.js  useDespesas.js  useDre.js  useNfes.js`

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/hooks/cumplice/
git commit -m "feat(frontend): hooks Cúmplice — useNfes, useBanco, useCompras, useDespesas, useDre"
```

---

## Task 8: Frontend — CumpliceDashboard

**Files:**
- Create: `src/pages/cumplice/CumpliceDashboard.jsx`

- [ ] **Criar pasta `src/pages/cumplice/`**

```bash
mkdir -p /Users/tonyfilho/Documents/Claude\ Code/src/pages/cumplice
```

- [ ] **Criar `src/pages/cumplice/CumpliceDashboard.jsx`**

```jsx
import KpiCard from '../../components/KpiCard'
import { useDre } from '../../hooks/cumplice/useDre'
import { useCompras } from '../../hooks/cumplice/useCompras'
import { useDespesas } from '../../hooks/cumplice/useDespesas'
import { useBanco } from '../../hooks/cumplice/useBanco'

function formatBRL(valor) {
  return `R$ ${Number(valor ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
}

export default function CumpliceDashboard() {
  const agora = new Date()
  const mes = agora.getMonth() + 1
  const ano = agora.getFullYear()

  const { dre, loading: loadingDre } = useDre({ mes, ano })
  const { compras } = useCompras({ temNota: 'false' })
  const { despesas } = useDespesas({ temComprovante: 'false' })
  const { transacoes } = useBanco({ tipo: 'credito', nfeId: 'null' })

  const nomesMes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

  return (
    <div className="p-6">
      <div className="flex items-baseline gap-2 mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Cúmplice</h1>
        <span className="text-sm text-gray-400">{nomesMes[mes - 1]} / {ano}</span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <KpiCard
          titulo="Compras sem nota"
          valor={compras.length}
          descricao={compras.length === 1 ? '1 compra sem NF' : `${compras.length} compras sem NF`}
          href="/cumplice/compras?temNota=false"
          cor="amber"
        />
        <KpiCard
          titulo="Receita não declarada"
          valor={transacoes.length}
          descricao="créditos bancários sem NF vinculada"
          href="/cumplice/banco?tipo=credito&nfeId=null"
          cor="red"
        />
        <KpiCard
          titulo="Despesas sem comprovante"
          valor={despesas.length}
          descricao={despesas.length === 1 ? '1 despesa sem comprovante' : `${despesas.length} despesas sem comprovante`}
          href="/cumplice/despesas?temComprovante=false"
          cor="amber"
        />
        <KpiCard
          titulo="Lucro do mês"
          valor={loadingDre ? '...' : formatBRL(dre?.lucroBruto)}
          descricao={dre ? `Margem: ${dre.margem}%` : ''}
          href={`/cumplice/dre?mes=${mes}&ano=${ano}`}
          cor={!dre || dre.lucroBruto >= 0 ? 'green' : 'red'}
          loading={loadingDre}
        />
      </div>

      {dre && !loadingDre && (
        <div className="bg-white border border-gray-100 rounded-xl p-4 max-w-sm">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
            Resumo {nomesMes[mes - 1]}/{ano}
          </p>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Receita</span>
              <span className="text-green-600 font-medium">{formatBRL(dre.receitaTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Compras</span>
              <span className="text-gray-700">– {formatBRL(dre.totalCompras)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Despesas</span>
              <span className="text-gray-700">– {formatBRL(dre.totalDespesas)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-100 font-semibold">
              <span className="text-gray-700">Lucro</span>
              <span className={dre.lucroBruto >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatBRL(dre.lucroBruto)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/pages/cumplice/CumpliceDashboard.jsx
git commit -m "feat(frontend): CumpliceDashboard — 4 KPIs clicáveis + mini DRE do mês"
```

---

## Task 9: Frontend — Página NF-es (lista + upload)

**Files:**
- Create: `src/pages/cumplice/Nfes.jsx`

- [ ] **Criar `src/pages/cumplice/Nfes.jsx`**

```jsx
import { useState } from 'react'
import { useNfes } from '../../hooks/cumplice/useNfes'
import { useCliente } from '../../context/ClienteContext'
import { hubApi } from '../../lib/hubApi'

export default function Nfes() {
  const { clienteAtivo } = useCliente()
  const { nfes, loading, error, refetch } = useNfes()
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState(null) // { tipo: 'ok'|'erro', texto: string }

  async function handleUpload(e) {
    const file = e.target.files[0]
    if (!file || !clienteAtivo) return
    setUploading(true)
    setUploadMsg(null)
    const form = new FormData()
    form.append('arquivo', file)
    form.append('clienteId', clienteAtivo.id)
    try {
      await hubApi.postForm('/cumplice/nfe', form)
      setUploadMsg({ tipo: 'ok', texto: 'NF-e importada com sucesso!' })
      refetch()
    } catch (err) {
      setUploadMsg({ tipo: 'erro', texto: err.message })
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-800">NF-es</h1>
        <label className={`cursor-pointer text-sm px-4 py-2 rounded-lg transition-colors ${uploading ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
          {uploading ? 'Importando...' : '+ Importar XML'}
          <input
            type="file"
            accept=".xml"
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>

      {uploadMsg && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm ${uploadMsg.tipo === 'ok' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
          {uploadMsg.texto}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando NF-es...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : nfes.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma NF-e importada ainda. Use o botão acima para importar um XML.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Chave</th>
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Tipo</th>
                <th className="pb-2 pr-4">Status</th>
                <th className="pb-2 pr-4">Itens</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {nfes.map(nfe => (
                <tr key={nfe.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 font-mono text-xs text-gray-500 truncate max-w-[120px]">
                    {nfe.chaveAcesso.slice(0, 16)}…
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(nfe.dataEmissao).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${nfe.tipo === 'saida' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {nfe.tipo === 'saida' ? 'Saída' : 'Entrada'}
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${nfe.status === 'ativa' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {nfe.status}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-gray-500">{nfe.itens?.length ?? 0}</td>
                  <td className="py-2 text-right font-medium">
                    R$ {Number(nfe.valorTotal).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/pages/cumplice/Nfes.jsx
git commit -m "feat(frontend): página NF-es — lista + upload XML"
```

---

## Task 10: Frontend — Página Banco

**Files:**
- Create: `src/pages/cumplice/Banco.jsx`

- [ ] **Criar `src/pages/cumplice/Banco.jsx`**

```jsx
import { useSearchParams } from 'react-router-dom'
import { useBanco } from '../../hooks/cumplice/useBanco'

export default function Banco() {
  const [params] = useSearchParams()
  const tipo = params.get('tipo') ?? undefined
  const nfeId = params.get('nfeId') ?? undefined

  const { transacoes, loading, error } = useBanco({ tipo, nfeId })

  const filtroAtivo = tipo || nfeId

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-2">Transações Bancárias</h1>

      {filtroAtivo && (
        <div className="flex items-center gap-2 mb-4">
          {tipo && (
            <span className="text-xs bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-1 rounded-full">
              tipo: {tipo}
            </span>
          )}
          {nfeId === 'null' && (
            <span className="text-xs bg-red-50 text-red-600 border border-red-100 px-2 py-1 rounded-full">
              sem NF vinculada
            </span>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando transações...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : transacoes.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma transação encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Descrição</th>
                <th className="pb-2 pr-4">Tipo</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {transacoes.map(t => (
                <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(t.data).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">{t.descricao}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${t.tipo === 'credito' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {t.tipo}
                    </span>
                  </td>
                  <td className={`py-2 text-right font-medium ${Number(t.valor) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    R$ {Math.abs(Number(t.valor)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/pages/cumplice/Banco.jsx
git commit -m "feat(frontend): página Banco — lista transações com filtros de URL"
```

---

## Task 11: Frontend — Páginas Compras e Despesas

**Files:**
- Create: `src/pages/cumplice/Compras.jsx`
- Create: `src/pages/cumplice/Despesas.jsx`

- [ ] **Criar `src/pages/cumplice/Compras.jsx`**

```jsx
import { useSearchParams } from 'react-router-dom'
import { useCompras } from '../../hooks/cumplice/useCompras'

export default function Compras() {
  const [params] = useSearchParams()
  const temNota = params.get('temNota') ?? undefined

  const { compras, loading, error } = useCompras({ temNota })

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-4">Compras</h1>

      {temNota === 'false' && (
        <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-2 text-sm text-amber-700 mb-4 flex items-center gap-2">
          <span>⚠️</span>
          <span>Exibindo apenas compras <strong>sem nota fiscal</strong></span>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando compras...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : compras.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma compra encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Fornecedor</th>
                <th className="pb-2 pr-4">Nota</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {compras.map(c => (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(c.data).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">{c.fornecedor}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.temNota ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {c.temNota ? 'Com nota' : 'Sem nota'}
                    </span>
                  </td>
                  <td className="py-2 text-right font-medium">
                    R$ {Number(c.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Criar `src/pages/cumplice/Despesas.jsx`**

```jsx
import { useSearchParams } from 'react-router-dom'
import { useDespesas } from '../../hooks/cumplice/useDespesas'

export default function Despesas() {
  const [params] = useSearchParams()
  const temComprovante = params.get('temComprovante') ?? undefined

  const { despesas, loading, error } = useDespesas({ temComprovante })

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-4">Despesas</h1>

      {temComprovante === 'false' && (
        <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-2 text-sm text-amber-700 mb-4 flex items-center gap-2">
          <span>⚠️</span>
          <span>Exibindo apenas despesas <strong>sem comprovante</strong></span>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando despesas...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : despesas.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma despesa encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Descrição</th>
                <th className="pb-2 pr-4">Comprovante</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {despesas.map(d => (
                <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(d.data).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">{d.descricao}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${d.temComprovante ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {d.temComprovante ? 'Com comprovante' : 'Sem comprovante'}
                    </span>
                  </td>
                  <td className="py-2 text-right font-medium text-red-600">
                    R$ {Number(d.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Commit**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/pages/cumplice/Compras.jsx src/pages/cumplice/Despesas.jsx
git commit -m "feat(frontend): páginas Compras e Despesas — lista com filtros de URL"
```

---

## Task 12: Frontend — DRE page + App.jsx routing + Sidebar sub-nav

**Files:**
- Create: `src/pages/cumplice/Dre.jsx`
- Modify: `src/App.jsx`
- Modify: `src/components/Sidebar.jsx`

- [ ] **Criar `src/pages/cumplice/Dre.jsx`**

```jsx
import { useSearchParams } from 'react-router-dom'
import { useDre } from '../../hooks/cumplice/useDre'

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
               'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

function fmt(v) {
  return `R$ ${Number(v ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
}

export default function Dre() {
  const [params] = useSearchParams()
  const agora = new Date()
  const mesParam = params.get('mes')
  // "atual" ou número ou padrão = mês corrente
  const mes = (!mesParam || mesParam === 'atual') ? agora.getMonth() + 1 : Number(mesParam)
  const ano = Number(params.get('ano')) || agora.getFullYear()

  const { dre, loading, error } = useDre({ mes, ano })

  return (
    <div className="p-6">
      <div className="flex items-baseline gap-2 mb-6">
        <h1 className="text-xl font-semibold text-gray-800">DRE Simplificado</h1>
        <span className="text-sm text-gray-400">{MESES[mes - 1]} / {ano}</span>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Calculando...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : !dre ? null : (
        <div className="max-w-md">
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="space-y-0">
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-50">
                <span className="text-sm text-gray-600">Receita total</span>
                <span className="text-sm font-semibold text-green-600">{fmt(dre.receitaTotal)}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-50">
                <span className="text-sm text-gray-500">(–) Compras</span>
                <span className="text-sm text-gray-700">{fmt(dre.totalCompras)}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100">
                <span className="text-sm text-gray-500">(–) Despesas</span>
                <span className="text-sm text-gray-700">{fmt(dre.totalDespesas)}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-4 bg-gray-50">
                <span className="text-base font-semibold text-gray-800">Lucro bruto</span>
                <span className={`text-base font-bold ${dre.lucroBruto >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {fmt(dre.lucroBruto)}
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400 text-right">
            Margem: <span className="font-medium text-gray-600">{dre.margem}%</span>
          </p>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Substituir `src/App.jsx` inteiro** (adiciona as 6 rotas Cúmplice, remove placeholder):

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
import CumpliceDashboard from './pages/cumplice/CumpliceDashboard'
import CumpliceNfes from './pages/cumplice/Nfes'
import CumpliceBanco from './pages/cumplice/Banco'
import CumpliceCompras from './pages/cumplice/Compras'
import CumpliceDespesas from './pages/cumplice/Despesas'
import CumpliceDre from './pages/cumplice/Dre'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Hub />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/crm" replace />} />

            {/* Módulo CRM */}
            <Route path="crm" element={<CRMDashboard />} />
            <Route path="crm/equipe" element={<CRMEquipe />} />
            <Route path="crm/financeiro" element={<CRMFinanceiro />} />
            <Route path="crm/importacao" element={<CRMImportacao />} />

            {/* Módulo Cúmplice */}
            <Route path="cumplice" element={<CumpliceDashboard />} />
            <Route path="cumplice/nfes" element={<CumpliceNfes />} />
            <Route path="cumplice/banco" element={<CumpliceBanco />} />
            <Route path="cumplice/compras" element={<CumpliceCompras />} />
            <Route path="cumplice/despesas" element={<CumpliceDespesas />} />
            <Route path="cumplice/dre" element={<CumpliceDre />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
```

- [ ] **Substituir `src/components/Sidebar.jsx` inteiro** (adiciona sub-nav Cúmplice e `end` prop):

```jsx
import { NavLink, useLocation } from 'react-router-dom'
import { Users, Calculator, FileText, Search } from 'lucide-react'
import ClienteSelector from './ClienteSelector'

const MODULOS = [
  { label: 'CRM',        icon: Users,       path: '/crm',        ativo: true  },
  { label: 'Cúmplice',   icon: Calculator,  path: '/cumplice',   ativo: true  },
  { label: 'PERDCOMP',   icon: FileText,    path: '/perdcomp',   ativo: false },
  { label: 'FiscoCheck', icon: Search,      path: '/fiscocheck', ativo: false },
]

const CUMPLICE_SUBMENU = [
  { label: 'Dashboard',  path: '/cumplice'          },
  { label: 'NF-es',      path: '/cumplice/nfes'     },
  { label: 'Banco',      path: '/cumplice/banco'    },
  { label: 'Compras',    path: '/cumplice/compras'  },
  { label: 'Despesas',   path: '/cumplice/despesas' },
  { label: 'DRE',        path: '/cumplice/dre'      },
]

export default function Sidebar() {
  const location = useLocation()
  const emCumplice = location.pathname.startsWith('/cumplice')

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
            <div key={label}>
              <NavLink
                to={path}
                end={path === '/cumplice' ? false : true}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive || (path === '/cumplice' && emCumplice)
                      ? 'bg-indigo-50 text-indigo-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                  ].join(' ')
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>

              {/* Sub-nav do Cúmplice — só aparece quando está no módulo */}
              {path === '/cumplice' && emCumplice && (
                <div className="mt-0.5 pl-7 space-y-0.5">
                  {CUMPLICE_SUBMENU.map(({ label: subLabel, path: subPath }) => (
                    <NavLink
                      key={subPath}
                      to={subPath}
                      end
                      className={({ isActive }) =>
                        [
                          'block px-3 py-1.5 text-xs rounded-lg transition-colors',
                          isActive
                            ? 'text-indigo-600 font-medium bg-indigo-50'
                            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50',
                        ].join(' ')
                      }
                    >
                      {subLabel}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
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

- [ ] **Rodar os testes do frontend**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code && npm test -- --run 2>&1 | tail -20
```

Expected: 38 passed (nenhuma regressão — os testes não testam páginas do Cúmplice).

- [ ] **Rodar build para verificar imports**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code && npm run build 2>&1 | tail -20
```

Expected: build successful, sem erros de import.

- [ ] **Commit final**

```bash
cd /Users/tonyfilho/Documents/Claude\ Code
git add src/pages/cumplice/Dre.jsx src/App.jsx src/components/Sidebar.jsx
git commit -m "feat(frontend): DRE page + routing Cúmplice completo + Sidebar sub-nav"
```

---

## Resultado deste plano

Ao final das 12 tasks:

**Backend** — 40 testes passando:
- `GET /api/cumplice/nfe` — lista NF-es com filtros de mês/ano/tipo/status
- `GET /api/cumplice/banco` — lista transações com filtro de tipo e nfeId=null
- `POST /api/cumplice/banco` — cria transação manual
- `GET /api/cumplice/compras` — lista compras com filtro temNota
- `POST /api/cumplice/compras` — cria compra manual
- `GET /api/cumplice/despesas` — lista despesas com filtro temComprovante
- `POST /api/cumplice/despesas` — cria despesa manual
- `GET /api/cumplice/dre` — agrega LancamentoFinanceiro e retorna receita/compras/despesas/lucro/margem

**Frontend** — módulo Cúmplice completo:
- `/cumplice` — Dashboard com 4 KPIs clicáveis + mini DRE do mês
- `/cumplice/nfes` — Lista NF-es + upload de XML
- `/cumplice/banco` — Transações bancárias com filtros de URL
- `/cumplice/compras` — Compras com alerta de sem-nota
- `/cumplice/despesas` — Despesas com alerta de sem-comprovante
- `/cumplice/dre` — DRE simplificado (receita – compras – despesas = lucro)
- Sidebar com sub-nav do Cúmplice quando na rota `/cumplice/*`

**Próximo:** Plano 3 — Formulários de criação manual (Compras, Despesas, Banco), filtros de período no Banco, navegação de mês no DRE.
