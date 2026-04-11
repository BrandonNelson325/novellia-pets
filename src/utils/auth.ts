import * as Crypto from 'expo-crypto';

const SALT_PREFIX = 'novellia-pets-v1-';

export async function hashPassword(password: string): Promise<string> {
  const salted = SALT_PREFIX + password;
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salted);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const computedHash = await hashPassword(password);
  return computedHash === hash;
}
