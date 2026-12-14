export const DEFAULT_WHATSAPP_TEMPLATE =
  'Olá, {nome}! 😊 Passando para confirmar sua sessão de Fisioterapia Pélvica amanhã, {data}, às {horario}, com a Dra. Ana Carolina. Podemos confirmar?';

export function buildWhatsAppUrl(params: {
  phone: string;
  patientName: string;
  scheduledAt: string;
  template?: string;
}): string {
  const digits = params.phone.replace(/\D/g, '');
  const normalizedPhone = digits.startsWith('55') ? digits : `55${digits}`;

  const date = new Date(params.scheduledAt);
  const formattedTime = date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });

  const firstName = params.patientName.trim().split(/\s+/)[0] || params.patientName;
  const message = (params.template ?? DEFAULT_WHATSAPP_TEMPLATE)
    .replaceAll('{nome}', firstName)
    .replaceAll('{horario}', formattedTime)
    .replaceAll('{data}', formattedDate);

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}
