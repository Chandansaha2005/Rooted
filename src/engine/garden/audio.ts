import type { Atmosphere } from './light.ts';

// Only include recordings supplied to the project. Missing roles stay silent.
const files = import.meta.glob<string>('../../../sounds/*', {
  query: '?url',
  import: 'default',
  eager: true,
});
function clip(role: string) {
  return Object.entries(files).find(
    ([path]) =>
      path
        .split('/')
        .pop()
        ?.toLowerCase()
        .replace(/\.[^.]+$/, '')
        .replace(/[ _-]/g, '') === role,
  )?.[1];
}
export const tracks = {
  birds: clip('birdsenv'),
  night: clip('nightcricket'),
  trees: [1, 2, 3].map((i) => clip('tree' + i)),
};
export function soundPrefs() {
  try {
    const data = JSON.parse(localStorage.getItem('rooted.audio') ?? 'null');
    if (typeof data?.enabled === 'boolean' && Number.isFinite(data.volume))
      return {
        enabled: data.enabled as boolean,
        volume: Math.max(0, Math.min(1, data.volume)),
      };
  } catch {
    /* Storage optional */
  }
  return { enabled: true, volume: 0.32 };
}

export class TreeCycle {
  private last = -Infinity;
  private index = 0;
  next(focused: boolean, enabled: boolean, now: number, cooldown = 900) {
    if (!focused || !enabled || now - this.last < cooldown) return;
    this.last = now;
    return this.index++ % 3;
  }
}

// Stream the long ambience instead of retaining three minutes of decoded PCM.
// One media element per channel. Web Audio gain also works on mobile Safari.
export class GardenAudio {
  private context?: AudioContext;
  private ambient?: HTMLAudioElement;
  private effect?: HTMLAudioElement;
  private bed?: GainNode;
  private hit?: GainNode;
  private active = false;
  private blocked = false;
  private focus = false;
  private preset: Atmosphere = 'Daytime';
  private prefs = soundPrefs();
  private cycle = new TreeCycle();
  private track?: string;
  private timer?: number;
  private playing = false;
  private fading = false;
  private visible = () => {
    if (document.hidden) {
      this.pause();
      void this.context?.suspend().catch(() => {});
    } else if (this.prefs.enabled && !this.blocked) {
      void this.context?.resume().catch(() => {});
      this.sync();
    }
  };
  unlock = () => {
    if (!this.prefs.enabled || !this.prefs.volume) return;
    try {
      if (!this.context) {
        const ctx = (this.context = new AudioContext());
        this.ambient = new Audio();
        this.effect = new Audio();
        this.bed = ctx.createGain();
        this.hit = ctx.createGain();
        ctx
          .createMediaElementSource(this.ambient)
          .connect(this.bed)
          .connect(ctx.destination);
        ctx
          .createMediaElementSource(this.effect)
          .connect(this.hit)
          .connect(ctx.destination);
        this.ambient.loop = true;
        this.ambient.ontimeupdate = () => {
          const a = this.ambient;
          if (a && !this.fading && Number.isFinite(a.duration) && this.track)
            this.gain(
              this.bed,
              Math.min(1, a.currentTime, a.duration - a.currentTime) * 0.6,
            );
        };
      }
      this.blocked = false;
      void this.context.resume().catch(() => {
        this.blocked = true;
      });
      this.sync();
    } catch {
      this.blocked = true;
    }
  };
  enter() {
    this.active = true;
    document.addEventListener('visibilitychange', this.visible);
    window.addEventListener('pointerup', this.unlock, { once: true });
    window.addEventListener('keydown', this.unlock, { once: true });
    return () => {
      this.active = false;
      document.removeEventListener('visibilitychange', this.visible);
      window.removeEventListener('pointerup', this.unlock);
      window.removeEventListener('keydown', this.unlock);
      this.pause();
      this.focus = false;
      this.cycle = new TreeCycle();
      this.track = undefined;
      for (const media of [this.ambient, this.effect])
        if (media) {
          media.ontimeupdate = null;
          media.removeAttribute('src');
          media.load();
        }
      void this.context?.close().catch(() => {});
      this.context =
        this.ambient =
        this.effect =
        this.bed =
        this.hit =
          undefined;
    };
  }
  configure(preset: Atmosphere, prefs: ReturnType<typeof soundPrefs>) {
    this.preset = preset;
    this.prefs = prefs;
    this.sync();
  }
  private gain(node: GainNode | undefined, factor: number) {
    if (!node || !this.context) return;
    node.gain.setTargetAtTime(
      Math.max(0, factor) * this.prefs.volume,
      this.context.currentTime,
      0.08,
    );
  }
  private pause() {
    window.clearTimeout(this.timer);
    this.playing = this.fading = false;
    this.ambient?.pause();
    this.effect?.pause();
  }
  private sync() {
    const a = this.ambient;
    if (!a || !this.active) return;
    if (!this.prefs.enabled || !this.prefs.volume || document.hidden) {
      this.pause();
      return;
    }
    if (this.blocked) return;
    this.gain(this.hit, 0.85);
    const url = this.preset === 'Nighttime' ? tracks.night : tracks.birds;
    window.clearTimeout(this.timer);
    const start = () => {
      this.fading = false;
      if (this.track !== url) {
        a.pause();
        this.playing = false;
        this.track = url;
        if (!url) return;
        a.src = url;
        if (this.bed) this.bed.gain.value = 0;
      }
      this.gain(this.bed, 0.6);
      if (!url || this.playing) return;
      this.playing = true;
      void a.play().catch((error) => {
        if (error.name !== 'AbortError' && this.ambient === a) {
          this.blocked = true;
          this.playing = false;
        }
      });
    };
    if (this.playing && this.track !== url) {
      this.fading = true;
      this.gain(this.bed, 0);
      this.timer = window.setTimeout(start, 300);
    } else start();
  }
  select(focused: boolean) {
    this.focus = focused;
    if (focused) this.interact();
    else this.effect?.pause();
  }
  interact = () => {
    const i = this.cycle.next(
      this.focus,
      this.active &&
        this.prefs.enabled &&
        this.prefs.volume > 0 &&
        !document.hidden,
      performance.now(),
    );
    if (i === undefined || !this.effect || !tracks.trees[i]) return;
    this.effect.pause();
    this.effect.src = tracks.trees[i];
    void this.effect.play().catch(() => {});
  };
}
export const audio = new GardenAudio();
