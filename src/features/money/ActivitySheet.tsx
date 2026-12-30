import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import type { Activity, ActivityKind } from '../../types/domain.ts';
import { MONEY_CATEGORIES } from '../../types/schemas.ts';
import { minorToInputString, parseInrToMinor, toDateTimeLocalValue } from '../../utils/format.ts';
import { BottomSheet } from '../../components/ui/BottomSheet.tsx';

interface ActivitySheetProps {
  open: boolean;
  initialKind: ActivityKind;
  editingActivity: Activity | null;
  onClose: () => void;
  onSave: (payload: {
    kind: ActivityKind;
    valueMinor: number;
    description: string;
    category?: string;
    timestamp: number;
  }) => Promise<boolean>;
  onDelete?: (id: string) => Promise<boolean>;
}

const INCOME_PRESETS = ['500', '1000', '2500', '5000', '10000'];
const EXPENSE_PRESETS = ['100', '250', '500', '1500', '3000'];

export function ActivitySheet({
  open,
  initialKind,
  editingActivity,
  onClose,
  onSave,
  onDelete,
}: ActivitySheetProps) {
  const [kind, setKind] = useState<ActivityKind>(initialKind);
  const [amountRaw, setAmountRaw] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('');
  const initialTimestamp = useRef(0);
  const [dateLocal, setDateLocal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    setSubmitting(false);
    initialTimestamp.current = editingActivity?.timestamp ?? Date.now();
    setDateLocal(toDateTimeLocalValue(initialTimestamp.current));

    if (editingActivity) {
      setKind(editingActivity.kind);
      setAmountRaw(minorToInputString(editingActivity.valueMinor));
      setDescription(editingActivity.description);
      setCategory(editingActivity.category ?? '');
    } else {
      setKind(initialKind);
      setAmountRaw('');
      setDescription('');
      setCategory('');
    }
  }, [editingActivity, initialKind, open]);

  const presets = kind === 'income' ? INCOME_PRESETS : EXPENSE_PRESETS;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedMinor = parseInrToMinor(amountRaw, { allowNegative: false, allowZero: false });
    if (parsedMinor === null) {
      setError('Enter a valid positive INR amount (up to 2 decimal places).');
      return;
    }

    // Preserve hidden seconds even if the minute changes while the form is open.
    const original = initialTimestamp.current;
    const parsedTime = dateLocal === toDateTimeLocalValue(original)
      ? original
      : new Date(dateLocal).getTime();
    if (!Number.isFinite(parsedTime) || parsedTime <= 0 || toDateTimeLocalValue(parsedTime) !== dateLocal) {
      setError('Enter a valid date and time after 1 January 1970.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const saved = await onSave({
        kind,
        valueMinor: parsedMinor,
        description: description.trim(),
        category: category || undefined,
        timestamp: parsedTime,
      });
      if (saved) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingActivity || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSubmitting(true);
    try {
      const saved = await onDelete(editingActivity.id);
      if (saved) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const title = editingActivity ? 'Edit entry' : kind === 'income' ? 'Log income' : 'Log expense';
  const subtitle =
    kind === 'income'
      ? 'Nourish your golden ginkgo with money saved or earned.'
      : 'Spending is part of life. Earned growth milestones remain rooted.';

  return (
    <BottomSheet open={open} onClose={onClose} title={title} subtitle={subtitle}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Kind toggle */}
        <div
          className="grid grid-cols-2 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-ivory)] p-1"
          role="group"
          aria-label="Entry type"
        >
          <button
            type="button"
            onClick={() => setKind('income')}
            className={`tactile-press h-11 rounded-[10px] text-[14px] font-semibold ${
              kind === 'income'
                ? 'bg-[var(--color-forest)] text-[var(--color-paper)]'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => setKind('expense')}
            className={`tactile-press h-11 rounded-[10px] text-[14px] font-semibold ${
              kind === 'expense'
                ? 'bg-[var(--color-ink)] text-[var(--color-paper)]'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            Expense
          </button>
        </div>

        {/* Amount input */}
        <div>
          <label
            htmlFor="entry-amount"
            className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Amount (INR)
          </label>
          <div className="flex items-center rounded-[14px] border border-[var(--color-line-strong)] bg-white/70 px-4 focus-within:border-[var(--color-forest)]">
            <span className="font-display mr-2 text-2xl text-[var(--color-ink-muted)]">₹</span>
            <input
              id="entry-amount"
              type="text"
              inputMode="decimal"
              autoFocus
              placeholder="0"
              value={amountRaw}
              onChange={(e) => {
                setAmountRaw(e.target.value);
                if (error) setError(null);
              }}
              className="font-display font-tabular h-14 w-full bg-transparent text-[28px] text-[var(--color-ink)] outline-none placeholder:text-[var(--color-ink-muted)]/40"
            />
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setAmountRaw(val);
                  setError(null);
                }}
                className="tactile-press font-tabular h-9 rounded-full border border-[var(--color-line)] bg-[var(--color-ivory)] px-3 text-[12px] font-medium text-[var(--color-ink)] hover:border-[var(--color-line-strong)]"
              >
                ₹{Number(val).toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="entry-note"
            className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Note (optional)
          </label>
          <input
            id="entry-note"
            type="text"
            maxLength={120}
            placeholder={kind === 'income' ? 'Freelance milestone, stipend…' : 'Groceries, transit…'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/60 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)] placeholder:text-[var(--color-ink-muted)]/55"
          />
        </div>

        {/* Category */}
        <div>
          <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Category (optional)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {MONEY_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(active ? '' : cat)}
                  className={`tactile-press h-9 rounded-full border px-3 text-[12px] font-medium ${
                    active
                      ? 'border-[var(--color-forest)] bg-[var(--color-forest)] text-[var(--color-paper)]'
                      : 'border-[var(--color-line)] bg-transparent text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Timestamp */}
        <div>
          <label
            htmlFor="entry-date"
            className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Date &amp; time
          </label>
          <input
            id="entry-date"
            type="datetime-local"
            value={dateLocal}
            onChange={(e) => {
              setDateLocal(e.target.value);
              setError(null);
            }}
            className="font-tabular h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/60 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
          />
        </div>

        {error && (
          <p className="rounded-[10px] border border-[#b86a4b]/35 bg-[#b86a4b]/10 px-3 py-2 text-[13px] text-[#7a3f28]" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2.5 pt-2">
          {editingActivity && onDelete && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleDelete}
              className={`tactile-press flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-[14px] border px-4 text-[13px] font-semibold ${
                confirmDelete
                  ? 'border-[#b86a4b] bg-[#b86a4b] text-white'
                  : 'border-[var(--color-line)] text-[#8c4930] hover:border-[#b86a4b]/50'
              }`}
              aria-label={confirmDelete ? 'Confirm delete entry' : 'Delete entry'}
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.9} />
              <span>{confirmDelete ? 'Confirm' : 'Delete'}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className={`tactile-press h-12 flex-1 rounded-[14px] text-[15px] font-semibold text-[var(--color-paper)] disabled:opacity-55 ${
              kind === 'income' ? 'bg-[var(--color-forest)] hover:bg-[var(--color-forest-deep)]' : 'bg-[var(--color-ink)] hover:bg-black'
            }`}
          >
            {submitting
              ? 'Saving…'
              : editingActivity
                ? 'Save changes'
                : kind === 'income'
                  ? 'Water tree'
                  : 'Log expense'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
