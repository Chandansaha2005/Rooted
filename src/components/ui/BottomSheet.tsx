import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function BottomSheet({ open, onClose, title, subtitle, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="animate-backdrop fixed inset-0 bg-[#26352B]/28"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="animate-sheet relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-[24px] border border-[var(--color-line)] bg-[var(--color-paper)] md:max-w-[460px] md:rounded-[24px]">
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <div className="h-1 w-9 rounded-full bg-[var(--color-line-strong)]" />
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-line)] px-5 pb-4 pt-3 md:pt-5">
          <div className="min-w-0">
            <h2 className="font-display text-[22px] leading-tight tracking-tight text-[var(--color-ink)]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[13px] leading-snug text-[var(--color-ink-muted)]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="tactile-press -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory-deep)] hover:text-[var(--color-ink)]"
          >
            <X className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>

        <div className="rooted-scroll pb-safe overflow-y-auto px-5 pt-4 md:pb-5">
          {children}
        </div>
      </div>
    </div>
  );
}
