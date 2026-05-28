# Sistema Cúmplice Hub — Design Spec
**Data:** 2026-05-28
**Status:** Aprovado pelo usuário

---

## Contexto do Problema

O escritório de contabilidade usa múltiplos sistemas isolados (CRM, Cúmplice, PERDCOMP Control, FiscoCheck) — cada um como um arquivo HTML estático com dados hardcoded. O objetivo é consolidar tudo num único portal web com backend real, banco de dados persistente e navegação unificada entre módulos.

O primeiro ciclo entrega:
1. O **hub shell** (sidebar, client selector, routing)
2. O **módulo Cúmplice** com parser XML NF-e, DRE simplificado e KPIs clicáveis
3. O **backend** Express + Prisma + Supabase (mesmo padrão do perdcomp-control)

---

## Decisões de Arquitetura

### Stack
- **Frontend:** React + Vite + Tailwind (app existente no repo, expandido)
- **Backend:** Express + TypeScript + Prisma + Supabase (PostgreSQL)
- **Auth:** JWT em httpOnly cookie
- **Parser XML:** `fast-xml-parser` (Node.js)
- **Hosting:** Supabase (banco) + a definir para o backend (Railway / Render)

### Padrão de isolamento de dados
Todos os dados do Cúmplice referenciam `clienteId`. O middleware `validarCliente` garante que o `clienteId` informado na requisição pertence ao `usuarioId` do JWT antes de qualquer query.

---

## Estrutura do Repositório

```
/                                  ← repo raiz
├── src/                           ← frontend hub (React/Vite)
│   ├── pages/
│   │   ├── Login.jsx              ← mantém (limpeza mínima)
│   │   ├── Hub.jsx                ← shell: sidebar + ClienteSelector + <Outlet>
│   │   ├── crm/                   ← módulo CRM (páginas atuais movidas aqui)
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Equipe.jsx
│   │   │   └── Financeiro.jsx
│   │   └── cumplice/              ← módulo Cúmplice (novo)
│   │       ├── CumpliceDashboard.jsx
│   │       ├── Nfes.jsx
│   │       ├── Banco.jsx
│   │       ├── Compras.jsx
│   │       ├── Despesas.jsx
│   │       └── Dre.jsx
│   ├── components/
│   │   ├── Sidebar.jsx            ← navegação entre módulos
│   │   ├── ClienteSelector.jsx    ← dropdown global de cliente ativo
│   │   └── KpiCard.jsx            ← card clicável com href + filtros
│   ├── context/
│   │   ├── AuthContext.jsx        ← mantém
│   │   └── ClienteContext.jsx     ← cliente ativo global (novo)
│   └── hooks/
│       └── cumplice/
│           ├── useNfes.ts
│           ├── useBanco.ts
│           ├── useCompras.ts
│           ├── useDespesas.ts
│           └── useDre.ts
│
├── hub-backend/                   ← backend novo
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── index.ts
│       ├── app.ts
│       ├── middlewares/
│       │   ├── auth.ts            ← verifica JWT
│       │   ├── validarCliente.ts  ← garante clienteId pertence ao usuario
│       │   └── errorHandler.ts
│       ├── routes/
│       │   ├── auth.ts
│       │   ├── clientes.ts
│       │   └── cumplice/
│       │       ├── nfe.ts
│       │       ├── banco.ts
│       │       ├── compras.ts
│       │       ├── despesas.ts
│       │       └── dre.ts
│       └── services/
│           └── cumplice/
│               ├── nfeParser.ts
│               └── lancamentos.ts
│
└── perdcomp-control/              ← intocado neste ciclo
```

---

## Schema do Banco de Dados (Prisma)

```prisma
model Usuario {
  id        String   @id @default(cuid())
  email     String   @unique
  senha     String
  nome      String
  criadoEm DateTime @default(now())
  clientes  Cliente[]
}

model Cliente {
  id        String   @id @default(cuid())
  nome      String
  cnpj      String   @unique
  regime    String   // "simples_nacional" | "lucro_presumido"
  segmento  String   // "comercio" | "servicos" | "industria"
  usuarioId String
  usuario   Usuario  @relation(fields: [usuarioId], references: [id])
  criadoEm DateTime @default(now())

  nfes       Nfe[]
  transacoes TransacaoBancaria[]
  compras    Compra[]
  despesas   Despesa[]
  lancamentos LancamentoFinanceiro[]
}

model Nfe {
  id               String   @id @default(cuid())
  clienteId        String
  cliente          Cliente  @relation(fields: [clienteId], references: [id])
  chaveAcesso      String   @unique
  cnpjEmitente     String
  cnpjDestinatario String
  valorTotal       Decimal
  dataEmissao      DateTime
  cfop             String
  tipo             String   // "entrada" | "saida"
  status           String   // "ativa" | "cancelada" | "denegada"
  xmlRaw           String?
  itens            NfeItem[]
  criadoEm        DateTime @default(now())
}

model NfeItem {
  id          String  @id @default(cuid())
  nfeId       String
  nfe         Nfe     @relation(fields: [nfeId], references: [id])
  descricao   String
  cfop        String
  ncm         String?
  quantidade  Decimal
  valorUnit   Decimal
  valorTotal  Decimal
}

model TransacaoBancaria {
  id          String   @id @default(cuid())
  clienteId   String
  cliente     Cliente  @relation(fields: [clienteId], references: [id])
  data        DateTime
  descricao   String
  valor       Decimal  // positivo = entrada, negativo = saída
  tipo        String   // "credito" | "debito"
  categoria   String?  // classificação manual da transação
  nfeId       String?  // null até motor de cruzamento ser implementado
  criadoEm   DateTime @default(now())
}

model Compra {
  id          String   @id @default(cuid())
  clienteId   String
  cliente     Cliente  @relation(fields: [clienteId], references: [id])
  fornecedor  String
  valor       Decimal
  data        DateTime
  nfeId       String?
  temNota     Boolean  @default(false)
  criadoEm   DateTime @default(now())
}

model Despesa {
  id             String   @id @default(cuid())
  clienteId      String
  cliente        Cliente  @relation(fields: [clienteId], references: [id])
  descricao      String
  valor          Decimal
  data           DateTime
  temComprovante Boolean  @default(false)
  criadoEm      DateTime @default(now())
}

model LancamentoFinanceiro {
  id          String   @id @default(cuid())
  clienteId   String
  cliente     Cliente  @relation(fields: [clienteId], references: [id])
  mes         Int
  ano         Int
  tipo        String   // "receita" | "despesa" | "compra"
  categoria   String
  valor       Decimal
  origem      String   // "nfe" | "banco" | "manual"
  origemId    String?
  criadoEm   DateTime @default(now())
}
```

---

## Parser XML NF-e

**Biblioteca:** `fast-xml-parser`

**Campos extraídos:**

| Campo | Caminho no XML |
|-------|---------------|
| chaveAcesso | `infNFe[@Id]` → remove prefixo "NFe" |
| cnpjEmitente | `infNFe.emit.CNPJ` |
| cnpjDestinatario | `infNFe.dest.CNPJ` |
| valorTotal | `infNFe.total.ICMSTot.vNF` |
| dataEmissao | `infNFe.ide.dhEmi` ou `dEmi` |
| cfop | `infNFe.det[0].prod.CFOP` |
| status | `protNFe.infProt.cStat` (100=ativa, 101=cancelada, 110=denegada) |
| itens | array `infNFe.det[]` |

**Regras de negócio:**
- `cnpjEmitente === cnpjCliente` → tipo `"saida"` (venda); caso contrário → `"entrada"` (compra)
- Chave duplicada → retorna alerta `"nfe_duplicada"` sem salvar
- NF cancelada (`cStat=101`) → salva com `status="cancelada"`, **não** cria `LancamentoFinanceiro`
- Ao salvar NF ativa → cria automaticamente `LancamentoFinanceiro` com `origem="nfe"`
- `xmlRaw` armazena o XML original para reprocessamento futuro

---

## Endpoint de Upload NF-e

```
POST /api/cumplice/nfe
Content-Type: multipart/form-data
Authorization: Cookie JWT

Body:
  - arquivo: File (XML)
  - clienteId: string

Response 200:
  { nfe: NfeObject, alertas: string[] }

Response 409:
  { error: "nfe_duplicada", chaveAcesso: string }
```

---

## Auth e Client Selector

**Auth:** JWT em httpOnly cookie (idêntico ao perdcomp-control)

```
POST /api/auth/login   → valida email+senha → seta cookie JWT
GET  /api/auth/me      → retorna usuario + lista de clientes
POST /api/auth/logout  → limpa cookie
```

**ClienteContext (frontend):**
- Persiste `clienteAtivo` no `localStorage`
- Todos os hooks de dados têm `clienteAtivo.id` como `queryKey` → troca de cliente dispara refetch automático

**Middleware `validarCliente` (backend):**
```typescript
// Verifica que clienteId da query pertence ao usuarioId do JWT
const cliente = await prisma.cliente.findFirst({
  where: { id: req.query.clienteId, usuarioId: req.user.id }
})
if (!cliente) return res.status(403).json({ error: 'Acesso negado' })
```

---

## KPIs Clicáveis (Dashboard Cúmplice)

Cada card do dashboard é um link real com filtros pré-aplicados via URL params:

| KPI | Rota destino | Filtro |
|-----|-------------|--------|
| Compras sem nota | `/cumplice/compras?temNota=false` | temNota=false |
| Receita não declarada | `/cumplice/banco?tipo=credito&nfeId=null` | créditos sem NF vinculada |
| Despesas sem comprovante | `/cumplice/despesas?temComprovante=false` | temComprovante=false |
| Lucro do mês | `/cumplice/dre?mes=atual` | mês corrente |

---

## DRE Simplificado

**Endpoint:** `GET /api/cumplice/dre?clienteId=&mes=&ano=`

**Resposta:**
```json
{
  "receitaTotal": 120000,
  "totalCompras": 45000,
  "totalDespesas": 18000,
  "lucroBruto": 57000,
  "margem": 47.5
}
```

Calculado via agregação dos `LancamentoFinanceiro` do período.

---

## Sidebar — Módulos

```typescript
const MODULOS = [
  { label: 'CRM',        icon: 'Users',      path: '/crm',       ativo: true },
  { label: 'Cúmplice',   icon: 'Calculator', path: '/cumplice',  ativo: true },
  { label: 'PERDCOMP',   icon: 'FileText',   path: '/perdcomp',  ativo: false }, // em breve
  { label: 'FiscoCheck', icon: 'Search',     path: '/fiscocheck',ativo: false }, // em breve
]
```

Módulos `ativo: false` → `opacity-50`, tooltip `"Em breve"`, não clicáveis.

---

## O que está fora do escopo deste ciclo

- Parser OFX/CSV bancário
- Motor de cruzamento NF × Banco (match por valor ±2% + janela ±3 dias)
- Módulos PERDCOMP e FiscoCheck integrados
- Multi-tenant (vários escritórios) — arquitetura atual suporta um escritório
- Alertas automáticos push/email
