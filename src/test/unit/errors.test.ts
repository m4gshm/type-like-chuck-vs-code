import { describe, expect, it } from 'vitest';
import { canceled, isAbortError, messageOf } from '../../errors';

describe('errors', () => {
  it('extracts messages from errors and stringifies other values', () => {
    expect(messageOf(new Error('boom'))).toBe('boom');
    expect(messageOf('plain')).toBe('plain');
  });

  it('detects abort errors by name only', () => {
    expect(isAbortError(canceled())).toBe(true);
    expect(isAbortError(new Error('nope'))).toBe(false);
    expect(isAbortError('string')).toBe(false);
    expect(isAbortError(undefined)).toBe(false);
  });

  it('canceled builds a cancel abort', () => {
    const err = canceled();
    expect(err.name).toBe('AbortError');
    expect(err.message).toBe('Canceled');
  });
});
