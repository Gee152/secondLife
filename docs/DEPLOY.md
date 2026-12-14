# Guia de Deploy — Supabase & Vercel

## 1. Supabase (Banco, Migrations, Edge Functions e Crons)

1. Crie um projeto em [supabase.com](https://supabase.com) e obtenha:
   - `PUBLIC_SUPABASE_URL` (Project URL)
   - `PUBLIC_SUPABASE_ANON_KEY` (Anon Key)
   - `SUPABASE_SERVICE_ROLE_KEY` (Service Role Key)

2. Vincule o projeto localmente:
   ```bash
   npx supabase login
   npx supabase link --project-ref <SEU_PROJECT_REF>
   ```

3. Aplique as migrations (`0001_initial_schema.sql`, `0002_daily_digest_cron.sql`, `0003_reminder_30min_cron.sql`):
   ```bash
   npx supabase db push
   ```

4. Habilite as extensões `pg_cron` e `pg_net` em **Database → Extensions** no painel do Supabase.

5. Faça deploy das Edge Functions e configure os segredos da WhatsApp Cloud API:
   ```bash
   npx supabase functions deploy daily-confirmed-digest
   npx supabase functions deploy appointment-reminder

   npx supabase secrets set \
     WHATSAPP_API_URL="https://graph.facebook.com/v20.0/<PHONE_NUMBER_ID>/messages" \
     WHATSAPP_API_TOKEN="<SEU_TOKEN_META>" \
     PRACTITIONER_WHATSAPP="5581999999999"
   ```

---

## 2. Vercel (Frontend SPA / PWA)

1. Suba o repositório para o GitHub ou use a CLI da Vercel:
   ```bash
   npm i -g vercel
   vercel login
   vercel
   ```
   - **Framework Preset**: `Astro`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

2. Adicione as variáveis de ambiente em **Project Settings → Environment Variables**:
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`

3. Publique em produção:
   ```bash
   vercel --prod
   ```

> O HTTPS automático da Vercel habilita o **Service Worker** e a instalação do **PWA** no Android e iOS.
