import { z } from 'zod';

export const username = z.string().trim().regex(
  /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i,
  'Use a GitHub username of up to 39 letters or numbers, with single hyphens between them.',
);
const id = z.int().positive();
const count = z.int().nonnegative();
const time = z.iso.datetime({ offset: true });
const name = z.string().regex(/^[a-zA-Z0-9_.-]+$/).refine(value => value !== '.' && value !== '..');
const profile = z.object({
  id, login: username, name: z.string().nullable(), public_repos: count, type: z.literal('User'),
});
export const source = z.object({
  id, name, description: z.string().nullable(), owner: z.object({ id, login: username }),
  private: z.literal(false), visibility: z.literal('public').optional(),
  language: z.string().nullable(), default_branch: z.string().min(1).nullable(),
  stargazers_count: count, forks_count: count, archived: z.boolean(), fork: z.boolean(),
  created_at: time, updated_at: time, pushed_at: time.nullable(),
});

export const sha = z.string().regex(/^[a-f0-9]{40}$/i);
const commits = z.object({
  count, tip: sha.nullable(), checkedAt: time,
}).refine(item => (item.tip === null) === (item.count === 0));

const repository = z.object({
  page: z.string().regex(/^[1-9]\d{0,3}$/).optional(),
  id, name, description: z.string().nullable(), language: z.string().nullable(),
  fullName: z.string(), url: z.string().regex(/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/),
  branch: z.string().min(1).nullable(), stars: count, forks: count,
  fork: z.boolean(), archived: z.boolean(), createdAt: time, updatedAt: time, pushedAt: time.nullable(),
  seed: z.uint32(), attemptedAt: time.nullable(), commits: commits.nullable(), stale: z.boolean(),
});
export const snapshotSchema = z.object({
  profile, observedAt: time, complete: z.boolean(), repositories: z.array(repository),
}).refine(snapshot => {
  const { repositories, profile } = snapshot;
  return (!snapshot.complete || repositories.length === profile.public_repos)
    && new Set(repositories.map(repo => repo.id)).size === repositories.length
    && repositories.every(repo => repo.fullName === profile.login + '/' + repo.name
      && repo.url === 'https://github.com/' + repo.fullName && repo.seed === plantSeed(repo.id));
});
export type Profile = z.infer<typeof profile>;
export type Repository = z.infer<typeof repository>;
export type Snapshot = z.infer<typeof snapshotSchema>;

export function readProfile(data: unknown): Profile {
  const parsed = profile.safeParse(data);
  if (!parsed.success) throw new Error('Expected a public GitHub user profile. Check the username.');
  return parsed.data;
}

// Fold the stable numeric ID into a 32-bit seed. Always key plants by ID, never by seed.
function plantSeed(value: number) {
  let seed = 2166136261;
  for (const digit of String(value)) seed = Math.imul(seed ^ digit.charCodeAt(0), 16777619);
  return seed >>> 0;
}

export function normalize(data: unknown, owner: Profile): Repository | null {
  const result = source.safeParse(data);
  if (!result.success || result.data.owner.id !== owner.id ||
      result.data.owner.login.toLowerCase() !== owner.login.toLowerCase()) return null;
  const r = result.data;
  return {
    id: r.id, name: r.name, description: r.description, language: r.language,
    fullName: owner.login + '/' + r.name,
    url: 'https://github.com/' + owner.login + '/' + r.name,
    branch: r.default_branch, stars: r.stargazers_count, forks: r.forks_count,
    fork: r.fork, archived: r.archived, createdAt: r.created_at, updatedAt: r.updated_at,
    pushedAt: r.pushed_at, seed: plantSeed(r.id), attemptedAt: null, commits: null, stale: false,
  };
}
