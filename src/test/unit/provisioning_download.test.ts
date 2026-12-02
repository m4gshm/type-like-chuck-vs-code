import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { waitForPeerDownload, waitForWindowFocus } from '../../local_engine/provisioning';
import { isPidAlive } from '../../local_engine/runner_discovery';

vi.mock('../../local_engine/runner_discovery', () => ({ isPidAlive: vi.fn() }));

const alive = vi.mocked(isPidAlive);
const host = { onStatus: vi.fn() } as never;

afterEach(() => {
  vi.clearAllMocks();
});

describe('waitForPeerDownload', () => {
  it('skips the download when a live peer already produced the destination', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    try {
      const destination = join(dir, 'archive.tar.gz');
      writeFileSync(destination, 'x');
      writeFileSync(`${destination}.downloading`, JSON.stringify({ pid: 4242 }));
      alive.mockReturnValue(true);
      expect(await waitForPeerDownload(host, destination, undefined)).toBe(true);
      expect(rmSync.toString()).toBeDefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('takes over when the marker owner is dead', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    try {
      const destination = join(dir, 'archive.tar.gz');
      writeFileSync(`${destination}.downloading`, JSON.stringify({ pid: 4242 }));
      alive.mockReturnValue(false);
      expect(await waitForPeerDownload(host, destination, undefined)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('downloads immediately without a marker', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    try {
      expect(await waitForPeerDownload(host, join(dir, 'archive.tar.gz'), undefined)).toBe(false);
      expect(alive).not.toHaveBeenCalled();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('waitForWindowFocus', () => {
  it('asks immediately when the window is focused', async () => {
    const onStatus = vi.fn();
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    try {
      const focusedHost = { onStatus, isWindowFocused: () => true };
      expect(await waitForWindowFocus(focusedHost as never, dir, undefined, 'waiting')).toBe(true);
      expect(onStatus).not.toHaveBeenCalled();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('treats a missing focus hook as focused', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    try {
      expect(await waitForWindowFocus(host, dir, undefined, 'waiting')).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('defers to a live peer holding the provisioning lock', async () => {
    const onStatus = vi.fn();
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    try {
      writeFileSync(join(dir, 'provisioning.lock'), JSON.stringify({ pid: 4242 }));
      alive.mockReturnValue(true);
      expect(await waitForWindowFocus(host, dir, undefined, 'waiting')).toBe(false);
      expect(onStatus).not.toHaveBeenCalled();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('waits while unfocused, then asks once focused', async () => {
    vi.useFakeTimers();
    const onStatus = vi.fn();
    const dir = mkdtempSync(join(tmpdir(), 'tlc-prov-'));
    let focused = false;
    const focusHost = { onStatus, isWindowFocused: () => focused };
    try {
      const waiting = waitForWindowFocus(focusHost as never, dir, undefined, 'waiting');
      await vi.advanceTimersByTimeAsync(1999);
      expect(onStatus).toHaveBeenCalledTimes(1);
      focused = true;
      await vi.advanceTimersByTimeAsync(1);
      await expect(waiting).resolves.toBe(true);
    } finally {
      vi.useRealTimers();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
