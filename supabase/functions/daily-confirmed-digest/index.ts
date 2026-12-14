// @ts-nocheck
// Supabase Edge Function: daily-confirmed-digest
// Dispara às 05:00 (America/Sao_Paulo) a lista de agendamentos confirmados do dia para a Dra. Ana Carolina.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const PRACTITIONER_WHATSAPP = Deno.env.get('PRACTITIONER_WHATSAPP') ?? '';
const WHATSAPP_API_URL = Deno.env.get('WHATSAPP_API_URL') ?? '';
const WHATSAPP_API_TOKEN = Deno.env.get('WHATSAPP_API_TOKEN') ?? '';

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Intervalo do dia atual em America/Sao_Paulo (UTC-3)
  const now = new Date();
  const brDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(now); // YYYY-MM-DD

  const startOfDay = `${brDate}T00:00:00-03:00`;
  const endOfDay = `${brDate}T23:59:59-03:00`;

  const { data: appointments, error } = await supabase
    .from('appointments')
    .select('scheduled_at, patients(full_name)')
    .eq('status', 'confirmed')
    .gte('scheduled_at', startOfDay)
    .lte('scheduled_at', endOfDay)
    .order('scheduled_at', { ascending: true });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const lines = (appointments ?? []).map((apt: any) => {
    const time = new Date(apt.scheduled_at).toLocaleTimeString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
    });
    const name = apt.patients?.full_name ?? 'Paciente';
    return `• ${time} — ${name}`;
  });

  const message =
    lines.length > 0
      ? `Bom dia, Dra. Ana Carolina! ☀️\n\nConfirmados para hoje (${brDate}):\n${lines.join('\n')}`
      : `Bom dia, Dra. Ana Carolina! ☀️\n\nNenhum agendamento confirmado para hoje (${brDate}).`;

  // Disparo opcional via WhatsApp Cloud API / Webhook
  if (WHATSAPP_API_URL && WHATSAPP_API_TOKEN && PRACTITIONER_WHATSAPP) {
    await fetch(WHATSAPP_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${WHATSAPP_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: PRACTITIONER_WHATSAPP,
        type: 'text',
        text: { body: message },
      }),
    });
  }

  return new Response(
    JSON.stringify({ ok: true, date: brDate, count: lines.length, message }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
