import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { Activity, GrowthState, Tree } from '../../types/domain.ts';
import { sortActivitiesNewestFirst } from '../../engine/growth/moneyGrowth.ts';
import { formatInrMinor, formatRelativeDate } from '../../utils/format.ts';
import { BottomSheet } from '../../components/ui/BottomSheet.tsx';

interface JourneySheetProps {
  open: boolean;
  tree: Tree;
  activities: Activity[];
  growth: GrowthState;
  onClose: () => void;
  onEdit: (activity: Activity) => void;
  onDelete: (id: string) => Promise<boolean>;
}

export function JourneySheet({
  open,
  tree,
  activities,
  growth,
  onClose,
  onEdit,
  onDelete,
}: JourneySheetProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const sorted = sortActivitiesNewestFirst(activities);

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setConfirmId(null);
        onClose();
      }}
      title="Journey"
      subtitle={`${tree.name} · ${sorted.length} ${sorted.length === 1 ? 'entry' : 'entries'}`}
    >
      {/* Clean hairline summary */}
      <div className="mb-5 grid grid-cols-3 gap-3 border-b border-[var(--color-line)] pb-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Income
          </p>
          <p className="font-tabular mt-0.5 text-[15px] font-semibold text-[var(--color-forest)]">
            {formatInrMinor(growth.totalIncomeMinor)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Spent
          </p>
          <p className="font-tabular mt-0.5 text-[15px] font-semibold text-[var(--color-ink)]">
            {formatInrMinor(growth.totalExpenseMinor)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Opening
          </p>
          <p className="font-tabular mt-0.5 text-[15px] font-semibold text-[var(--color-ink-muted)]">
            {formatInrMinor(tree.openingBalanceMinor)}
          </p>
        </div>
      </div>

      {/* Earned milestones */}
      {growth.milestones.length > 0 && (
        <div className="mb-5">
          <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Milestones rooted
          </h3>
          <div className="space-y-1.5">
            {growth.milestones.map((ms) => (
              <div
                key={ms.id}
                className="flex items-center justify-between border-b border-[var(--color-line)]/70 py-1.5 last:border-b-0"
              >
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--color-gold)]" aria-hidden="true" />
                  <span className="text-[13px] font-medium text-[var(--color-ink)]">
                    Stage {ms.stage} · {ms.stageName}
                  </span>
                </div>
                <span className="font-tabular text-[12px] text-[var(--color-ink-muted)]">
                  {formatInrMinor(ms.thresholdMinor)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity ledger */}
      <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
        History
      </h3>

      {sorted.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[var(--color-line-strong)] px-4 py-8 text-center">
          <p className="text-[14px] font-medium text-[var(--color-ink)]">No entries yet</p>
          <p className="mt-1 text-[13px] text-[var(--color-ink-muted)]">
            Log your first income or expense to begin the ledger.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-line)]">
          {sorted.map((item) => {
            const isIncome = item.kind === 'income';
            const confirming = confirmId === item.id;
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-[var(--color-ink)]">
                    {item.description || item.category || (isIncome ? 'Income' : 'Expense')}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-[var(--color-ink-muted)]">
                    {formatRelativeDate(item.timestamp)}
                    {item.category ? ` · ${item.category}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <span
                    className={`font-tabular mr-1.5 text-[14px] font-semibold ${
                      isIncome ? 'text-[var(--color-forest)]' : 'text-[var(--color-ink)]'
                    }`}
                  >
                    {isIncome ? '+' : '−'}
                    {formatInrMinor(item.valueMinor)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Edit ${item.description || item.kind}`}
                    className="tactile-press flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory-deep)] hover:text-[var(--color-ink)]"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirming) {
                        setConfirmId(item.id);
                        return;
                      }
                      setConfirmId(null);
                      await onDelete(item.id);
                    }}
                    aria-label={confirming ? 'Confirm delete' : `Delete ${item.description || item.kind}`}
                    className={`tactile-press flex h-9 items-center justify-center rounded-full px-2 text-[11px] font-semibold ${
                      confirming
                        ? 'bg-[#b86a4b] text-white'
                        : 'text-[var(--color-ink-muted)] hover:bg-[#b86a4b]/12 hover:text-[#8c4930]'
                    }`}
                  >
                    {confirming ? 'Delete?' : <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </BottomSheet>
  );
}
