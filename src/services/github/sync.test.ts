import { afterEach, expect, it, vi } from 'vitest';
import { GithubClient, origin } from './client.ts';
import { normalize, snapshotSchema, username, type Snapshot } from './model.ts';
import { enrich, synchronize } from './sync.ts';

const account = { login: 'Test-user', id: 42, type: 'User' as const, name: null, public_repos: 1 };
const time = '2026-05-01T00:00:00Z';
const repo = {
  id: 7, name: 'sample', description: null, owner: account,
  private: false, language: null, default_branch: 'main', fork: true, archived: true,
  forks_count: 2, stargazers_count: 9, created_at: time, updated_at: time, pushed_at: time,
};
const tip = '1'.repeat(40);
const root = [{ sha: tip, parents: [] }];
const merge = [{ sha: tip, parents: [{ sha: '2'.repeat(40) }, { sha: '3'.repeat(40) }] }];
const url = origin + '/repositories/7/commits?sha=main&per_page=1';
const last = (n: number) => ({ Link: '<' + url + '&page=' + n + '>; rel="last"' });
const next = { Link: '<' + origin + '/user/42/repos?type=owner&per_page=100&page=2>; rel="next"' };
const reply = (body: unknown, headers = {}, status = 200) => Response.json(body, { headers, status });
const signal = new AbortController().signal;
function serve(...responses: Response[]) {
  const mock = vi.fn(async (_url: URL, _options: RequestInit) => {
    const response = responses.shift();
    if (!response) throw new TypeError('offline');
    return response;
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}
const run = (prior?: Snapshot, client = new GithubClient()) =>
  synchronize(' test-user ', client, async () => prior, () => {}, signal);
afterEach(() => { vi.unstubAllGlobals(); });

it('validates usernames before lookup', () => {
  for (const v of ['', 'a--b', '-x', 'x-', 'a/b', '@test', 'a'.repeat(40), 'user name']) {
    expect(username.safeParse(v).success).toBe(false);
  }
  expect(username.parse(' X-9 ')).toBe('X-9');
  expect(username.parse('a'.repeat(39))).toHaveLength(39);
});

it('distinguishes missing profiles, organizations, network errors and empty inventories', async () => {
  serve(reply({}, {}, 404), reply({ ...account, type: 'Organization' }),
    reply({ ...account, public_repos: 0 }), reply([]));
  await expect(run()).rejects.toThrow(/could not find/);
  await expect(run()).rejects.toThrow(/public GitHub user/);
  expect((await run()).snapshot).toMatchObject({ repositories: [], complete: true });
  await expect(run()).rejects.toThrow(/reach GitHub/);
});

it('discovers all pages before enrichment, deduplicates by ID and validates coverage', async () => {
  const mock = serve(reply({ ...account, public_repos: 2 }), reply([repo], next),
    reply([repo, { ...repo, id: 8, name: 'b', default_branch: null }]), reply(merge, last(123)));
  const { snapshot, warning } = await run();
  expect(mock.mock.calls.map(([url]) => url.pathname)).toEqual([
    '/users/test-user', '/users/Test-user/repos', '/user/42/repos', '/repositories/7/commits',
  ]);
  expect(mock.mock.calls[3][0].href).toBe(url);
  expect(mock.mock.calls[0][1]).toMatchObject({ credentials: 'omit', cache: 'no-cache' });
  expect(snapshotSchema.parse(snapshot)).toEqual(snapshot);
  expect(snapshot.complete).toBe(true);
  expect(snapshot.repositories[0]).toMatchObject({
    commits: { count: 123, tip }, language: null, fork: true, archived: true,
    url: 'https://github.com/Test-user/sample', stars: 9, forks: 2,
  });
  expect(snapshot.repositories[1].commits).toBeNull();
  expect(warning).toBeTruthy();
});

it('rejects foreign, private or malformed records without silently treating them as an empty profile', async () => {
  serve(reply(account), reply([{ ...repo, private: true }, { ...repo, owner: { ...account, id: 8 } },
    { ...repo, stargazers_count: -1 }, { ...repo, name: '../../' }]));
  expect((await run()).snapshot).toMatchObject({ complete: false, repositories: [] });
});

it('retains partial discovery on second page failure and rejects foreign pagination links', async () => {
  const mock = serve(reply(account), reply([repo], next), reply({}, {}, 429),
    reply(account), reply([repo], { Link: '<https://example.com/repos>; rel="next"' }));
  for (const warning of [/limit/, /pagination/]) {
    const result = await run();
    expect(result.snapshot.complete).toBe(false);
    expect(result.snapshot.repositories[0].commits).toBeNull();
    expect(result.warning).toMatch(warning);
  }
  expect(mock).toHaveBeenCalledTimes(5);
});

it.each([
  [reply({ message: 'Git Repository is empty.' }, {}, 409), 0],
  [reply({ message: 'Conflict' }, {}, 409), null],
  [reply([], {}, 404), null],
  [reply([]), null],
  [reply(root), 1],
  [reply(root, last(1)), 1],
  [reply(root, last(3)), null],
  [reply(merge), null],
  [reply(merge, last(1)), null],
  [reply(merge, last(3)), 3],
  [reply(merge, { Link: last(3).Link.replace('main', 'other') }), null],
] as const)('uses only verified commit counts for response %#', async (response, expected) => {
  serve(reply(account), reply([repo]), response);
  const { snapshot } = await run();
  expect(snapshot.repositories[0].commits?.count ?? null).toBe(expected);
});

it('preserves identity through rename and uses cached counts only for the compatible branch', async () => {
  const renamed = { ...repo, pushed_at: null, name: 'renamed', stargazers_count: 0 };
  serve(reply(account), reply([repo]), reply(merge, last(6)),
    reply(account), reply([renamed]), reply(merge),
    reply(account), reply([renamed]), reply([], {}, 404),
    reply(account), reply([{ ...renamed, default_branch: 'next' }]), reply([], {}, 404));
  const before = (await run()).snapshot;
  const after = (await run(before)).snapshot;
  expect(after.repositories[0]).toMatchObject({
    name: 'renamed', seed: before.repositories[0].seed, stars: 0, stale: false, commits: { count: 6 },
  });
  expect((await run(after)).snapshot.repositories[0]).toMatchObject({ stale: true, commits: { count: 6 } });
  expect((await run(after)).snapshot.repositories[0].commits).toBeNull();
});

it.each([403, 429])('honors rate response %i without sending a follow-up', async status => {
  const mock = serve(reply(account), reply([repo]), reply({}, { 'Retry-After': '60' }, status));
  const client = new GithubClient();
  expect((await run(undefined, client)).warning).toMatch(/limit/);
  await expect(run(undefined, client)).rejects.toThrow(/limit/);
  expect(mock).toHaveBeenCalledTimes(3);
});

it('reserves quota and continues with pending histories first on refresh', async () => {
  const user = { ...account, public_repos: 2 };
  const repos = [repo, { ...repo, id: 8, name: 'two' }];
  const mock = serve(reply(user), reply(repos), reply(root, { 'x-ratelimit-remaining': '2' }),
    reply(user), reply(repos), reply(root), reply(root));
  const first = await run();
  expect(first.warning).toMatch(/conserve/);
  expect(first.snapshot.repositories[1].commits).toBeNull();
  await run(first.snapshot);
  expect(mock.mock.calls[5][0].pathname).toBe('/repositories/8/commits');
});

it('retries a transient server error once and encodes branch names', async () => {
  const mock = serve(reply({}, {}, 502), reply(root));
  const normalized = normalize({ ...repo, default_branch: 'release/a&b' }, account)!;
  expect((await new GithubClient().history(normalized, signal))?.count).toBe(1);
  expect(mock).toHaveBeenCalledTimes(2);
  expect(mock.mock.calls[1][0].searchParams.get('sha')).toBe('release/a&b');
});

it('compares only complete inventories by ID and reports net changes without inferring deletions', async () => {
  const updated = { ...repo, name: 'other', stargazers_count: 15 };
  const added = { ...repo, id: 10, name: 'added' };
  const two = { ...account, public_repos: 2 };
  serve(reply(account), reply([repo]), reply(root),
    reply(two), reply([updated]), reply(two), reply([added, updated]), reply(root),
    reply(two), reply([updated, added]),
    reply(account), reply([repo]), reply(root));
  const first = await run();
  expect(first.changes).toBeUndefined();
  expect((await run(first.snapshot)).changes).toBeUndefined();
  const second = await run(first.snapshot);
  expect(second.changes).toEqual({ newlyListed: [10], starDeltas: [{ id: 7, delta: 6 }] });
  expect((await run(second.snapshot)).changes).toEqual({ newlyListed: [], starDeltas: [] });
  expect((await run(second.snapshot)).changes).toEqual({ newlyListed: [], starDeltas: [{ id: 7, delta: -6 }] });
});

it('caps enrichment without quota headers and resumes with the next unattempted project', async () => {
  const repos = Array.from({ length: 41 }, (_, index) => ({ ...repo, id: index + 1, name: 'repo' + index }));
  const user = { ...account, public_repos: repos.length };
  const mock = serve(reply(user), reply(repos), ...repos.slice(0, 40).map(() => reply(root)),
    reply(user), reply(repos), reply(root, { 'X-RateLimit-Remaining': '0' }));
  const first = await run();
  expect(mock).toHaveBeenCalledTimes(42);
  expect(first.snapshot.repositories[40].commits).toBeNull();
  const second = await run(first.snapshot);
  expect(mock.mock.calls[44][0].pathname).toBe('/repositories/41/commits');
  expect(second.snapshot.repositories[40].commits?.count).toBe(1);
  expect(second.snapshot.repositories[0].stale).toBe(false);
  expect(mock).toHaveBeenCalledTimes(45);
});

it('stops before the next page when the last request uses all primary quota', async () => {
  const reset = String(Math.ceil(Date.now() / 1000) + 300);
  const mock = serve(reply(account), reply([repo], {
    ...next, 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': reset,
  }));
  const result = await run();
  expect(result.snapshot.complete).toBe(false);
  expect(result.warning).toMatch(/limit/);
  expect(mock).toHaveBeenCalledTimes(2);
});

it('emits growth only for a verified extension or confirmed germination', async () => {
  const active = { ...repo, pushed_at: null, archived: false };
  const child = [{ sha: 'a'.repeat(40), parents: [{ sha: tip }] }];
  const update = (history:Response) => [reply(account),reply([active]),history];
  serve(...update(reply(root)), ...update(reply(child,last(2))), ...update(reply(merge,last(8))),
    ...update(reply({message:'Git Repository is empty.'},{},409)), ...update(reply(root)));
  const before = await run();
  expect(before.changes).toBeUndefined();
  const after = await run(before.snapshot);
  expect(after.changes?.growth).toEqual([{id:7,from:1}]);
  expect((await run(after.snapshot)).changes?.growth).toBeUndefined();
  const empty = await run();
  expect((await run(empty.snapshot)).changes?.growth).toEqual([{id:7,from:0}]);
});

it('reuses only unchanged fresh evidence and rechecks on push or expiry', async () => {
  const mock = serve(reply(account),reply([repo]),reply(root),reply(account),reply([repo]),
    reply(account),reply([repo]),reply(root),reply(account),reply([{...repo,pushed_at:null}]),reply(root));
  const prior = (await run()).snapshot;
  const warm = (await run(prior)).snapshot;
  expect(mock).toHaveBeenCalledTimes(5);
  expect(warm.repositories[0].commits).toEqual(prior.repositories[0].commits);
  warm.repositories[0].commits!.checkedAt = new Date(Date.now()-3600001).toISOString();
  const expired = (await run(warm)).snapshot;
  await run(expired);
  expect(mock).toHaveBeenCalledTimes(11);
});

it('distinguishes permissions, secondary backoff and primary reset', async () => {
  vi.useFakeTimers();
  try {
    const client = new GithubClient();
    const reset = Math.ceil(Date.now()/1000)+300;
    serve(reply({message:'Forbidden'},{},403),reply({message:'secondary rate limit'},{},403),
      reply({}, {},429),reply({}, {'x-ratelimit-remaining':'0','x-ratelimit-reset':String(reset),'x-ratelimit-limit':'60'},403));
    await expect(run(undefined,client)).rejects.toMatchObject({limited:false});
    for (const delay of [60000,120000]) {
      await expect(run(undefined,client)).rejects.toThrow(/Secondary/);
      expect(client.budget.resume-Date.now()).toBe(delay);
      vi.advanceTimersByTime(delay);
    }
    await expect(run(undefined,client)).rejects.toThrow(/Primary/);
    expect(client.budget.resume).toBe(reset*1000);
    expect(client.budget.limit).toBe(60);
    vi.advanceTimersByTime(121000);
    expect(client.canEnrich).toBe(true);
  } finally { vi.useRealTimers(); }
});

it('continues a capped batch without rediscovery or retrying ambiguous replies',async()=>{
  const list = Array.from({length:41},(_,i)=>({...repo,id:i+1}));
  const mock = serve(reply({...account,public_repos:41}),reply(list),reply([]),
    ...list.slice(1).map(()=>reply(root)));
  const first = await run();
  expect(first.continueAt).toBeGreaterThan(Date.now());
  const next = await enrich(first.snapshot,new GithubClient(),()=>{},signal,undefined,true);
  expect(next.continueAt).toBeUndefined();
  expect(mock).toHaveBeenCalledTimes(43);
  expect(next.snapshot.repositories.filter(r=>r.commits)).toHaveLength(40);
});
