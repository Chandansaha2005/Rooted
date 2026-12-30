import { useState, type FormEvent } from 'react';
import { parseInrToMinor } from '../../utils/format.ts';

interface PlantWelcomeProps {
  onPlant: (input: { name: string; openingBalanceMinor: number; goalMinor: number }) => Promise<boolean>;
}

export function PlantWelcome({ onPlant }: PlantWelcomeProps) {
  const [step, setStep] = useState<'intro' | 'form'>('intro');
  const [name, setName] = useState('Money Tree');
  const [openingRaw, setOpeningRaw] = useState('0');
  const [goalRaw, setGoalRaw] = useState('100000');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const openingMinor = parseInrToMinor(openingRaw, { allowNegative: true, allowZero: true });
    if (openingMinor === null) {
      setError('Enter a valid opening balance.');
      return;
    }
    const goalMinor = parseInrToMinor(goalRaw, { allowNegative: false, allowZero: false });
    if (goalMinor === null || goalMinor < 10_000) {
      setError('Goal must be at least ₹100.');
      return;
    }
    setSubmitting(true);
    try {
      await onPlant({
        name: name.trim() || 'Money Tree',
        openingBalanceMinor: openingMinor,
        goalMinor,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'intro') {
    return (
      <div className="pointer-events-auto flex w-full flex-col items-start gap-4 lg:max-w-[360px]">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
            Golden Ginkgo · INR
          </p>
          <h1 className="font-display mt-1 text-[34px] leading-[0.98] text-[var(--color-ink)] sm:text-[40px]">
            Small victories deserve a world.
          </h1>
          <p className="mt-2.5 max-w-[320px] text-[14px] leading-relaxed text-[var(--color-ink-muted)]">
            Every rupee saved nourishes a living 3D tree stored privately on your device.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStep('form')}
          className="tactile-press h-13 w-full rounded-[16px] bg-[var(--color-forest)] px-6 text-[15px] font-semibold text-[var(--color-paper)] hover:bg-[var(--color-forest-deep)] lg:w-auto lg:min-w-[230px]"
        >
          Plant your Money Tree
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-sheet pointer-events-auto w-full space-y-3.5 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5 lg:max-w-[360px]"
    >
      <div>
        <h2 className="font-display text-[22px] text-[var(--color-ink)]">Plant your tree</h2>
        <p className="mt-0.5 text-[13px] text-[var(--color-ink-muted)]">
          Set a starting point. You can adjust this anytime.
        </p>
      </div>

      <div>
        <label
          htmlFor="plant-name"
          className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
        >
          Tree name
        </label>
        <input
          id="plant-name"
          type="text"
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/75 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="plant-opening"
            className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Opening (₹)
          </label>
          <input
            id="plant-opening"
            type="text"
            inputMode="decimal"
            value={openingRaw}
            onChange={(e) => {
              setOpeningRaw(e.target.value);
              if (error) setError(null);
            }}
            className="font-tabular h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/75 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
          />
        </div>
        <div>
          <label
            htmlFor="plant-goal"
            className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Goal (₹)
          </label>
          <input
            id="plant-goal"
            type="text"
            inputMode="decimal"
            value={goalRaw}
            onChange={(e) => {
              setGoalRaw(e.target.value);
              if (error) setError(null);
            }}
            className="font-tabular h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/75 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
          />
        </div>
      </div>

      {error && (
        <p className="text-[12px] text-[#8c4930]" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setStep('intro')}
          className="tactile-press h-12 rounded-[14px] border border-[var(--color-line)] px-4 text-[14px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="tactile-press h-12 flex-1 rounded-[14px] bg-[var(--color-forest)] text-[15px] font-semibold text-[var(--color-paper)] hover:bg-[var(--color-forest-deep)] disabled:opacity-55"
        >
          {submitting ? 'Planting…' : 'Plant tree'}
        </button>
      </div>
    </form>
  );
}
