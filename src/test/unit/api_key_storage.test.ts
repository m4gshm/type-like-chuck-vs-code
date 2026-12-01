import { describe, expect, it } from 'vitest';
import { effectiveApiKey } from '../../api_key_storage';

describe('effectiveApiKey', () => {
  it('the plaintext tlc.apiKey setting wins over secret storage', () => {
    expect(effectiveApiKey('setting', 'secret')).toBe('setting');
  });

  it('falls back to the secret when the setting is empty', () => {
    expect(effectiveApiKey('', 'secret')).toBe('secret');
    expect(effectiveApiKey('', undefined)).toBeUndefined();
  });
});
