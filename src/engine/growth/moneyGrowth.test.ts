import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MONEY_THRESHOLDS_MINOR,
  type Activity,
  type Tree,
} from '../../types/domain.ts';
import { computeMoneyGrowthState } from './moneyGrowth.ts';
import { formatInrMinor, parseInrToMinor } from '../../utils/format.ts';

function makeTree(overrides?: Partial<Tree>): Tree {
  return {
    id: 'tree_money_1',
    name: 'Emergency Reserve',
    category: 'money',
    species: 'ginkgo',
    theme: 'gold-sage',
    createdAt: 1_700_000_000_000,
    goalMinor: 10_000_000,
    unit: 'INR',
    thresholds: [...DEFAULT_MONEY_THRESHOLDS_MINOR],
    seed: 4242,
    openingBalanceMinor: 0,
    archived: false,
    ...overrides,
  };
}

function makeActivity(overrides: Partial<Activity> & Pick<Activity, 'id' | 'kind' | 'valueMinor'>): Activity {
  return {
    treeId: 'tree_money_1',
    unit: 'INR',
    description: '',
    timestamp: 1_700_000_100_000,
    source: 'manual',
    ...overrides,
  };
}

describe('Money growth engine', () => {
  it('computes opening balance baseline as Stage 1 Seed with clamped zero fraction', () => {
    const state = computeMoneyGrowthState(makeTree({ openingBalanceMinor: 0 }), []);
    expect(state.currentBalanceMinor).toBe(0);
    expect(state.stage).toBe(1);
    expect(state.stageName).toBe('Seed');
    expect(state.nextThresholdMinor).toBe(100_000);
    expect(state.fraction).toBe(0);
    expect(state.milestones).toHaveLength(0);
    expect(state.weatherMood).toBe('sunny');
  });

  it('preserves negative balances without clamping balance, while clamping fraction to 0', () => {
    const tree = makeTree({ openingBalanceMinor: 50_000 }); // ₹500
    const state = computeMoneyGrowthState(tree, [
      makeActivity({ id: 'a1', kind: 'expense', valueMinor: 120_000 }), // -₹1,200
    ]);
    expect(state.currentBalanceMinor).toBe(-70_000); // -₹700
    expect(state.totalExpenseMinor).toBe(120_000);
    expect(state.stage).toBe(1);
    expect(state.fraction).toBe(0);
    expect(state.weatherMood).toBe('cloudy');
  });

  it('handles exact integer paise arithmetic without floating-point drift', () => {
    const tree = makeTree({ openingBalanceMinor: 0 });
    const state = computeMoneyGrowthState(tree, [
      makeActivity({ id: 'a1', kind: 'income', valueMinor: 10 }), // ₹0.10
      makeActivity({ id: 'a2', kind: 'income', valueMinor: 20 }), // ₹0.20
    ]);
    expect(state.currentBalanceMinor).toBe(30);
    expect(formatInrMinor(state.currentBalanceMinor)).toBe('₹0.30');
  });

  it('triggers milestone at exact threshold boundary equality', () => {
    const tree = makeTree();
    const state = computeMoneyGrowthState(tree, [
      makeActivity({ id: 'a1', kind: 'income', valueMinor: 100_000 }), // exactly ₹1,000
    ]);
    expect(state.stage).toBe(2);
    expect(state.stageName).toBe('Sprout');
    expect(state.milestones).toHaveLength(1);
    expect(state.milestones[0]?.activityId).toBe('a1');
    expect(state.fraction).toBe(0);
  });

  it('retains earned milestone permanently after ordinary spending below threshold', () => {
    const tree = makeTree();
    const state = computeMoneyGrowthState(tree, [
      makeActivity({ id: 'a1', kind: 'income', valueMinor: 600_000, timestamp: 1_700_000_010_000 }), // ₹6,000 -> Sapling (3)
      makeActivity({ id: 'a2', kind: 'expense', valueMinor: 550_000, timestamp: 1_700_000_020_000 }), // drop to ₹500
    ]);
    expect(state.currentBalanceMinor).toBe(50_000);
    expect(state.stage).toBe(3);
    expect(state.stageName).toBe('Sapling');
    expect(state.highestEarnedMilestoneMinor).toBe(500_000);
    expect(state.isBelowPeakMilestone).toBe(true);
    expect(state.weatherMood).toBe('cloudy');
    expect(state.fraction).toBe(0);
    expect(state.milestones.map((m) => m.stage)).toEqual([2, 3]);
  });

  it('replays and removes unsupported milestone awards when income is deleted or corrected', () => {
    const tree = makeTree();
    const original = [
      makeActivity({ id: 'a1', kind: 'income', valueMinor: 600_000, timestamp: 1_700_000_010_000 }),
      makeActivity({ id: 'a2', kind: 'income', valueMinor: 50_000, timestamp: 1_700_000_020_000 }),
    ];
    expect(computeMoneyGrowthState(tree, original).stage).toBe(3);

    // Delete a1 (correction): only ₹500 remains -> back to Seed (stage 1)
    const afterDelete = original.filter((item) => item.id !== 'a1');
    const replayed = computeMoneyGrowthState(tree, afterDelete);
    expect(replayed.currentBalanceMinor).toBe(50_000);
    expect(replayed.stage).toBe(1);
    expect(replayed.milestones).toHaveLength(0);
    expect(replayed.isBelowPeakMilestone).toBe(false);
  });

  it('orders equal-timestamp activities deterministically by id', () => {
    const ts = 1_700_000_050_000;
    const tree = makeTree();
    const a = makeActivity({ id: 'a_first', kind: 'income', valueMinor: 150_000, timestamp: ts });
    const b = makeActivity({ id: 'b_second', kind: 'expense', valueMinor: 100_000, timestamp: ts });

    const s1 = computeMoneyGrowthState(tree, [a, b]);
    const s2 = computeMoneyGrowthState(tree, [b, a]);

    expect(s1.stage).toBe(2); // a_first lifts balance to ₹1,500 before b_second spends ₹1,000
    expect(s2.stage).toBe(2);
    expect(s1.milestones).toEqual(s2.milestones);
  });

  it('unlocks all 7 stages and caps at Ancient with fraction 1', () => {
    const tree = makeTree({ openingBalanceMinor: 15_000_000 }); // ₹1,50,000
    const state = computeMoneyGrowthState(tree, []);
    expect(state.stage).toBe(7);
    expect(state.stageName).toBe('Ancient');
    expect(state.nextThresholdMinor).toBeNull();
    expect(state.fraction).toBe(1);
    expect(state.milestones).toHaveLength(6);
    expect(state.milestones.every((m) => m.activityId === null)).toBe(true);
  });

  it('rejects non-increasing thresholds', () => {
    const bad = makeTree({ thresholds: [0, 500_000, 500_000] });
    expect(() => computeMoneyGrowthState(bad, [])).toThrow(/strictly increasing/i);
  });

  it('parses and formats INR values accurately', () => {
    expect(parseInrToMinor('1,250.50')).toBe(125_050);
    expect(parseInrToMinor('₹500')).toBe(50_000);
    expect(parseInrToMinor('0', { allowZero: true })).toBe(0);
    expect(parseInrToMinor('0')).toBeNull();
    expect(parseInrToMinor('-200')).toBeNull();
    expect(parseInrToMinor('-200', { allowNegative: true })).toBe(-20_000);
    expect(parseInrToMinor('12.345')).toBeNull();
    expect(formatInrMinor(-20_050)).toBe('−₹200.50');
    expect(formatInrMinor(1_000_000, { compact: true })).toBe('₹10k');
    expect(formatInrMinor(10_000_000, { compact: true })).toBe('₹1L');
  });
});

describe('P1.6 financial regressions', () => {
  it.each([['z', 'a'], ['a', 'z']])('keeps earned growth for tied entries %s then %s', (first, second) => {
    const income = { ...makeActivity({ id: first, kind: 'income', valueMinor: 100_000 }), sequence: 1 };
    const expense = { ...makeActivity({ id: second, kind: 'expense', valueMinor: 100_000 }), sequence: 2 };
    const replay = computeMoneyGrowthState(makeTree(), [expense, income]);
    expect(replay.currentBalanceMinor).toBe(0);
    expect(replay.stage).toBe(2);
    expect(replay.milestones[0]?.activityId).toBe(first);
  });

  it.each(['1,2', '1₹2', '1 2', '1,,000', '1,00,00', '1.2,3'])('rejects malformed INR %s', raw => {
    expect(parseInrToMinor(raw)).toBeNull();
  });

  it('accepts correctly grouped currency including Indian grouping', () => {
    expect(parseInrToMinor('₹ 1,23,456.78')).toBe(12345678);
    expect(parseInrToMinor('−₹123,456.78', { allowNegative: true })).toBe(-12345678);
  });
});
