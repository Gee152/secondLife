# Dra. Ana Carolina — Agenda, Confirmação via WhatsApp e Prontuário Pélvico

Micro-sistema web (**SPA / PWA mobile-first**) desenvolvido para agilizar a confirmação de consultas do dia seguinte via WhatsApp, reduzir faltas (*no-show*) e permitir consulta e registro rápido do prontuário pélvico em movimento, mesmo offline.

---

## Funcionalidades

### 1. Agenda Diária (Amanhã / Hoje)
- **Filtro rápido Amanhã / Hoje**: abre por padrão na visão de **Amanhã** para acelerar o fluxo de confirmações em menos de 3 minutos.
- **Resumo do dia**: contagem de sessões totais, pendentes e confirmadas.
- **Ciclo de status em 1 toque**: `Pendente` → `Aguardando` → `Confirmado` → `Remarcar`.

### 2. Confirmação via WhatsApp (1-toque)
- Disparo direto via `wa.me` com mensagem personalizada e variáveis dinâmicas (`{nome}`, `{data}`, `{horario}`).
- Ao clicar em **WhatsApp**, agendamentos com status `Pendente` são atualizados automaticamente para `Aguardando`.

### 3. Prontuário Pélvico Contextual
- Acesso direto pelo card do paciente na agenda.
- Visualização de **Anamnese resumida**, escalas **Oxford (0–5)**, **PERFECT (P/E)** e **EVA (0–10)**.
- Registro rápido de novas evoluções clínicas com atualização imediata no cache local.

### 4. PWA & Offline-First
- **Web App Manifest** (`standalone`) e ícone para instalação na tela inicial (Android/iOS).
- **Service Worker** com estratégia *Cache-First* para o App Shell e *Stale-While-Revalidate* para requisições GET.
- **IndexedDB criptografado**: agendamentos e prontuários permanecem acessíveis sem internet.

### 5. Segurança & LGPD
- **Criptografia local AES-256-GCM** via Web Crypto API para dados armazenados no IndexedDB.
- **Limpeza no logout / bloqueio**: o botão **Sair** limpa a chave de sessão em memória, os dados do IndexedDB e os caches do Service Worker.
- **Row-Level Security (RLS)** e **Audit Log imutável** no PostgreSQL/Supabase.

---

## Stack Tecnológica

- **Frontend**: Astro + React + TypeScript + Tailwind CSS
- **Ícones**: Lucide React
- **Offline / Criptografia**: `idb` (IndexedDB) + Web Crypto API (AES-GCM 256)
- **Banco de Dados**: PostgreSQL 16 (Docker local) / Supabase (Auth + RLS)

---

## Como Rodar o Projeto

### Pré-requisitos
- **Node.js 22+** (testado com `v24.14.1`)
- **Docker** e **Docker Compose** (para o banco PostgreSQL local)

### 1. Instalar dependências

```bash
npm install
```

### 2. Subir o banco de dados (Docker)

```bash
docker compose up -d
```

O PostgreSQL ficará disponível em `localhost:5433` com a migration inicial já aplicada (`carol_db`, usuário `carol`, senha `carol_dev_password`).

### 3. Configurar variáveis de ambiente (opcional para integração Supabase)

```bash
cp .env.example .env
```

Preencha `PUBLIC_SUPABASE_URL` e `PUBLIC_SUPABASE_ANON_KEY` no `.env` quando for conectar ao seu projeto Supabase.

### 4. Rodar em modo desenvolvimento

```bash
npm run dev
```

Ou em background com a CLI do Astro:

```bash
npx astro dev --background
```

Acesse `http://localhost:4321` (recomenda-se testar no DevTools em viewport mobile `360px–430px`).

### 5. Build de produção

```bash
npm run build
```
