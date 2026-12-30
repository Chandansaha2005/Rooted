import { useEffect, useState } from 'react';
import { History, Minus, Plus, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { Activity, ActivityKind } from './types/domain.ts';
import { sortActivitiesNewestFirst } from './engine/growth/moneyGrowth.ts';
import { useRootedStore } from './store/useRootedStore.ts';
import { TreeViewport } from './three/components/TreeViewport.tsx';
import { formatInrMinor, formatRelativeDate } from './utils/format.ts';
import { ActivitySheet } from './features/money/ActivitySheet.tsx';
import { JourneySheet } from './features/money/JourneySheet.tsx';
import { SettingsSheet } from './features/money/SettingsSheet.tsx';
import { PlantWelcome } from './features/money/PlantWelcome.tsx';

export function App() {
  const {
    hydrated,
    storageError,
    tree,
    activities,
    growth,
    settings,
    lastEffect,
    milestoneToast,
    hydrate,
    plantMoneyTree,
    updateTreeDetails,
    addActivity,
    updateActivity,
    removeActivity,
    setReducedMotion,
    triggerTapEffect,
    triggerCameraReset,
    dismissMilestoneToast,
    clearStorageError,
    resetLocalForest,
  } = useRootedStore();

  const [activitySheetOpen, setActivitySheetOpen] = useState(false);
  const [activityKind, setActivityKind] = useState<ActivityKind>('income');
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!milestoneToast) return;
    const timer = window.setTimeout(() => {
      dismissMilestoneToast();
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [dismissMilestoneToast, milestoneToast]);

  const openLogSheet = (kind: ActivityKind) => {
    setEditingActivity(null);
    setActivityKind(kind);
    setActivitySheetOpen(true);
  };

  const openEditSheet = (activity: Activity) => {
    setJourneyOpen(false);
    setEditingActivity(activity);
    setActivityKind(activity.kind);
    setActivitySheetOpen(true);
  };

  if (!hydrated) {
    return (
      <main className="flex h-[100dvh] w-full items-center justify-center bg-[var(--color-ivory)]">
        <span className="font-display text-2xl tracking-tight text-[var(--color-forest)]">
          ROOTED.
        </span>
      </main>
    );
  }

  const recentEntries = sortActivitiesNewestFirst(activities).slice(0, 4);
  const displayStage = growth?.stage ?? 1;
  const displayStageName = growth?.stageName ?? 'Seed';
  const displayBalance = growth?.currentBalanceMinor ?? 0;
  const displaySeed = tree?.seed ?? 10847;
  const displayMood = growth?.weatherMood ?? 'sunny';

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--color-ivory)] lg:flex-row">
      {/* Main 3D Stage */}
      <section className="tree-stage relative flex min-h-0 flex-1 flex-col">
        {/* Top bar (wordmark + minimal icon controls) */}
        <header className="pt-safe px-safe pointer-events-none relative z-20 flex items-center justify-between lg:absolute lg:left-0 lg:right-0 lg:top-0">
          <div className="pointer-events-auto flex items-baseline gap-2.5">
            <span className="font-display text-[20px] leading-none text-[var(--color-forest)] sm:text-[22px]">
              ROOTED.
            </span>
          </div>

          {tree && (
            <div className="pointer-events-auto flex items-center gap-0.5 lg:gap-1">
              <button
                type="button"
                onClick={triggerCameraReset}
                aria-label="Reset camera view"
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory-deep)] hover:text-[var(--color-ink)]"
              >
                <RotateCcw className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => setJourneyOpen(true)}
                aria-label="Open journey history"
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory-deep)] hover:text-[var(--color-ink)] lg:hidden"
              >
                <History className="h-[19px] w-[19px]" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open tree settings"
                className="tactile-press flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory-deep)] hover:text-[var(--color-ink)] lg:hidden"
              >
                <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </button>
            </div>
          )}
        </header>

        {/* Mobile balance hero above canvas */}
        {tree && growth && (
          <div className="px-safe pointer-events-none relative z-10 mt-1 text-center lg:hidden">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
              {tree.name}
            </p>
            <p
              className="font-display font-tabular mt-0.5 text-[40px] leading-[1.0] text-[var(--color-ink)] sm:text-[46px]"
              aria-live="polite"
            >
              {formatInrMinor(growth.currentBalanceMinor)}
            </p>
          </div>
        )}

        {/* Storage warning banner */}
        {storageError && (
          <div
            role="alert"
            className="fixed top-[max(8px,env(safe-area-inset-top))] left-4 right-4 z-[60] flex items-center justify-between gap-2 rounded-[12px] border border-[#b86a4b]/40 bg-[var(--color-paper)] px-3.5 py-2.5 text-[12px] text-[#7a3f28] lg:left-6 lg:right-auto lg:max-w-sm"
          >
            <span>{storageError}</span>
            <button
              type="button"
              onClick={clearStorageError}
              aria-label="Dismiss storage warning"
              className="shrink-0 p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Dominant real-time 3D canvas */}
        <div className="tree-world relative min-h-0 min-w-0 flex-1 overflow-hidden">
          {/* Milestone toast */}
          {milestoneToast && (
            <div
              role="status"
              aria-live="polite"
              className="animate-toast absolute left-1/2 top-1 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[var(--color-gold)]/45 bg-[var(--color-paper)] px-4 py-2 lg:top-6"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-gold)]" aria-hidden="true" />
              <span className="whitespace-nowrap text-[13px] font-semibold text-[var(--color-ink)]">
                Stage {milestoneToast.stage} · {milestoneToast.stageName} rooted
              </span>
              <button
                type="button"
                onClick={dismissMilestoneToast}
                aria-label="Dismiss milestone notification"
                className="-m-3 grid h-11 w-11 place-items-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <TreeViewport
            seed={displaySeed}
            stage={displayStage}
            stageName={displayStageName}
            balanceMinor={displayBalance}
            weatherMood={displayMood}
            reducedMotion={settings.reducedMotion}
            lastEffect={lastEffect}
            onTreeTap={triggerTapEffect}
          />

          {/* Quiet interaction cue on desktop canvas */}
          {tree && (
            <p className="pointer-events-none absolute bottom-5 left-6 hidden text-[12px] text-[var(--color-ink-muted)]/75 lg:block">
              Drag to orbit · Scroll to zoom · Tap tree to rustle
            </p>
          )}
        </div>

        {/* Mobile bottom control dock (when tree exists) */}
        {tree && growth && (
          <div className="pb-safe px-safe relative z-20 border-t border-[var(--color-line)] bg-[var(--color-ivory)] pt-3 lg:hidden">
            {/* Stage progress line */}
            <div className="mb-3">
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px]">
                <span className="font-semibold text-[var(--color-ink)]">
                  Stage {growth.stage} · {growth.stageName}
                </span>
                <span className="font-tabular text-[var(--color-ink-muted)]">
                  {growth.nextThresholdMinor !== null
                    ? `Next ${formatInrMinor(growth.nextThresholdMinor, { compact: true })}`
                    : 'Ancient reached'}
                </span>
              </div>
              <div
                className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--color-line)]"
                role="progressbar"
                aria-valuenow={Math.round(growth.fraction * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progress to next tree stage"
              >
                <div
                  className="h-full rounded-full bg-[var(--color-gold)] transition-all duration-300"
                  style={{ width: `${Math.round(growth.fraction * 100)}%` }}
                />
              </div>
              {growth.isBelowPeakMilestone && (
                <p className="mt-1.5 text-[11px] text-[var(--color-ink-muted)]">
                  Below peak milestone · {growth.stageName} stays rooted
                </p>
              )}
            </div>

            {/* Two primary tactile actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openLogSheet('income')}
                className="tactile-press flex h-12 items-center justify-center gap-1.5 rounded-[14px] bg-[var(--color-forest)] text-[15px] font-semibold text-[var(--color-paper)] hover:bg-[var(--color-forest-deep)]"
              >
                <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
                <span>Income</span>
              </button>
              <button
                type="button"
                onClick={() => openLogSheet('expense')}
                className="tactile-press flex h-12 items-center justify-center gap-1.5 rounded-[14px] border border-[var(--color-line-strong)] bg-[var(--color-paper)] text-[15px] font-semibold text-[var(--color-ink)] hover:bg-[var(--color-ivory-deep)]"
              >
                <Minus className="h-[18px] w-[18px]" strokeWidth={2.2} />
                <span>Expense</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile welcome planting overlay */}
        {!tree && (
          <div className="plant-panel pb-safe px-safe relative z-20 overflow-y-auto bg-[var(--color-ivory)] pt-2 lg:hidden">
            <PlantWelcome onPlant={plantMoneyTree} />
          </div>
        )}
      </section>

      {/* Desktop right editorial control rail */}
      <aside className="hidden h-full overflow-y-auto w-[380px] shrink-0 flex-col justify-between border-l border-[var(--color-line)] bg-[var(--color-ivory)] px-8 py-8 lg:flex xl:w-[410px]">
        {!tree ? (
          <div className="flex h-full flex-col justify-center">
            <PlantWelcome onPlant={plantMoneyTree} />
          </div>
        ) : (
          growth && (
            <>
              <div>
                {/* Header & settings row */}
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                    {tree.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label="Open tree settings"
                    className="tactile-press -mr-2 flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory-deep)] hover:text-[var(--color-ink)]"
                  >
                    <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </button>
                </div>

                {/* Oversized balance */}
                <p
                  className="font-display font-tabular mt-2 text-[48px] leading-[1.0] text-[var(--color-ink)]"
                  aria-live="polite"
                >
                  {formatInrMinor(growth.currentBalanceMinor)}
                </p>

                {/* Goal & summary hairline pair */}
                <div className="mt-5 grid grid-cols-2 gap-4 border-y border-[var(--color-line)] py-3.5">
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
                      Expense
                    </p>
                    <p className="font-tabular mt-0.5 text-[15px] font-semibold text-[var(--color-ink)]">
                      {formatInrMinor(growth.totalExpenseMinor)}
                    </p>
                  </div>
                </div>

                {/* Stage progress & 7 milestone ticks */}
                <div className="mt-6">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-[17px] text-[var(--color-ink)]">
                      Stage {growth.stage} · {growth.stageName}
                    </span>
                    <span className="font-tabular text-[12px] text-[var(--color-ink-muted)]">
                      {growth.nextThresholdMinor !== null
                        ? `Next ${formatInrMinor(growth.nextThresholdMinor, { compact: true })}`
                        : 'Ancient reached'}
                    </span>
                  </div>

                  <div
                    className="mt-2.5 h-[4px] w-full overflow-hidden rounded-full bg-[var(--color-line)]"
                    role="progressbar"
                    aria-valuenow={Math.round(growth.fraction * 100)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progress to next tree stage"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--color-gold)] transition-all duration-300"
                      style={{ width: `${Math.round(growth.fraction * 100)}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                    {tree.thresholds.map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 flex-1 rounded-full ${
                          idx <= growth.stageIndex
                            ? 'bg-[var(--color-gold)]'
                            : 'bg-[var(--color-line)]'
                        }`}
                      />
                    ))}
                  </div>

                  {growth.isBelowPeakMilestone && (
                    <p className="mt-2 text-[12px] text-[var(--color-ink-muted)]">
                      Balance dipped below peak milestone; {growth.stageName} remains permanently rooted.
                    </p>
                  )}
                </div>

                {/* Primary action buttons */}
                <div className="mt-7 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => openLogSheet('income')}
                    className="tactile-press flex h-12 items-center justify-center gap-1.5 rounded-[14px] bg-[var(--color-forest)] text-[15px] font-semibold text-[var(--color-paper)] hover:bg-[var(--color-forest-deep)]"
                  >
                    <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    <span>Income</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openLogSheet('expense')}
                    className="tactile-press flex h-12 items-center justify-center gap-1.5 rounded-[14px] border border-[var(--color-line-strong)] bg-[var(--color-paper)] text-[15px] font-semibold text-[var(--color-ink)] hover:bg-[var(--color-ivory-deep)]"
                  >
                    <Minus className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    <span>Expense</span>
                  </button>
                </div>
              </div>

              {/* Quiet recent ledger preview */}
              <div className="mt-8 border-t border-[var(--color-line)] pt-5">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                    Recent journey
                  </h2>
                  <button
                    type="button"
                    onClick={() => setJourneyOpen(true)}
                    className="tactile-press text-[12px] font-semibold text-[var(--color-forest)] hover:underline"
                  >
                    View all ({activities.length})
                  </button>
                </div>

                {recentEntries.length === 0 ? (
                  <p className="py-3 text-[13px] text-[var(--color-ink-muted)]">
                    Log your first entry to grow this golden ginkgo.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--color-line)]/80">
                    {recentEntries.map((item) => {
                      const isIncome = item.kind === 'income';
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => openEditSheet(item)}
                            className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:opacity-75"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                                {item.description || item.category || (isIncome ? 'Income' : 'Expense')}
                              </p>
                              <p className="text-[11px] text-[var(--color-ink-muted)]">
                                {formatRelativeDate(item.timestamp)}
                              </p>
                            </div>
                            <span
                              className={`font-tabular shrink-0 text-[13px] font-semibold ${
                                isIncome ? 'text-[var(--color-forest)]' : 'text-[var(--color-ink)]'
                              }`}
                            >
                              {isIncome ? '+' : '−'}
                              {formatInrMinor(item.valueMinor)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )
        )}
      </aside>

      {/* Bottom sheets */}
      {tree && growth && (
        <>
          <ActivitySheet
            open={activitySheetOpen}
            initialKind={activityKind}
            editingActivity={editingActivity}
            onClose={() => {
              setActivitySheetOpen(false);
              setEditingActivity(null);
            }}
            onSave={payload => editingActivity
              ? updateActivity(editingActivity.id, payload)
              : addActivity(payload)}
            onDelete={editingActivity ? removeActivity : undefined}
          />

          <JourneySheet
            open={journeyOpen}
            tree={tree}
            activities={activities}
            growth={growth}
            onClose={() => setJourneyOpen(false)}
            onEdit={openEditSheet}
            onDelete={removeActivity}
          />

          <SettingsSheet
            open={settingsOpen}
            tree={tree}
            settings={settings}
            onClose={() => setSettingsOpen(false)}
            onUpdateTree={updateTreeDetails}
            onToggleReducedMotion={setReducedMotion}
            onReset={resetLocalForest}
          />
        </>
      )}
    </div>
  );
}
export default App;
