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
    <header className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 pb-3">
      <div className="flex items-center justify-between gap-4">
        {/* Cute serrated pink stamp brand mark + title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 w-10 h-10 -rotate-6 flex items-center justify-center">
            <svg
              viewBox="0 0 44 44"
              className="w-10 h-10 drop-shadow-[0_2px_0_#15141a]"
              aria-hidden="true"
            >
              <mask id="logo-perf">
                <rect x="2" y="2" width="40" height="40" rx="3" fill="white" />
                {[6, 14, 22, 30, 38].map((p) => (
                  <g key={p}>
                    <circle cx={p} cy="2" r="2.2" fill="black" />
                    <circle cx={p} cy="42" r="2.2" fill="black" />
                    <circle cx="2" cy={p} r="2.2" fill="black" />
                    <circle cx="42" cy={p} r="2.2" fill="black" />
                  </g>
                ))}
              </mask>
              <g mask="url(#logo-perf)">
                <rect
                  x="2"
                  y="2"
                  width="40"
                  height="40"
                  rx="3"
                  fill="#ff5fa2"
                  stroke="#15141a"
                  strokeWidth="2.5"
                />
                <rect x="9" y="9" width="9" height="9" rx="2" fill="#15141a" />
                <rect x="11.5" y="11.5" width="4" height="4" rx="1" fill="#ff5fa2" />
                <rect x="26" y="9" width="9" height="9" rx="2" fill="#15141a" />
                <rect x="28.5" y="11.5" width="4" height="4" rx="1" fill="#ff5fa2" />
                <rect x="9" y="26" width="9" height="9" rx="2" fill="#15141a" />
                <rect x="11.5" y="28.5" width="4" height="4" rx="1" fill="#ff5fa2" />
                <rect x="22" y="22" width="4" height="4" rx="1" fill="#15141a" />
                <rect x="28" y="28" width="5" height="5" rx="1.2" fill="#15141a" />
                <rect x="22" y="29" width="4" height="4" rx="1" fill="#15141a" />
              </g>
            </svg>
          </div>
          <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-ink whitespace-nowrap">
            The Qr Stamp
          </h1>
        </div>

        {/* Desktop Surprise + Undo/Redo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSurprise}
            className="hidden sm:inline-flex ink-btn items-center gap-2 px-4 py-2 rounded-full bg-stamp-pink text-ink font-display font-semibold text-sm whitespace-nowrap shrink-0"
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
            className="ink-btn w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white flex items-center justify-center text-ink shrink-0"
          >
            <Undo2 className="w-4.5 h-4.5 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="ink-btn w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white flex items-center justify-center text-ink shrink-0"
          >
            <Redo2 className="w-4.5 h-4.5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Mobile Surprise button row matching screenshot */}
      <div className="mt-3 sm:hidden">
        <button
          type="button"
          onClick={onSurprise}
          className="ink-btn inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stamp-pink text-ink font-display font-semibold text-sm whitespace-nowrap shrink-0"
        >
          <Shuffle className="w-4 h-4 stroke-[2.5]" />
          <span>Surprise me</span>
        </button>
      </div>
    </header>
  );
}
