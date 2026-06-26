# CSHUB Gestão — Design Spec
**Data:** 2026-06-26  
**Repositório alvo:** `tonyfilho10/contabilcshub`  
**Abordagem escolhida:** Integração direta no app Next.js existente

---

## Contexto

A CSHUB tem uma intranet em produção (`contabilcshub.netlify.app`) construída em Next.js App Router + Supabase + Prisma + Shadcn UI. O objetivo é adicionar 6 módulos de gestão interna diretamente nesse app — sistema único, um login, uma sidebar.

---

## Mudanças na estrutura existente

### Novo cargo: `SOCIO`

Adicionar `SOCIO` ao tipo `Cargo` em `src/lib/permissoes.ts`. Cargo com acesso total a todos os módulos, incluindo gestão. Tony e Fabrício recebem esse cargo. A equipe (cargos atuais) não enxerga os módulos de gestão.

### Sidebar

Nova seção "Gestão" na `app-sidebar.tsx`, visível apenas quando `cargo === "SOCIO"`. Links para cada um dos 6 módulos. Mesma lógica condicional já usada para `isAdmin`.

A equipe (cargo diferente de SOCIO) também acessa `/tarefas` — mas vê apenas as tarefas atribuídas a ela. Lógica condicional no servidor via `currentUser.cargo`.

---

## Rotas novas

```
src/app/(dashboard)/(gestao)/
  layout.tsx                        ← guard: redireciona se cargo !== SOCIO
  gestao/page.tsx                   ← home de gestão (resumo do dia)
  gestao/novas-dez/page.tsx         ← lista de reuniões
  gestao/novas-dez/nova/page.tsx    ← iniciar nova reunião com timer
  gestao/novas-dez/[id]/page.tsx    ← reunião em andamento / encerrada
  gestao/tarefas/page.tsx           ← painel completo (visão sócios)
  gestao/tarefas/nova/page.tsx      ← criar tarefa avulsa
  gestao/tarefas/[id]/page.tsx      ← detalhe + edição de tarefa
  gestao/okrs/page.tsx              ← mapa de OKRs
  gestao/okrs/novo/page.tsx         ← criar objetivo
  gestao/okrs/[id]/page.tsx         ← detalhe + key results + progresso
  gestao/rituais/page.tsx           ← calendário de rituais
  gestao/rituais/novo/page.tsx      ← criar ritual
  gestao/rituais/[id]/page.tsx      ← detalhe + histórico de atas
  gestao/rituais/[id]/ata/page.tsx  ← registrar ata de ocorrência
  gestao/backlog/page.tsx           ← lista priorizada + kanban de status
  gestao/backlog/novo/page.tsx      ← criar iniciativa
  gestao/backlog/[id]/page.tsx      ← detalhe + edição
  gestao/indicadores/page.tsx       ← painel por cluster
  gestao/indicadores/novo/page.tsx  ← criar indicador
  gestao/indicadores/[id]/page.tsx  ← detalhe + registrar medição
```

Rota da equipe (sem guard de SOCIO):
```
src/app/(dashboard)/(gestao-equipe)/
  tarefas/page.tsx    ← visão da equipe: só tarefas do usuário logado
```

---

## Banco de dados — novas tabelas (Prisma migration)

Nenhuma tabela existente é alterada.

```prisma
model Reuniao {
  id          String     @id @default(cuid())
  tema        String
  status      String     @default("ABERTA")  // ABERTA | ENCERRADA
  criadoEm   DateTime   @default(now())
  encerradoEm DateTime?
  decisoes    Decisao[]
}

model Decisao {
  id            String   @id @default(cuid())
  reuniaoId     String
  reuniao       Reuniao  @relation(fields: [reuniaoId], references: [id])
  descricao     String
  responsavelId String
  prazo         DateTime
  contexto      String   // obrigatório
  status        String   @default("PENDENTE")
  tarefas       Tarefa[]
  criadoEm     DateTime @default(now())
}

model Tarefa {
  id                  String    @id @default(cuid())
  decisaoId           String?
  decisao             Decisao?  @relation(fields: [decisaoId], references: [id])
  descricao           String
  responsavelId       String
  prazo               DateTime
  contexto            String
  status              String    @default("RECEBIDO") // RECEBIDO | ANDAMENTO | CONCLUIDO | TRAVADO
  motivoTravado       String?
  leituraConfirmada   Boolean   @default(false)
  criadoPor           String
  criadoEm           DateTime  @default(now())
  atualizadoEm       DateTime  @updatedAt
}

model Okr {
  id            String      @id @default(cuid())
  titulo        String
  tipo          String      // EMPRESA | CLUSTER | PESSOA
  cluster       String?     // NEGOCIO | OPERACIONAL | CLIENTE
  responsavelId String
  ciclo         String      // ex: "2026-Q3"
  progresso     Int         @default(0)  // 0-100
  status        String      @default("NO_PRAZO") // NO_PRAZO | EM_RISCO | FORA_PRAZO
  keyResults    KeyResult[]
  criadoEm     DateTime    @default(now())
}

model KeyResult {
  id        String  @id @default(cuid())
  okrId     String
  okr       Okr     @relation(fields: [okrId], references: [id])
  descricao String
  meta      Float
  atual     Float   @default(0)
  unidade   String  // %, R$, unidades, etc.
}

model Ritual {
  id              String      @id @default(cuid())
  nome            String
  frequencia      String      // DIARIO | SEMANAL | QUINZENAL | MENSAL | TRIMESTRAL
  duracaoMin      Int
  facilitadorId   String
  participantesIds String[]
  ocorrencias     Ocorrencia[]
  criadoEm       DateTime    @default(now())
}

model Ocorrencia {
  id           String   @id @default(cuid())
  ritualId     String
  ritual       Ritual   @relation(fields: [ritualId], references: [id])
  data         DateTime
  ata          String?
  facilitadorId String?
  criadoEm    DateTime @default(now())
}

model Backlog {
  id            String    @id @default(cuid())
  nome          String
  descricao     String?
  area          String    // GESTAO | COMERCIAL | OPERACAO | CLIENTE | CULTURA | MARKETING
  prioridade    String    // URGENTE_IMPORTANTE | IMPORTANTE | URGENTE | BAIXA
  status        String    @default("BACKLOG") // BACKLOG | EM_SPRINT | CONCLUIDO | DESCARTADO
  responsavelId String?
  criadoEm     DateTime  @default(now())
  atualizadoEm DateTime  @updatedAt
}

model Indicador {
  id            String    @id @default(cuid())
  nome          String
  cluster       String    // NEGOCIO | OPERACIONAL | CLIENTE
  responsavelId String
  meta          Float
  unidade       String
  medicoes      Medicao[]
  criadoEm     DateTime  @default(now())
}

model Medicao {
  id           String   @id @default(cuid())
  indicadorId  String
  indicador    Indicador @relation(fields: [indicadorId], references: [id])
  valor        Float
  data         DateTime
  atualizadoPor String
  criadoEm    DateTime @default(now())
}
```

---

## Módulo 1 — Novas Dez (Reunião Diária)

**Criar reunião:** botão "Iniciar Novas Dez" na página de listagem. Tema calculado automaticamente pelo dia da semana (Segunda=Gestão, Terça=Comercial, Quarta=Pessoas, Quinta=Operação, Sexta=Revisão).

**Timer por bloco:** página da reunião em andamento exibe timer regressivo por bloco. Sócios avançam manualmente entre blocos. Segunda-feira tem bloco extra de revisão da semana anterior (5min).

**Decisões:** formulário inline com campos `o quê`, `quem` (select de profiles), `prazo` (datepicker), `contexto` (obrigatório — desativado se vazio). Mínimo 1 decisão para encerrar.

**Encerrar:** botão "Encerrar reunião" → modal de confirmação → cria Tarefa para cada Decisão → status muda para ENCERRADA.

**CRUD completo:** criar reunião, adicionar/editar/remover decisão (antes de encerrar), encerrar, visualizar histórico.

---

## Módulo 2 — Tarefas

**Visão sócios (`/gestao/tarefas`):** painel com todas as tarefas, agrupadas por responsável. Filtros: pessoa, status, prazo. Alertas visuais: vencida (borda vermelha), travada (ícone de alerta).

**Visão equipe (`/tarefas`):** apenas tarefas do usuário logado. Interface uma-de-cada-vez. Botão "Confirmar leitura" muda `leituraConfirmada = true`. Dropdown de status. Se TRAVADO, campo de motivo obrigatório.

**CRUD:** criar tarefa avulsa, editar descrição/prazo/responsável/contexto, atualizar status, registrar motivo de travamento, excluir.

---

## Módulo 3 — OKRs

**Estrutura:** Empresa (máx 3 objetivos) → Cluster (NEGOCIO | OPERACIONAL | CLIENTE) → Pessoa.

**Criar OKR:** formulário com tipo, cluster (se aplicável), responsável, ciclo (trimestral), objetivo qualitativo. Após criar, adicionar até 3 Key Results com meta + unidade.

**Atualizar progresso:** responsável edita `atual` de cada Key Result. `progresso` do OKR calculado como média dos KRs. Status: NO_PRAZO / EM_RISCO / FORA_PRAZO (calculado com base em progresso vs. tempo decorrido do ciclo).

**CRUD:** criar objetivo, adicionar/editar/remover key results, atualizar progresso, encerrar OKR, excluir.

---

## Módulo 4 — Rituais

**Listagem:** cards com próxima data calculada com base em `frequencia` + última `ocorrencia`. Facilitador e duração visíveis.

**Criar ritual:** nome, frequência, duração, facilitador (select), participantes (multiselect de profiles).

**Registrar ata:** selecionar data da ocorrência, campo de texto rico (mesmo editor usado em POPs/Anotações), facilitador da ocorrência.

**Seed inicial:** 10 rituais pré-cadastrados conforme spec (Daily, Novas Dez, Reunião de Líderes, etc.).

**CRUD:** criar ritual, editar dados, registrar ata, editar ata, ver histórico, excluir ritual.

---

## Módulo 5 — Backlog

**Listagem:** tabela com filtros por área e prioridade. Ordenação por prioridade (Eisenhower: urgente+importante primeiro).

**Sprint:** máximo 5 itens com status `EM_SPRINT` ao mesmo tempo. "Mover para sprint" cria automaticamente uma Tarefa correspondente. Revisão do backlog sugerida toda segunda (aviso visual na home).

**CRUD:** criar iniciativa, editar todos os campos, mover entre status, excluir.

---

## Módulo 6 — Indicadores

**Painel:** cards agrupados por cluster (Negócio / Operacional / Cliente). Cada card mostra valor atual vs. meta com barra de progresso. Alerta quando abaixo da meta.

**Registrar medição:** botão "Registrar medição desta semana" → input de valor → salva Medicao com data de hoje.

**Histórico:** gráfico de linha simples (últimas 8 medições) usando Recharts (já comum em projetos Shadcn).

**CRUD:** criar indicador, editar meta/unidade, registrar medição, editar medição, excluir indicador.

---

## Design e UX

Seguir o sistema de design já existente no app (Shadcn UI, variáveis CSS de tema). Não introduzir nova paleta — manter consistência com POPs e Anotações.

Sidebar: seção "Gestão" com ícones Lucide (Calendar, CheckSquare, Target, RefreshCw, List, BarChart2). Visível apenas para SOCIO.

Feedback imediato em todas as ações: toast de sucesso/erro usando o `sonner` ou sistema já usado no app.

---

## Ordem de implementação

1. Cargo SOCIO + permissões + migration Prisma
2. Route group `(gestao)` com layout guard
3. Sidebar — seção Gestão
4. Módulo Novas Dez (reunião + timer + decisões + delegação)
5. Módulo Tarefas (painel sócios + visão equipe)
6. Módulo OKRs
7. Módulo Rituais (+ seed dos 10 rituais)
8. Módulo Backlog
9. Módulo Indicadores
