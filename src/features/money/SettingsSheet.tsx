import { useEffect, useState, type FormEvent } from 'react';
import type { AppSettings, Tree } from '../../types/domain.ts';
import { minorToInputString, parseInrToMinor } from '../../utils/format.ts';
import { BottomSheet } from '../../components/ui/BottomSheet.tsx';

interface SettingsSheetProps {
  open: boolean;
  tree: Tree;
  settings: AppSettings;
  onClose: () => void;
  onUpdateTree: (patch: { name: string; openingBalanceMinor: number; goalMinor: number }) => Promise<boolean>;
  onToggleReducedMotion: (value: boolean) => Promise<boolean>;
  onReset: () => Promise<boolean>;
}

export function SettingsSheet({
  open,
  tree,
  settings,
  onClose,
  onUpdateTree,
  onToggleReducedMotion,
  onReset,
}: SettingsSheetProps) {
  const [name, setName] = useState(tree.name);
  const [openingRaw, setOpeningRaw] = useState(minorToInputString(tree.openingBalanceMinor));
  const [goalRaw, setGoalRaw] = useState(minorToInputString(tree.goalMinor));
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(tree.name);
    setOpeningRaw(minorToInputString(tree.openingBalanceMinor));
    setGoalRaw(minorToInputString(tree.goalMinor));
    setError(null);
    setConfirmReset(false);
  }, [open, tree]);

  const handleSave = async (e: FormEvent) => {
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
    const saved = await onUpdateTree({
      name: name.trim() || 'Money Tree',
      openingBalanceMinor: openingMinor,
      goalMinor,
    });
    if (saved) onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Tree settings" subtitle="Golden Ginkgo · INR">
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label
            htmlFor="tree-name"
            className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Tree name
          </label>
          <input
            id="tree-name"
            type="text"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/60 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="tree-opening"
              className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
            >
              Opening (₹)
            </label>
            <input
              id="tree-opening"
              type="text"
              inputMode="decimal"
              value={openingRaw}
              onChange={(e) => setOpeningRaw(e.target.value)}
              className="font-tabular h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/60 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
            />
          </div>
          <div>
            <label
              htmlFor="tree-goal"
              className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]"
            >
              Goal (₹)
            </label>
            <input
              id="tree-goal"
              type="text"
              inputMode="decimal"
              value={goalRaw}
              onChange={(e) => setGoalRaw(e.target.value)}
              className="font-tabular h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-white/60 px-3.5 text-[14px] text-[var(--color-ink)] outline-none focus:border-[var(--color-forest)]"
            />
          </div>
        </div>

        {error && (
          <p className="text-[13px] text-[#8c4930]" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="tactile-press h-12 w-full rounded-[14px] bg-[var(--color-forest)] text-[14px] font-semibold text-[var(--color-paper)] hover:bg-[var(--color-forest-deep)]"
        >
          Save tree settings
        </button>
      </form>

      {/* Motion preference */}
      <div className="mt-6 flex items-center justify-between border-t border-[var(--color-line)] pt-5">
        <div>
          <p className="text-[14px] font-medium text-[var(--color-ink)]">Reduced motion</p>
          <p className="text-[12px] text-[var(--color-ink-muted)]">
            Pause idle sway, drifting leaves and bursts
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.reducedMotion}
          onClick={() => onToggleReducedMotion(!settings.reducedMotion)}
          className={`tactile-press relative h-7 w-12 shrink-0 rounded-full transition-colors ${
            settings.reducedMotion ? 'bg-[var(--color-forest)]' : 'bg-[var(--color-line-strong)]'
          }`}
        >
          <span
            className={`block h-5 w-5 rounded-full bg-white transition-transform ${
              settings.reducedMotion ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Local-first disclosure */}
      <div className="mt-5 border-t border-[var(--color-line)] pt-5">
        <p className="text-[12px] leading-relaxed text-[var(--color-ink-muted)]">
          All data is stored locally in this browser via IndexedDB with no account required. Clearing browser site data will remove your tree and history.
        </p>

        <button
          type="button"
          onClick={async () => {
            if (!confirmReset) {
              setConfirmReset(true);
              return;
            }
            if (await onReset()) onClose();
          }}
          className={`tactile-press mt-4 h-11 w-full rounded-[12px] border text-[13px] font-semibold ${
            confirmReset
              ? 'border-[#b86a4b] bg-[#b86a4b] text-white'
              : 'border-[var(--color-line-strong)] text-[#8c4930] hover:border-[#b86a4b]/60'
          }`}
        >
          {confirmReset ? 'Tap again to erase local tree & history' : 'Reset Money Tree'}
        </button>
      </div>
    </BottomSheet>
  );
}
