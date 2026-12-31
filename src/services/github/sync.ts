import { GithubClient, GithubError, origin, relation } from './client.ts';
import { normalize, readProfile, username, type Snapshot, type Repository } from './model.ts';

export type Progress = (label: string, data?: Snapshot) => void | Promise<void>;
export interface InventoryChanges {
  newlyListed: number[];
  growth?: { id: number; from: number }[];
  starDeltas: { id: number; delta: number }[];
}
export type Result = { snapshot: Snapshot; warning?: string; changes?: InventoryChanges; continueAt?: number };

export function message(error: unknown) {
  return error instanceof Error && !(error instanceof SyntaxError)
    ? error.message : 'GitHub returned an unreadable response. Try again.';
}

export async function synchronize(
  input: string,
  client: GithubClient,
  previous: (id: number) => Promise<Snapshot | undefined>,
  progress: Progress,
  signal: AbortSignal,
): Promise<Result> {
  const login = username.parse(input);
  progress('Finding @' + login + '…');
  const response = await client.get(new URL('/users/' + login, origin), signal, {login});
  const profile = readProfile(await response.json());
  const prior = await previous(profile.id);
  const comparable = prior?.complete && prior.profile.id === profile.id;
  const known = new Map(comparable ? prior.repositories.map(r => [r.id, r]) : []);
  const found = new Map<number, Repository>();
  const visited = new Set<string>();
  let url: URL | null = new URL('/users/' + profile.login + '/repos?type=owner&per_page=100', origin);
  let warning: string | undefined;
  let invalid = false;
  // Discovery must finish before the first per-repository request.
  try {
    while (url) {
      if (visited.has(url.href)) throw new Error('GitHub repeated a repository page.');
      visited.add(url.href);
      progress('Discovering repositories · ' + found.size + ' found');
      const pageNumber = url.searchParams.get('page') ?? '1';
      const page = await client.get(url, signal, {login:profile.login, page:pageNumber});
      const records: unknown = await page.json();
      if (!Array.isArray(records)) throw new Error('Unexpected repository list from GitHub.');
      for (const raw of records) {
        const repo = normalize(raw, profile);
        if (!repo) {
          invalid = true;
          continue;
        }
        const old = known.get(repo.id);
        if (old?.branch === repo.branch && old.pushedAt === repo.pushedAt) {
          repo.attemptedAt = old.attemptedAt;
        }
        if (old?.branch === repo.branch && old.commits) {
          repo.commits = old.commits;
          const age = Date.now() - Date.parse(old.commits.checkedAt);
          repo.stale = old.stale || !repo.pushedAt || repo.pushedAt !== old.pushedAt ||
            age < 0 || age >= 3600000;
        }
        repo.page = pageNumber;
        found.set(repo.id, repo);
      }
      url = relation(page, 'next');
      if (url && !['/users/' + profile.login.toLowerCase() + '/repos', '/user/' + profile.id + '/repos'].includes(url.pathname.toLowerCase())) {
        throw new Error('Unexpected GitHub repository pagination link.');
      }
    }
  } catch (error) {
    signal.throwIfAborted();
    if (!found.size) throw error;
    warning = message(error);
  }
  const repositories = [...found.values()];
  const complete = !warning && !invalid && repositories.length === profile.public_repos;
  const snapshot = { profile, repositories, observedAt: new Date().toISOString(), complete };
  if (!complete) {
    return { snapshot, warning: warning ?? 'GitHub returned an incomplete inventory. Refresh to reconcile it.' };
  }

  // Missing IDs may reflect visibility or ownership changes. Never infer deletions.
  const changes: InventoryChanges | undefined = comparable ? { newlyListed: [], starDeltas: [] } : undefined;
  if (changes) {
    for (const repo of repositories) {
      const old = known.get(repo.id);
      if (!old) changes.newlyListed.push(repo.id);
      else if (old.stars !== repo.stars) changes.starDeltas.push({ id: repo.id, delta: repo.stars - old.stars });
    }
  }

  return enrich(snapshot, client, progress, signal, changes);
}

export async function enrich(snapshot: Snapshot, client: GithubClient, progress: Progress,
  signal: AbortSignal, changes?: InventoryChanges, continuing = false): Promise<Result> {
  const { repositories } = snapshot;
  let warning: string | undefined;
  // Oldest observations first. Bound work even when quota headers are hidden.
  const queue = repositories.filter(r => r.branch && (!r.commits || r.stale) &&
    (!continuing || !r.attemptedAt || r.attemptedAt < snapshot.observedAt)).sort((a, b) =>
    (a.attemptedAt ?? '').localeCompare(b.attemptedAt ?? ''));
  if (queue.length) await progress('Found ' + repositories.length + ' public repositories', snapshot);
  let checked = 0;
  let continueAt: number | undefined;
  for (const repo of queue) {
    signal.throwIfAborted();
    if (!client.canEnrich || checked >= 40) {
      continueAt = client.budget.resume || Date.now() + 30000;
      warning = 'Some histories are pending to conserve GitHub requests. Resuming after ' +
        new Date(continueAt).toLocaleTimeString() + '.';
      break;
    }
    if (checked && checked % 10 === 0) await progress('Saving history…', snapshot);
    progress('Checking history · ' + (++checked) + ' of ' + queue.length);
    const previousAttempt = repo.attemptedAt;
    repo.attemptedAt = new Date().toISOString();
    try {
      let extendsTip = false;
      const commits = await client.history(repo, signal, () => { extendsTip = true; }, repo.page);
      if (commits) {
        if (changes && repo.commits && !repo.archived &&
            (extendsTip || (repo.commits.count === 0 && commits.count > 0))) {
          (changes.growth ??= []).push({ id: repo.id, from: repo.commits.count });
        }
        repo.commits = commits;
        repo.stale = false;
      }
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof GithubError) || error.limited || error.status === 0 ||
          error.status === 403 || error.status >= 500) {
        repo.attemptedAt = previousAttempt;
        if (error instanceof GithubError && error.limited) continueAt = client.budget.resume;
        warning = message(error);
        break;
      }
    }
  }
  if (repositories.some(r => r.stale || !r.commits)) {
    warning ??= 'Some default-branch counts could not be verified. Refresh to try again.';
  }
  return { snapshot, warning, changes, continueAt };
}
