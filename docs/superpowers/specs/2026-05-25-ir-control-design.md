# Sistema de Controle de Imposto de Renda — Design Spec

**Data:** 2026-05-25
**Status:** Aprovado pelo usuário

---

## Visão Geral

Sistema web para controle do status das declarações de Imposto de Renda de clientes de escritório contábil. Substitui planilha Google Sheets existente (2026) por uma aplicação com dashboard, filtros, troca de status inline e histórico de alterações.

**Usuários:** Contador principal + equipe (múltiplos usuários com login próprio)
**Ano inicial:** 2026 (importação da planilha existente)

---

## Stack Técnica

| Camada | Tecnologia |
|---|---|
| Frontend | React + Vite + Tailwind CSS |
| Backend/DB | Supabase (PostgreSQL) |
| Auth | Supabase Auth (email/senha) |
| Hospedagem | Netlify |

---

## Banco de Dados

### Tabela `clientes`

```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
nome          text NOT NULL
cpf           text NOT NULL
acesso_gov_br text CHECK (acesso_gov_br IN ('senha', 'certificado', 'nao_tem'))
ano_referencia integer NOT NULL DEFAULT 2026
status        text NOT NULL DEFAULT 'aguardando_documentacao'
observacoes   text
responsavel_id uuid REFERENCES auth.users(id)
created_at    timestamptz DEFAULT now()
updated_at    timestamptz DEFAULT now()
```

### Tabela `historico_status`

```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
cliente_id      uuid REFERENCES clientes(id) ON DELETE CASCADE
status_anterior text
status_novo     text NOT NULL
usuario_id      uuid REFERENCES auth.users(id)
observacao      text
created_at      timestamptz DEFAULT now()
```

### Enum de Status (ordem do fluxo)

1. `aguardando_documentacao` — Aguardando Documentação do Cliente
2. `documentacao_incompleta` — Documentação Incompleta
3. `lancada_com_pendencia` — Lançada com Pendência
4. `concluida_para_conferencia` — Concluída para Conferência
5. `conferencia_ok` — Conferência OK
6. `transmitida` — Transmitida
7. `enviada_ao_cliente` — Enviada ao Cliente

### Segurança

- Supabase Row Level Security (RLS) habilitado em todas as tabelas
- Usuários autenticados podem ler/editar clientes
- Apenas admin pode gerenciar membros da equipe
- **Senhas GOV.BR não são armazenadas** — campo `acesso_gov_br` registra apenas o tipo de acesso

---

## Interface

### Tela de Login
- Email + senha via Supabase Auth
- Sem auto-cadastro — admin cria contas da equipe

### Dashboard Principal

**Barra superior:**
- Seletor de ano de referência
- Botão "Novo Cliente"
- Menu do usuário logado

**Cards de resumo (7 cards, um por status):**
- Exibem contagem de clientes em cada etapa
- Clique no card filtra a tabela para aquele status

**Tabela de clientes:**
- Colunas: CPF (parcialmente mascarado), Nome, Acesso GOV.BR, Status, Responsável
- Dropdown de status inline — troca status diretamente na tabela e registra no histórico
- Botão "…" abre painel lateral com:
  - Dados completos do cliente
  - Campo de observações editável
  - Histórico completo de mudanças de status (quem mudou, quando, para quê)

**Filtros:**
- Busca por nome ou CPF
- Filtro por status
- Filtro por responsável

### Tela de Importação CSV
- Upload da planilha Google Sheets exportada como CSV
- Mapeamento de colunas: Nome → `nome`, CPF → `cpf`, Acesso → `acesso_gov_br`
- Preview dos dados antes de confirmar importação
- Importação define `ano_referencia = 2026` e `status = aguardando_documentacao` por padrão
- Relatório de erros/linhas ignoradas após importação

### Tela de Gerenciar Equipe (somente admin)
- Lista de usuários ativos
- Convidar novo membro por email
- Desativar acesso de um membro

**Definição de admin:** O papel `admin` é atribuído manualmente no Supabase para o primeiro usuário (o contador principal). Outros membros são criados com papel `membro` e não acessam essa tela.

---

## Fluxo de Status

```
Aguardando Documentação
       ↓
Documentação Incompleta  ← pode retroceder aqui
       ↓
Lançada com Pendência
       ↓
Concluída para Conferência
       ↓
Conferência OK
       ↓
Transmitida
       ↓
Enviada ao Cliente ✓ (estado final)
```

Qualquer status pode ser alterado para qualquer outro (sem bloqueio de fluxo), mas toda mudança é registrada no histórico com usuário e timestamp.

---

## Funcionalidades Fora do Escopo (v1)

- Notificações por email para clientes
- Upload de documentos dos clientes
- Geração de relatórios PDF
- Integração direta com e-CAC
- App mobile nativo

---

## Estrutura de Arquivos (Frontend)

```
src/
  components/
    StatusBadge.jsx
    ClienteRow.jsx
    PainelLateral.jsx
    CardResumo.jsx
  pages/
    Login.jsx
    Dashboard.jsx
    Importacao.jsx
    Equipe.jsx
  lib/
    supabase.js
  hooks/
    useClientes.js
    useAuth.js
```
