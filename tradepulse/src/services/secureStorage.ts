/**
 * Secure Storage Service
 * Uses AES-GCM encryption for localStorage persistence
 */

// Generate a key from a password using PBKDF2
const deriveKey = async (password: string, salt: Uint8Array): Promise<CryptoKey> => {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
};

// Get or create encryption secret (stored in sessionStorage for the session)
const getOrCreateSecret = (): string => {
  let secret = sessionStorage.getItem('_tpk');
  if (!secret) {
    // Generate a random secret for this session
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    secret = Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('_tpk', secret);
  }
  return secret;
};

// Encrypt data
export const encryptData = async (data: string): Promise<string> => {
  try {
    const secret = getOrCreateSecret();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(secret, salt);

    const encoder = new TextEncoder();
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      encoder.encode(data)
    );

    // Combine salt + iv + encrypted data
    const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encrypted), salt.length + iv.length);

    // Return as base64
    return btoa(String.fromCharCode(...combined));
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt data');
  }
};

// Decrypt data
export const decryptData = async (encryptedBase64: string): Promise<string> => {
  try {
    const secret = getOrCreateSecret();
    
    // Decode base64
    const combined = new Uint8Array(
      atob(encryptedBase64).split('').map(c => c.charCodeAt(0))
    );

    // Extract salt, iv, and encrypted data
    const salt = combined.slice(0, 16);
    const iv = combined.slice(16, 28);
    const encrypted = combined.slice(28);

    const key = await deriveKey(secret, salt);

    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      encrypted.buffer as ArrayBuffer
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Failed to decrypt data');
  }
};

// Storage keys
const STORAGE_KEYS = {
  USER: '_tp_u',
  ACCESS_EXPIRY: '_tp_ae',
  LAST_REFRESH: '_tp_lr',
} as const;

// Secure store user data
export const secureStoreUser = async (user: object): Promise<void> => {
  try {
    const encrypted = await encryptData(JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.USER, encrypted);
  } catch (error) {
    console.error('Failed to store user securely:', error);
  }
};

// Secure get user data
export const secureGetUser = async <T>(): Promise<T | null> => {
  try {
    const encrypted = localStorage.getItem(STORAGE_KEYS.USER);
    if (!encrypted) return null;
    
    const decrypted = await decryptData(encrypted);
    return JSON.parse(decrypted) as T;
  } catch (error) {
    // If decryption fails, clear the corrupted data
    console.error('Failed to get user securely:', error);
    localStorage.removeItem(STORAGE_KEYS.USER);
    return null;
  }
};

// Store access token expiry (for refresh timing)
export const storeAccessExpiry = (expiresAt: number): void => {
  localStorage.setItem(STORAGE_KEYS.ACCESS_EXPIRY, String(expiresAt));
};

// Get access token expiry
export const getAccessExpiry = (): number | null => {
  const expiry = localStorage.getItem(STORAGE_KEYS.ACCESS_EXPIRY);
  return expiry ? parseInt(expiry, 10) : null;
};

// Store last refresh timestamp
export const storeLastRefresh = (): void => {
  localStorage.setItem(STORAGE_KEYS.LAST_REFRESH, String(Date.now()));
};

// Get last refresh timestamp
export const getLastRefresh = (): number | null => {
  const lastRefresh = localStorage.getItem(STORAGE_KEYS.LAST_REFRESH);
  return lastRefresh ? parseInt(lastRefresh, 10) : null;
};

// Check if refresh is needed (every 10 minutes to stay safe with 15min expiry)
export const needsRefresh = (): boolean => {
  const lastRefresh = getLastRefresh();
  if (!lastRefresh) return true;
  
  const TEN_MINUTES = 10 * 60 * 1000; // 10 minutes in ms
  return Date.now() - lastRefresh > TEN_MINUTES;
};

// Clear all secure storage
export const clearSecureStorage = (): void => {
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.ACCESS_EXPIRY);
  localStorage.removeItem(STORAGE_KEYS.LAST_REFRESH);
  sessionStorage.removeItem('_tpk');
};

// Check if we have stored session
export const hasStoredSession = (): boolean => {
  return localStorage.getItem(STORAGE_KEYS.USER) !== null;
};
