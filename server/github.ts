import { z } from 'zod';
import { Budget } from '../src/services/github/budget.js';
import {
  readProfile,
  source,
  username,
  sha,
} from '../src/services/github/model.js';

const origin = 'https://api.github.com';
const history = z
  .array(z.object({ sha, parents: z.array(z.object({ sha })) }))
  .length(1);
type Result = {
  status: number;
  data: unknown;
  headers: Record<string, string>;
  expires: number;
  etag?: string;
};
const empty = 'Git Repository is empty.';
function result(
  status: number,
  data: unknown = {},
  ttl = 0,
  headers: Record<string, string> = {},
): Result {
  return { status, data, headers, expires: ttl ? Date.now() + ttl * 1000 : 0 };
}
function pageNumber(res: Response, rel: string, url: URL) {
  const link = res.headers.get('link');
  if (!link) return null;
  const match = [...link.matchAll(/<([^>]+)>;\s*rel="([^"]+)"/g)].find(
    (m) => m[2] === rel,
  );
  if (!match) {
    if (rel === 'last') throw new Error();
    return null;
  }
  const target = new URL(match[1]);
  const page = Number(target.searchParams.get('page'));
  if (
    target.origin !== origin ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    target.searchParams.get('per_page') !== url.searchParams.get('per_page') ||
    (rel === 'last' &&
      (target.pathname !== url.pathname ||
        target.searchParams.get('sha') !== url.searchParams.get('sha')))
  )
    throw new Error();
  return page;
}

// A warm worker shares only sanitized results. The CDN may reuse public responses across workers.
export function gateway() {
  const budget = new Budget();
  const cache = new Map<string, Result>();
  const flights = new Map<string, Promise<Result>>();
  const visitors = new Map<string, number>();
  let minute = 0,
    requests = 0;
  const limited = (seconds: number) =>
    result(429, {}, 0, {
      'retry-after': String(Math.max(1, Math.ceil(seconds))),
    });
  async function load(
    url: URL,
    token: string,
    ttl: number,
    parse: (body: unknown, res: Response) => Result,
    key = url.href,
  ) {
    const old = cache.get(key);
    if (old && old.expires > Date.now()) return old;
    const pending = flights.get(key);
    if (pending) return pending;
    if (budget.resume) return limited((budget.resume - Date.now()) / 1000);
    if (flights.size >= 4) return limited(5);
    const task = (async () => {
      const res = await fetch(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'ROOTED-garden',
          ...(old?.etag ? { 'If-None-Match': old.etag } : {}),
        },
      });
      const hit = await budget.observe(res);
      if (hit && !res.ok && res.status !== 304) {
        const out = limited((budget.until - Date.now()) / 1000);
        for (const name of [
          'x-ratelimit-limit',
          'x-ratelimit-remaining',
          'x-ratelimit-reset',
        ]) {
          const value = res.headers.get(name);
          if (value && /^\d+$/.test(value)) out.headers[name] = value;
        }
        return out;
      }
      let out: Result;
      if (res.status === 304 && old?.status === 200)
        out = { ...old, expires: Date.now() + ttl * 1000 };
      else if (res.status === 401)
        return result(503, {}, 0, { 'x-rooted-mode': 'direct' });
      else if (res.status === 404)
        out = result(404, {}, /^\/users\/[^/]+$/.test(url.pathname) ? 300 : 0);
      else if (
        res.status === 409 &&
        url.pathname.endsWith('/commits') &&
        /^Git Repository is empty\.?$/i.test(
          z.object({ message: z.string() }).parse(await res.json()).message,
        )
      )
        out = result(409, { message: empty }, ttl);
      else if (!res.ok) return result(res.status === 403 ? 403 : 502);
      else {
        out = parse(await res.json(), res);
        out.etag = res.headers.get('etag') ?? undefined;
      }
      if (out.expires) {
        cache.delete(key);
        if (cache.size >= 512) cache.delete(cache.keys().next().value!);
        cache.set(key, out);
      } else cache.delete(key);
      return out;
    })();
    flights.set(key, task);
    try {
      return await task;
    } finally {
      flights.delete(key);
    }
  }
  async function handle(
    params: URLSearchParams,
    ip: string,
    token?: string,
  ): Promise<Result> {
    const now = Math.floor(Date.now() / 60000);
    if (now !== minute) {
      visitors.clear();
      requests = 0;
      minute = now;
    }
    if (++requests > 600 || (visitors.get(ip) ?? 0) >= 120)
      return limited(60 - ((Date.now() / 1000) % 60));
    visitors.set(ip, (visitors.get(ip) ?? 0) + 1);
    const login = params.get('login') ?? '',
      page = params.get('page'),
      id = params.get('id');
    if (
      [...params.keys()].some(
        (k) =>
          !['login', 'page', 'id'].includes(k) || params.getAll(k).length !== 1,
      ) ||
      !username.safeParse(login).success ||
      login !== login.trim() ||
      (page !== null && !/^[1-9]\d{0,3}$/.test(page)) ||
      (id !== null &&
        (!page ||
          !/^[1-9]\d{0,15}$/.test(id) ||
          !Number.isSafeInteger(Number(id))))
    )
      return result(400);
    if (!token) return result(503, {}, 0, { 'x-rooted-mode': 'direct' });
    const path = '/users/' + login.toLowerCase();
    if (!page)
      return load(new URL(path, origin), token, 1800, (body) =>
        result(200, readProfile(body), 1800),
      );
    const list = new URL(
      path + '/repos?type=owner&per_page=100&page=' + page,
      origin,
    );
    const inventory = await load(list, token, 900, (body, res) => {
      const records = z.array(source).max(100).parse(body);
      if (
        records.some((r) => r.owner.login.toLowerCase() !== login.toLowerCase())
      )
        return result(502);
      const next = pageNumber(res, 'next', list);
      if (next !== null && next !== Number(page) + 1) return result(502);
      const headers: Record<string, string> = {};
      if (next) {
        list.searchParams.set('page', String(next));
        headers.link = '<' + list.href + '>; rel="next"';
      }
      return result(200, records, 900, headers);
    });
    if (!id || inventory.status !== 200) return inventory;
    const repo = (inventory.data as z.infer<typeof source>[]).find(
      (r) => r.id === Number(id),
    );
    if (!repo?.default_branch) return result(404);
    const url = new URL('/repositories/' + id + '/commits', origin);
    url.searchParams.set('sha', repo.default_branch);
    url.searchParams.set('per_page', '1');
    const out = await load(
      url,
      token,
      3600,
      (body, res) => {
        const commits = history.parse(body);
        const last = pageNumber(res, 'last', url);
        const headers: Record<string, string> = {};
        if (last) {
          const target = new URL(url);
          target.searchParams.set('page', String(last));
          headers.link = '<' + target.href + '>; rel="last"';
        }
        return result(200, commits, 3600, headers);
      },
      url.href + '#' + repo.pushed_at,
    );
    return {
      ...out,
      headers: {
        ...out.headers,
        'x-rooted-branch': encodeURIComponent(repo.default_branch),
      },
    };
  }
  return async (params: URLSearchParams, ip: string, token?: string) => {
    try {
      const out = await handle(params, ip, token);
      const ttl = Math.floor((out.expires - Date.now()) / 1000);
      const headers: Record<string, string> = {
        ...out.headers,
        'cache-control': 'private, no-store',
      };
      // Never cache history at an edge under an ID without its push timestamp.
      if (ttl > 0 && !params.has('id'))
        headers['vercel-cdn-cache-control'] =
          'public, s-maxage=' + ttl + ', stale-while-revalidate=60';
      return Response.json(out.data, { status: out.status, headers });
    } catch {
      return Response.json(
        {},
        { status: 502, headers: { 'cache-control': 'no-store' } },
      );
    }
  };
}
