import { supabase } from './supabase';

const USERS_KEY = 'carol_auth_users';
const TOKEN_KEY = 'carol_auth_jwt';
const JWT_SECRET = 'carol-local-jwt-secret-v1';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
}

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  token: string;
}

function toBase64Url(input: string | Uint8Array): string {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return `${salt}$${toBase64Url(new Uint8Array(digest))}`;
}

async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [salt] = storedHash.split('$');
  if (!salt) return false;
  const computed = await hashPassword(password, salt);
  return computed === storedHash;
}

async function signJwt(payload: Record<string, unknown>): Promise<string> {
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = toBase64Url(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12, // 12h
    })
  );
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(JWT_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${header}.${body}`)
  );
  return `${header}.${body}.${toBase64Url(new Uint8Array(sig))}`;
}

function getUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[];
  } catch {
    return [];
  }
}

export async function registerUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSession> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const trimmedName = params.name.trim();

  if (supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: params.password,
      options: { data: { name: trimmedName } },
    });
    if (error) {
      throw new Error(error.message);
    }
    if (!data.user) {
      throw new Error('Não foi possível criar a conta.');
    }
    const token = data.session?.access_token ?? '';
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
    return {
      userId: data.user.id,
      name: trimmedName,
      email: data.user.email ?? normalizedEmail,
      token,
    };
  }

  const users = getUsers();
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error('E-mail já cadastrado.');
  }

  const salt = toBase64Url(crypto.getRandomValues(new Uint8Array(12)));
  const passwordHash = await hashPassword(params.password, salt);
  const user: StoredUser = {
    id: `usr-${Date.now()}`,
    name: params.name.trim(),
    email: normalizedEmail,
    passwordHash,
  };

  localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
  const token = await signJwt({
    sub: user.id,
    name: user.name,
    email: user.email,
  });
  sessionStorage.setItem(TOKEN_KEY, token);

  return { userId: user.id, name: user.name, email: user.email, token };
}

export async function loginUser(params: {
  email: string;
  password: string;
}): Promise<AuthSession> {
  const normalizedEmail = params.email.trim().toLowerCase();

  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });
    if (error || !data.user || !data.session) {
      throw new Error('E-mail ou senha inválidos.');
    }
    const name =
      (data.user.user_metadata?.name as string | undefined) ??
      normalizedEmail.split('@')[0];
    sessionStorage.setItem(TOKEN_KEY, data.session.access_token);
    return {
      userId: data.user.id,
      name,
      email: data.user.email ?? normalizedEmail,
      token: data.session.access_token,
    };
  }

  const users = getUsers();
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user) {
    throw new Error('E-mail ou senha inválidos.');
  }

  const valid = await verifyPassword(params.password, user.passwordHash);
  if (!valid) {
    throw new Error('E-mail ou senha inválidos.');
  }

  const token = await signJwt({
    sub: user.id,
    name: user.name,
    email: user.email,
  });
  sessionStorage.setItem(TOKEN_KEY, token);

  return { userId: user.id, name: user.name, email: user.email, token };
}

export function getActiveSession(): AuthSession | null {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const [, body] = token.split('.');
    const decoded = JSON.parse(
      atob(body.replace(/-/g, '+').replace(/_/g, '/'))
    ) as { sub: string; name: string; email: string; exp: number };
    if (decoded.exp * 1000 < Date.now()) {
      sessionStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return {
      userId: decoded.sub,
      name: decoded.name,
      email: decoded.email,
      token,
    };
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  if (supabase) {
    void supabase.auth.signOut();
  }
}
