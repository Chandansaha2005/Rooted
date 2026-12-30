import Dexie, { type Table } from 'dexie';
import type { Activity, AppSettings, Tree } from '../../types/domain.ts';
import { activitySchema, settingsSchema, treeSchema } from '../../types/schemas.ts';

class RootedDatabase extends Dexie {
  trees!: Table<Tree, string>;
  activities!: Table<Activity, string>;
  settings!: Table<AppSettings & { id: string }, string>;

  constructor() {
    super('rooted_local_db');
    this.version(1).stores({
      trees: 'id, category, archived, createdAt',
      activities: 'id, treeId, timestamp, kind',
      settings: 'id',
    });
  }
}

const db = new RootedDatabase();
const SETTINGS_ID = 'default';

export const DEFAULT_SETTINGS: AppSettings = {
  schemaVersion: 1,
  reducedMotion: false,
  soundEnabled: false,
};

export interface LoadedSnapshot {
  tree: Tree | null;
  activities: Activity[];
  settings: AppSettings;
  corruptedRecordsSkipped: number;
}

export async function loadMoneyTreeSnapshot(): Promise<LoadedSnapshot> {
  const [rawTrees, rawSettings] = await Promise.all([
    db.trees.where('category').equals('money').toArray(),
    db.settings.get(SETTINGS_ID),
  ]);

  let corrupted = 0;
  let tree: Tree | null = null;
  for (const candidate of rawTrees) {
    const parsed = treeSchema.safeParse(candidate);
    if (parsed.success && !parsed.data.archived) {
      tree = parsed.data;
      break;
    }
    if (!parsed.success) corrupted += 1;
  }

  let activities: Activity[] = [];
  if (tree) {
    const rawActivities = await db.activities.where('treeId').equals(tree.id).toArray();
    for (const candidate of rawActivities) {
      const parsed = activitySchema.safeParse(candidate);
      if (parsed.success) {
        activities.push(parsed.data);
      } else {
        corrupted += 1;
      }
    }
  }

  const parsedSettings = rawSettings ? settingsSchema.safeParse(rawSettings) : null;
  const settings = parsedSettings?.success ? parsedSettings.data : DEFAULT_SETTINGS;

  return { tree, activities, settings, corruptedRecordsSkipped: corrupted };
}

export async function saveTree(tree: Tree): Promise<Tree> {
  const validated = treeSchema.parse(tree);
  await db.trees.put(validated);
  return validated;
}

export async function saveActivity(activity: Activity): Promise<Activity> {
  const validated = activitySchema.parse(activity);
  await db.activities.put(validated);
  return validated;
}

export async function deleteActivityById(id: string): Promise<void> {
  await db.activities.delete(id);
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const validated = settingsSchema.parse(settings);
  await db.settings.put({ id: SETTINGS_ID, ...validated });
  return validated;
}

export async function clearAllLocalData(): Promise<void> {
  await db.transaction('rw', db.trees, db.activities, db.settings, async () => {
    await db.trees.clear();
    await db.activities.clear();
    await db.settings.clear();
  });
}
