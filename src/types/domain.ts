export type TreeCategory = 'money';
export type TreeSpecies = 'ginkgo';
export type ActivityKind = 'income' | 'expense';
export type ActivitySource = 'manual';

export const STAGE_NAMES = [
  'Seed',
  'Sprout',
  'Sapling',
  'Young',
  'Mature',
  'Flourishing',
  'Ancient',
] as const;

export type StageName = (typeof STAGE_NAMES)[number];

/** Default INR milestones in integer paise: ₹0, ₹1k, ₹5k, ₹10k, ₹25k, ₹50k, ₹1L */
export const DEFAULT_MONEY_THRESHOLDS_MINOR: readonly number[] = [
  0,
  100_000,
  500_000,
  1_000_000,
  2_500_000,
  5_000_000,
  10_000_000,
];

export interface Tree {
  id: string;
  name: string;
  category: TreeCategory;
  species: TreeSpecies;
  theme: 'gold-sage';
  createdAt: number;
  goalMinor: number;
  unit: 'INR';
  thresholds: number[];
  seed: number;
  openingBalanceMinor: number;
  archived: boolean;
}

export interface Activity {
  id: string;
  treeId: string;
  kind: ActivityKind;
  /** Nonnegative integer minor units (paise). Direction comes from `kind`. */
  valueMinor: number;
  unit: 'INR';
  description: string;
  /** Epoch milliseconds UTC. Ties use entry order, then ID for legacy records. */
  timestamp: number;
  sequence?: number;
  source: ActivitySource;
  category?: string;
}

export interface MilestoneEvent {
  id: string;
  treeId: string;
  stageIndex: number;
  stage: number;
  stageName: StageName;
  thresholdMinor: number;
  timestamp: number;
  activityId: string | null;
}

export type WeatherMood = 'sunny' | 'calm' | 'cloudy';

export interface GrowthState {
  currentBalanceMinor: number;
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  activityCount: number;
  /** Highest milestone threshold earned during valid chronological replay. */
  highestEarnedMilestoneMinor: number;
  /** 1-based stage number (1..7). */
  stage: number;
  /** 0-based stage index (0..6). */
  stageIndex: number;
  stageName: StageName;
  currentThresholdMinor: number;
  nextThresholdMinor: number | null;
  /** Clamped [0, 1] visual fraction toward next milestone based on current balance. */
  fraction: number;
  /** Continuous visual growth factor in [0, 1] for subtle inter-stage sizing. */
  stageSubProgress: number;
  /** Percentage of overall goal reached (unclamped, null if goal <= 0). */
  goalFraction: number;
  /** True when current balance is below the highest earned milestone threshold. */
  isBelowPeakMilestone: boolean;
  /** Temporary ambient mood — never harms permanent earned stage. */
  weatherMood: WeatherMood;
  milestones: MilestoneEvent[];
  unlockedAssets: string[];
}

export interface TreeEffectEvent {
  id: number;
  type: 'income' | 'expense' | 'milestone' | 'tap' | 'reset-camera';
  intensity: number;
  stage?: number;
}

export interface AppSettings {
  schemaVersion: number;
  reducedMotion: boolean;
  soundEnabled: boolean;
}
