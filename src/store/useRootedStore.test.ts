import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as db from '../services/storage/rootedDb.ts';
import { activitySchema } from '../types/schemas.ts';
import { useRootedStore } from './useRootedStore.ts';

const state = useRootedStore.getState;
const tree = { name: 'Test', openingBalanceMinor: 0, goalMinor: 10_000_000 };
const income = { kind: 'income', valueMinor: 100_000, timestamp: 60_000, description: 'Income' } as const;

describe('Money Tree writes', () => {
  beforeEach(async () => {
    useRootedStore.setState(useRootedStore.getInitialState(), true);
    vi.spyOn(db, 'saveTree').mockImplementation(async value => value);
    vi.spyOn(db, 'saveActivity').mockImplementation(async value => activitySchema.parse(value));
    await state().plantMoneyTree(tree);
  });

  afterEach(() => vi.restoreAllMocks());

  it('serializes overlapping saves and preserves entry order on edits and reload', async () => {
    await Promise.all([
      state().addActivity(income),
      state().addActivity({ ...income, kind: 'expense' }),
    ]);
    const [first, second] = state().activities;
    expect(first.sequence).toBe(1);
    expect(second.sequence).toBe(2);
    expect(state().growth?.stage).toBe(2);
    await state().updateActivity(first.id, { ...income, description: 'Edited' });
    const records = state().activities.map(item => activitySchema.parse(item));
    expect(records[0].sequence).toBe(1);
    vi.spyOn(db, 'loadMoneyTreeSnapshot').mockResolvedValue({
      tree: state().tree, activities: records.reverse(), settings: db.DEFAULT_SETTINGS, corruptedRecordsSkipped: 0,
    });
    await state().hydrate();
    expect(state().growth?.stage).toBe(2);
    expect(state().growth?.currentBalanceMinor).toBe(0);
  });

  it('rejects invalid records without applying effects or changing the balance', async () => {
    const before = state();
    expect(await state().addActivity({ ...income, timestamp: -1 })).toBe(false);
    expect(await state().addActivity({ ...income, valueMinor: 0 })).toBe(false);
    expect(state().growth).toBe(before.growth);
    expect(state().lastEffect).toBe(before.lastEffect);
    expect(state().activities).toHaveLength(0);
    expect(state().storageError).toBeTruthy();
    expect(await state().addActivity(income)).toBe(true);
    expect(state().storageError).toBeNull();
  });

  it('keeps the saved snapshot on failed edits, deletes, preferences and reset', async () => {
    await state().addActivity(income);
    const before = state();
    const id = before.activities[0].id;
    const error = new Error('Storage blocked');
    vi.mocked(db.saveActivity).mockRejectedValue(error);
    vi.mocked(db.saveTree).mockRejectedValue(error);
    vi.spyOn(db, 'deleteActivityById').mockRejectedValue(error);
    vi.spyOn(db, 'clearAllLocalData').mockRejectedValue(error);
    vi.spyOn(db, 'saveSettings').mockRejectedValue(error);
    expect(await state().updateActivity(id, { ...income, valueMinor: 100 })).toBe(false);
    expect(await state().removeActivity(id)).toBe(false);
    expect(await state().updateTreeDetails({ ...tree, name: 'Changed' })).toBe(false);
    expect(await state().setReducedMotion(true)).toBe(false);
    expect(await state().resetLocalForest()).toBe(false);
    expect(state().tree).toBe(before.tree);
    expect(state().activities).toBe(before.activities);
    expect(state().settings).toBe(before.settings);
    expect(state().growth).toBe(before.growth);
  });
});
