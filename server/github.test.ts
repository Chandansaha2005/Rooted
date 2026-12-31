import { afterEach, expect, it, vi } from 'vitest';
import { gateway } from './github.js';
import { GithubClient } from '../src/services/github/client.ts';
import { synchronize } from '../src/services/github/sync.ts';

const user = {
  login: 'Garden',
  id: 4,
  type: 'User',
  public_repos: 1,
  name: null,
};
const time = '2026-11-01T00:00:00Z';
const repo = {
  id: 19,
  name: 'Pine',
  owner: user,
  private: false,
  visibility: 'public',
  language: 'Go',
  default_branch: 'main',
  fork: true,
  archived: true,
  stargazers_count: 20,
  forks_count: 3,
  description: null,
  created_at: time,
  updated_at: time,
  pushed_at: time,
};
const secret = 'fixture-only-no-real-credential';
const params = (extra = '') => new URLSearchParams('login=Garden' + extra);
const tip = [{ sha: 'a'.repeat(40), parents: [], author: { email: 'hidden' } }];
const use = () => {
  const serve = gateway();
  return (extra = '') => serve(params(extra), 'one', secret);
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it('deduplicates and conditionally revalidates, never exposing extra fields or upstream headers', async () => {
  vi.useFakeTimers();
  const call = use();
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json(
        { ...user, token: secret },
        { headers: { etag: 'abc', 'x-private': secret } },
      ),
    )
    .mockResolvedValueOnce(new Response(null, { status: 304 }));
  vi.stubGlobal('fetch', mock);
  const responses = await Promise.all([call(), call()]);
  expect(mock).toHaveBeenCalledTimes(1);
  for (const r of responses) {
    expect(await r.json()).toEqual(user);
    expect(JSON.stringify([...r.headers])).not.toContain(secret);
    expect(r.headers.get('vercel-cdn-cache-control')).toContain(
      's-maxage=1800',
    );
  }
  await call();
  expect(mock).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1800001);
  expect(await (await call()).json()).toEqual(user);
  expect(mock.mock.calls[1][1].headers).toMatchObject({
    'If-None-Match': 'abc',
    Authorization: 'Bearer ' + secret,
  });
});

it('rejects forwarding, arbitrary histories, hidden repositories and malformed requests', async () => {
  const call = use(),
    mock = vi
      .fn()
      .mockResolvedValueOnce(Response.json([{ ...repo, private: true }]))
      .mockResolvedValueOnce(Response.json([repo]));
  vi.stubGlobal('fetch', mock);
  for (const extra of [
    '&url=https://example.org',
    '&login=x',
    '&page=-1',
    '&id=19',
    '&page=1&id=2&sha=secret',
  ]) {
    expect((await call(extra)).status).toBe(400);
  }
  expect(
    (await gateway()(new URLSearchParams('login=../admin'), 'ip', secret))
      .status,
  ).toBe(400);
  expect(mock).not.toHaveBeenCalled();
  expect((await call('&page=1&id=19')).status).toBe(502);
  expect((await call('&page=1&id=30')).status).toBe(404);
  expect(mock).toHaveBeenCalledTimes(2);
});

it('limits abuse and pauses a worker after a primary exhaustion response', async () => {
  const call = use();
  const mock = vi
    .fn()
    .mockResolvedValue(
      Response.json(
        { message: secret },
        {
          status: 403,
          headers: {
            'x-ratelimit-remaining': '0',
            'x-ratelimit-reset': String(Math.ceil(Date.now() / 1000) + 200),
          },
        },
      ),
    );
  vi.stubGlobal('fetch', mock);
  const limited = await call();
  expect(limited.status).toBe(429);
  expect(await limited.text()).not.toContain(secret);
  expect((await call('&page=1')).status).toBe(429);
  expect(mock).toHaveBeenCalledTimes(1);
  vi.useFakeTimers();
  const other = use();
  for (let i = 0; i < 120; i++) await other('&page=-1');
  expect((await other()).status).toBe(429);
});

it('expires missing users after five minutes and degrades invalid and absent credentials safely', async () => {
  vi.useFakeTimers();
  const call = use();
  const mock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({}, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ message: secret }, { status: 401 }));
  vi.stubGlobal('fetch', mock);
  expect((await gateway()(params(), 'ip')).headers.get('x-rooted-mode')).toBe(
    'direct',
  );
  await call();
  await call();
  expect(mock).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(300001);
  const denied = await call();
  expect(denied.headers.get('x-rooted-mode')).toBe('direct');
  expect(await denied.text()).not.toContain(secret);
});

it.each([true, false])(
  'runs complete browser sync via gateway with token present = %s',
  async (enabled) => {
    vi.stubEnv('VITE_GITHUB_BACKEND', 'same-origin');
    const serve = gateway();
    const upstream = vi.fn((url: URL) =>
      Response.json(
        url.pathname.endsWith('commits')
          ? tip
          : url.pathname.endsWith('repos')
            ? [repo]
            : user,
      ),
    );
    const browser = vi.fn((url: string) =>
      serve(
        new URL(url, 'https://rooted.example').searchParams,
        'one',
        enabled ? secret : undefined,
      ),
    );
    vi.stubGlobal('fetch', (url: URL | string) =>
      typeof url === 'string' ? browser(url) : upstream(url),
    );
    const run = () =>
      synchronize(
        'Garden',
        new GithubClient(),
        async () => undefined,
        () => {},
        new AbortController().signal,
      );
    for (let i = 0; i < 2; i++) {
      const data = await run();
      expect(data.snapshot.repositories[0].commits?.count).toBe(1);
      expect(JSON.stringify(data)).not.toContain(secret);
    }
    expect(upstream).toHaveBeenCalledTimes(enabled ? 3 : 6);
    expect(browser).toHaveBeenCalledTimes(enabled ? 6 : 2);
  },
);

it('expires inventory before history and invalidates on push', async () => {
  vi.useFakeTimers();
  const call = use(),
    history = '&page=1&id=19';
  const mock = vi
    .fn()
    .mockResolvedValueOnce(Response.json([repo]))
    .mockResolvedValueOnce(Response.json(tip))
    .mockResolvedValueOnce(Response.json([repo]))
    .mockResolvedValueOnce(
      Response.json([{ ...repo, pushed_at: '2026-12-01T00:00:00Z' }]),
    )
    .mockResolvedValueOnce(Response.json(tip));
  vi.stubGlobal('fetch', mock);
  expect(await (await call(history)).text()).not.toContain('hidden');
  vi.advanceTimersByTime(900001);
  await call(history);
  expect(mock).toHaveBeenCalledTimes(3);
  vi.advanceTimersByTime(900001);
  await call(history);
  expect(mock).toHaveBeenCalledTimes(5);
});
