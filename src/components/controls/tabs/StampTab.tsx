import { useEffect, useRef, useState } from 'react';
import {
  CAPTION_PRESETS,
  INK_SWATCHES,
  PAPER_SWATCHES,
  TAG_PRESETS,
} from '../../../constants/presets';
import {
  FrameStyle,
  PerforationShape,
  StampConfig,
} from '../../../types/stamp';

interface StampTabProps {
  config: StampConfig;
  onChange: (
    patch: Partial<StampConfig>,
    options?: { recordHistory?: boolean }
  ) => void;
}

const FRAME_OPTIONS: Array<{ id: FrameStyle; label: string; desc: string }> = [
  { id: 'stamp', label: 'Stamp', desc: 'Perforated' },
  { id: 'card', label: 'Card', desc: 'Rounded box' },
  { id: 'plain', label: 'Plain QR', desc: 'Just the code' },
];

export function StampTab({ config, onChange }: StampTabProps) {
  const [draftPaperColor, setDraftPaperColor] = useState(config.paperColor);
  const rafRef = useRef<number | null>(null);
  const commitTimerRef = useRef<number | null>(null);
  const pendingColorRef = useRef<string | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    setDraftPaperColor(config.paperColor);
  }, [config.paperColor]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
      }
    };
  }, []);

  const commitCustomPaperColor = () => {
    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (pendingColorRef.current !== null) {
      const finalColor = pendingColorRef.current;
      pendingColorRef.current = null;
      onChangeRef.current({ paperColor: finalColor }, { recordHistory: true });
    }
  };

  const handleCustomPaperColorChange = (nextColor: string) => {
    setDraftPaperColor(nextColor);
    pendingColorRef.current = nextColor;

    // Throttle live preview updates to one per animation frame without flooding undo history.
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (pendingColorRef.current !== null) {
          onChangeRef.current(
            { paperColor: pendingColorRef.current },
            { recordHistory: false }
          );
        }
      });
    }

    // Record a single undo snapshot once the user pauses dragging.
    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current);
    }
    commitTimerRef.current = window.setTimeout(() => {
      commitCustomPaperColor();
    }, 250);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
          Style your QR
        </h2>
        <p className="mt-1 text-sm text-ink/70 leading-relaxed">
          Frame it as a postage stamp, collector card, or clean QR code.
        </p>
      </div>

      <div className="space-y-2.5">
        <span className="block text-sm font-bold text-ink">Frame style</span>
        <div className="grid grid-cols-3 gap-2">
          {FRAME_OPTIONS.map((opt) => {
            const active = config.frameStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ frameStyle: opt.id })}
                className={`py-2.5 px-2 rounded-2xl border-2 text-center transition-all ${
                  active
                    ? 'bg-ink text-white border-ink shadow-[0_3px_0_#ff784f] -translate-y-0.5'
                    : 'bg-white text-ink border-ink/25 hover:border-ink'
                }`}
              >
                <div className="text-sm font-display font-bold whitespace-nowrap">
                  {opt.label}
                </div>
                <div
                  className={`text-[11px] whitespace-nowrap ${
                    active ? 'text-white/75' : 'text-ink/55'
                  }`}
                >
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-ink">Paper color</span>
          <span className="text-xs font-mono uppercase text-ink/65">
            {draftPaperColor}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PAPER_SWATCHES.map((sw) => {
            const active =
              config.paperColor.toLowerCase() === sw.hex.toLowerCase();
            return (
              <button
                key={sw.hex}
                type="button"
                title={sw.name}
                aria-label={`Paper color ${sw.name}`}
                onClick={() => onChange({ paperColor: sw.hex })}
                className={`w-9 h-9 rounded-full border-[2.5px] transition-transform ${
                  active
                    ? 'border-ink scale-110 ring-2 ring-stamp-pink ring-offset-1'
                    : 'border-ink/40 hover:scale-105'
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            );
          })}
          <label
            title="Custom paper color"
            className="relative w-9 h-9 rounded-full border-[2.5px] border-dashed border-ink flex items-center justify-center bg-white cursor-pointer hover:scale-105 transition-transform overflow-hidden"
          >
            <span className="text-sm font-bold text-ink leading-none">+</span>
            <input
              type="color"
              value={draftPaperColor}
              onChange={(e) => handleCustomPaperColorChange(e.target.value)}
              onBlur={commitCustomPaperColor}
              aria-label="Pick custom paper color"
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-bold text-ink">Ink color</span>
        <div className="flex flex-wrap items-center gap-2">
          {INK_SWATCHES.map((sw) => {
            const active =
              config.inkColor.toLowerCase() === sw.hex.toLowerCase();
            return (
              <button
                key={sw.hex}
                type="button"
                title={sw.name}
                onClick={() => onChange({ inkColor: sw.hex })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-xs font-bold transition-all ${
                  active
                    ? 'border-ink bg-butter/50 shadow-[0_2px_0_#1e1635]'
                    : 'border-ink/20 bg-white hover:border-ink'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-ink/30"
                  style={{ backgroundColor: sw.hex }}
                />
                <span>{sw.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {config.frameStyle !== 'plain' && (
        <div className="space-y-4 pt-4 border-t-2 border-dashed border-ink/15">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="caption-input" className="text-sm font-bold text-ink">
                Caption
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showCaption}
                  onChange={(e) => onChange({ showCaption: e.target.checked })}
                  className="w-4 h-4 accent-[#ff784f]"
                />
                <span>Show</span>
              </label>
            </div>
            {config.showCaption && (
              <>
                <input
                  id="caption-input"
                  type="text"
                  maxLength={32}
                  value={config.caption}
                  onChange={(e) => onChange({ caption: e.target.value })}
                  placeholder="scan me bestie"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-ink text-sm font-semibold text-ink placeholder:text-ink/35"
                />
                <div className="flex flex-wrap gap-1.5">
                  {CAPTION_PRESETS.slice(0, 4).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChange({ caption: preset })}
                      className="px-2.5 py-1 rounded-full bg-cream border border-ink/20 hover:border-ink text-[11px] font-semibold text-ink transition-colors whitespace-nowrap"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tag-input" className="text-sm font-bold text-ink">
                Stamp tag
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showTag}
                  onChange={(e) => onChange({ showTag: e.target.checked })}
                  className="w-4 h-4 accent-[#ff784f]"
                />
                <span>Show</span>
              </label>
            </div>
            {config.showTag && (
              <>
                <input
                  id="tag-input"
                  type="text"
                  maxLength={8}
                  value={config.tag}
                  onChange={(e) => onChange({ tag: e.target.value })}
                  placeholder="25¢"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-ink text-sm font-display font-bold text-ink placeholder:text-ink/35"
                />
                <div className="flex flex-wrap gap-1.5">
                  {TAG_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChange({ tag: preset })}
                      className="px-2.5 py-1 rounded-full bg-cream border border-ink/20 hover:border-ink text-[11px] font-display font-bold text-ink transition-colors whitespace-nowrap"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {config.frameStyle === 'stamp' && (
            <div className="space-y-3 p-3.5 rounded-2xl bg-cream border-2 border-ink/15">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink">Perforation</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.showPerforation}
                  onClick={() =>
                    onChange({ showPerforation: !config.showPerforation })
                  }
                  className={`relative w-12 h-7 rounded-full border-2 border-ink transition-colors ${
                    config.showPerforation ? 'bg-stamp-pink' : 'bg-white'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-ink transition-transform ${
                      config.showPerforation ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              {config.showPerforation && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'round', label: 'Round holes' },
                        { id: 'scallop', label: 'Scallop edge' },
                      ] as Array<{ id: PerforationShape; label: string }>
                    ).map((ps) => {
                      const active = config.perforationShape === ps.id;
                      return (
                        <button
                          key={ps.id}
                          type="button"
                          onClick={() => onChange({ perforationShape: ps.id })}
                          className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition-all whitespace-nowrap ${
                            active
                              ? 'bg-ink text-white border-ink'
                              : 'bg-white text-ink border-ink/20 hover:border-ink'
                          }`}
                        >
                          {ps.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-ink">
                      <label htmlFor="perf-size">Notch size</label>
                      <span className="font-mono tabular-nums text-ink/70">
                        {config.perforationSize}
                      </span>
                    </div>
                    <input
                      id="perf-size"
                      type="range"
                      min={1}
                      max={9}
                      step={1}
                      value={config.perforationSize}
                      onChange={(e) =>
                        onChange({
                          perforationSize: parseInt(e.target.value, 10),
                        })
                      }
                      className="stamp-slider"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink/85 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showInnerBorder}
                onChange={(e) => onChange({ showInnerBorder: e.target.checked })}
                className="w-4 h-4 accent-[#ff784f]"
              />
              <span>Inner ink border</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink/85 cursor-pointer">
              <input
                type="checkbox"
                checked={config.tiltPreview}
                onChange={(e) => onChange({ tiltPreview: e.target.checked })}
                className="w-4 h-4 accent-[#ff784f]"
              />
              <span>Cute tilted preview</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
