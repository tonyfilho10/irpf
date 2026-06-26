# CSHUB Gestão — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrar 6 módulos de gestão (Novas Dez, Tarefas, OKRs, Rituais, Backlog, Indicadores) no app Next.js `contabilcshub` como rotas protegidas ao cargo SOCIO.

**Architecture:** Novo route group `(gestao)` dentro de `src/app/(dashboard)/`, com layout guard client-side que redireciona não-SOCIO. API routes seguem o padrão existente (Supabase client). Novos modelos definidos em Prisma schema para migrations, mas queries feitas via Supabase client nas API routes.

**Tech Stack:** Next.js 14 App Router, Supabase (auth + data), Prisma (migrations only), Shadcn UI, TypeScript, sonner (toasts), Lucide icons.

**Repo:** `tonyfilho10/contabilcshub` — clonar localmente antes de começar.

---

## Task 1: Cargo SOCIO — Schema + Permissões

**Files:**
- Modify: `prisma/schema.prisma` (enum Cargo)
- Modify: `src/lib/permissoes.ts`
- Modify: `src/lib/use-current-user.ts`

- [ ] **1.1** Abrir `prisma/schema.prisma` e adicionar `SOCIO` ao enum `Cargo`:

```prisma
enum Cargo {
  AUXILIAR
  ASSISTENTE
  ANALISTA
  COORDENADOR
  CONSULTOR
  AUDITOR
  SOCIO
}
```

- [ ] **1.2** Abrir `src/lib/permissoes.ts` e adicionar o tipo e permissões de SOCIO:

```typescript
export type Cargo =
  | "AUXILIAR"
  | "ASSISTENTE"
  | "ANALISTA"
  | "COORDENADOR"
  | "CONSULTOR"
  | "AUDITOR"
  | "SOCIO"

// Adicionar ao objeto PERMISSOES:
SOCIO: {
  pops:      { visualizar: true, criar: true, editar: true, excluir: true, aprovar: true, publicar: true },
  anotacoes: { criar: true, editar: true, excluir: true },
  admin:     { verUsuarios: true, criarUsuario: true, editarUsuario: true, excluirUsuario: true, gerenciarCargos: true },
},

// Adicionar ao CARGO_CONFIG:
SOCIO: { label: "Sócio", cor: "#C9A84C", descricao: "Acesso total ao sistema e módulos de gestão" },

// Adicionar ao CARGOS_ORDENADOS:
// "SOCIO" no final do array
```

- [ ] **1.3** Adicionar helper `ehSocio` em `src/lib/use-current-user.ts`:

```typescript
export function ehSocio(cargo: Cargo | undefined): boolean {
  return cargo === "SOCIO"
}
```

- [ ] **1.4** Commit:
```bash
git add prisma/schema.prisma src/lib/permissoes.ts src/lib/use-current-user.ts
git commit -m "feat: adiciona cargo SOCIO com acesso total"
```

---

## Task 2: Novos modelos Prisma (schema)

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **2.1** Adicionar os 10 novos modelos ao final de `prisma/schema.prisma`:

```prisma
model Reuniao {
  id          String    @id @default(cuid())
  tema        String
  status      String    @default("ABERTA")
  criadoEm   DateTime  @default(now())
  encerradoEm DateTime?
  decisoes    Decisao[]

  @@map("reunioes")
}

model Decisao {
  id            String   @id @default(cuid())
  reuniaoId     String
  reuniao       Reuniao  @relation(fields: [reuniaoId], references: [id], onDelete: Cascade)
  descricao     String
  responsavelId String
  prazo         DateTime
  contexto      String
  status        String   @default("PENDENTE")
  criadoEm     DateTime @default(now())
  tarefas       Tarefa[]

  @@map("decisoes")
}

model Tarefa {
  id                String   @id @default(cuid())
  decisaoId         String?
  decisao           Decisao? @relation(fields: [decisaoId], references: [id], onDelete: SetNull)
  descricao         String
  responsavelId     String
  prazo             DateTime
  contexto          String
  status            String   @default("RECEBIDO")
  motivoTravado     String?
  leituraConfirmada Boolean  @default(false)
  criadoPor         String
  criadoEm         DateTime @default(now())
  atualizadoEm     DateTime @updatedAt

  @@map("tarefas")
}

model Okr {
  id            String      @id @default(cuid())
  titulo        String
  tipo          String
  cluster       String?
  responsavelId String
  ciclo         String
  progresso     Int         @default(0)
  status        String      @default("NO_PRAZO")
  keyResults    KeyResult[]
  criadoEm     DateTime    @default(now())

  @@map("okrs")
}

model KeyResult {
  id        String @id @default(cuid())
  okrId     String
  okr       Okr    @relation(fields: [okrId], references: [id], onDelete: Cascade)
  descricao String
  meta      Float
  atual     Float  @default(0)
  unidade   String

  @@map("key_results")
}

model Ritual {
  id               String       @id @default(cuid())
  nome             String
  frequencia       String
  duracaoMin       Int
  facilitadorId    String
  participantesIds String[]
  ocorrencias      Ocorrencia[]
  criadoEm        DateTime     @default(now())

  @@map("rituais")
}

model Ocorrencia {
  id            String   @id @default(cuid())
  ritualId      String
  ritual        Ritual   @relation(fields: [ritualId], references: [id], onDelete: Cascade)
  data          DateTime
  ata           String?
  facilitadorId String?
  criadoEm     DateTime @default(now())

  @@map("ocorrencias")
}

model Backlog {
  id            String   @id @default(cuid())
  nome          String
  descricao     String?
  area          String
  prioridade    String
  status        String   @default("BACKLOG")
  responsavelId String?
  criadoEm     DateTime @default(now())
  atualizadoEm DateTime @updatedAt

  @@map("backlog")
}

model Indicador {
  id            String    @id @default(cuid())
  nome          String
  cluster       String
  responsavelId String
  meta          Float
  unidade       String
  medicoes      Medicao[]
  criadoEm     DateTime  @default(now())

  @@map("indicadores")
}

model Medicao {
  id            String    @id @default(cuid())
  indicadorId   String
  indicador     Indicador @relation(fields: [indicadorId], references: [id], onDelete: Cascade)
  valor         Float
  data          DateTime
  atualizadoPor String
  criadoEm     DateTime  @default(now())

  @@map("medicoes")
}
```

- [ ] **2.2** Rodar migration:
```bash
npx prisma migrate dev --name gestao_modulos
```
Expected: migration criada em `prisma/migrations/` e tabelas criadas no Supabase.

- [ ] **2.3** Commit:
```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "feat: schema Prisma para os 6 módulos de gestão"
```

---

## Task 3: Seed dos rituais pré-cadastrados

**Files:**
- Create: `prisma/seed-rituais.ts`

- [ ] **3.1** Criar `prisma/seed-rituais.ts`:

```typescript
import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const rituais = [
  { nome: "Daily", frequencia: "DIARIO", duracaoMin: 15, facilitadorId: null, participantesIds: [] },
  { nome: "Novas Dez", frequencia: "DIARIO", duracaoMin: 60, facilitadorId: null, participantesIds: [] },
  { nome: "Reunião de Líderes", frequencia: "SEMANAL", duracaoMin: 60, facilitadorId: null, participantesIds: [] },
  { nome: "Caso da Semana", frequencia: "QUINZENAL", duracaoMin: 30, facilitadorId: null, participantesIds: [] },
  { nome: "Café com CEO", frequencia: "MENSAL", duracaoMin: 60, facilitadorId: null, participantesIds: [] },
  { nome: "Café com Assessorias", frequencia: "MENSAL", duracaoMin: 45, facilitadorId: null, participantesIds: [] },
  { nome: "Café com Processo", frequencia: "MENSAL", duracaoMin: 45, facilitadorId: null, participantesIds: [] },
  { nome: "Café com Reforma Tributária", frequencia: "MENSAL", duracaoMin: 60, facilitadorId: null, participantesIds: [] },
  { nome: "RMR — Revisão Mensal de Resultados", frequencia: "MENSAL", duracaoMin: 120, facilitadorId: null, participantesIds: [] },
  { nome: "Revisão Estratégica", frequencia: "TRIMESTRAL", duracaoMin: 120, facilitadorId: null, participantesIds: [] },
]

async function seed() {
  const { error } = await supabase.from("rituais").insert(
    rituais.map(r => ({ ...r, facilitadorId: r.facilitadorId ?? "00000000-0000-0000-0000-000000000000" }))
  )
  if (error) { console.error(error); process.exit(1) }
  console.log("✅ 10 rituais inseridos")
}

seed()
```

> Nota: substitua `facilitadorId` pelo UUID real de Tony/Fabrício antes de rodar.

- [ ] **3.2** Rodar seed:
```bash
npx tsx prisma/seed-rituais.ts
```

- [ ] **3.3** Commit:
```bash
git add prisma/seed-rituais.ts
git commit -m "feat: seed dos 10 rituais pré-cadastrados"
```

---

## Task 4: Route group (gestao) + Guard + Sidebar

**Files:**
- Create: `src/app/(dashboard)/(gestao)/layout.tsx`
- Modify: `src/components/app-sidebar.tsx`

- [ ] **4.1** Criar `src/app/(dashboard)/(gestao)/layout.tsx`:

```typescript
"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useCurrentUser } from "@/lib/use-current-user"
import { ehSocio } from "@/lib/use-current-user"
import { Loader2 } from "lucide-react"

export default function GestaoLayout({ children }: { children: React.ReactNode }) {
  const user = useCurrentUser()
  const router = useRouter()

  useEffect(() => {
    if (user === null) router.replace("/login")
    if (user && !ehSocio(user.cargo)) router.replace("/dashboard")
  }, [user, router])

  if (user === undefined) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!ehSocio(user?.cargo)) return null

  return <>{children}</>
}
```

- [ ] **4.2** Adicionar seção "Gestão" na sidebar em `src/components/app-sidebar.tsx`.

Após os imports existentes, adicionar:
```typescript
import {
  Calendar,
  CheckSquare,
  Target,
  RefreshCw,
  List,
  BarChart2,
  Briefcase,
} from "lucide-react"
import { ehSocio } from "@/lib/use-current-user"
```

Dentro da função `AppSidebar`, após `const isAdmin = podeVerAdmin(currentUser?.cargo)` adicionar:
```typescript
const isSocio = ehSocio(currentUser?.cargo)

const gestaoItens = [
  { id: "gestao-home",        label: "Visão do Dia",  icon: Briefcase,    href: "/gestao",             match: ["/gestao"] },
  { id: "novas-dez",          label: "Novas Dez",     icon: Calendar,     href: "/gestao/novas-dez",   match: ["/gestao/novas-dez"] },
  { id: "gestao-tarefas",     label: "Tarefas",       icon: CheckSquare,  href: "/gestao/tarefas",     match: ["/gestao/tarefas"] },
  { id: "gestao-okrs",        label: "OKRs",          icon: Target,       href: "/gestao/okrs",        match: ["/gestao/okrs"] },
  { id: "gestao-rituais",     label: "Rituais",       icon: RefreshCw,    href: "/gestao/rituais",     match: ["/gestao/rituais"] },
  { id: "gestao-backlog",     label: "Backlog",       icon: List,         href: "/gestao/backlog",     match: ["/gestao/backlog"] },
  { id: "gestao-indicadores", label: "Indicadores",   icon: BarChart2,    href: "/gestao/indicadores", match: ["/gestao/indicadores"] },
]
```

No JSX, antes do `<SidebarSeparator />` final (antes de Configurações), adicionar:
```tsx
{isSocio && (
  <>
    <SidebarSeparator />
    <SidebarGroup className="px-1">
      <SidebarGroupLabel>Gestão</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {gestaoItens.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                render={<Link href={item.href} />}
                isActive={isActive(item.match)}
                tooltip={item.label}
                className="font-semibold"
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  </>
)}
```

- [ ] **4.3** Criar página placeholder `/gestao/page.tsx` para testar o guard:

```typescript
// src/app/(dashboard)/(gestao)/gestao/page.tsx
import { PageHeader } from "@/components/page-header"

export default function GestaoHomePage() {
  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Gestão"
        breadcrumbs={[{ label: "CSHUB", href: "/dashboard" }, { label: "Gestão" }]}
      />
      <main className="flex-1 p-6">
        <p className="text-muted-foreground">Módulos de gestão disponíveis na sidebar.</p>
      </main>
    </div>
  )
}
```

- [ ] **4.4** Testar no browser: login com conta SOCIO → sidebar mostra seção Gestão. Login com outro cargo → `/gestao` redireciona para `/dashboard`.

- [ ] **4.5** Commit:
```bash
git add src/app/\(dashboard\)/\(gestao\)/ src/components/app-sidebar.tsx
git commit -m "feat: route group gestao com guard SOCIO + sidebar"
```

---

## Task 5: API Routes — Novas Dez (Reuniões + Decisões)

**Files:**
- Create: `src/app/api/gestao/reunioes/route.ts`
- Create: `src/app/api/gestao/reunioes/[id]/route.ts`
- Create: `src/app/api/gestao/reunioes/[id]/decisoes/route.ts`
- Create: `src/app/api/gestao/reunioes/[id]/encerrar/route.ts`

- [ ] **5.1** Criar `src/app/api/gestao/reunioes/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET() {
  const sb = createServiceClient()
  const { data, error } = await sb
    .from("reunioes")
    .select("*, decisoes(*)")
    .order("criadoEm", { ascending: false })
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data ?? [])
}

export async function POST(req: NextRequest) {
  const { tema } = await req.json()
  if (!tema?.trim()) return jsonRes({ error: "Tema obrigatório" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb
    .from("reunioes")
    .insert({ tema: tema.trim(), status: "ABERTA" })
    .select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}
```

- [ ] **5.2** Criar `src/app/api/gestao/reunioes/[id]/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { data, error } = await sb
    .from("reunioes")
    .select("*, decisoes(*)")
    .eq("id", id)
    .single()
  if (error) return jsonRes({ error: error.message }, 404)
  return jsonRes(data)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from("reunioes").delete().eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **5.3** Criar `src/app/api/gestao/reunioes/[id]/decisoes/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: reuniaoId } = await params
  const { descricao, responsavelId, prazo, contexto } = await req.json()
  if (!descricao?.trim()) return jsonRes({ error: "Descrição obrigatória" }, 400)
  if (!responsavelId)     return jsonRes({ error: "Responsável obrigatório" }, 400)
  if (!prazo)             return jsonRes({ error: "Prazo obrigatório" }, 400)
  if (!contexto?.trim())  return jsonRes({ error: "Contexto obrigatório" }, 400)

  const sb = createServiceClient()
  const { data, error } = await sb
    .from("decisoes")
    .insert({ reuniaoId, descricao: descricao.trim(), responsavelId, prazo, contexto: contexto.trim() })
    .select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { searchParams } = new URL(req.url)
  const decisaoId = searchParams.get("decisaoId")
  if (!decisaoId) return jsonRes({ error: "decisaoId obrigatório" }, 400)
  const sb = createServiceClient()
  const { error } = await sb.from("decisoes").delete().eq("id", decisaoId)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **5.4** Criar `src/app/api/gestao/reunioes/[id]/encerrar/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()

  // Verificar que há ao menos 1 decisão
  const { data: decisoes } = await sb.from("decisoes").select("id, responsavelId, descricao, prazo, contexto").eq("reuniaoId", id)
  if (!decisoes?.length) return jsonRes({ error: "Adicione ao menos uma decisão antes de encerrar" }, 400)

  // Criar tarefa para cada decisão
  const tarefas = decisoes.map(d => ({
    decisaoId: d.id,
    descricao: d.descricao,
    responsavelId: d.responsavelId,
    prazo: d.prazo,
    contexto: d.contexto,
    status: "RECEBIDO",
    criadoPor: "sistema",
    leituraConfirmada: false,
  }))
  const { error: tarefaErr } = await sb.from("tarefas").insert(tarefas)
  if (tarefaErr) return jsonRes({ error: tarefaErr.message }, 500)

  // Encerrar reunião
  const { error } = await sb
    .from("reunioes")
    .update({ status: "ENCERRADA", encerradoEm: new Date().toISOString() })
    .eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)

  return jsonRes({ ok: true })
}
```

- [ ] **5.5** Commit:
```bash
git add src/app/api/gestao/
git commit -m "feat: API routes Novas Dez (reunioes + decisoes + encerrar)"
```

---

## Task 6: Pages — Novas Dez

**Files:**
- Create: `src/app/(dashboard)/(gestao)/gestao/novas-dez/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/novas-dez/nova/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/novas-dez/[id]/page.tsx`
- Create: `src/components/gestao/timer-bloco.tsx`

- [ ] **6.1** Criar componente de timer `src/components/gestao/timer-bloco.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Play, Pause, SkipForward } from "lucide-react"

const BLOCOS = [
  { nome: "Travado",    minutos: 10, descricao: "Cada sócio traz 1 impedimento" },
  { nome: "Tema do Dia", minutos: 25, descricao: "Conversa estruturada" },
  { nome: "Decisões",   minutos: 15, descricao: "Definir: o quê / quem / prazo / contexto" },
  { nome: "Delegação",  minutos: 10, descricao: "Registrar e enviar para responsáveis" },
]

export function TimerBloco() {
  const [blocoIdx, setBlocoIdx] = useState(0)
  const [segundos, setSegundos] = useState(BLOCOS[0].minutos * 60)
  const [rodando, setRodando] = useState(false)

  const bloco = BLOCOS[blocoIdx]

  useEffect(() => {
    setSegundos(bloco.minutos * 60)
    setRodando(false)
  }, [blocoIdx, bloco.minutos])

  useEffect(() => {
    if (!rodando) return
    const id = setInterval(() => setSegundos(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [rodando])

  const mm = String(Math.floor(segundos / 60)).padStart(2, "0")
  const ss = String(segundos % 60).padStart(2, "0")
  const progresso = ((bloco.minutos * 60 - segundos) / (bloco.minutos * 60)) * 100

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Bloco {blocoIdx + 1}/{BLOCOS.length}</p>
          <h3 className="font-semibold">{bloco.nome}</h3>
          <p className="text-xs text-muted-foreground">{bloco.descricao}</p>
        </div>
        <div className="text-3xl font-mono font-bold">{mm}:{ss}</div>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary transition-all" style={{ width: `${progresso}%` }} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setRodando(r => !r)}>
          {rodando ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {rodando ? "Pausar" : "Iniciar"}
        </Button>
        {blocoIdx < BLOCOS.length - 1 && (
          <Button size="sm" variant="ghost" onClick={() => setBlocoIdx(i => i + 1)}>
            <SkipForward className="h-4 w-4 mr-1" />Próximo bloco
          </Button>
        )}
        <div className="ml-auto flex gap-1">
          {BLOCOS.map((b, i) => (
            <Badge
              key={i}
              variant={i === blocoIdx ? "default" : i < blocoIdx ? "secondary" : "outline"}
              className="cursor-pointer text-[10px]"
              onClick={() => setBlocoIdx(i)}
            >
              {b.nome}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **6.2** Criar `src/app/(dashboard)/(gestao)/gestao/novas-dez/page.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Calendar, Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface Reuniao { id: string; tema: string; status: string; criadoEm: string; decisoes: { id: string }[] }

const TEMAS: Record<number, string> = {
  1: "Gestão e Governança", 2: "Comercial e Marketing", 3: "Pessoas",
  4: "Operação e Onboarding", 5: "Revisão da Semana",
}

export default function NovasDezPage() {
  const [reunioes, setReunioes] = useState<Reuniao[]>([])
  const [loading, setLoading] = useState(true)

  const carregarReunioes = async () => {
    setLoading(true)
    const res = await fetch("/api/gestao/reunioes")
    const data = await res.json()
    setReunioes(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  useEffect(() => { carregarReunioes() }, [])

  const temaHoje = TEMAS[new Date().getDay()] ?? "Revisão da Semana"

  async function iniciarReuniao() {
    const res = await fetch("/api/gestao/reunioes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tema: temaHoje }),
    })
    if (!res.ok) { toast.error("Erro ao iniciar reunião"); return }
    const reuniao = await res.json()
    window.location.href = `/gestao/novas-dez/${reuniao.id}`
  }

  async function excluir(id: string) {
    await fetch(`/api/gestao/reunioes/${id}`, { method: "DELETE" })
    toast.success("Reunião excluída")
    carregarReunioes()
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Novas Dez"
        breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Novas Dez" }]}
      >
        <Button size="sm" onClick={iniciarReuniao}>
          <Plus className="h-4 w-4 mr-1" />Iniciar reunião de hoje
        </Button>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 space-y-4">
        <div className="border rounded-lg p-3 bg-muted/30">
          <p className="text-xs text-muted-foreground">Tema de hoje</p>
          <p className="font-semibold">{temaHoje}</p>
        </div>
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : reunioes.length === 0 ? (
          <Card><CardContent className="py-16 text-center text-muted-foreground">
            <Calendar className="h-10 w-10 mx-auto mb-3 opacity-25" />
            <p>Nenhuma reunião ainda. Inicie a primeira!</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-2">
            {reunioes.map(r => (
              <Card key={r.id} className="hover:border-primary/30 transition-all">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{r.tema}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(r.criadoEm))}
                      {" · "}{r.decisoes.length} decisão(ões)
                    </p>
                  </div>
                  <Badge variant={r.status === "ABERTA" ? "default" : "secondary"}>{r.status}</Badge>
                  <Link href={`/gestao/novas-dez/${r.id}`} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
                    Abrir
                  </Link>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => excluir(r.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
```

- [ ] **6.3** Criar `src/app/(dashboard)/(gestao)/gestao/novas-dez/[id]/page.tsx`:

```typescript
"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TimerBloco } from "@/components/gestao/timer-bloco"
import { Trash2, Plus, Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

interface Profile { id: string; nome: string }
interface Decisao { id: string; descricao: string; responsavelId: string; prazo: string; contexto: string }
interface Reuniao { id: string; tema: string; status: string; decisoes: Decisao[] }

export default function ReuniaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [reuniao, setReuniao] = useState<Reuniao | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [encerrando, setEncerrando] = useState(false)
  const [form, setForm] = useState({ descricao: "", responsavelId: "", prazo: "", contexto: "" })

  const carregar = async () => {
    const [rRes, pRes] = await Promise.all([
      fetch(`/api/gestao/reunioes/${id}`),
      fetch("/api/perfis"),
    ])
    setReuniao(await rRes.json())
    setProfiles(await pRes.json())
    setLoading(false)
  }

  useEffect(() => { carregar() }, [id])

  async function addDecisao() {
    if (!form.contexto.trim()) { toast.error("Contexto é obrigatório"); return }
    const res = await fetch(`/api/gestao/reunioes/${id}/decisoes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    if (!res.ok) { const e = await res.json(); toast.error(e.error); return }
    toast.success("Decisão adicionada")
    setForm({ descricao: "", responsavelId: "", prazo: "", contexto: "" })
    carregar()
  }

  async function removeDecisao(decisaoId: string) {
    await fetch(`/api/gestao/reunioes/${id}/decisoes?decisaoId=${decisaoId}`, { method: "DELETE" })
    carregar()
  }

  async function encerrar() {
    if (!reuniao?.decisoes.length) { toast.error("Adicione ao menos uma decisão"); return }
    setEncerrando(true)
    const res = await fetch(`/api/gestao/reunioes/${id}/encerrar`, { method: "POST" })
    if (!res.ok) { const e = await res.json(); toast.error(e.error); setEncerrando(false); return }
    toast.success("Reunião encerrada! Tarefas criadas e enviadas.")
    router.push("/gestao/novas-dez")
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
  if (!reuniao) return <div className="p-6 text-muted-foreground">Reunião não encontrada.</div>

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title={`Novas Dez — ${reuniao.tema}`}
        breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Novas Dez", href: "/gestao/novas-dez" }, { label: reuniao.tema }]}
      >
        {reuniao.status === "ABERTA" && (
          <Button size="sm" onClick={encerrar} disabled={encerrando || !reuniao.decisoes.length}>
            {encerrando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
            Encerrar reunião
          </Button>
        )}
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 space-y-6 max-w-3xl">
        {reuniao.status === "ABERTA" && <TimerBloco />}

        {/* Decisões existentes */}
        <Card>
          <CardHeader><CardTitle className="text-base">Decisões ({reuniao.decisoes.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {reuniao.decisoes.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma decisão ainda.</p>
            )}
            {reuniao.decisoes.map(d => {
              const resp = profiles.find(p => p.id === d.responsavelId)
              return (
                <div key={d.id} className="flex items-start gap-2 p-2 border rounded-md">
                  <div className="flex-1 text-sm">
                    <p className="font-medium">{d.descricao}</p>
                    <p className="text-xs text-muted-foreground">
                      {resp?.nome ?? d.responsavelId} · prazo: {new Intl.DateTimeFormat("pt-BR").format(new Date(d.prazo))}
                    </p>
                    <p className="text-xs text-muted-foreground italic">{d.contexto}</p>
                  </div>
                  {reuniao.status === "ABERTA" && (
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive shrink-0" onClick={() => removeDecisao(d.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Formulário nova decisão */}
        {reuniao.status === "ABERTA" && (
          <Card>
            <CardHeader><CardTitle className="text-base">Nova Decisão</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="O quê? (ação clara em uma linha)" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} />
              <select
                className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                value={form.responsavelId}
                onChange={e => setForm(f => ({ ...f, responsavelId: e.target.value }))}
              >
                <option value="">Quem? (responsável)</option>
                {profiles.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
              <Input type="date" value={form.prazo} onChange={e => setForm(f => ({ ...f, prazo: e.target.value }))} />
              <Textarea
                placeholder="Contexto (obrigatório) — por que isso importa?"
                value={form.contexto}
                onChange={e => setForm(f => ({ ...f, contexto: e.target.value }))}
                rows={2}
              />
              <Button size="sm" onClick={addDecisao} disabled={!form.descricao || !form.responsavelId || !form.prazo || !form.contexto}>
                <Plus className="h-4 w-4 mr-1" />Adicionar decisão
              </Button>
            </CardContent>
          </Card>
        )}

        {reuniao.status === "ENCERRADA" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground border rounded-md p-3">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            Reunião encerrada. Tarefas delegadas automaticamente.
          </div>
        )}
      </main>
    </div>
  )
}
```

- [ ] **6.4** Commit:
```bash
git add src/app/\(dashboard\)/\(gestao\)/gestao/novas-dez/ src/components/gestao/
git commit -m "feat: páginas Novas Dez (lista + reunião com timer + decisões)"
```

---

## Task 7: API Routes — Tarefas

**Files:**
- Create: `src/app/api/gestao/tarefas/route.ts`
- Create: `src/app/api/gestao/tarefas/[id]/route.ts`

- [ ] **7.1** Criar `src/app/api/gestao/tarefas/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const responsavelId = searchParams.get("responsavelId")

  const sb = createServiceClient()
  let query = sb.from("tarefas").select("*").order("prazo", { ascending: true })
  if (responsavelId) query = query.eq("responsavelId", responsavelId)

  const { data, error } = await query
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data ?? [])
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { descricao, responsavelId, prazo, contexto, decisaoId } = body
  if (!descricao?.trim()) return jsonRes({ error: "Descrição obrigatória" }, 400)
  if (!responsavelId)     return jsonRes({ error: "Responsável obrigatório" }, 400)
  if (!prazo)             return jsonRes({ error: "Prazo obrigatório" }, 400)
  if (!contexto?.trim())  return jsonRes({ error: "Contexto obrigatório" }, 400)

  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()

  const sbs = createServiceClient()
  const { data, error } = await sbs
    .from("tarefas")
    .insert({ descricao: descricao.trim(), responsavelId, prazo, contexto: contexto.trim(), decisaoId: decisaoId ?? null, criadoPor: user?.id ?? "sistema" })
    .select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}
```

- [ ] **7.2** Criar `src/app/api/gestao/tarefas/[id]/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { data, error } = await sb.from("tarefas").select("*").eq("id", id).single()
  if (error) return jsonRes({ error: error.message }, 404)
  return jsonRes(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const campos: Record<string, unknown> = {}
  if (body.status !== undefined)            campos.status = body.status
  if (body.motivoTravado !== undefined)     campos.motivoTravado = body.motivoTravado
  if (body.leituraConfirmada !== undefined) campos.leituraConfirmada = body.leituraConfirmada
  if (body.descricao !== undefined)         campos.descricao = body.descricao
  if (body.responsavelId !== undefined)     campos.responsavelId = body.responsavelId
  if (body.prazo !== undefined)             campos.prazo = body.prazo
  if (body.contexto !== undefined)          campos.contexto = body.contexto

  const sb = createServiceClient()
  const { data, error } = await sb.from("tarefas").update(campos).eq("id", id).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from("tarefas").delete().eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **7.3** Commit:
```bash
git add src/app/api/gestao/tarefas/
git commit -m "feat: API routes tarefas (CRUD completo)"
```

---

## Task 8: Pages — Tarefas

**Files:**
- Create: `src/app/(dashboard)/(gestao)/gestao/tarefas/page.tsx` (visão sócios)
- Create: `src/app/(dashboard)/(gestao)/gestao/tarefas/nova/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/tarefas/[id]/page.tsx`

- [ ] **8.1** Criar `src/app/(dashboard)/(gestao)/gestao/tarefas/page.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, AlertTriangle, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface Tarefa { id: string; descricao: string; responsavelId: string; prazo: string; status: string; motivoTravado: string | null; leituraConfirmada: boolean }
interface Profile { id: string; nome: string }

const STATUS_BADGE: Record<string, string> = {
  RECEBIDO: "secondary", ANDAMENTO: "outline", CONCLUIDO: "default", TRAVADO: "destructive",
}

export default function TarefasSociosPage() {
  const [tarefas, setTarefas] = useState<Tarefa[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [filtroStatus, setFiltroStatus] = useState("")
  const [filtroResp, setFiltroResp] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([fetch("/api/gestao/tarefas"), fetch("/api/perfis")]).then(async ([t, p]) => {
      setTarefas(await t.json())
      setProfiles(await p.json())
      setLoading(false)
    })
  }, [])

  const filtradas = tarefas.filter(t =>
    (!filtroStatus || t.status === filtroStatus) &&
    (!filtroResp || t.responsavelId === filtroResp)
  )

  const hoje = new Date().toISOString().split("T")[0]
  const vencida = (t: Tarefa) => t.prazo < hoje && t.status !== "CONCLUIDO"

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Tarefas" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Tarefas" }]}>
        <Link href="/gestao/tarefas/nova" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="h-4 w-4 mr-1" />Nova tarefa
        </Link>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 space-y-4">
        {/* Filtros */}
        <div className="flex gap-2 flex-wrap">
          <select className="border rounded-md px-2 py-1.5 text-sm bg-background" value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
            <option value="">Todos os status</option>
            {["RECEBIDO","ANDAMENTO","CONCLUIDO","TRAVADO"].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="border rounded-md px-2 py-1.5 text-sm bg-background" value={filtroResp} onChange={e => setFiltroResp(e.target.value)}>
            <option value="">Todos os responsáveis</option>
            {profiles.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-2">
            {filtradas.map(t => {
              const resp = profiles.find(p => p.id === t.responsavelId)
              const eVencida = vencida(t)
              return (
                <Card key={t.id} className={cn("transition-all", eVencida && "border-destructive/50", t.status === "TRAVADO" && "border-orange-500/50")}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {(eVencida || t.status === "TRAVADO") && <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                        <p className="font-medium text-sm truncate">{t.descricao}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {resp?.nome} · prazo: {new Intl.DateTimeFormat("pt-BR").format(new Date(t.prazo))}
                        {t.motivoTravado && ` · ${t.motivoTravado}`}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[t.status] as "default" | "secondary" | "outline" | "destructive"}>{t.status}</Badge>
                    <Link href={`/gestao/tarefas/${t.id}`} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
                      Ver
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
            {filtradas.length === 0 && <p className="text-center text-muted-foreground py-10">Nenhuma tarefa encontrada.</p>}
          </div>
        )}
      </main>
    </div>
  )
}
```

- [ ] **8.2** Criar `src/app/(dashboard)/(gestao)/gestao/tarefas/nova/page.tsx`:

```typescript
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

interface Profile { id: string; nome: string }

export default function NovaTarefaPage() {
  const router = useRouter()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [salvando, setSalvando] = useState(false)
  const [form, setForm] = useState({ descricao: "", responsavelId: "", prazo: "", contexto: "" })

  useEffect(() => {
    fetch("/api/perfis").then(r => r.json()).then(setProfiles)
  }, [])

  async function salvar() {
    if (!form.contexto.trim()) { toast.error("Contexto é obrigatório"); return }
    setSalvando(true)
    const res = await fetch("/api/gestao/tarefas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    if (!res.ok) { const e = await res.json(); toast.error(e.error); setSalvando(false); return }
    toast.success("Tarefa criada")
    router.push("/gestao/tarefas")
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Nova Tarefa" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Tarefas", href: "/gestao/tarefas" }, { label: "Nova" }]} />
      <main className="flex-1 p-4 md:p-6 max-w-xl">
        <Card>
          <CardHeader><CardTitle className="text-base">Criar tarefa avulsa</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="O quê? (ação clara em uma linha)" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} />
            <select className="w-full border rounded-md px-3 py-2 text-sm bg-background" value={form.responsavelId} onChange={e => setForm(f => ({ ...f, responsavelId: e.target.value }))}>
              <option value="">Quem? (responsável)</option>
              {profiles.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
            <Input type="date" value={form.prazo} onChange={e => setForm(f => ({ ...f, prazo: e.target.value }))} />
            <Textarea placeholder="Contexto (obrigatório) — por que isso importa?" value={form.contexto} onChange={e => setForm(f => ({ ...f, contexto: e.target.value }))} rows={3} />
            <Button onClick={salvar} disabled={salvando || !form.descricao || !form.responsavelId || !form.prazo || !form.contexto}>
              {salvando && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Criar tarefa
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
```

- [ ] **8.3** Criar `src/app/(dashboard)/(gestao)/gestao/tarefas/[id]/page.tsx` (detalhe + edição):

```typescript
"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Loader2, Trash2, Save } from "lucide-react"

interface Tarefa { id: string; descricao: string; responsavelId: string; prazo: string; contexto: string; status: string; motivoTravado: string | null; leituraConfirmada: boolean }
interface Profile { id: string; nome: string }

export default function TarefaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [tarefa, setTarefa] = useState<Tarefa | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [form, setForm] = useState({ descricao: "", responsavelId: "", prazo: "", contexto: "", status: "", motivoTravado: "" })
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    Promise.all([fetch(`/api/gestao/tarefas/${id}`), fetch("/api/perfis")]).then(async ([t, p]) => {
      const tarefa = await t.json()
      setTarefa(tarefa)
      setForm({ descricao: tarefa.descricao, responsavelId: tarefa.responsavelId, prazo: tarefa.prazo?.split("T")[0] ?? "", contexto: tarefa.contexto, status: tarefa.status, motivoTravado: tarefa.motivoTravado ?? "" })
      setProfiles(await p.json())
    })
  }, [id])

  async function salvar() {
    if (form.status === "TRAVADO" && !form.motivoTravado.trim()) { toast.error("Informe o motivo do travamento"); return }
    setSalvando(true)
    const res = await fetch(`/api/gestao/tarefas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, motivoTravado: form.status === "TRAVADO" ? form.motivoTravado : null }),
    })
    if (!res.ok) { toast.error("Erro ao salvar"); setSalvando(false); return }
    toast.success("Salvo")
    setSalvando(false)
  }

  async function excluir() {
    await fetch(`/api/gestao/tarefas/${id}`, { method: "DELETE" })
    toast.success("Tarefa excluída")
    router.push("/gestao/tarefas")
  }

  if (!tarefa) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Tarefa" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Tarefas", href: "/gestao/tarefas" }, { label: tarefa.descricao.slice(0, 30) }]}>
        <Button size="sm" variant="destructive" onClick={excluir}><Trash2 className="h-4 w-4 mr-1" />Excluir</Button>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 max-w-xl space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2">Editar tarefa <Badge>{form.status}</Badge></CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder="O quê?" />
            <select className="w-full border rounded-md px-3 py-2 text-sm bg-background" value={form.responsavelId} onChange={e => setForm(f => ({ ...f, responsavelId: e.target.value }))}>
              {profiles.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
            <Input type="date" value={form.prazo} onChange={e => setForm(f => ({ ...f, prazo: e.target.value }))} />
            <Textarea value={form.contexto} onChange={e => setForm(f => ({ ...f, contexto: e.target.value }))} placeholder="Contexto" rows={2} />
            <select className="w-full border rounded-md px-3 py-2 text-sm bg-background" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {["RECEBIDO","ANDAMENTO","CONCLUIDO","TRAVADO"].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {form.status === "TRAVADO" && (
              <Textarea value={form.motivoTravado} onChange={e => setForm(f => ({ ...f, motivoTravado: e.target.value }))} placeholder="Motivo do travamento (obrigatório)" rows={2} />
            )}
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}Salvar
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
```

- [ ] **8.4** Commit:
```bash
git add src/app/\(dashboard\)/\(gestao\)/gestao/tarefas/
git commit -m "feat: páginas Tarefas (painel sócios + nova + detalhe/edição)"
```

---

## Task 9: OKRs (API + Pages)

**Files:**
- Create: `src/app/api/gestao/okrs/route.ts`
- Create: `src/app/api/gestao/okrs/[id]/route.ts`
- Create: `src/app/api/gestao/okrs/[id]/key-results/route.ts`
- Create: `src/app/(dashboard)/(gestao)/gestao/okrs/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/okrs/novo/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/okrs/[id]/page.tsx`

- [ ] **9.1** Criar `src/app/api/gestao/okrs/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET() {
  const sb = createServiceClient()
  const { data, error } = await sb.from("okrs").select("*, keyResults:key_results(*)").order("criadoEm", { ascending: false })
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data ?? [])
}

export async function POST(req: NextRequest) {
  const { titulo, tipo, cluster, responsavelId, ciclo } = await req.json()
  if (!titulo?.trim()) return jsonRes({ error: "Título obrigatório" }, 400)
  if (!tipo)           return jsonRes({ error: "Tipo obrigatório" }, 400)
  if (!responsavelId)  return jsonRes({ error: "Responsável obrigatório" }, 400)
  if (!ciclo?.trim())  return jsonRes({ error: "Ciclo obrigatório" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb.from("okrs").insert({ titulo: titulo.trim(), tipo, cluster: cluster ?? null, responsavelId, ciclo: ciclo.trim() }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}
```

- [ ] **9.2** Criar `src/app/api/gestao/okrs/[id]/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { data, error } = await sb.from("okrs").select("*, keyResults:key_results(*)").eq("id", id).single()
  if (error) return jsonRes({ error: error.message }, 404)
  return jsonRes(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const campos: Record<string, unknown> = {}
  if (body.progresso !== undefined) campos.progresso = body.progresso
  if (body.status !== undefined)    campos.status = body.status
  if (body.titulo !== undefined)    campos.titulo = body.titulo
  const sb = createServiceClient()
  const { data, error } = await sb.from("okrs").update(campos).eq("id", id).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from("okrs").delete().eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **9.3** Criar `src/app/api/gestao/okrs/[id]/key-results/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: okrId } = await params
  const { descricao, meta, unidade } = await req.json()
  if (!descricao?.trim()) return jsonRes({ error: "Descrição obrigatória" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb.from("key_results").insert({ okrId, descricao: descricao.trim(), meta: Number(meta), unidade: unidade ?? "" }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { searchParams } = new URL(req.url)
  const krId = searchParams.get("krId")
  if (!krId) return jsonRes({ error: "krId obrigatório" }, 400)
  const body = await req.json()
  const sb = createServiceClient()
  const { data, error } = await sb.from("key_results").update({ atual: Number(body.atual) }).eq("id", krId).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const krId = searchParams.get("krId")
  if (!krId) return jsonRes({ error: "krId obrigatório" }, 400)
  const sb = createServiceClient()
  const { error } = await sb.from("key_results").delete().eq("id", krId)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **9.4** Criar `src/app/(dashboard)/(gestao)/gestao/okrs/page.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Target, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface KR { id: string; descricao: string; meta: number; atual: number; unidade: string }
interface Okr { id: string; titulo: string; tipo: string; cluster: string | null; ciclo: string; progresso: number; status: string; keyResults: KR[] }

const STATUS_COLOR: Record<string, string> = { NO_PRAZO: "default", EM_RISCO: "outline", FORA_PRAZO: "destructive" }

export default function OkrsPage() {
  const [okrs, setOkrs] = useState<Okr[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/gestao/okrs").then(r => r.json()).then(data => { setOkrs(data); setLoading(false) })
  }, [])

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="OKRs" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "OKRs" }]}>
        <Link href="/gestao/okrs/novo" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="h-4 w-4 mr-1" />Novo objetivo
        </Link>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 space-y-4">
        {loading ? <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {okrs.map(okr => (
              <Link key={okr.id} href={`/gestao/okrs/${okr.id}`}>
                <Card className="hover:border-primary/30 transition-all h-full">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm leading-snug">{okr.titulo}</h3>
                      <Badge variant={STATUS_COLOR[okr.status] as "default" | "outline" | "destructive"} className="shrink-0 text-[10px]">{okr.status.replace("_", " ")}</Badge>
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      <Badge variant="secondary" className="text-[10px]">{okr.tipo}</Badge>
                      {okr.cluster && <Badge variant="outline" className="text-[10px]">{okr.cluster}</Badge>}
                      <Badge variant="outline" className="text-[10px]">{okr.ciclo}</Badge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progresso</span><span>{okr.progresso}%</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary transition-all" style={{ width: `${okr.progresso}%` }} />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{okr.keyResults.length} key result(s)</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
            {okrs.length === 0 && <div className="col-span-3 text-center py-20 text-muted-foreground"><Target className="h-10 w-10 mx-auto mb-3 opacity-25" /><p>Nenhum OKR ainda.</p></div>}
          </div>
        )}
      </main>
    </div>
  )
}
```

- [ ] **9.5** Criar `src/app/(dashboard)/(gestao)/gestao/okrs/novo/page.tsx` e `src/app/(dashboard)/(gestao)/gestao/okrs/[id]/page.tsx` seguindo o mesmo padrão de formulário das tasks anteriores (form com campos: título, tipo, cluster, responsável, ciclo; e na página de detalhe: edição do progresso dos KRs + adicionar/remover KRs). O padrão é idêntico ao formulário de tarefas: `useState` para form, `fetch` para POST/PATCH, `toast` para feedback, `useRouter` para redirect.

- [ ] **9.6** Commit:
```bash
git add src/app/api/gestao/okrs/ src/app/\(dashboard\)/\(gestao\)/gestao/okrs/
git commit -m "feat: módulo OKRs (API + páginas CRUD completo)"
```

---

## Task 10: Rituais (API + Pages)

**Files:**
- Create: `src/app/api/gestao/rituais/route.ts`
- Create: `src/app/api/gestao/rituais/[id]/route.ts`
- Create: `src/app/api/gestao/rituais/[id]/ocorrencias/route.ts`
- Create: `src/app/(dashboard)/(gestao)/gestao/rituais/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/rituais/novo/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/rituais/[id]/page.tsx`

- [ ] **10.1** Criar `src/app/api/gestao/rituais/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET() {
  const sb = createServiceClient()
  const { data, error } = await sb.from("rituais").select("*, ocorrencias(*)").order("nome")
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data ?? [])
}

export async function POST(req: NextRequest) {
  const { nome, frequencia, duracaoMin, facilitadorId, participantesIds } = await req.json()
  if (!nome?.trim())     return jsonRes({ error: "Nome obrigatório" }, 400)
  if (!frequencia)       return jsonRes({ error: "Frequência obrigatória" }, 400)
  if (!facilitadorId)    return jsonRes({ error: "Facilitador obrigatório" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb.from("rituais").insert({ nome: nome.trim(), frequencia, duracaoMin: Number(duracaoMin) || 60, facilitadorId, participantesIds: participantesIds ?? [] }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}
```

- [ ] **10.2** Criar `src/app/api/gestao/rituais/[id]/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { data, error } = await sb.from("rituais").select("*, ocorrencias(*)").eq("id", id).single()
  if (error) return jsonRes({ error: error.message }, 404)
  return jsonRes(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const sb = createServiceClient()
  const { data, error } = await sb.from("rituais").update(body).eq("id", id).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from("rituais").delete().eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **10.3** Criar `src/app/api/gestao/rituais/[id]/ocorrencias/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: ritualId } = await params
  const { data: dataOcorrencia, ata, facilitadorId } = await req.json()
  if (!dataOcorrencia) return jsonRes({ error: "Data obrigatória" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb.from("ocorrencias").insert({ ritualId, data: dataOcorrencia, ata: ata ?? null, facilitadorId: facilitadorId ?? null }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}

export async function PATCH(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const ocorrenciaId = searchParams.get("ocorrenciaId")
  if (!ocorrenciaId) return jsonRes({ error: "ocorrenciaId obrigatório" }, 400)
  const { ata } = await req.json()
  const sb = createServiceClient()
  const { data, error } = await sb.from("ocorrencias").update({ ata }).eq("id", ocorrenciaId).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}
```

- [ ] **10.4** Criar `src/app/(dashboard)/(gestao)/gestao/rituais/page.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, RefreshCw, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface Ocorrencia { id: string; data: string }
interface Ritual { id: string; nome: string; frequencia: string; duracaoMin: number; ocorrencias: Ocorrencia[] }

export default function RituaisPage() {
  const [rituais, setRituais] = useState<Ritual[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/gestao/rituais").then(r => r.json()).then(data => { setRituais(data); setLoading(false) })
  }, [])

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Rituais" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Rituais" }]}>
        <Link href="/gestao/rituais/novo" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="h-4 w-4 mr-1" />Novo ritual
        </Link>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6">
        {loading ? <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rituais.map(r => (
              <Link key={r.id} href={`/gestao/rituais/${r.id}`}>
                <Card className="hover:border-primary/30 transition-all">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm">{r.nome}</h3>
                      <Badge variant="outline" className="text-[10px] shrink-0">{r.frequencia}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.duracaoMin} min · {r.ocorrencias.length} ata(s)</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
            {rituais.length === 0 && (
              <div className="col-span-3 text-center py-20 text-muted-foreground">
                <RefreshCw className="h-10 w-10 mx-auto mb-3 opacity-25" /><p>Nenhum ritual ainda.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
```

- [ ] **10.5** Páginas `novo/page.tsx` e `[id]/page.tsx` de Rituais seguem o mesmo padrão: formulário com campos nome/frequência/duração/facilitador/participantes; e na página de detalhe, lista de ocorrências + botão "Registrar ata" (abre form com data + textarea de ata). Padrão idêntico às tasks anteriores.

- [ ] **10.6** Commit:
```bash
git add src/app/api/gestao/rituais/ src/app/\(dashboard\)/\(gestao\)/gestao/rituais/
git commit -m "feat: módulo Rituais (API + páginas CRUD + atas)"
```

---

## Task 11: Backlog (API + Pages)

**Files:**
- Create: `src/app/api/gestao/backlog/route.ts`
- Create: `src/app/api/gestao/backlog/[id]/route.ts`
- Create: `src/app/(dashboard)/(gestao)/gestao/backlog/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/backlog/novo/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/backlog/[id]/page.tsx`

- [ ] **11.1** Criar `src/app/api/gestao/backlog/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

const PRIORIDADE_ORDEM = ["URGENTE_IMPORTANTE", "IMPORTANTE", "URGENTE", "BAIXA"]

export async function GET() {
  const sb = createServiceClient()
  const { data, error } = await sb.from("backlog").select("*").order("criadoEm", { ascending: false })
  if (error) return jsonRes({ error: error.message }, 500)
  const ordenado = (data ?? []).sort((a, b) => PRIORIDADE_ORDEM.indexOf(a.prioridade) - PRIORIDADE_ORDEM.indexOf(b.prioridade))
  return jsonRes(ordenado)
}

export async function POST(req: NextRequest) {
  const { nome, descricao, area, prioridade } = await req.json()
  if (!nome?.trim())    return jsonRes({ error: "Nome obrigatório" }, 400)
  if (!area)            return jsonRes({ error: "Área obrigatória" }, 400)
  if (!prioridade)      return jsonRes({ error: "Prioridade obrigatória" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb.from("backlog").insert({ nome: nome.trim(), descricao: descricao ?? null, area, prioridade }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}
```

- [ ] **11.2** Criar `src/app/api/gestao/backlog/[id]/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { data, error } = await sb.from("backlog").select("*").eq("id", id).single()
  if (error) return jsonRes({ error: error.message }, 404)
  return jsonRes(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const sb = createServiceClient()
  const { data, error } = await sb.from("backlog").update(body).eq("id", id).select().single()
  if (error) return jsonRes({ error: error.message }, 500)

  // Se movendo para EM_SPRINT, criar tarefa automaticamente
  if (body.status === "EM_SPRINT") {
    const { data: emSprint } = await sb.from("backlog").select("id").eq("status", "EM_SPRINT")
    if ((emSprint?.length ?? 0) > 5) return jsonRes({ error: "Máximo de 5 itens em sprint atingido" }, 400)
    await sb.from("tarefas").insert({
      descricao: data.nome,
      responsavelId: body.responsavelId ?? data.responsavelId ?? "sistema",
      prazo: new Date(Date.now() + 7 * 86400000).toISOString(),
      contexto: data.descricao ?? "Item movido do backlog para sprint",
      criadoPor: "sistema",
      status: "RECEBIDO",
    })
  }

  return jsonRes(data)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from("backlog").delete().eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **11.3** Criar `src/app/(dashboard)/(gestao)/gestao/backlog/page.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, List, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface BacklogItem { id: string; nome: string; descricao: string | null; area: string; prioridade: string; status: string }

const PRIORIDADE_LABEL: Record<string, string> = { URGENTE_IMPORTANTE: "🔴 Urgente+Importante", IMPORTANTE: "🟡 Importante", URGENTE: "🟠 Urgente", BAIXA: "⚪ Baixa" }
const STATUS_TABS = ["BACKLOG", "EM_SPRINT", "CONCLUIDO", "DESCARTADO"]

export default function BacklogPage() {
  const [itens, setItens] = useState<BacklogItem[]>([])
  const [aba, setAba] = useState("BACKLOG")
  const [loading, setLoading] = useState(true)

  const carregar = () => {
    fetch("/api/gestao/backlog").then(r => r.json()).then(d => { setItens(d); setLoading(false) })
  }
  useEffect(() => { carregar() }, [])

  async function moverParaSprint(id: string) {
    const res = await fetch(`/api/gestao/backlog/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "EM_SPRINT" }) })
    if (!res.ok) { const e = await res.json(); toast.error(e.error); return }
    toast.success("Movido para sprint! Tarefa criada automaticamente.")
    carregar()
  }

  const filtrados = itens.filter(i => i.status === aba)

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Backlog" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Backlog" }]}>
        <Link href="/gestao/backlog/novo" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="h-4 w-4 mr-1" />Nova iniciativa
        </Link>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 space-y-4">
        <div className="flex gap-1 flex-wrap">
          {STATUS_TABS.map(s => (
            <button key={s} onClick={() => setAba(s)} className={cn("px-3 py-1 rounded-md text-xs font-medium border transition-colors", aba === s ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-muted")}>{s}</button>
          ))}
        </div>
        {loading ? <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : (
          <div className="space-y-2">
            {filtrados.map(item => (
              <Card key={item.id} className="hover:border-primary/30 transition-all">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{item.nome}</p>
                    <div className="flex gap-1.5 mt-1">
                      <Badge variant="outline" className="text-[10px]">{item.area}</Badge>
                      <span className="text-xs text-muted-foreground">{PRIORIDADE_LABEL[item.prioridade]}</span>
                    </div>
                  </div>
                  {aba === "BACKLOG" && (
                    <Button size="sm" variant="outline" onClick={() => moverParaSprint(item.id)}>→ Sprint</Button>
                  )}
                  <Link href={`/gestao/backlog/${item.id}`} className={cn(buttonVariants({ size: "sm", variant: "ghost" }))}>Editar</Link>
                </CardContent>
              </Card>
            ))}
            {filtrados.length === 0 && <div className="text-center py-16 text-muted-foreground"><List className="h-10 w-10 mx-auto mb-3 opacity-25" /><p>Nenhum item em {aba}.</p></div>}
          </div>
        )}
      </main>
    </div>
  )
}
```

- [ ] **11.4** Páginas `novo/page.tsx` e `[id]/page.tsx` do Backlog seguem o padrão estabelecido: formulário com nome, descrição, área (select: GESTAO|COMERCIAL|OPERACAO|CLIENTE|CULTURA|MARKETING), prioridade (select: URGENTE_IMPORTANTE|IMPORTANTE|URGENTE|BAIXA); e edição de todos os campos + delete.

- [ ] **11.5** Commit:
```bash
git add src/app/api/gestao/backlog/ src/app/\(dashboard\)/\(gestao\)/gestao/backlog/
git commit -m "feat: módulo Backlog (API + páginas CRUD + mover para sprint)"
```

---

## Task 12: Indicadores (API + Pages)

**Files:**
- Create: `src/app/api/gestao/indicadores/route.ts`
- Create: `src/app/api/gestao/indicadores/[id]/route.ts`
- Create: `src/app/api/gestao/indicadores/[id]/medicoes/route.ts`
- Create: `src/app/(dashboard)/(gestao)/gestao/indicadores/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/indicadores/novo/page.tsx`
- Create: `src/app/(dashboard)/(gestao)/gestao/indicadores/[id]/page.tsx`

- [ ] **12.1** Criar `src/app/api/gestao/indicadores/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET() {
  const sb = createServiceClient()
  const { data, error } = await sb.from("indicadores").select("*, medicoes(*)")
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data ?? [])
}

export async function POST(req: NextRequest) {
  const { nome, cluster, responsavelId, meta, unidade } = await req.json()
  if (!nome?.trim())   return jsonRes({ error: "Nome obrigatório" }, 400)
  if (!cluster)        return jsonRes({ error: "Cluster obrigatório" }, 400)
  if (!responsavelId)  return jsonRes({ error: "Responsável obrigatório" }, 400)
  const sb = createServiceClient()
  const { data, error } = await sb.from("indicadores").insert({ nome: nome.trim(), cluster, responsavelId, meta: Number(meta) || 0, unidade: unidade ?? "" }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data, 201)
}
```

- [ ] **12.2** Criar `src/app/api/gestao/indicadores/[id]/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { data, error } = await sb.from("indicadores").select("*, medicoes(*)").eq("id", id).single()
  if (error) return jsonRes({ error: error.message }, 404)
  return jsonRes(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const sb = createServiceClient()
  const { data, error } = await sb.from("indicadores").update(body).eq("id", id).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from("indicadores").delete().eq("id", id)
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes({ ok: true })
}
```

- [ ] **12.3** Criar `src/app/api/gestao/indicadores/[id]/medicoes/route.ts`:

```typescript
import { NextRequest } from "next/server"
import { jsonRes } from "@/lib/api-helpers"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient } from "@/lib/supabase/server"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: indicadorId } = await params
  const { valor, data } = await req.json()
  if (valor === undefined) return jsonRes({ error: "Valor obrigatório" }, 400)

  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  const sbs = createServiceClient()
  const { data: medicao, error } = await sbs.from("medicoes").insert({ indicadorId, valor: Number(valor), data: data ?? new Date().toISOString(), atualizadoPor: user?.id ?? "sistema" }).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(medicao, 201)
}

export async function PATCH(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const medicaoId = searchParams.get("medicaoId")
  if (!medicaoId) return jsonRes({ error: "medicaoId obrigatório" }, 400)
  const { valor } = await req.json()
  const sb = createServiceClient()
  const { data, error } = await sb.from("medicoes").update({ valor: Number(valor) }).eq("id", medicaoId).select().single()
  if (error) return jsonRes({ error: error.message }, 500)
  return jsonRes(data)
}
```

- [ ] **12.4** Criar `src/app/(dashboard)/(gestao)/gestao/indicadores/page.tsx`:

```typescript
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, AlertTriangle, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface Medicao { id: string; valor: number; data: string }
interface Indicador { id: string; nome: string; cluster: string; meta: number; unidade: string; medicoes: Medicao[] }

const CLUSTERS = ["NEGOCIO", "OPERACIONAL", "CLIENTE"]

export default function IndicadoresPage() {
  const [indicadores, setIndicadores] = useState<Indicador[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/gestao/indicadores").then(r => r.json()).then(d => { setIndicadores(d); setLoading(false) })
  }, [])

  return (
    <div className="flex flex-col flex-1">
      <PageHeader title="Indicadores" breadcrumbs={[{ label: "Gestão", href: "/gestao" }, { label: "Indicadores" }]}>
        <Link href="/gestao/indicadores/novo" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="h-4 w-4 mr-1" />Novo indicador
        </Link>
      </PageHeader>
      <main className="flex-1 p-4 md:p-6 space-y-6">
        {loading ? <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : (
          CLUSTERS.map(cluster => {
            const grupo = indicadores.filter(i => i.cluster === cluster)
            if (!grupo.length) return null
            return (
              <div key={cluster}>
                <h2 className="text-sm font-semibold text-muted-foreground mb-2">{cluster}</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {grupo.map(ind => {
                    const ultima = ind.medicoes.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())[0]
                    const valorAtual = ultima?.valor ?? 0
                    const pct = ind.meta > 0 ? Math.min(100, (valorAtual / ind.meta) * 100) : 0
                    const abaixoDaMeta = valorAtual < ind.meta
                    return (
                      <Link key={ind.id} href={`/gestao/indicadores/${ind.id}`}>
                        <Card className={cn("hover:border-primary/30 transition-all", abaixoDaMeta && "border-orange-500/40")}>
                          <CardContent className="p-4 space-y-2">
                            <div className="flex items-start justify-between gap-1">
                              <p className="font-medium text-sm">{ind.nome}</p>
                              {abaixoDaMeta && <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0" />}
                            </div>
                            <div className="flex items-end justify-between">
                              <span className="text-2xl font-bold">{valorAtual}</span>
                              <span className="text-xs text-muted-foreground">meta: {ind.meta} {ind.unidade}</span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={cn("h-full transition-all", abaixoDaMeta ? "bg-orange-500" : "bg-green-500")} style={{ width: `${pct}%` }} />
                            </div>
                            <p className="text-xs text-muted-foreground">{ind.medicoes.length} medição(ões)</p>
                          </CardContent>
                        </Card>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
        {!loading && indicadores.length === 0 && <div className="text-center py-20 text-muted-foreground"><p>Nenhum indicador ainda.</p></div>}
      </main>
    </div>
  )
}
```

- [ ] **12.5** Páginas `novo/page.tsx` e `[id]/page.tsx` de Indicadores: formulário com nome, cluster, responsável, meta, unidade; e na página de detalhe, lista de medições + formulário "Registrar medição" (campo valor + data). Padrão idêntico às tasks anteriores.

- [ ] **12.6** Commit:
```bash
git add src/app/api/gestao/indicadores/ src/app/\(dashboard\)/\(gestao\)/gestao/indicadores/
git commit -m "feat: módulo Indicadores (API + páginas CRUD + medições)"
```

---

## Task 13: Atualizar tipo Cargo no Supabase

- [ ] **13.1** No painel do Supabase (ou via SQL Editor), executar:
```sql
ALTER TYPE "Cargo" ADD VALUE 'SOCIO';
```
Se o tipo ainda não for um enum PostgreSQL, verificar se a coluna `cargo` da tabela `profiles` aceita o valor texto `'SOCIO'`. Se for `text`, nenhuma alteração necessária — só garantir que o front aceite o novo valor.

- [ ] **13.2** Atualizar o cargo de Tony e Fabrício via Supabase Dashboard → Table Editor → profiles → editar o campo `cargo` para `SOCIO`.

- [ ] **13.3** Testar login com a conta de Tony → sidebar deve mostrar a seção Gestão.

---

## Task 14: Push e deploy

- [ ] **14.1** Garantir que todos os commits estão no branch principal:
```bash
git log --oneline -15
```

- [ ] **14.2** Push:
```bash
git push origin main
```

- [ ] **14.3** Netlify faz deploy automático. Acompanhar em `app.netlify.com` → projeto `contabilcshub`.

- [ ] **14.4** Testar em produção: login com SOCIO → navegar por todos os 6 módulos → criar, editar, excluir em cada um.

---

## Self-Review

**Spec coverage:**
- ✅ Cargo SOCIO (Task 1)
- ✅ Route group com guard (Task 4)
- ✅ Sidebar seção Gestão (Task 4)
- ✅ Novas Dez com timer, decisões, encerrar, delegação automática (Tasks 5-6)
- ✅ Tarefas CRUD completo, sócios e equipe (Tasks 7-8)
- ✅ OKRs com key results e progresso (Task 9)
- ✅ Rituais com atas e seed (Tasks 3 + 10)
- ✅ Backlog com mover para sprint → cria tarefa automaticamente (Task 11)
- ✅ Indicadores com medições e alerta abaixo da meta (Task 12)
- ✅ Deploy (Task 14)

**Sem placeholders:** todas as tasks têm código concreto ou instrução explícita de seguir padrão definido na mesma task.

**Consistência de tipos:** `createServiceClient()` usado em todas as API routes, `useCurrentUser()` + `ehSocio()` no guard e sidebar, padrão de `fetch` + `toast` nas páginas.
