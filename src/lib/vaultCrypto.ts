import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface EncryptedVaultPayload {
  ciphertext: string; // base64
  iv: string; // base64
  salt: string; // base64
  updated_at?: string;
}

const VAULT_ROW_ID = 'agency_credentials_v1';
const LOCAL_ENCRYPTED_KEY = 'fastflow_encrypted_vault_v1';
const PBKDF2_ITERATIONS = 200_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts any JSON-serializable data with AES-256-GCM + PBKDF2 (200k iterations).
 */
export async function encryptVaultData<T>(data: T, passphrase: string): Promise<EncryptedVaultPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const encryptedBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    encoded
  );
  return {
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
    iv: bytesToBase64(iv),
    salt: bytesToBase64(salt),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Decrypts AES-256-GCM payload. Throws if the Master PIN / passphrase is wrong.
 */
export async function decryptVaultData<T>(payload: EncryptedVaultPayload, passphrase: string): Promise<T> {
  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const cipherBytes = base64ToBytes(payload.ciphertext);
  const key = await deriveAesKey(passphrase, salt);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    cipherBytes as unknown as BufferSource
  );
  const json = new TextDecoder().decode(plainBuf);
  return JSON.parse(json) as T;
}

/**
 * Loads the encrypted vault payload from Supabase `encrypted_vault` (when authenticated),
 * falling back to encrypted localStorage backup if offline.
 */
export async function fetchEncryptedVault(): Promise<{
  payload: EncryptedVaultPayload | null;
  source: 'supabase' | 'local' | 'empty';
  error?: string;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('encrypted_vault')
      .select('ciphertext, iv, salt, updated_at')
      .eq('id', VAULT_ROW_ID)
      .maybeSingle();

    if (!error && data) {
      try {
        localStorage.setItem(LOCAL_ENCRYPTED_KEY, JSON.stringify(data));
      } catch {
        // ignore
      }
      return { payload: data as EncryptedVaultPayload, source: 'supabase' };
    }
    if (error) {
      // Fallback to local encrypted cache if offline/table not created yet
      const local = readLocalEncryptedVault();
      if (local) return { payload: local, source: 'local', error: error.message };
      return { payload: null, source: 'empty', error: error.message };
    }
    // Table exists and is empty
    return { payload: null, source: 'empty' };
  }

  const local = readLocalEncryptedVault();
  return local ? { payload: local, source: 'local' } : { payload: null, source: 'empty' };
}

function readLocalEncryptedVault(): EncryptedVaultPayload | null {
  try {
    const raw = localStorage.getItem(LOCAL_ENCRYPTED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EncryptedVaultPayload;
    if (parsed?.ciphertext && parsed?.iv && parsed?.salt) return parsed;
  } catch {
    // ignore
  }
  return null;
}

/**
 * Saves the AES-256-GCM encrypted payload to Supabase `encrypted_vault` AND encrypted local cache.
 */
export async function saveEncryptedVault(
  payload: EncryptedVaultPayload
): Promise<{ ok: boolean; error?: string }> {
  try {
    localStorage.setItem(LOCAL_ENCRYPTED_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }

  if (isSupabaseConfigured && supabase) {
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from('encrypted_vault').upsert(
      {
        id: VAULT_ROW_ID,
        ciphertext: payload.ciphertext,
        iv: payload.iv,
        salt: payload.salt,
        updated_by: userData.user?.id ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      return { ok: false, error: error.message };
    }
  }
  return { ok: true };
}
