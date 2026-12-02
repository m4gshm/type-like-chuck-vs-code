export const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

export const isAbortError = (err: unknown): boolean => err instanceof Error && err.name === 'AbortError';

export const canceled = (): DOMException => new DOMException('Canceled', 'AbortError');
