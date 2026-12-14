# Documentação Técnica — Dra. Ana Carolina (SPA / PWA)

## 1. Arquitetura & Stack
- **Frontend**: Astro + React 19 + TypeScript + Tailwind CSS v4 (`src/components/`, `src/pages/index.astro`)
- **Offline-First & Segurança Local**:
  - `public/sw.js`: Service Worker (*Cache-First* para App Shell e *Stale-While-Revalidate* para GET) + limpeza de cache no logout (`CLEAR_CACHE`).
  - `src/lib/crypto.ts`: criptografia **AES-GCM 256-bit** via Web Crypto API com chave em memória por sessão.
  - `src/lib/offlineDb.ts`: persistência criptografada em IndexedDB (`idb`).
  - `src/lib/auth.ts`: autenticação local com hash + salt (`SHA-256`) e sessão **JWT (`HS256`)** em `sessionStorage`.
- **Banco de Dados & Automação (Supabase / PostgreSQL)**:
  - `supabase/migrations/0001_initial_schema.sql`: tabelas `patients`, `appointments`, `pelvic_records`, `audit_logs` com **Row-Level Security (RLS)**.
  - `supabase/migrations/0002_daily_digest_cron.sql`: `pg_cron` às `05:00` BRT (`0 8 * * *` UTC) para resumo diário de confirmados.
  - `supabase/migrations/0003_reminder_30min_cron.sql`: tabela `app_settings` + `pg_cron` a cada 5 min (`*/5 * * * *`) para lembrete automático antes da sessão.
  - `supabase/functions/`: Edge Functions Deno (`daily-confirmed-digest` e `appointment-reminder`).

---

## 2. Pré-requisitos
- **Node.js `>=22.23.4`** (testado com `v24.14.1` via `nvm`)
- **Docker** e **Docker Compose** (para o PostgreSQL local)

---

## 3. Como Rodar o Projeto

### Passo 1: Instalar dependências
```bash
export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
npm install
```

### Passo 2: Subir o banco de dados (Docker)
```bash
docker compose up -d
```
- **Host**: `localhost:5433`
- **Banco**: `carol_db` | **Usuário**: `carol` | **Senha**: `carol_dev_password`
- As migrations iniciais são aplicadas automaticamente na primeira subida.

### Passo 3: Variáveis de ambiente (opcional para Supabase)
```bash
cp .env.example .env
```
Preencha `PUBLIC_SUPABASE_URL` e `PUBLIC_SUPABASE_ANON_KEY` no `.env`.

### Passo 4: Rodar em desenvolvimento
```bash
export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
npm run dev
```
Acesse `http://localhost:4321` (recomendado usar DevTools em viewport mobile `360px–430px`).

### Passo 5: Build de produção
```bash
export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
npm run build
```
Os arquivos estáticos serão gerados em `dist/`.
