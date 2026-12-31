import { Budget } from './budget.ts';
import { z } from 'zod';
import { sha, type Repository } from './model.ts';

export const origin = 'https://api.github.com';
const oneCommit = z.array(z.object({
  sha, parents: z.array(z.object({ sha })),
})).length(1);

export function relation(response: Response, rel: string) {
  const links = response.headers.get('link') ?? '';
  const match = [...links.matchAll(/<([^>]+)>;\s*rel="([^"]+)"/g)].find(m => m[2] === rel);
  if (!match) return null;
  const url = new URL(match[1]);
  if (url.origin !== origin || url.username || url.password) throw new Error('Invalid GitHub pagination link.');
  return url;
}

export class GithubError extends Error {
  constructor(message: string, readonly status: number, readonly limited = false) {
    super(message);
  }
}

class EmptyRepository extends GithubError {}

export class GithubClient {
  private backend = import.meta.env.VITE_GITHUB_BACKEND === 'same-origin';
  fallback = false;
  readonly budget = new Budget();

  get canEnrich() {
    return !this.budget.resume;
  }

  private limitError() {
    const time = new Date(this.budget.until).toLocaleTimeString();
    return new GithubError(this.budget.kind + ' GitHub limit reached. Retry after ' + time + '.', 429, true);
  }

  async get(url: URL, signal: AbortSignal, lookup?: {login:string; page?:string; id?:string}): Promise<Response> {
    if (this.budget.blocked) throw this.limitError();
    for (let attempt = 0; ; attempt++) {
      signal.throwIfAborted();
      let response: Response;
      try {
        const endpoint = this.backend && lookup
          ? '/api/github?' + new URLSearchParams(lookup) : url;
        response = await fetch(endpoint, {
          credentials: 'omit', cache: 'no-cache', redirect: 'error',
          signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
        });
      } catch {
        signal.throwIfAborted();
        throw new GithubError('Could not reach GitHub. Check your connection and try again.', 0);
      }
      if (this.backend && response.headers.get('x-rooted-mode')==='direct') {
        this.backend=false;
        this.fallback=true;
        continue;
      }
      const branch = response.headers.get('x-rooted-branch');
      if (this.backend && lookup?.id && (response.ok || response.status===409) &&
        branch !== encodeURIComponent(url.searchParams.get('sha')??'')) throw new GithubError('Branch changed. Refresh to try again.',409);
      if (await this.budget.observe(response) && !response.ok) throw this.limitError();
      if (response.ok) return response;
      if (response.status >= 500 && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 750));
        continue;
      }
      const body = await response.json().catch(() => null) as {message?: string} | null;
      if (response.status === 409 && /^Git Repository is empty\.?$/i.test(body?.message ?? '')) {
        throw new EmptyRepository('Empty repository', 409);
      }
      const message = response.status === 404 && /^\/users\/[^/]+$/.test(url.pathname) ? 'GitHub could not find this profile. Check the username.'
        : 'GitHub could not complete the request (HTTP ' + response.status + '). Try again later.';
      throw new GithubError(message, response.status);
    }
  }

  async history(repo: Repository, signal: AbortSignal, onExtension?: () => void, page = '1'): Promise<Repository['commits']> {
    if (!repo.branch) return null;
    const url = new URL('/repositories/' + repo.id + '/commits', origin);
    url.searchParams.set('sha', repo.branch);
    url.searchParams.set('per_page', '1');
    let response: Response;
    try {
      response = await this.get(url, signal, {login:repo.fullName.split('/')[0],page,id:String(repo.id)});
    } catch (error) {
      if (error instanceof EmptyRepository) {
        return { tip: null, count: 0, checkedAt: new Date().toISOString() };
      }
      throw error;
    }
    const parsed = oneCommit.safeParse(await response.json());
    if (!parsed.success) return null;
    const head = parsed.data[0];
    const checkedAt = new Date().toISOString();
    if (repo.commits?.tip === head.sha) return { ...repo.commits, checkedAt };
    // The first commit and the pagination total come from the same response.
    // A root with no parents is the only safe one-page inference.
    const last = relation(response, 'last');
    if (!last) {
      return head.parents.length === 0 && !response.headers.has('link')
        ? { tip: head.sha, count: 1, checkedAt } : null;
    }
    const total = Number(last.searchParams.get('page'));
    if (last.pathname !== url.pathname || last.searchParams.get('per_page') !== '1' ||
        last.searchParams.get('sha') !== repo.branch || !Number.isSafeInteger(total) ||
        total < 1 || (total === 1) !== (head.parents.length === 0)) return null;
    const old = repo.commits;
    if (old?.tip && total > old.count && head.parents.some(parent => parent.sha === old.tip)) {
      onExtension?.();
    }
    return { tip: head.sha, count: total, checkedAt };
  }
}
