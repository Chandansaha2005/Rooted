import {
  STAGE_NAMES,
  type Activity,
  type GrowthState,
  type MilestoneEvent,
  type Tree,
  type WeatherMood,
} from '../../types/domain.ts';

const STAGE_UNLOCKS: readonly string[] = [
  'soil',
  'moss',
  'pebbles',
  'ferns',
  'blossoms',
  'lantern-buds',
  'golden-aura',
];

function compareActivities(a: Activity, b: Activity): number {
  // Legacy v1 entries have no sequence. Preserve their previous ID order.
  return a.timestamp - b.timestamp ||
    (a.sequence ?? 0) - (b.sequence ?? 0) ||
    a.id.localeCompare(b.id);
}

export function sortActivitiesChronological(activities: readonly Activity[]): Activity[] {
  return [...activities].sort(compareActivities);
}

export function sortActivitiesNewestFirst(activities: readonly Activity[]): Activity[] {
  return [...activities].sort((a, b) => compareActivities(b, a));
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

/**
 * Validates that thresholds are strictly increasing integers.
 */
export function areThresholdsValid(thresholds: readonly number[]): boolean {
  if (thresholds.length < 2) return false;
  for (let i = 0; i < thresholds.length; i += 1) {
    if (!Number.isInteger(thresholds[i])) return false;
    if (i > 0 && thresholds[i] <= thresholds[i - 1]) return false;
  }
  return true;
}

/**
 * Builds effective ascending stage thresholds anchored at the tree's configured thresholds.
 */
export function computeMoneyGrowthState(tree: Tree, activities: readonly Activity[]): GrowthState {
  if (!areThresholdsValid(tree.thresholds)) {
    throw new Error('Tree thresholds must be strictly increasing integers.');
  }

  const thresholds = tree.thresholds;
  const maxStageIndex = Math.min(thresholds.length - 1, STAGE_NAMES.length - 1);
  const relevant = sortActivitiesChronological(
    activities.filter((item) => item.treeId === tree.id),
  );

  let runningBalanceMinor = tree.openingBalanceMinor;
  let totalIncomeMinor = 0;
  let totalExpenseMinor = 0;
  let earnedIndex = 0;
  const milestones: MilestoneEvent[] = [];

  const checkMilestones = (timestamp: number, activityId: string | null) => {
    for (let idx = earnedIndex + 1; idx <= maxStageIndex; idx += 1) {
      if (runningBalanceMinor >= thresholds[idx]) {
        earnedIndex = idx;
        milestones.push({
          id: `ms_${tree.id}_${idx}`,
          treeId: tree.id,
          stageIndex: idx,
          stage: idx + 1,
          stageName: STAGE_NAMES[idx] ?? STAGE_NAMES[STAGE_NAMES.length - 1],
          thresholdMinor: thresholds[idx],
          timestamp,
          activityId,
        });
      } else {
        break;
      }
    }
  };

  // Opening balance may already unlock initial milestones.
  checkMilestones(tree.createdAt, null);

  for (const activity of relevant) {
    const amount = Math.max(0, Math.round(activity.valueMinor));
    if (activity.kind === 'income') {
      totalIncomeMinor += amount;
      runningBalanceMinor += amount;
    } else {
      totalExpenseMinor += amount;
      runningBalanceMinor -= amount;
    }
    checkMilestones(activity.timestamp, activity.id);
  }

  const stageIndex = earnedIndex;
  const stage = stageIndex + 1;
  const stageName = STAGE_NAMES[stageIndex] ?? STAGE_NAMES[STAGE_NAMES.length - 1];
  const currentThresholdMinor = thresholds[stageIndex];
  const nextThresholdMinor = stageIndex < maxStageIndex ? thresholds[stageIndex + 1] : null;
  const highestEarnedMilestoneMinor = currentThresholdMinor;

  let fraction = 1;
  if (nextThresholdMinor !== null) {
    const span = nextThresholdMinor - currentThresholdMinor;
    fraction = span > 0 ? clamp01((runningBalanceMinor - currentThresholdMinor) / span) : 0;
  }

  const isBelowPeakMilestone =
    stageIndex > 0
      ? runningBalanceMinor < highestEarnedMilestoneMinor
      : runningBalanceMinor < thresholds[0];

  let weatherMood: WeatherMood = 'sunny';
  if (isBelowPeakMilestone) {
    weatherMood = 'cloudy';
  } else if (runningBalanceMinor < 0) {
    weatherMood = 'cloudy';
  } else if (fraction < 0.25 && stageIndex > 0) {
    weatherMood = 'calm';
  }

  const goalFraction = tree.goalMinor > 0 ? runningBalanceMinor / tree.goalMinor : 0;

  return {
    currentBalanceMinor: runningBalanceMinor,
    totalIncomeMinor,
    totalExpenseMinor,
    activityCount: relevant.length,
    highestEarnedMilestoneMinor,
    stage,
    stageIndex,
    stageName,
    currentThresholdMinor,
    nextThresholdMinor,
    fraction,
    stageSubProgress: fraction,
    goalFraction,
    isBelowPeakMilestone,
    weatherMood,
    milestones,
    unlockedAssets: STAGE_UNLOCKS.slice(0, stage),
  };
}
