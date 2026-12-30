import Dexie, { type Table } from 'dexie';
import { snapshotSchema, type Snapshot } from '../github/model.ts';
import { extendLayout, layoutSchema, type Layout } from '../../engine/garden/layout.ts';

export type GardenSnapshot = Snapshot & { layout?: Layout };

const db = new Dexie('rooted_public_gardens');
db.version(1).stores({ gardens: 'id,login', connection: 'key' });

interface Garden {
  id: number;
  login: string;
  latest: Snapshot;
  layout?: Layout;
}
const gardens: Table<Garden, number> = db.table('gardens');
const connection: Table<{ key: string; id: number }, string> = db.table('connection');

function validated(record?: Garden) {
  if (!record) return;
  const snapshot = snapshotSchema.parse(record.latest);
  if (snapshot.profile.id !== record.id) throw new Error('Invalid saved garden.');
  const layout = record.layout && layoutSchema.parse(record.layout);
  return { ...snapshot, layout };
}

export async function lastGarden() {
  const active = await connection.get('active');
  if (active) return validated(await gardens.get(active.id));
}

export async function byLogin(login: string) {
  const matches = await gardens.where('login').equals(login.toLowerCase()).toArray();
  // A reused login can correspond to multiple historical account IDs.
  if (matches.length === 1) return validated(matches[0]);
}

export async function baseline(id: number) {
  const snapshot = validated(await gardens.get(id));
  if (snapshot?.complete) return snapshot;
}

export async function saveGarden(data: Snapshot, signal: AbortSignal) {
  const latest = snapshotSchema.parse(data);
  const { id } = latest.profile;
  return db.transaction('rw', gardens, connection, async () => {
    const old = await gardens.get(id);
    signal.throwIfAborted();
    // Never replace a complete inventory or a larger partial result with a failed page.
    const found = new Set(latest.repositories.map(r => r.id));
    const keep = !latest.complete && old && (old.latest.complete ||
      old.latest.repositories.some(r => !found.has(r.id)));
    const selected = keep ? snapshotSchema.parse(old.latest) : latest;
    // P2 records have no layout. Assign their slots before considering new IDs.
    const previous = old?.layout ? layoutSchema.parse(old.layout)
      : old && extendLayout(id, old.latest.repositories.map(r => r.id));
    const layout = extendLayout(id, selected.repositories.map(r => r.id), previous);
    await gardens.put({
      layout,
      id, login: selected.profile.login.toLowerCase(), latest: selected,
    });
    await connection.put({ key: 'active', id });
    signal.throwIfAborted();
    return { selected: { ...selected, layout }, kept: Boolean(keep) };
  });
}
