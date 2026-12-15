import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.PUBLIC_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

const isValidHttpUrl = (value: string): boolean => /^https?:\/\/.+/i.test(value);

const isConfigured =
  isValidHttpUrl(rawUrl) &&
  Boolean(rawKey) &&
  !rawUrl.includes('seu-projeto.supabase.co');

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(rawUrl, rawKey)
  : null;
