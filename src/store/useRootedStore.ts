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
  }) => Promise<void>;
  updateTreeDetails: (input: {
    name: string;
    openingBalanceMinor: number;
    goalMinor: number;
  }) => Promise<void>;
  addActivity: (input: {
    kind: ActivityKind;
    valueMinor: number;
    description: string;
    category?: string;
    timestamp?: number;
  }) => Promise<void>;
  updateActivity: (
    id: string,
    patch: {
      kind: ActivityKind;
      valueMinor: number;
      description: string;
      category?: string;
      timestamp: number;
    },
  ) => Promise<void>;
  removeActivity: (id: string) => Promise<void>;
  setReducedMotion: (reducedMotion: boolean) => Promise<void>;
  triggerTapEffect: () => void;
  triggerCameraReset: () => void;
  dismissMilestoneToast: () => void;
  clearStorageError: () => void;
  resetLocalForest: () => Promise<void>;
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
    } catch (err) {
      set({
        hydrated: true,
        storageError:
          err instanceof Error
            ? `Local storage unavailable: ${err.message}`
            : 'Local storage unavailable. Changes may not persist.',
      });
    }
  },

  plantMoneyTree: async ({ name, openingBalanceMinor, goalMinor }) => {
    const safeGoal = Math.max(10_000, Math.round(goalMinor));
    const tree: Tree = {
      id: createId('tree'),
      name: name.trim() || 'Money Tree',
      category: 'money',
      species: 'ginkgo',
      theme: 'gold-sage',
      createdAt: Date.now(),
      goalMinor: safeGoal,
      unit: 'INR',
      thresholds: buildThresholdsForGoal(safeGoal),
      seed: Math.floor(Math.random() * 90_000) + 10_000,
      openingBalanceMinor: Math.round(openingBalanceMinor),
      archived: false,
    };

    const growth = deriveGrowth(tree, []);
    set({
      tree,
      activities: [],
      growth,
      lastEffect: nextEffect('milestone', 1, growth?.stage ?? 1),
      storageError: null,
    });

    try {
      await saveTree(tree);
    } catch (err) {
      set({
        storageError:
          err instanceof Error ? `Could not save tree: ${err.message}` : 'Could not save tree.',
      });
    }
  },

  updateTreeDetails: async ({ name, openingBalanceMinor, goalMinor }) => {
    const current = get().tree;
    if (!current) return;
    const safeGoal = Math.max(10_000, Math.round(goalMinor));
    const updated: Tree = {
      ...current,
      name: name.trim() || current.name,
      openingBalanceMinor: Math.round(openingBalanceMinor),
      goalMinor: safeGoal,
      thresholds: buildThresholdsForGoal(safeGoal),
    };
    const growth = deriveGrowth(updated, get().activities);
    set({ tree: updated, growth, storageError: null });
    try {
      await saveTree(updated);
    } catch (err) {
      set({
        storageError:
          err instanceof Error ? `Could not update tree: ${err.message}` : 'Could not update tree.',
      });
    }
  },

  addActivity: async ({ kind, valueMinor, description, category, timestamp }) => {
    const { tree, activities, growth: prevGrowth } = get();
    if (!tree) return;

    const activity: Activity = {
      id: createId('act'),
      treeId: tree.id,
      kind,
      valueMinor: Math.max(1, Math.round(valueMinor)),
      unit: 'INR',
      description: description.trim(),
      timestamp: timestamp ?? Date.now(),
      source: 'manual',
      category: category?.trim() || undefined,
    };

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
        : get().milestoneToast,
      storageError: null,
    });

    try {
      await saveActivity(activity);
    } catch (err) {
      set({
        storageError:
          err instanceof Error ? `Could not save entry: ${err.message}` : 'Could not save entry.',
      });
    }
  },

  updateActivity: async (id, patch) => {
    const { tree, activities, growth: prevGrowth } = get();
    if (!tree) return;
    const existing = activities.find((item) => item.id === id);
    if (!existing) return;

    const updated: Activity = {
      ...existing,
      kind: patch.kind,
      valueMinor: Math.max(1, Math.round(patch.valueMinor)),
      description: patch.description.trim(),
      category: patch.category?.trim() || undefined,
      timestamp: patch.timestamp,
    };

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
        : get().milestoneToast,
      storageError: null,
    });

    try {
      await saveActivity(updated);
    } catch (err) {
      set({
        storageError:
          err instanceof Error ? `Could not update entry: ${err.message}` : 'Could not update entry.',
      });
    }
  },

  removeActivity: async (id) => {
    const { tree, activities } = get();
    if (!tree) return;

    const nextActivities = activities.filter((item) => item.id !== id);
    const nextGrowth = computeMoneyGrowthState(tree, nextActivities);

    set({
      activities: nextActivities,
      growth: nextGrowth,
      lastEffect: nextEffect('expense', 0.45, nextGrowth.stage),
      storageError: null,
    });

    try {
      await deleteActivityById(id);
    } catch (err) {
      set({
        storageError:
          err instanceof Error ? `Could not delete entry: ${err.message}` : 'Could not delete entry.',
      });
    }
  },

  setReducedMotion: async (reducedMotion) => {
    const nextSettings: AppSettings = { ...get().settings, reducedMotion };
    set({ settings: nextSettings });
    try {
      await saveSettings(nextSettings);
    } catch {
      // Non-fatal preference persistence failure
    }
  },

  triggerTapEffect: () => {
    set({ lastEffect: nextEffect('tap', 1) });
  },

  triggerCameraReset: () => {
    set({ lastEffect: nextEffect('reset-camera', 1) });
  },

  dismissMilestoneToast: () => set({ milestoneToast: null }),
  clearStorageError: () => set({ storageError: null }),

  resetLocalForest: async () => {
    set({
      tree: null,
      activities: [],
      growth: null,
      milestoneToast: null,
      lastEffect: nextEffect('reset-camera', 1),
      storageError: null,
    });
    try {
      await clearAllLocalData();
    } catch (err) {
      set({
        storageError:
          err instanceof Error ? `Could not clear storage: ${err.message}` : 'Could not clear storage.',
      });
    }
  },
}));
