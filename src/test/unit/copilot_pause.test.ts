import { describe, expect, it } from 'vitest';
import { CopilotPause, CopilotPauseHost } from '../../copilot_pause';

const host = (overrides: Partial<CopilotPauseHost> = {}): CopilotPauseHost & {
  notifications: string[];
  setEnabledCalls: boolean[];
} => {
  const notifications: string[] = [];
  const setEnabledCalls: boolean[] = [];
  return {
    notifications,
    setEnabledCalls,
    yieldToCopilot: () => true,
    copilotInstalled: () => true,
    copilotSettings: () => ({ enable: undefined, inlineSuggestEnabled: undefined, languageId: 'java' }),
    completionsEnabled: () => true,
    setCompletionsEnabled: (enabled) => {
      setEnabledCalls.push(enabled);
      return Promise.resolve();
    },
    onDisabled: () => {},
    refreshStatusBar: () => {},
    warn: () => {},
    notify: (message) => notifications.push(message),
    ...overrides,
  };
};

describe('CopilotPause', () => {
  it('disables on active Copilot and re-enables when it turns off', async () => {
    const h = host();
    const pause = new CopilotPause(h);
    await pause.update();
    expect(h.setEnabledCalls).toEqual([false]);
    h.copilotSettings = () => ({ enable: undefined, inlineSuggestEnabled: false, languageId: 'java' });
    await pause.update();
    expect(h.setEnabledCalls).toEqual([false, true]);
    expect(h.notifications).toHaveLength(2);
  });

  it('notifies once per direction even when the state flaps', async () => {
    const h = host();
    const pause = new CopilotPause(h);
    const on = () => ({ enable: undefined, inlineSuggestEnabled: undefined, languageId: 'java' });
    const off = () => ({ enable: undefined, inlineSuggestEnabled: false, languageId: 'java' });
    for (const settings of [on, off, on, off, on]) {
      h.copilotSettings = settings;
      await pause.update();
    }
    expect(h.notifications).toHaveLength(2);
    expect(h.notifications[0]).toContain('disabled because');
    expect(h.notifications[1]).toContain('re-enabled');
  });

  it('keeps refreshing the status bar on repeated flaps while notifications stay silent', async () => {
    let refreshes = 0;
    const h = host({ refreshStatusBar: () => { refreshes += 1; } });
    const pause = new CopilotPause(h);
    const on = () => ({ enable: undefined, inlineSuggestEnabled: undefined, languageId: 'java' });
    const off = () => ({ enable: undefined, inlineSuggestEnabled: false, languageId: 'java' });
    for (const settings of [on, off, on, off]) {
      h.copilotSettings = settings;
      await pause.update();
    }
    expect(refreshes).toBe(4);
    expect(h.notifications).toHaveLength(2);
  });
});
