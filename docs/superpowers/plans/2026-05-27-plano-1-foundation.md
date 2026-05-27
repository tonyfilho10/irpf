# PERDCOMP Control — Plano 1: Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar a estrutura do projeto, schema Prisma completo, servidor Express base e autenticação JWT.

**Architecture:** Monorepo com `frontend/` e `backend/` em `perdcomp-control/`. Backend Express + Prisma + PostgreSQL (Supabase). Auth via JWT em httpOnly cookies.

**Tech Stack:** Node.js 20, Express 4, TypeScript 5, Prisma 5, PostgreSQL, bcryptjs, jsonwebtoken, Vite 5, React 18, Tailwind CSS 3.

---

## Arquivos criados neste plano

```
perdcomp-control/
├── package.json                          # root scripts
├── .gitignore
├── .env.example
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env                              # DATABASE_URL, JWT_SECRET
│   ├── prisma/
│   │   └── schema.prisma                 # schema completo (11 tabelas)
│   └── src/
│       ├── index.ts                      # entry point
│       ├── app.ts                        # Express setup
│       ├── middlewares/
│       │   ├── auth.ts                   # JWT verification
│       │   ├── perfil.ts                 # role-based access control
│       │   └── errorHandler.ts
│       ├── routes/
│       │   └── auth.ts                   # POST /api/auth/login, /logout, /me
│       ├── controllers/
│       │   └── auth.controller.ts
│       └── services/
│           └── auth.service.ts
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── postcss.config.js
    └── index.html
```

---

## Task 1: Estrutura do projeto e dependências

**Files:**
- Create: `perdcomp-control/package.json`
- Create: `perdcomp-control/.gitignore`
- Create: `perdcomp-control/backend/package.json`
- Create: `perdcomp-control/backend/tsconfig.json`
- Create: `perdcomp-control/frontend/package.json`
- Create: `perdcomp-control/frontend/tsconfig.json`

- [ ] **Criar pasta raiz e arquivos de configuração**

```bash
mkdir -p ~/Documents/"Claude Code"/perdcomp-control
cd ~/Documents/"Claude Code"/perdcomp-control
```

- [ ] **Criar `perdcomp-control/package.json`**

```json
{
  "name": "perdcomp-control",
  "private": true,
  "scripts": {
    "dev:backend": "cd backend && npm run dev",
    "dev:frontend": "cd frontend && npm run dev",
    "build:backend": "cd backend && npm run build",
    "build:frontend": "cd frontend && npm run build",
    "db:migrate": "cd backend && npx prisma migrate dev",
    "db:generate": "cd backend && npx prisma generate",
    "db:seed": "cd backend && npx prisma db seed",
    "db:studio": "cd backend && npx prisma studio"
  }
}
```

- [ ] **Criar `perdcomp-control/.gitignore`**

```
node_modules/
dist/
build/
.env
*.db
*.db-journal
```

- [ ] **Criar `perdcomp-control/backend/package.json`**

```json
{
  "name": "perdcomp-backend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "bcryptjs": "^2.4.3",
    "cookie-parser": "^1.4.7",
    "cors": "^2.8.5",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.2",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cookie-parser": "^1.4.8",
    "@types/cors": "^2.8.17",
    "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.10.0",
    "prisma": "^5.22.0",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Criar `perdcomp-control/backend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Criar `perdcomp-control/frontend/package.json`**

```json
{
  "name": "perdcomp-frontend",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.62.8",
    "axios": "^1.7.9",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.28.2",
    "recharts": "^2.14.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.18",
    "@types/react-dom": "^18.3.5",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.7.2",
    "vite": "^5.4.11"
  }
}
```

- [ ] **Criar `perdcomp-control/frontend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- [ ] **Instalar dependências**

```bash
cd ~/Documents/"Claude Code"/perdcomp-control/backend && npm install
cd ~/Documents/"Claude Code"/perdcomp-control/frontend && npm install
```

- [ ] **Commit**

```bash
cd ~/Documents/"Claude Code"/perdcomp-control
git init
git add .
git commit -m "chore: project structure and dependencies"
```

---

## Task 2: Schema Prisma completo

**Files:**
- Create: `backend/prisma/schema.prisma`
- Create: `backend/.env`
- Create: `backend/.env.example`

- [ ] **Criar `backend/.env.example`**

```env
DATABASE_URL="postgresql://user:password@host:5432/perdcomp?schema=public"
JWT_SECRET="troque-por-uma-string-longa-e-aleatoria"
JWT_EXPIRES_IN="7d"
PORT=3001
NODE_ENV=development
```

- [ ] **Criar `backend/.env`** com as credenciais reais do Supabase

Pegar a connection string no painel Supabase → Settings → Database → Connection string (URI mode, escolher o pooler Supavisor para produção ou a direta para dev).

- [ ] **Criar `backend/prisma/schema.prisma`**

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ─── Enums ───────────────────────────────────────────────

enum RegimeTributario {
  SIMPLES
  LUCRO_PRESUMIDO
  LUCRO_REAL
}

enum PerfilUsuario {
  ADMIN
  SENIOR
  ASSISTENTE
}

enum StatusApuracao {
  RASCUNHO
  FECHADA
  RETIFICADA
}

enum TipoImpactoNF {
  DEBITO
  RETENCAO
  INSS
}

enum TipoCredito {
  RETENCAO
  SALDO_NEGATIVO
  ESTIMATIVA
  PAGAMENTO_INDEVIDO
}

enum TributoPerdcomp {
  PIS
  COFINS
  PIS_COFINS
}

enum StatusPerdcomp {
  ELABORACAO
  TRANSMITIDA
  EM_ANALISE
  HOMOLOGADA
  INDEFERIDA
  NECESSITA_REVISAO
  CANCELADA
}

enum StatusINSS {
  ABERTO
  RECOLHIDO
  RETIFICADO
}

enum AcaoAudit {
  CRIAR
  EDITAR
  FECHAR
  RETIFICAR
  CANCELAR
}

// ─── Models ──────────────────────────────────────────────

model Empresa {
  id                 String            @id @default(uuid())
  razaoSocial        String
  cnpj               String            @unique
  regimeTributario   RegimeTributario
  responsavelInterno String
  ativa              Boolean           @default(true)
  createdAt          DateTime          @default(now())

  apuracoes    ApuracaoMensal[]
  parNFs       ParNotaFiscal[]
  creditos     CreditoTributario[]
  perdcomps    Perdcomp[]
  controleINSS ControleINSS[]
}

model Usuario {
  id        String        @id @default(uuid())
  email     String        @unique
  nome      String
  senhaHash String
  perfil    PerfilUsuario
  ativo     Boolean       @default(true)
  createdAt DateTime      @default(now())

  apuracoesFechadas ApuracaoMensal[] @relation("FechadoPor")
  parNFsCriadas     ParNotaFiscal[]
  perdcomps         Perdcomp[]
  auditLogs         AuditLog[]
}

model ApuracaoMensal {
  id          String         @id @default(uuid())
  empresaId   String
  empresa     Empresa        @relation(fields: [empresaId], references: [id])
  competencia String         // YYYY-MM
  versao      Int            @default(1)
  status      StatusApuracao @default(RASCUNHO)

  // PIS/COFINS (inputs; saldoDevedor e valorRecolher calculados na API)
  debitoApurado      Decimal @db.Decimal(15, 2) @default(0)
  creditoRetencao    Decimal @db.Decimal(15, 2) @default(0)
  creditosAnteriores Decimal @db.Decimal(15, 2) @default(0)
  valorCompensado    Decimal @db.Decimal(15, 2) @default(0)

  // INSS (inssRecolher calculado na API)
  inssDevido Decimal @db.Decimal(15, 2) @default(0)
  inssRetido Decimal @db.Decimal(15, 2) @default(0)

  // Controle de versão
  motivoRetificacao String?
  fechadoPorId      String?
  fechadoPor        Usuario?  @relation("FechadoPor", fields: [fechadoPorId], references: [id])
  fechadoEm         DateTime?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  perdcomps    Perdcomp[]
  impactos     ImpactoNF[]
  controleINSS ControleINSS?

  @@unique([empresaId, competencia, versao])
  @@index([empresaId, competencia])
}

model ParNotaFiscal {
  id          String   @id @default(uuid())
  empresaId   String
  empresa     Empresa  @relation(fields: [empresaId], references: [id])
  criadoPorId String
  criadoPor   Usuario  @relation(fields: [criadoPorId], references: [id])
  descricao   String?

  // NF Cancelada
  numCancelada        String
  dataCancelada       DateTime
  compCancelada       String   // YYYY-MM
  receitaCancelada    Decimal  @db.Decimal(15, 2)
  debPisCofCancelada  Decimal  @db.Decimal(15, 2)
  retPisCofCancelada  Decimal  @db.Decimal(15, 2)
  inssRetidoCancelada Decimal  @db.Decimal(15, 2)

  // NF Substituta
  numSubstituta        String
  dataSubstituta       DateTime
  compSubstituta       String   // YYYY-MM
  receitaSubstituta    Decimal  @db.Decimal(15, 2)
  debPisCofSubstituta  Decimal  @db.Decimal(15, 2)
  retPisCofSubstituta  Decimal  @db.Decimal(15, 2)
  inssRetidoSubstituta Decimal  @db.Decimal(15, 2)

  // Deltas calculados automaticamente ao salvar
  deltaDebito   Decimal @db.Decimal(15, 2)
  deltaRetencao Decimal @db.Decimal(15, 2)
  deltaINSS     Decimal @db.Decimal(15, 2)

  createdAt DateTime @default(now())

  impactos ImpactoNF[]

  @@index([empresaId])
}

model ImpactoNF {
  id         String         @id @default(uuid())
  parNFId    String
  parNF      ParNotaFiscal  @relation(fields: [parNFId], references: [id])
  apuracaoId String
  apuracao   ApuracaoMensal @relation(fields: [apuracaoId], references: [id])
  tipo       TipoImpactoNF
  delta      Decimal        @db.Decimal(15, 2)
  aplicado   Boolean        @default(false)
  createdAt  DateTime       @default(now())

  @@index([parNFId])
  @@index([apuracaoId])
}

model CreditoTributario {
  id                String      @id @default(uuid())
  empresaId         String
  empresa           Empresa     @relation(fields: [empresaId], references: [id])
  competenciaOrigem String      // YYYY-MM
  tipo              TipoCredito
  valorOriginal     Decimal     @db.Decimal(15, 2)
  saldoDisponivel   Decimal     @db.Decimal(15, 2)
  descricao         String?
  createdAt         DateTime    @default(now())

  utilizacoes CreditoUtilizacao[]

  @@index([empresaId])
}

model CreditoUtilizacao {
  id             String            @id @default(uuid())
  creditoId      String
  credito        CreditoTributario @relation(fields: [creditoId], references: [id])
  perdcompId     String
  perdcomp       Perdcomp          @relation(fields: [perdcompId], references: [id])
  valor          Decimal           @db.Decimal(15, 2)
  dataUtilizacao DateTime          @default(now())

  @@index([creditoId])
  @@index([perdcompId])
}

model Perdcomp {
  id          String   @id @default(uuid())
  empresaId   String
  empresa     Empresa  @relation(fields: [empresaId], references: [id])
  apuracaoId  String
  apuracao    ApuracaoMensal @relation(fields: [apuracaoId], references: [id])
  usuarioId   String
  usuario     Usuario  @relation(fields: [usuarioId], references: [id])

  competencia     String          // YYYY-MM
  tributo         TributoPerdcomp
  protocolo       String?
  dataTransmissao DateTime?

  // Valores
  debito           Decimal @db.Decimal(15, 2)
  creditoUtilizado Decimal @db.Decimal(15, 2)

  // Versionamento imutável
  versao     Int     @default(1)
  originalId String? // null = versão original; aponta para id da versão 1
  original   Perdcomp?  @relation("Versoes", fields: [originalId], references: [id])
  versoes    Perdcomp[] @relation("Versoes")
  motivo     String?    // obrigatório para versao > 1

  // Status
  status              StatusPerdcomp @default(ELABORACAO)
  necessitaRevisao    Boolean        @default(false)
  dataDespacho        DateTime?
  numDespacho         String?
  motivoIndeferimento String?

  createdAt DateTime @default(now())

  utilizacoes CreditoUtilizacao[]

  @@index([empresaId, competencia])
  @@index([originalId])
}

model ControleINSS {
  id               String         @id @default(uuid())
  empresaId        String
  empresa          Empresa        @relation(fields: [empresaId], references: [id])
  apuracaoId       String         @unique
  apuracao         ApuracaoMensal @relation(fields: [apuracaoId], references: [id])
  competencia      String         // YYYY-MM
  status           StatusINSS     @default(ABERTO)
  dataRecolhimento DateTime?
  observacao       String?
  updatedAt        DateTime       @updatedAt

  @@index([empresaId])
}

model AuditLog {
  id          String    @id @default(uuid())
  usuarioId   String
  usuario     Usuario   @relation(fields: [usuarioId], references: [id])
  acao        AcaoAudit
  entidade    String
  entidadeId  String
  dadosAntes  Json?
  dadosDepois Json?
  ip          String?
  createdAt   DateTime  @default(now())

  @@index([entidade, entidadeId])
  @@index([usuarioId])
}
```

- [ ] **Adicionar `DIRECT_URL` no `.env`** (necessário para o Prisma Migrate com Supabase pooler)

```env
DIRECT_URL="postgresql://user:password@host:5432/perdcomp?schema=public"
```

- [ ] **Gerar client e rodar migration**

```bash
cd ~/Documents/"Claude Code"/perdcomp-control/backend
npx prisma migrate dev --name init
```

Saída esperada:
```
✔ Generated Prisma Client
The following migration(s) have been created and applied:
migrations/20260527_init/migration.sql
```

- [ ] **Commit**

```bash
git add backend/prisma/ backend/.env.example
git commit -m "feat: prisma schema with all 11 tables + initial migration"
```

---

## Task 3: Backend Express base

**Files:**
- Create: `backend/src/index.ts`
- Create: `backend/src/app.ts`
- Create: `backend/src/middlewares/errorHandler.ts`

- [ ] **Criar `backend/src/middlewares/errorHandler.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
}
```

- [ ] **Criar `backend/src/app.ts`**

```typescript
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/auth';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use(errorHandler);

export default app;
```

- [ ] **Criar `backend/src/index.ts`**

```typescript
import 'dotenv/config';
import app from './app';

const PORT = process.env.PORT ?? 3001;

app.listen(PORT, () => {
  console.log(`Backend rodando na porta ${PORT}`);
});
```

- [ ] **Testar se sobe**

```bash
cd backend && npm run dev
```

Saída esperada:
```
Backend rodando na porta 3001
```

```bash
curl http://localhost:3001/api/health
# {"ok":true}
```

- [ ] **Commit**

```bash
git add backend/src/
git commit -m "feat: express app base with health endpoint"
```

---

## Task 4: Autenticação JWT

**Files:**
- Create: `backend/src/services/auth.service.ts`
- Create: `backend/src/controllers/auth.controller.ts`
- Create: `backend/src/routes/auth.ts`
- Create: `backend/src/middlewares/auth.ts`
- Create: `backend/src/middlewares/perfil.ts`
- Create: `backend/src/lib/prisma.ts`

- [ ] **Criar `backend/src/lib/prisma.ts`**

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default prisma;
```

- [ ] **Criar `backend/src/services/auth.service.ts`**

```typescript
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '7d';

export interface JwtPayload {
  sub: string;       // usuarioId
  email: string;
  perfil: string;
}

export async function login(email: string, senha: string) {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  if (!usuario || !usuario.ativo) {
    throw new AppError(401, 'Credenciais inválidas');
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
  if (!senhaValida) {
    throw new AppError(401, 'Credenciais inválidas');
  }

  const token = jwt.sign(
    { sub: usuario.id, email: usuario.email, perfil: usuario.perfil } satisfies JwtPayload,
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions,
  );

  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
  };
}

export async function criarUsuarioAdmin(email: string, nome: string, senha: string) {
  const existe = await prisma.usuario.findUnique({ where: { email } });
  if (existe) throw new AppError(409, 'Email já cadastrado');

  const senhaHash = await bcrypt.hash(senha, 12);
  return prisma.usuario.create({
    data: { email, nome, senhaHash, perfil: 'ADMIN' },
    select: { id: true, email: true, nome: true, perfil: true },
  });
}
```

- [ ] **Criar `backend/src/middlewares/auth.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../services/auth.service';
import { AppError } from './errorHandler';

declare global {
  namespace Express {
    interface Request {
      usuario?: JwtPayload;
    }
  }
}

export function autenticar(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.token ?? req.headers.authorization?.replace('Bearer ', '');
  if (!token) throw new AppError(401, 'Não autenticado');

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    next();
  } catch {
    throw new AppError(401, 'Token inválido ou expirado');
  }
}
```

- [ ] **Criar `backend/src/middlewares/perfil.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

type Perfil = 'ADMIN' | 'SENIOR' | 'ASSISTENTE';

export function exigirPerfil(...perfisPermitidos: Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.usuario) throw new AppError(401, 'Não autenticado');
    if (!perfisPermitidos.includes(req.usuario.perfil as Perfil)) {
      throw new AppError(403, 'Sem permissão para esta ação');
    }
    next();
  };
}
```

- [ ] **Criar `backend/src/controllers/auth.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias em ms
};

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, senha } = req.body;
    const { token, usuario } = await authService.login(email, senha);
    res.cookie('token', token, COOKIE_OPTS);
    res.json({ usuario });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie('token');
  res.json({ ok: true });
}

export async function me(req: Request, res: Response) {
  res.json({ usuario: req.usuario });
}
```

- [ ] **Criar `backend/src/routes/auth.ts`**

```typescript
import { Router } from 'express';
import * as ctrl from '../controllers/auth.controller';
import { autenticar } from '../middlewares/auth';

const router = Router();

router.post('/login', ctrl.login);
router.post('/logout', ctrl.logout);
router.get('/me', autenticar, ctrl.me);

export default router;
```

- [ ] **Testar o endpoint de login**

Primeiro criar um usuário admin via Prisma Studio:
```bash
cd backend && npx prisma studio
```
Ou inserir diretamente via seed temporário:
```bash
cd backend && npx ts-node -e "
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
bcrypt.hash('admin123', 12).then(h => prisma.usuario.create({
  data: { email: 'admin@escritorio.com', nome: 'Admin', senhaHash: h, perfil: 'ADMIN' }
})).then(u => { console.log('Criado:', u.email); prisma.\$disconnect(); });
"
```

Testar:
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@escritorio.com","senha":"admin123"}' \
  -c cookies.txt

curl http://localhost:3001/api/auth/me -b cookies.txt
```

Saída esperada:
```json
{"usuario":{"sub":"uuid...","email":"admin@escritorio.com","perfil":"ADMIN"}}
```

- [ ] **Commit**

```bash
git add backend/src/
git commit -m "feat: JWT auth — login, logout, /me, auth middleware, perfil guard"
```

---

## Task 5: Frontend base

**Files:**
- Create: `frontend/vite.config.ts`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/postcss.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/index.css`

- [ ] **Criar `frontend/vite.config.ts`**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
```

- [ ] **Criar `frontend/tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eff6ff',
          500: '#3b82f6',
          900: '#1e3a8a',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
```

- [ ] **Criar `frontend/postcss.config.js`**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Criar `frontend/index.html`**

```html
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PERDCOMP Control</title>
  </head>
  <body class="bg-gray-950 text-gray-100">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Criar `frontend/src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Criar `frontend/src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
```

- [ ] **Criar `frontend/src/App.tsx`**

```tsx
export default function App() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <h1 className="text-2xl font-bold text-blue-400">PERDCOMP Control</h1>
    </div>
  );
}
```

- [ ] **Testar frontend**

```bash
cd frontend && npm run dev
```

Abrir `http://localhost:5173` — deve exibir "PERDCOMP Control" em azul sobre fundo escuro.

- [ ] **Commit final do Plano 1**

```bash
git add .
git commit -m "feat: frontend base — vite + react + tailwind + react-query"
```

---

## Resultado do Plano 1

Ao final deste plano você tem:
- ✅ Estrutura de monorepo criada
- ✅ Schema Prisma com 11 tabelas migrado no Supabase
- ✅ Backend Express rodando com health check
- ✅ Autenticação JWT completa (login/logout/me + guards)
- ✅ Frontend Vite + React + Tailwind inicializado

**Próximo:** Plano 2 — APIs de Empresa, Apuração Mensal, Par de NFs e Serviço de Cascata.
