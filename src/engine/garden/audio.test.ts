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

import { GardenAudio } from './audio.ts';
it('streams only one bed, switches after fade, resumes and releases media', () => {
  vi.useFakeTimers();
  const media: MockAudio[] = [];
  class MockAudio {
    src = '';
    loop = false;
    paused = true;
    constructor() {
      media.push(this);
    }
    play = vi.fn(async () => {
      this.paused = false;
    });
    pause() {
      this.paused = true;
    }
    removeAttribute() {
      this.src = '';
    }
    load() {}
  }
  const node = {
    connect: () => node,
    gain: { setTargetAtTime: vi.fn(), value: 0 },
  };
  const close = vi.fn(async () => {});
  class Context {
    createGain = () => node;
    createMediaElementSource = () => node;
    resume = async () => {};
    suspend = async () => {};
    close = close;
  }
  const doc = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('Audio', MockAudio);
  vi.stubGlobal('AudioContext', Context);
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { setTimeout, clearTimeout }),
  );
  const original = tracks.night;
  try {
    tracks.night = 'fixture:night';
    const manager = new GardenAudio(),
      prefs = { enabled: true, volume: 0.4 };
    const exit = manager.enter();
    manager.configure('Morning', prefs);
    expect(media.length).toBe(0);
    manager.unlock();
    manager.configure('Golden hour', prefs);
    const [bed] = media;
    expect(bed.loop).toBe(true);
    expect(bed.play).toHaveBeenCalledTimes(1);
    manager.configure('Nighttime', prefs);
    expect(bed.src).toBe(tracks.birds);
    vi.advanceTimersByTime(310);
    expect(bed.src).toBe('fixture:night');
    expect(bed.play).toHaveBeenCalledTimes(2);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(bed.paused).toBe(true);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(bed.paused).toBe(false);
    exit();
    expect(bed.src).toBe('');
    expect(close).toHaveBeenCalledOnce();
  } finally {
    tracks.night = original;
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
