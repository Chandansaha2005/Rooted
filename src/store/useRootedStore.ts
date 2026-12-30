import { create } from 'zustand';
import {
  DEFAULT_MONEY_THRESHOLDS_MINOR,
  type Activity,
  type ActivityKind,
  type AppSettings,
  type GrowthState,
  type Tree,
  type TreeEffectEvent,
} from '../types/domain.ts';
import { computeMoneyGrowthState } from '../engine/growth/moneyGrowth.ts';
import {
  clearAllLocalData,
  DEFAULT_SETTINGS,
  deleteActivityById,
  loadMoneyTreeSnapshot,
  saveActivity,
  saveSettings,
  saveTree,
} from '../services/storage/rootedDb.ts';
import { createId } from '../utils/format.ts';

interface MilestoneToast {
  id: number;
  stage: number;
  stageName: string;
}

interface RootedStore {
  hydrated: boolean;
  storageError: string | null;
  tree: Tree | null;
  activities: Activity[];
  growth: GrowthState | null;
  settings: AppSettings;
  lastEffect: TreeEffectEvent | null;
  milestoneToast: MilestoneToast | null;

  hydrate: () => Promise<void>;
  plantMoneyTree: (input: {
    name: string;
    openingBalanceMinor: number;
    goalMinor: number;
  }) => Promise<boolean>;
  updateTreeDetails: (input: {
    name: string;
    openingBalanceMinor: number;
    goalMinor: number;
  }) => Promise<boolean>;
  addActivity: (input: {
    kind: ActivityKind;
    valueMinor: number;
    description: string;
    category?: string;
    timestamp?: number;
  }) => Promise<boolean>;
  updateActivity: (
    id: string,
    patch: {
      kind: ActivityKind;
      valueMinor: number;
      description: string;
      category?: string;
      timestamp: number;
    },
  ) => Promise<boolean>;
  removeActivity: (id: string) => Promise<boolean>;
  setReducedMotion: (reducedMotion: boolean) => Promise<boolean>;
  triggerTapEffect: () => void;
  triggerCameraReset: () => void;
  dismissMilestoneToast: () => void;
  clearStorageError: () => void;
  resetLocalForest: () => Promise<boolean>;
}

// Read state inside the queue so overlapping writes in this store cannot
// overwrite one another or assign duplicate sequence numbers.
let pendingWrite = Promise.resolve();

function write(action: () => Promise<void>): Promise<boolean> {
  const result = pendingWrite.then(action).then(
    () => {
      if (useRootedStore.getState().storageError) useRootedStore.setState({ storageError: null });
      return true;
    },
    () => {
      useRootedStore.setState({
        storageError: 'Changes were not saved. Check your input and browser storage, then try again.',
      });
      return false;
    },
  );
  pendingWrite = result.then(() => undefined);
  return result;
}

let effectSeq = 1;

function nextEffect(
  type: TreeEffectEvent['type'],
  intensity = 1,
  stage?: number,
): TreeEffectEvent {
  effectSeq += 1;
  return { id: effectSeq, type, intensity, stage };
}

function deriveGrowth(tree: Tree | null, activities: Activity[]): GrowthState | null {
  if (!tree) return null;
  return computeMoneyGrowthState(tree, activities);
}

function buildThresholdsForGoal(goalMinor: number): number[] {
  if (goalMinor < 10_000) throw new Error('Goal must be at least ₹100.');
  const defaultTop = DEFAULT_MONEY_THRESHOLDS_MINOR[DEFAULT_MONEY_THRESHOLDS_MINOR.length - 1];
  if (goalMinor === defaultTop) {
    return [...DEFAULT_MONEY_THRESHOLDS_MINOR];
  }
  // Keep clean ascending 7-stage curve scaled to the user's goal.
  const weights = [0, 0.01, 0.05, 0.1, 0.25, 0.5, 1];
  const raw = weights.map((w) => Math.round(goalMinor * w));
  const unique: number[] = [0];
  for (let i = 1; i < raw.length; i += 1) {
    const prev = unique[unique.length - 1];
    unique.push(Math.max(prev + 100, raw[i]));
  }
  return unique;
}

export const useRootedStore = create<RootedStore>((set, get) => ({
  hydrated: false,
  storageError: null,
  tree: null,
  activities: [],
  growth: null,
  settings: DEFAULT_SETTINGS,
  lastEffect: null,
  milestoneToast: null,

  hydrate: async () => {
    try {
      const snapshot = await loadMoneyTreeSnapshot();
      const systemReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const mergedSettings: AppSettings = {
        ...snapshot.settings,
        reducedMotion: snapshot.settings.reducedMotion || Boolean(systemReduced),
      };
      set({
        hydrated: true,
        tree: snapshot.tree,
        activities: snapshot.activities,
        growth: deriveGrowth(snapshot.tree, snapshot.activities),
        settings: mergedSettings,
        storageError:
          snapshot.corruptedRecordsSkipped > 0
            ? `${snapshot.corruptedRecordsSkipped} invalid local record(s) were skipped during load.`
            : null,
      });
    } catch {
      set({
        hydrated: true,
        storageError: 'Could not load your tree. Enable browser storage and reload before continuing.',
      });
    }
  },

  plantMoneyTree: ({ name, openingBalanceMinor, goalMinor }) => write(async () => {
    if (get().tree) return;
    const tree: Tree = {
      id: createId('tree'),
      name: name.trim() || 'Money Tree',
      category: 'money',
      species: 'ginkgo',
      theme: 'gold-sage',
      createdAt: Date.now(),
      goalMinor,
      unit: 'INR',
      thresholds: buildThresholdsForGoal(goalMinor),
      seed: Math.floor(Math.random() * 90_000) + 10_000,
      openingBalanceMinor,
      archived: false,
    };

    await saveTree(tree);
    const growth = deriveGrowth(tree, []);
    set({
      tree,
      activities: [],
      growth,
      lastEffect: nextEffect('milestone', 1, growth?.stage ?? 1),
    });
  }),

  updateTreeDetails: ({ name, openingBalanceMinor, goalMinor }) => write(async () => {
    const current = get().tree;
    if (!current) throw new Error('No active tree');
    const updated: Tree = {
      ...current,
      name: name.trim() || current.name,
      openingBalanceMinor,
      goalMinor,
      thresholds: buildThresholdsForGoal(goalMinor),
    };
    await saveTree(updated);
    const growth = deriveGrowth(updated, get().activities);
    set({ tree: updated, growth, milestoneToast: null });
  }),

  addActivity: ({ kind, valueMinor, description, category, timestamp }) => write(async () => {
    const { tree, activities, growth: prevGrowth } = get();
    if (!tree) throw new Error('No active tree');

    const activity: Activity = {
      id: createId('act'),
      treeId: tree.id,
      kind,
      valueMinor,
      unit: 'INR',
      description: description.trim(),
      timestamp: timestamp ?? Date.now(),
      sequence: activities.reduce((max, item) => Math.max(max, item.sequence ?? 0), 0) + 1,
      source: 'manual',
      category: category?.trim() || undefined,
    };

    await saveActivity(activity);
    const nextActivities = [...activities, activity];
    const nextGrowth = computeMoneyGrowthState(tree, nextActivities);
    const crossedMilestone = prevGrowth ? nextGrowth.stage > prevGrowth.stage : false;

    set({
      activities: nextActivities,
      growth: nextGrowth,
      lastEffect: crossedMilestone
        ? nextEffect('milestone', 1.2, nextGrowth.stage)
        : nextEffect(kind, kind === 'income' ? 1 : 0.9, nextGrowth.stage),
      milestoneToast: crossedMilestone
        ? { id: effectSeq, stage: nextGrowth.stage, stageName: nextGrowth.stageName }
        : null,
    });
  }),

  updateActivity: (id, patch) => write(async () => {
    const { tree, activities, growth: prevGrowth } = get();
    if (!tree) throw new Error('No active tree');
    const existing = activities.find((item) => item.id === id);
    if (!existing) throw new Error('Entry unavailable');

    const updated: Activity = {
      ...existing,
      kind: patch.kind,
      valueMinor: patch.valueMinor,
      description: patch.description.trim(),
      category: patch.category?.trim() || undefined,
      timestamp: patch.timestamp,
    };

    await saveActivity(updated);
    const nextActivities = activities.map((item) => (item.id === id ? updated : item));
    const nextGrowth = computeMoneyGrowthState(tree, nextActivities);
    const crossedUp = prevGrowth ? nextGrowth.stage > prevGrowth.stage : false;

    set({
      activities: nextActivities,
      growth: nextGrowth,
      lastEffect: crossedUp
        ? nextEffect('milestone', 1.1, nextGrowth.stage)
        : nextEffect(patch.kind, 0.7, nextGrowth.stage),
      milestoneToast: crossedUp
        ? { id: effectSeq, stage: nextGrowth.stage, stageName: nextGrowth.stageName }
        : null,
    });
  }),

  removeActivity: (id) => write(async () => {
    const { tree, activities } = get();
    if (!tree) throw new Error('No active tree');

    await deleteActivityById(id);
    const nextActivities = activities.filter((item) => item.id !== id);
    const nextGrowth = computeMoneyGrowthState(tree, nextActivities);

    set({
      activities: nextActivities,
      growth: nextGrowth,
      milestoneToast: null,
      lastEffect: nextEffect('expense', 0.45, nextGrowth.stage),
    });
  }),

  setReducedMotion: (reducedMotion) => write(async () => {
    const nextSettings: AppSettings = { ...get().settings, reducedMotion };
    await saveSettings(nextSettings);
    set({ settings: nextSettings });
  }),

  triggerTapEffect: () => {
    set({ lastEffect: nextEffect('tap', 1) });
  },

  triggerCameraReset: () => {
    set({ lastEffect: nextEffect('reset-camera', 1) });
  },

  dismissMilestoneToast: () => set({ milestoneToast: null }),
  clearStorageError: () => set({ storageError: null }),

  resetLocalForest: () => write(async () => {
    await clearAllLocalData();
    set({
      tree: null,
      activities: [],
      growth: null,
      settings: DEFAULT_SETTINGS,
      milestoneToast: null,
      lastEffect: nextEffect('reset-camera', 1),
    });
  }),
}));
