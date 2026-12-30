import { z } from 'zod';

export const MONEY_CATEGORIES = [
  'Salary',
  'Freelance',
  'Gift',
  'Savings',
  'Food',
  'Bills',
  'Transport',
  'Shopping',
  'Other',
] as const;

export const thresholdsSchema = z
  .array(z.number().int().finite())
  .min(2, 'At least two thresholds are required')
  .max(7, 'At most seven stage thresholds are supported')
  .refine(
    (arr) => {
      for (let i = 1; i < arr.length; i += 1) {
        if (arr[i] <= arr[i - 1]) return false;
      }
      return true;
    },
    { message: 'Thresholds must be strictly increasing' },
  );

export const treeSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().trim().min(1, 'Enter a tree name').max(40, 'Keep name under 40 characters'),
  category: z.literal('money'),
  species: z.literal('ginkgo'),
  theme: z.literal('gold-sage'),
  createdAt: z.number().int().finite().positive(),
  goalMinor: z.number().int().finite().positive('Goal must be greater than zero'),
  unit: z.literal('INR'),
  thresholds: thresholdsSchema,
  seed: z.number().int().finite().nonnegative(),
  openingBalanceMinor: z.number().int().finite(),
  archived: z.boolean(),
});

export const activitySchema = z.object({
  id: z.string().min(1).max(120),
  treeId: z.string().min(1).max(120),
  kind: z.enum(['income', 'expense']),
  valueMinor: z.number().int().finite().positive('Amount must be greater than zero'),
  unit: z.literal('INR'),
  description: z.string().trim().max(120, 'Keep note under 120 characters'),
  timestamp: z.number().int().finite().positive(),
  sequence: z.number().int().positive().optional(),
  source: z.literal('manual'),
  category: z.string().trim().max(32).optional(),
});

export const settingsSchema = z.object({
  schemaVersion: z.number().int().positive(),
  reducedMotion: z.boolean(),
  soundEnabled: z.boolean(),
});

export type ValidatedTree = z.infer<typeof treeSchema>;
export type ValidatedActivity = z.infer<typeof activitySchema>;
export type ValidatedSettings = z.infer<typeof settingsSchema>;
