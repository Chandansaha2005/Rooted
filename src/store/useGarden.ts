import { demo } from '../engine/garden/demo.ts';
import { create } from 'zustand';
import { GithubClient, GithubError } from '../services/github/client.ts';
import { enrich, message, synchronize, type InventoryChanges } from '../services/github/sync.ts';
import { username } from '../services/github/model.ts';
import { type GardenSnapshot, baseline, byLogin, lastGarden, saveGarden } from '../services/storage/gardenDb.ts';

interface GardenState {
  ready: boolean;
  preview: () => void;
  garden?: GardenSnapshot;
  cached: boolean;
  changes?: InventoryChanges;
  progress?: string;
  warning?: string;
  switching: boolean;
  hydrate: () => Promise<void>;
  connect: (login: string, resume?: boolean) => Promise<void>;
  switchProfile: (open: boolean) => void;
  cancel: () => void;
}

const client = new GithubClient();
let current: AbortController | undefined;
function schedule(login: string, signal: AbortSignal, at: number, online = false) {
  const resume = () => {
    if (signal.aborted) return;
    if (!navigator.onLine) {
      window.addEventListener('online', resume, { once: true, signal });
      return;
    }
    if (Date.now() < at) return schedule(login, signal, at);
    void useGarden.getState().connect(login, true);
  };
  if (online && !navigator.onLine) window.addEventListener('online', resume, { once: true, signal });
  else {
    const timer = window.setTimeout(resume, Math.min(2147483647, Math.max(0, at-Date.now())+500));
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  }
}
const storageWarning = 'Browser storage is unavailable. This update may disappear on reload.';

export const useGarden = create<GardenState>((set, get) => ({
  ready: false,
  preview: () => {
    if(location.search) history.replaceState(null,'',location.pathname+'?demo=1');
    current?.abort();
    set({ready:true, garden:demo, switching:false, cached:false, warning:undefined, changes:undefined, progress:undefined});
  },
  switching: false,
  cached: true,
  hydrate: async () => {
    if(get().ready) return;
    const query=new URLSearchParams(location.search);
    if(query.get('demo')==='1') return get().preview();
    const shared=query.get('garden');
    if(shared!==null) {
      set({ready:true});
      return get().connect(shared);
    }
    try {
      const garden = await lastGarden();
      if (!get().ready) {
        set({ garden, ready: true });
        if (garden && (Date.now()-Date.parse(garden.observedAt) >= 900000 || !garden.complete ||
            garden.repositories.some(r=>r.branch && (!r.commits || r.stale) && !r.attemptedAt))) {
          current = new AbortController();
          schedule(garden.profile.login, current.signal, Date.now());
        }
      }
    } catch {
      set({ ready: true, warning: storageWarning });
    }
  },
  switchProfile: switching => {
    if (switching) current?.abort();
    set({ switching, warning: undefined, progress: undefined });
  },
  cancel: () => {
    current?.abort();
    set({ progress: undefined });
  },
  connect: async (raw, resume) => {
    const parsed = username.safeParse(raw);
    if (!parsed.success) {
      set({ warning: parsed.error.issues[0].message });
      return;
    }
    current?.abort();
    current = new AbortController();
    const { signal } = current;
    const login = parsed.data;
    const query=new URLSearchParams(location.search);
    if(query.has('demo') || (query.has('garden') && query.get('garden')!==login))
      history.replaceState(null,'',location.pathname);
    const same = get().garden !== demo && login.toLowerCase() === get().garden?.profile.login.toLowerCase();
    set({ warning: undefined, changes: undefined });
    let storageFailed = false;
    let retry = 0;
    if (!same) {
      set({ progress: 'Finding @' + login + '…' });
      const saved = await byLogin(login).catch(() => undefined);
      if (signal.aborted) return;
      if (saved) {
        await saveGarden(saved, signal).catch(() => { storageFailed = true; });
        if (signal.aborted) return;
        set({ garden: saved, switching: false, cached: true });
      }
    }
    try {
      const report: import('../services/github/sync.ts').Progress = async (progress, inventory) => {
          if (signal.aborted) return;
          set({ progress });
          if (!inventory) return;
          // A reload or cancellation during slower history checks keeps the discovered list.
          const saved = await saveGarden(inventory, signal).catch(() => { storageFailed = true; });
          if (!signal.aborted) set({
            garden: saved ? saved.selected : structuredClone(inventory),
            switching: false, cached: false, warning: storageFailed ? storageWarning : undefined,
          });};
      const active = get().garden;
      const result = resume && same && active?.complete &&
        Date.now()-Date.parse(active.observedAt) < 900000 &&
        active.repositories.some(r=>r.branch && (r.stale || !r.commits))
        ? await enrich(structuredClone(active), client, report, signal, undefined, true)
        : await synchronize(login, client,
          id => baseline(id).catch(() => { storageFailed = true; return undefined; }),
          report, signal);
      signal.throwIfAborted();
      retry = result.continueAt ?? 0;
      let garden: GardenSnapshot = result.snapshot;
      let warning = result.warning ?? (client.fallback ? 'Using public GitHub access. Lower request limits apply.' : undefined);
      let cached = false;
      try {
        const { selected, kept } = await saveGarden(garden, signal);
        if (kept) {
          warning = 'Incomplete refresh (' + garden.repositories.length + ' found). Showing the previous snapshot. ' + warning;
          cached = true;
        }
        garden = selected;
      } catch {
        storageFailed = true;
      }
      if (storageFailed) warning = [warning, storageWarning].filter(Boolean).join(' ');
      if (!signal.aborted) set({ garden, cached, warning, switching: false, changes: result.changes });
    } catch (error) {
      if (signal.aborted) return;
      const offline = error instanceof GithubError && (error.status === 0 || error.limited || error.status >= 500);
      const fallback = offline && get().switching && same ? get().garden :
        !same && offline ? await byLogin(login).catch(() => undefined) : undefined;
      if (signal.aborted) return;
      if (fallback) {
        const saved = await saveGarden(fallback, signal).catch(() => undefined);
        if (!signal.aborted) set({ garden: fallback, switching: false, cached: true,
          warning: message(error) + (saved ? '' : ' ' + storageWarning) });
      } else {
        set({ warning: message(error), cached: true });
      }
    } finally {
      if (!signal.aborted) {
        set({ progress: undefined });
        const at = client.budget.blocked ? client.budget.until : retry;
        if (at || !navigator.onLine) schedule(login, signal, at, true);
      }
    }
  },
}));
