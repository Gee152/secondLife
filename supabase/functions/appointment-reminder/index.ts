// @ts-nocheck
// Supabase Edge Function: appointment-reminder
// Executada a cada 5 min via pg_cron para enviar lembrete automático antes do atendimento.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const WHATSAPP_API_URL = Deno.env.get('WHATSAPP_API_URL') ?? '';
const WHATSAPP_API_TOKEN = Deno.env.get('WHATSAPP_API_TOKEN') ?? '';

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: settingsList } = await supabase
    .from('app_settings')
    .select('*')
    .eq('reminder_enabled', true);

  let sentCount = 0;

  for (const cfg of settingsList ?? []) {
    const now = Date.now();
    const targetStart = new Date(
      now + (cfg.reminder_minutes_before - 5) * 60_000
    ).toISOString();
    const targetEnd = new Date(
      now + (cfg.reminder_minutes_before + 5) * 60_000
    ).toISOString();

    const { data: appointments } = await supabase
      .from('appointments')
      .select('id, scheduled_at, patients(full_name, phone_whatsapp)')
      .eq('practitioner_id', cfg.practitioner_id)
      .eq('status', 'confirmed')
      .is('reminder_sent_at', null)
      .gte('scheduled_at', targetStart)
      .lte('scheduled_at', targetEnd);

    for (const apt of appointments ?? []) {
      const patient = (apt as any).patients;
      if (!patient?.phone_whatsapp) continue;

      const firstName = String(patient.full_name ?? '').split(/\s+/)[0] || 'Paciente';
      const timeStr = new Date(apt.scheduled_at).toLocaleTimeString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      });

      const message = String(cfg.reminder_template)
        .replaceAll('{nome}', firstName)
        .replaceAll('{horario}', timeStr)
        .replaceAll('{minutos}', String(cfg.reminder_minutes_before));

      const digits = String(patient.phone_whatsapp).replace(/\D/g, '');
      const phone = digits.startsWith('55') ? digits : `55${digits}`;

      if (WHATSAPP_API_URL && WHATSAPP_API_TOKEN) {
        await fetch(WHATSAPP_API_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${WHATSAPP_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: phone,
            type: 'text',
            text: { body: message },
          }),
        });
      }

      await supabase
        .from('appointments')
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq('id', apt.id);

      sentCount++;
    }
  }

  return new Response(JSON.stringify({ ok: true, sentCount }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
