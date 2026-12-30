const inrFullFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formats integer paise as Indian Rupee display string without float drift.
 * Shows paise only when non-zero (e.g., 150000 -> "₹1,500", 150050 -> "₹1,500.50").
 */
export function formatInrMinor(minor: number, options?: { compact?: boolean; signed?: boolean }): string {
  const isNeg = minor < 0;
  const abs = Math.abs(Math.round(minor));
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;

  let formatted: string;
  if (options?.compact) {
    if (rupees >= 100_000) {
      const lakhs = rupees / 100_000;
      formatted = `₹${Number.isInteger(lakhs) ? lakhs.toFixed(0) : lakhs.toFixed(1)}L`;
    } else if (rupees >= 1_000) {
      const k = rupees / 1_000;
      formatted = `₹${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}k`;
    } else {
      formatted = inrWholeFormatter.format(rupees);
    }
  } else if (paise === 0) {
    formatted = inrWholeFormatter.format(rupees);
  } else {
    formatted = inrFullFormatter.format(rupees + paise / 100);
  }

  if (isNeg) return `−${formatted}`;
  if (options?.signed && abs > 0) return `+${formatted}`;
  return formatted;
}

/**
 * Parses a human INR string (e.g. "1,250.50", "₹500", "2500") strictly into
 * integer minor units (paise) using string splitting — zero floating-point multiplication errors.
 * Returns null if invalid.
 */
export function parseInrToMinor(raw: string, options?: { allowNegative?: boolean; allowZero?: boolean }): number | null {
  // Only remove separators after validating their positions.
  const match = /^([+−-]?)(?:₹\s*)?(\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!match) return null;
  const [, sign, wholePart, fracPart = ''] = match;
  const isNeg = sign === '-' || sign === '−';
  if (isNeg && !options?.allowNegative) return null;

  const rupees = Number.parseInt(wholePart.replaceAll(',', ''), 10);
  const paise = Number.parseInt(fracPart.padEnd(2, '0'), 10);
  if (!Number.isSafeInteger(rupees) || !Number.isSafeInteger(paise)) return null;

  const total = rupees * 100 + paise;
  if (!Number.isSafeInteger(total)) return null;
  if (total === 0 && !options?.allowZero) return null;

  return isNeg ? -total : total;
}

export function minorToInputString(minor: number): string {
  const isNeg = minor < 0;
  const abs = Math.abs(Math.round(minor));
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;
  const prefix = isNeg ? '-' : '';
  if (paise === 0) return `${prefix}${rupees}`;
  return `${prefix}${rupees}.${String(paise).padStart(2, '0')}`;
}

export function formatRelativeDate(timestamp: number, now = Date.now()): string {
  const d = new Date(timestamp);
  const today = new Date(now);
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();

  const timeStr = d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (sameDay) return `Today · ${timeStr}`;

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return `Yesterday · ${timeStr}`;

  const dateStr = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
  return `${dateStr} · ${timeStr}`;
}

export function toDateTimeLocalValue(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Deterministic PRNG (Mulberry32) so tree geometry is reproducible from seed. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
