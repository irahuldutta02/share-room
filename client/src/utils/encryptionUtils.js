import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = import.meta.env.VITE_ENCRYPTION_KEY || 'default-passphrase-key-1234';

/**
 * Encrypts a plaintext string to an AES ciphertext.
 * @param {string} text 
 * @returns {Promise<string>}
 */
export async function encrypt(text) {
  if (!text) return '';
  try {
    return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
  } catch (e) {
    console.error('[Encryption] Failed to encrypt data', e);
    return text; // fallback to plaintext
  }
}

/**
 * Decrypts an AES ciphertext to a plaintext string.
 * @param {string} ciphertext 
 * @returns {Promise<string>}
 */
export async function decrypt(ciphertext) {
  if (!ciphertext) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    const plaintext = bytes.toString(CryptoJS.enc.Utf8);
    if (!plaintext) {
      // If decryption fails or returns empty, assume it was unencrypted or mismatch
      return ciphertext;
    }
    return plaintext;
  } catch (e) {
    console.warn('[Decryption] Failed to decrypt payload. Key mismatch or unencrypted data.', e);
    return ciphertext; // fallback to ciphertext
  }
}
