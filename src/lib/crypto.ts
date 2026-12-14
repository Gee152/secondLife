const KEY_ALGORITHM = { name: 'AES-GCM', length: 256 };

let sessionKey: CryptoKey | null = null;

/**
 * Generates or returns the in-memory AES-256-GCM key for the current session.
 * Cleared on logout or auto-lock.
 */
export async function getSessionCryptoKey(): Promise<CryptoKey> {
  if (sessionKey) return sessionKey;
  sessionKey = await crypto.subtle.generateKey(KEY_ALGORITHM, false, [
    'encrypt',
    'decrypt',
  ]);
  return sessionKey;
}

export function clearSessionCryptoKey(): void {
  sessionKey = null;
}

export interface EncryptedPayload {
  iv: string;
  ciphertext: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encryptJson<T>(data: T): Promise<EncryptedPayload> {
  const key = await getSessionCryptoKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptJson<T>(payload: EncryptedPayload): Promise<T> {
  const key = await getSessionCryptoKey();
  const iv = fromBase64(payload.iv);
  const ciphertext = fromBase64(payload.ciphertext);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return JSON.parse(new TextDecoder().decode(decrypted)) as T;
}
