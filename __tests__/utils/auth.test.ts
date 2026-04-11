import { hashPassword, verifyPassword } from '../../src/utils/auth';

jest.mock('expo-crypto', () => ({
  digestStringAsync: jest.fn(async (_algo: string, input: string) => {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(16, '0');
  }),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));

describe('auth utilities', () => {
  test('hashPassword returns a string', async () => {
    const hash = await hashPassword('testpassword');
    expect(typeof hash).toBe('string');
    expect(hash.length).toBeGreaterThan(0);
  });

  test('hashPassword returns consistent results for same input', async () => {
    const hash1 = await hashPassword('mypassword');
    const hash2 = await hashPassword('mypassword');
    expect(hash1).toBe(hash2);
  });

  test('hashPassword returns different results for different inputs', async () => {
    const hash1 = await hashPassword('password1');
    const hash2 = await hashPassword('password2');
    expect(hash1).not.toBe(hash2);
  });

  test('verifyPassword returns true for matching password', async () => {
    const hash = await hashPassword('correct-password');
    const result = await verifyPassword('correct-password', hash);
    expect(result).toBe(true);
  });

  test('verifyPassword returns false for wrong password', async () => {
    const hash = await hashPassword('correct-password');
    const result = await verifyPassword('wrong-password', hash);
    expect(result).toBe(false);
  });
});
