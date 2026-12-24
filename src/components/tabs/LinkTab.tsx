import { AtSign, Link2, Wifi } from 'lucide-react';
import { ErrorCorrection, StampConfig } from '../../types';

interface LinkTabProps {
  config: StampConfig;
  gridSize: number;
  onChange: (patch: Partial<StampConfig>) => void;
}

const EC_OPTIONS: Array<{
  id: ErrorCorrection;
  label: string;
  note: string;
}> = [
  { id: 'L', label: 'Big dots', note: 'L · 7%' },
  { id: 'M', label: 'Balanced', note: 'M · 15%' },
  { id: 'Q', label: 'Safe', note: 'Q · 25%' },
  { id: 'H', label: 'Photo-safe', note: 'H · 30%' },
];

export function LinkTab({ config, gridSize, onChange }: LinkTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
          What should it open?
        </h2>
        <p className="mt-1 text-sm text-ink/70 leading-relaxed">
          A link, your @, a wifi note. Shorter text gives bigger, cuter dots.
        </p>
      </div>

      {/* Link or text input */}
      <div className="space-y-2">
        <label
          htmlFor="qr-text-input"
          className="block text-sm font-bold text-ink"
        >
          Link or text
        </label>
        <input
          id="qr-text-input"
          type="text"
          value={config.text}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder="https://example.com"
          className="w-full px-4 py-3 rounded-2xl bg-white border-[2.5px] border-ink text-ink font-medium text-base placeholder:text-ink/35 transition-shadow focus:shadow-[0_3px_0_#15141a]"
        />

        {/* Quick fill helpers */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onChange({ text: 'https://example.com' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-ink/20 bg-cream hover:border-ink text-xs font-semibold text-ink transition-colors whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Website</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ text: 'https://instagram.com/yourhandle' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-ink/20 bg-cream hover:border-ink text-xs font-semibold text-ink transition-colors whitespace-nowrap"
          >
            <AtSign className="w-3.5 h-3.5" />
            <span>Social @</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ text: 'WIFI:T:WPA;S:HomeWifi;P:sweet123;;' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-ink/20 bg-cream hover:border-ink text-xs font-semibold text-ink transition-colors whitespace-nowrap"
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>Wi-Fi note</span>
          </button>
        </div>
      </div>

      {/* Dot size quick slider */}
      <div className="space-y-2.5 pt-2 border-t border-ink/10">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="link-dot-size"
            className="text-sm font-bold text-ink"
          >
            Dot size
          </label>
          <span className="text-xs font-mono font-semibold text-ink/75 tabular-nums">
            {Math.round(config.dotSize * 100)}%
          </span>
        </div>
        <input
          id="link-dot-size"
          type="range"
          min={0.5}
          max={1.0}
          step={0.02}
          value={config.dotSize}
          onChange={(e) => onChange({ dotSize: parseFloat(e.target.value) })}
          className="stamp-slider"
        />
      </div>

      {/* Error correction / grid density */}
      <div className="space-y-2.5 pt-2 border-t border-ink/10">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-ink">Grid & safety level</span>
          <span className="text-xs font-mono font-semibold text-ink/70 tabular-nums">
            {gridSize} × {gridSize} grid
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {EC_OPTIONS.map((opt) => {
            const active = config.errorCorrection === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ errorCorrection: opt.id })}
                className={`px-2.5 py-2.5 rounded-2xl border-2 text-center transition-all whitespace-nowrap ${
                  active
                    ? 'bg-ink text-white border-ink shadow-[0_2px_0_#ff5fa2]'
                    : 'bg-white text-ink border-ink/25 hover:border-ink'
                }`}
              >
                <div className="text-xs font-bold">{opt.label}</div>
                <div
                  className={`text-[11px] font-mono mt-0.5 tabular-nums ${
                    active ? 'text-white/75' : 'text-ink/55'
                  }`}
                >
                  {opt.note}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
