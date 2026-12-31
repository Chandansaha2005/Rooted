// One active garden and one serial history queue. Also used by the server worker.
export class Budget {
  limit = Infinity;
  remaining = Infinity;
  reset = 0;
  until = 0;
  secondary = 0;
  kind = 'Primary';
  get blocked() {
    if (this.until && Date.now() >= this.until) {
      this.remaining = Infinity;
      this.until = this.reset = 0;
    }
    return this.until > Date.now();
  }
  get resume() {
    if (this.blocked) return this.until;
    if (this.remaining > 2) return 0;
    if (this.reset > Date.now()) return this.reset;
    this.remaining = Infinity;
    return 0;
  }
  async observe(response: Response) {
    const h = response.headers,
      now = Date.now();
    const number = (name: string, fallback: number) =>
      /^\d+$/.test(h.get(name) ?? '') ? Number(h.get(name)) : fallback;
    if (h.has('x-ratelimit-remaining')) {
      this.limit = number('x-ratelimit-limit', Infinity);
      this.remaining = number('x-ratelimit-remaining', Infinity);
      this.reset = number('x-ratelimit-reset', 0) * 1000 || now + 60000;
    }
    const after = h.get('retry-after');
    const retry =
      after && /^\d+$/.test(after)
        ? now + Number(after) * 1000
        : Date.parse(after ?? '') || 0;
    const primary = h.get('x-ratelimit-remaining') === '0';
    const secondary =
      response.status === 429 ||
      (response.status === 503 && !!after) ||
      (response.status === 403 &&
        (!!after ||
          /rate limit|abuse detection/i.test(
            (
              (await response
                .clone()
                .json()
                .catch(() => null)) as { message?: string } | null
            )?.message ?? '',
          )));
    if (!primary && !secondary) {
      if (response.ok) this.secondary = 0;
      return false;
    }
    this.kind = primary ? 'Primary' : 'Secondary';
    const reset = primary ? this.reset : 0;
    const backoff = primary
      ? 60000
      : 60000 * 2 ** Math.min(4, this.secondary++);
    this.until = Math.max(
      this.until,
      retry,
      reset,
      now + (retry > now || reset > now ? 1000 : backoff),
    );
    return true;
  }
}
