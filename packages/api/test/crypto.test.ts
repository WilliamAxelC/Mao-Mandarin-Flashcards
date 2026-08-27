import { describe, it, expect } from 'bun:test';
import { encryptData, decryptData } from '../src/services/crypto';

describe('AES-256-GCM Encryption Service', () => {
  it('should encrypt and decrypt string data correctly', () => {
    const originalText = 'sk-proj-test-api-key-123456789';
    const encrypted = encryptData(originalText);

    expect(typeof encrypted).toBe('string');
    expect(encrypted.split(':').length).toBe(3); // iv:tag:ciphertext

    const decrypted = decryptData<string>(encrypted);
    expect(decrypted).toBe(originalText);
  });

  it('should encrypt and decrypt complex JSON objects correctly', () => {
    const payload = {
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-proj-super-secret-key',
      model: 'gpt-4o',
      temperature: 0.7,
      nested: {
        active: true,
        count: 42,
      },
    };

    const encrypted = encryptData(payload);
    const decrypted = decryptData<typeof payload>(encrypted);

    expect(decrypted).toEqual(payload);
  });

  it('should throw or return null on invalid format or tampered tag', () => {
    expect(decryptData('')).toBeNull();
    expect(() => decryptData('invalid-format')).toThrow();

    // Tampered payload
    const validEncrypted = encryptData('secret');
    const [iv, tag, ciphertext] = validEncrypted.split(':');
    const corruptedTag = '00'.repeat(16); // Invalid auth tag
    const tampered = `${iv}:${corruptedTag}:${ciphertext}`;

    expect(() => decryptData(tampered)).toThrow();
  });
});
