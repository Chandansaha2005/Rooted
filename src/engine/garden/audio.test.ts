import { it, expect, vi } from 'vitest';
import { TreeCycle, soundPrefs, tracks } from './audio.ts';
it('cycles only deliberate focused cues outside the cooldown', () => {
  const c = new TreeCycle();
  expect(c.next(false, true, 0)).toBeUndefined();
  expect(c.next(true, false, 0)).toBeUndefined();
  expect([0, 500, 900, 1800, 2700].map((t) => c.next(true, true, t))).toEqual([
    0,
    undefined,
    1,
    2,
    0,
  ]);
  expect(tracks.birds).toBeTruthy();
});
it('restores mute and bounds volume', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify({ enabled: false, volume: 3 }),
  });
  expect(soundPrefs()).toEqual({ enabled: false, volume: 1 });
  vi.unstubAllGlobals();
});
