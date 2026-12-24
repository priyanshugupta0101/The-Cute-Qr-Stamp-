import { Redo2, Shuffle, Undo2 } from 'lucide-react';

interface HeaderProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSurprise: () => void;
}

export function Header({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSurprise,
}: HeaderProps) {
  return (
    <header className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-4 sm:pt-5 pb-3">
      <div className="ink-card rounded-[24px] bg-white px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
        {/* Original Cute QR Stamp brand mark (coral + lilac postcard stamp) */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-lilac border-[2.5px] border-ink shadow-[0_3px_0_#1e1635] flex items-center justify-center rotate-3">
            <svg
              viewBox="0 0 32 32"
              className="w-6 h-6"
              aria-hidden="true"
            >
              <rect x="4" y="4" width="9" height="9" rx="2.5" fill="#fff7e6" stroke="#1e1635" strokeWidth="2.2" />
              <circle cx="8.5" cy="8.5" r="1.8" fill="#1e1635" />
              <rect x="19" y="4" width="9" height="9" rx="2.5" fill="#ff784f" stroke="#1e1635" strokeWidth="2.2" />
              <circle cx="23.5" cy="8.5" r="1.8" fill="#fff7e6" />
              <rect x="4" y="19" width="9" height="9" rx="2.5" fill="#c8f5e6" stroke="#1e1635" strokeWidth="2.2" />
              <circle cx="8.5" cy="23.5" r="1.8" fill="#1e1635" />
              <path
                d="M23.5 27.6c-2.6-1.8-4.7-3.4-4.7-5.5a2.6 2.6 0 0 1 4.7-1.5 2.6 2.6 0 0 1 4.7 1.5c0 2.1-2.1 3.7-4.7 5.5Z"
                fill="#ff784f"
                stroke="#1e1635"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="font-display text-xl sm:text-[1.7rem] font-bold tracking-tight text-ink whitespace-nowrap truncate">
            Cute QR Stamp
          </h1>
        </div>

        {/* Actions: Surprise + Undo / Redo */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSurprise}
            className="hidden sm:inline-flex ink-btn items-center gap-2 px-4 py-2 rounded-xl bg-stamp-pink text-ink font-display font-bold text-sm whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4 stroke-[2.5]" />
            <span>Surprise me</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="ink-btn w-10 h-10 rounded-xl bg-cream flex items-center justify-center text-ink shrink-0"
          >
            <Undo2 className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="ink-btn w-10 h-10 rounded-xl bg-cream flex items-center justify-center text-ink shrink-0"
          >
            <Redo2 className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Mobile Surprise button */}
      <div className="mt-3 sm:hidden">
        <button
          type="button"
          onClick={onSurprise}
          className="ink-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-sm whitespace-nowrap"
        >
          <Shuffle className="w-4 h-4 stroke-[2.5]" />
          <span>Surprise me</span>
        </button>
      </div>
    </header>
  );
}
