import * as vscode from 'vscode';

const SECRET_KEY = 'tlc.apiKey';

/** The plaintext tlc.apiKey setting overrides secret storage when non-empty. */
export function effectiveApiKey(settingKey: string, secret: string | undefined): string | undefined {
  return settingKey.length > 0 ? settingKey : secret;
}

/** Stores the API key in VS Code secret storage (the recommended home; the
 * plaintext tlc.apiKey setting overrides it, see extension.ts). */
export class ApiKeyStorage {
  constructor(private readonly secrets: vscode.SecretStorage) {}

  async get(): Promise<string | undefined> {
    return this.secrets.get(SECRET_KEY);
  }

  async set(value: string): Promise<void> {
    await this.secrets.store(SECRET_KEY, value);
  }

  async clear(): Promise<void> {
    await this.secrets.delete(SECRET_KEY);
  }
}
