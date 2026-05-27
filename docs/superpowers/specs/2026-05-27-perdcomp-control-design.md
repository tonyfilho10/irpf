# PERDCOMP Control — Design Spec
**Data:** 2026-05-27  
**Status:** Aprovado pelo usuário

---

## Contexto do Problema

Escritório de contabilidade gerencia cliente com alto volume de cancelamentos e reemissões de notas fiscais. Cada par (NF cancelada + NF substituta) impacta simultaneamente dois tributos:

- **PIS/COFINS**: altera débito apurado e crédito de retenção, mudando o valor compensado via PERDCOMP — com efeito cascata em meses seguintes.
- **INSS**: altera retenção na fonte usada para abater o INSS na DCTFWeb, podendo gerar valor a maior ou a menor.

O sistema precisa rastrear esses impactos, propagar alertas automaticamente e manter versionamento imutável de todas as operações.

---

## Decisões de Arquitetura

### Estrutura do Projeto
Monorepo simples com dois apps separados:

```
perdcomp-control/
├── frontend/          # React + TypeScript + Vite + Tailwind
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── hooks/
│       ├── services/  # chamadas à API REST
│       └── types/     # tipos TypeScript compartilhados
├── backend/           # Express + TypeScript + Prisma
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/  # lógica de cascata aqui
│   │   └── middlewares/
│   └── prisma/
│       └── schema.prisma
└── README.md
```

### Stack
| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Roteamento | React Router v6 |
| Estado servidor | React Query (TanStack Query) |
| Gráficos | Recharts |
| Exportação | xlsx + jsPDF |
| Backend | Express + TypeScript |
| ORM | Prisma |
| Banco | PostgreSQL via Supabase (pago) |
| Auth | JWT (httpOnly cookies) |

### Deploy
| Fase | Frontend | Backend | Banco |
|------|----------|---------|-------|
| Fase 1 (atual) | Netlify | Render.com (free) | Supabase PostgreSQL |
| Fase 2 (VPS) | Netlify ou VPS | VPS própria | PostgreSQL local ou Supabase |

Migração Fase 1→2: apenas mudar `DATABASE_URL`. Schema Prisma idêntico (`provider = "postgresql"` nas duas fases).

### Multi-empresa
Arquitetura multi-empresa desde o início (todos os registros têm `empresaId`). UI começa com 1 empresa e seletor simples — pronto para adicionar mais sem retrabalho.

---

## Modelo de Dados (11 tabelas)

### Empresa
```
id, razaoSocial, cnpj (único), regimeTributario, responsavelInterno, ativa, createdAt
```
RegimeTributario: `SIMPLES | LUCRO_PRESUMIDO | LUCRO_REAL`

### Usuario
```
id, email (único), nome, senhaHash, perfil, ativo, createdAt
```
Perfil: `ADMIN | SENIOR | ASSISTENTE`

### ApuracaoMensal *(coração do sistema)*
Unifica PIS/COFINS e INSS por competência. Uma linha por empresa/competência/versão.
```
id, empresaId (FK), competencia (YYYY-MM), versao (Int),
status (RASCUNHO | FECHADA | RETIFICADA),

-- PIS/COFINS
debitoApurado, creditoRetencao,
saldoDevedor [CALC: debito - retencao],
creditosAnteriores, valorCompensado,
valorRecolher [CALC: saldoDevedor - creditosAnteriores - valorCompensado],

-- INSS
inssDevido, inssRetido,
inssRecolher [CALC: inssDevido - inssRetido],

-- Controle
motivoRetificacao (String?), fechadoPorId (FK Usuario?), fechadoEm (DateTime?),
createdAt, updatedAt
```

### ParNotaFiscal *(unidade de cancelamento/substituição)*
```
id, empresaId (FK), criadoPorId (FK Usuario), descricao (String?),

-- NF Cancelada
numCancelada, dataCancelada, compCancelada (YYYY-MM),
receitaCancelada, debPisCofCancelada, retPisCofCancelada, inssRetidoCancelada,

-- NF Substituta
numSubstituta, dataSubstituta, compSubstituta (YYYY-MM),
receitaSubstituta, debPisCofSubstituta, retPisCofSubstituta, inssRetidoSubstituta,

-- Deltas (calculados no backend ao salvar)
deltaDébito, deltaRetencao, deltaINSS,

createdAt
```

### ImpactoNF *(rastreamento de cascata)*
Cada par de NFs gera N registros — um por campo afetado por apuração atingida.
```
id, parNFId (FK), apuracaoId (FK),
tipo (DEBITO | RETENCAO | INSS),
delta (Decimal), aplicado (Boolean),
createdAt
```

### CreditoTributario *(pool de créditos PIS/COFINS)*
```
id, empresaId (FK), competenciaOrigem (YYYY-MM),
tipo (RETENCAO | SALDO_NEGATIVO | ESTIMATIVA | PAGAMENTO_INDEVIDO),
valorOriginal, saldoDisponivel [CALC: valorOriginal - sum(utilizações)],
descricao (String?), createdAt
```

### CreditoUtilizacao *(histórico de uso dos créditos)*
```
id, creditoId (FK), perdcompId (FK), valor, dataUtilizacao
```

### Perdcomp *(módulo principal — versionamento imutável)*
```
id, empresaId (FK), apuracaoId (FK), usuarioId (FK),
competencia (YYYY-MM), tributo (PIS | COFINS | PIS_COFINS),
protocolo (String?), dataTransmissao (DateTime?),

-- Valores
debito, creditoUtilizado, diferenca [CALC],

-- Versionamento imutável
versao (Int, começa em 1), originalId (FK self — null se versão original),
motivo (String? — obrigatório para retificações),

-- Status
status (ELABORACAO | TRANSMITIDA | EM_ANALISE | HOMOLOGADA | INDEFERIDA | NECESSITA_REVISAO | CANCELADA),
necessitaRevisao (Boolean, default false),
dataDespacho (DateTime?), numDespacho (String?), motivoIndeferimento (String?),

createdAt
```
**Regra**: nunca deletar, nunca sobrescrever. Retificação = novo registro com `versao++` e `originalId` apontando para a versão 1.

### ControleINSS *(status de recolhimento INSS por mês)*
Não duplica valores de `ApuracaoMensal` — serve apenas para rastrear o estado do recolhimento (guia paga, retificação da DCTFWeb, etc.). Os valores INSS são lidos da `ApuracaoMensal` vinculada.
```
id, empresaId (FK), apuracaoId (FK — 1:1 com ApuracaoMensal),
competencia (YYYY-MM),
status (ABERTO | RECOLHIDO | RETIFICADO),
dataRecolhimento (DateTime?), observacao (String?),
updatedAt
```

### AuditLog *(imutável — jamais deletar)*
```
id, usuarioId (FK), acao (CRIAR | EDITAR | FECHAR | RETIFICAR | CANCELAR),
entidade (String), entidadeId (String),
dadosAntes (Json?), dadosDepois (Json?),
ip (String?), createdAt
```

---

## Módulos e Funcionalidades

### M1 — Empresas
CRUD de empresas. Seletor de empresa no topo da UI (multi-empresa ready).

### M2 — Apuração Mensal
Por empresa/competência: registro de todos os campos PIS/COFINS e INSS. Status RASCUNHO → FECHADA → RETIFICADA. Histórico de versões rastreável.

### M3 — Par de Notas Fiscais
Cadastro do par (cancelada + substituta). Backend calcula deltas automaticamente ao salvar e propaga impacto para as apurações afetadas via `ImpactoNF`. Marca PERDCOMPs dependentes como `necessitaRevisao = true`.

### M4 — Créditos Tributários
Pool de créditos PIS/COFINS. Controle de saldo disponível. Bloqueio de PERDCOMP que tentasse usar mais crédito que o saldo. Alerta quando retificação de NF reduz crédito já utilizado.

### M5 — PERDCOMPs
CRUD com versionamento imutável. Vinculação obrigatória à apuração e a créditos. Alertas automáticos: apuração alterada, crédito reduzido, mais de 360 dias sem homologação.

### M6 — INSS
Controle separado de recolhimento INSS. Ajuste automático quando par de NFs impacta retenção.

### M7 — Mapa de Impacto em Cascata
Visualização em árvore da cadeia de impactos ao registrar um par de NFs. Status de cada nó (ok / necessita revisão / já retificado).

### M8 — Dashboard
Visão consolidada: badges de status por competência, painel de créditos, painel INSS, pendências críticas, KPIs anuais.

### M9 — Relatórios e Exportação
Excel e PDF: posição de créditos, histórico de PERDCOMPs, extrato de compensações, posição INSS, relatório de retificações, relatório de pendências.

### M10 — Usuários e Auditoria
Login JWT, perfis (Admin/Sênior/Assistente), log imutável de ações críticas. Assistente não fecha apurações nem transmite PERDCOMPs.

---

## Regras de Negócio Críticas

1. **Imutabilidade**: toda alteração cria nova versão — nunca sobrescreve
2. **Rastreabilidade**: PERDCOMP sempre vinculada a apuração + créditos específicos
3. **Integridade de saldo**: sistema bloqueia uso de crédito além do saldo disponível
4. **Cascata automática**: retificação de NF propaga alertas para todos os meses dependentes
5. **Log imutável**: AuditLog não pode ser editado ou deletado
6. **Par como unidade**: cancelamento sempre vem com a substituta; delta calculado nos dois tributos simultaneamente

---

## Estratégia de Dados Iniciais (Migração)

Entrada manual do **saldo atual** (não reconstrução histórica):
- Cadastrar créditos tributários com saldo remanescente real
- Cadastrar PERDCOMPs ainda ativas (TRANSMITIDA, EM_ANALISE) ou com crédito não consumido
- PERDCOMPs já HOMOLOGADAS e quitadas: não precisam ser cadastradas
- O sistema opera corretamente a partir do saldo inicial — qualquer novo evento (par de NFs) ajusta os valores com rastreabilidade completa

---

## Ordem de Desenvolvimento

1. Setup do projeto (monorepo, tsconfig, Prisma, env vars)
2. Schema Prisma completo + migrations
3. Backend: autenticação JWT + middleware de perfil
4. Backend: APIs de Empresa e ApuracaoMensal
5. Backend: API de ParNotaFiscal com cálculo de deltas e propagação de cascata
6. Backend: APIs de CreditoTributario e Perdcomp (versionamento)
7. Backend: ControleINSS e AuditLog
8. Frontend: layout base, navegação, tema dark/light
9. Frontend: telas de Empresa e Apuração
10. Frontend: tela de Par NFs + Mapa de Cascata
11. Frontend: telas de Créditos e PERDCOMPs
12. Frontend: INSS, Dashboard, Relatórios
13. Seed com dados realistas para demonstração
