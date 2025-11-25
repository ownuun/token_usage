import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

// Get encryption key from environment (must be 64 hex characters = 32 bytes)
function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;

  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is not set');
  }

  if (key.length !== 64) {
    throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
  }

  return Buffer.from(key, 'hex');
}

/**
 * Encrypts an API key using AES-256-GCM
 * @param plaintext - The plain API key to encrypt
 * @returns Encrypted string in format: iv:authTag:encrypted
 */
export function encryptApiKey(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts an API key using AES-256-GCM
 * @param ciphertext - Encrypted string in format: iv:authTag:encrypted
 * @returns Decrypted plain API key
 */
export function decryptApiKey(ciphertext: string): string {
  const key = getEncryptionKey();
  const [ivHex, authTagHex, encrypted] = ciphertext.split(':');

  if (!ivHex || !authTagHex || !encrypted) {
    throw new Error('Invalid ciphertext format');
  }

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Masks an API key for display purposes
 * @param apiKey - Plain or encrypted API key
 * @param visibleChars - Number of characters to show at the start
 * @returns Masked string like "sk-abc...xyz"
 */
export function maskApiKey(apiKey: string, visibleChars = 7): string {
  if (apiKey.length <= visibleChars + 3) {
    return apiKey;
  }

  const start = apiKey.substring(0, visibleChars);
  const end = apiKey.substring(apiKey.length - 3);

  return `${start}...${end}`;
}
