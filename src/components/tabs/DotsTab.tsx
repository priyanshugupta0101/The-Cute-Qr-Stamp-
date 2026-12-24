import {
  Circle,
  Heart,
  ShieldCheck,
  Sparkles,
  Square,
  SunMedium,
} from 'lucide-react';
import {
  DotStyle,
  SkinMode,
  SpotlightMode,
  SpotlightShape,
  StampConfig,
} from '../../types';

interface DotsTabProps {
  config: StampConfig;
  onChange: (patch: Partial<StampConfig>) => void;
}

const DOT_STYLES: Array<{
  id: DotStyle;
  label: string;
}> = [
  { id: 'dots', label: 'Dots' },
  { id: 'square', label: 'Square' },
  { id: 'circle', label: 'Circle' },
  { id: 'diamond', label: 'Diamond' },
];

const SKIN_MODES: Array<{
  id: SkinMode;
  label: string;
  desc: string;
}> = [
  { id: 'blend', label: 'Art blend', desc: 'Vibrant photo' },
  { id: 'solid', label: 'Solid ink', desc: 'Max scan' },
  { id: 'tinted', label: 'Tinted', desc: 'Soft hue' },
];

export function DotsTab({ config, onChange }: DotsTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
          Dots & skin
        </h2>
        <p className="mt-1 text-sm text-ink/70 leading-relaxed">
          Shape your QR modules, tune scan safety, and add a spotlight.
        </p>
      </div>

      {/* Dot Style selector */}
      <div className="space-y-2.5">
        <span className="block text-sm font-bold text-ink">Dot style</span>
        <div className="grid grid-cols-4 gap-2">
          {DOT_STYLES.map((st) => {
            const active = config.dotStyle === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChange({ dotStyle: st.id })}
                className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-2xl border-2 transition-all ${
                  active
                    ? 'bg-ink text-white border-ink shadow-[0_3px_0_#ff5fa2] -translate-y-0.5'
                    : 'bg-white text-ink border-ink/25 hover:border-ink'
                }`}
              >
                <DotGlyph style={st.id} active={active} />
                <span className="text-xs font-bold whitespace-nowrap">
                  {st.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dot Size Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="dots-size-slider" className="text-sm font-bold text-ink">
            Dot size
          </label>
          <span className="text-xs font-mono font-semibold text-ink/75 tabular-nums">
            {Math.round(config.dotSize * 100)}%
          </span>
        </div>
        <input
          id="dots-size-slider"
          type="range"
          min={0.5}
          max={1.0}
          step={0.02}
          value={config.dotSize}
          onChange={(e) => onChange({ dotSize: parseFloat(e.target.value) })}
          className="stamp-slider"
        />
        <div className="flex justify-between text-[11px] font-medium text-ink/50">
          <span>Airy</span>
          <span>Chunky</span>
        </div>
      </div>

      {/* Skin Section */}
      <div className="space-y-4 pt-4 border-t-2 border-dashed border-ink/15">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-stamp-pink stroke-[2.5]" />
          <h3 className="font-display text-lg font-bold text-ink">Skin</h3>
        </div>

        {/* Ink Skin Mode */}
        <div className="grid grid-cols-3 gap-2">
          {SKIN_MODES.map((m) => {
            const active = config.skinMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ skinMode: m.id })}
                className={`px-2.5 py-2 rounded-2xl border-2 text-center transition-all ${
                  active
                    ? 'bg-butter border-ink text-ink shadow-[0_2px_0_#15141a]'
                    : 'bg-white border-ink/20 text-ink/80 hover:border-ink'
                }`}
              >
                <div className="text-xs font-bold whitespace-nowrap">{m.label}</div>
                <div className="text-[10px] text-ink/60 whitespace-nowrap">{m.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Scan Safety */}
        <div className="space-y-2.5 p-3.5 rounded-2xl bg-cream border-2 border-ink/15">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#146c43] stroke-[2.5]" />
              <label htmlFor="scan-safety" className="text-sm font-bold text-ink">
                Scan safety
              </label>
            </div>
            <span className="text-xs font-mono font-semibold text-ink/75 tabular-nums">
              {config.scanSafety}%
            </span>
          </div>
          <input
            id="scan-safety"
            type="range"
            min={0}
            max={100}
            step={2}
            value={config.scanSafety}
            onChange={(e) =>
              onChange({ scanSafety: parseInt(e.target.value, 10) })
            }
            className="stamp-slider"
          />
          <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
            <span className="text-xs font-semibold text-ink/80">
              Lock crisp corner eyes & timing dots
            </span>
            <input
              type="checkbox"
              checked={config.lockPatterns}
              onChange={(e) => onChange({ lockPatterns: e.target.checked })}
              className="w-4.5 h-4.5 accent-[#ff5fa2] rounded cursor-pointer"
            />
          </label>
        </div>

        {/* Spotlight + Spotlight Settings */}
        <div className="space-y-3 p-3.5 rounded-2xl bg-cream border-2 border-ink/15">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <SunMedium className="w-4 h-4 text-[#c2410c] stroke-[2.5]" />
              <span className="text-sm font-bold text-ink">Spotlight</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.spotlightEnabled}
              onClick={() =>
                onChange({ spotlightEnabled: !config.spotlightEnabled })
              }
              className={`relative w-12 h-7 rounded-full border-2 border-ink transition-colors ${
                config.spotlightEnabled ? 'bg-stamp-pink' : 'bg-white'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-ink transition-transform ${
                  config.spotlightEnabled ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {config.spotlightEnabled && (
            <div className="space-y-3.5 pt-2 border-t border-ink/10">
              {/* Spotlight Mode */}
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'glow', label: 'Soft glow' },
                    { id: 'window', label: 'Clear window' },
                  ] as Array<{ id: SpotlightMode; label: string }>
                ).map((sm) => {
                  const active = config.spotlightMode === sm.id;
                  return (
                    <button
                      key={sm.id}
                      type="button"
                      onClick={() => onChange({ spotlightMode: sm.id })}
                      className={`py-2 px-3 rounded-xl border-2 text-xs font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-ink text-white border-ink'
                          : 'bg-white text-ink border-ink/20 hover:border-ink'
                      }`}
                    >
                      {sm.label}
                    </button>
                  );
                })}
              </div>

              {/* Spotlight Shape */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-ink/80">
                  Shape
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'circle', label: 'Circle', Icon: Circle },
                      { id: 'heart', label: 'Heart', Icon: Heart },
                      { id: 'square', label: 'Square', Icon: Square },
                    ] as Array<{
                      id: SpotlightShape;
                      label: string;
                      Icon: React.ComponentType<{ className?: string }>;
                    }>
                  ).map(({ id, label, Icon }) => {
                    const active = config.spotlightShape === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChange({ spotlightShape: id })}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border-2 text-xs font-bold transition-all ${
                          active
                            ? 'bg-butter text-ink border-ink'
                            : 'bg-white text-ink/80 border-ink/20 hover:border-ink'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spotlight Size */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-ink">
                  <label htmlFor="spot-size">Spotlight size</label>
                  <span className="font-mono tabular-nums text-ink/70">
                    {config.spotlightSize}%
                  </span>
                </div>
                <input
                  id="spot-size"
                  type="range"
                  min={14}
                  max={40}
                  step={1}
                  value={config.spotlightSize}
                  onChange={(e) =>
                    onChange({ spotlightSize: parseInt(e.target.value, 10) })
                  }
                  className="stamp-slider"
                />
              </div>

              {/* Spotlight Position X & Y */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-ink">
                    <label htmlFor="spot-x">Pos X</label>
                    <span className="font-mono tabular-nums text-ink/60">
                      {config.spotlightX}%
                    </span>
                  </div>
                  <input
                    id="spot-x"
                    type="range"
                    min={20}
                    max={80}
                    step={1}
                    value={config.spotlightX}
                    onChange={(e) =>
                      onChange({ spotlightX: parseInt(e.target.value, 10) })
                    }
                    className="stamp-slider"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-ink">
                    <label htmlFor="spot-y">Pos Y</label>
                    <span className="font-mono tabular-nums text-ink/60">
                      {config.spotlightY}%
                    </span>
                  </div>
                  <input
                    id="spot-y"
                    type="range"
                    min={20}
                    max={80}
                    step={1}
                    value={config.spotlightY}
                    onChange={(e) =>
                      onChange({ spotlightY: parseInt(e.target.value, 10) })
                    }
                    className="stamp-slider"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onChange({ spotlightX: 50, spotlightY: 50 })}
                className="text-xs font-bold underline underline-offset-2 text-ink/75 hover:text-ink"
              >
                Re-center spotlight
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DotGlyph({ style, active }: { style: DotStyle; active: boolean }) {
  const fill = active ? '#ffffff' : '#15141a';
  return (
    <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
      {style === 'dots' && (
        <>
          <rect x="4" y="4" width="8.5" height="8.5" rx="3" fill={fill} />
          <rect x="15.5" y="4" width="8.5" height="8.5" rx="3" fill={fill} />
          <rect x="4" y="15.5" width="8.5" height="8.5" rx="3" fill={fill} />
          <rect x="15.5" y="15.5" width="8.5" height="8.5" rx="3" fill={fill} />
        </>
      )}
      {style === 'square' && (
        <>
          <rect x="4" y="4" width="8.5" height="8.5" rx="1" fill={fill} />
          <rect x="15.5" y="4" width="8.5" height="8.5" rx="1" fill={fill} />
          <rect x="4" y="15.5" width="8.5" height="8.5" rx="1" fill={fill} />
          <rect x="15.5" y="15.5" width="8.5" height="8.5" rx="1" fill={fill} />
        </>
      )}
      {style === 'circle' && (
        <>
          <circle cx="8.2" cy="8.2" r="4.3" fill={fill} />
          <circle cx="19.8" cy="8.2" r="4.3" fill={fill} />
          <circle cx="8.2" cy="19.8" r="4.3" fill={fill} />
          <circle cx="19.8" cy="19.8" r="4.3" fill={fill} />
        </>
      )}
      {style === 'diamond' && (
        <>
          <path d="M8.5 2 Q9.5 7.5 14 8.5 Q9.5 9.5 8.5 14 Q7.5 9.5 2 8.5 Q7.5 7.5 8.5 2Z" fill={fill} />
          <path d="M19.5 14 Q20.5 19.5 25.5 20.5 Q20.5 21.5 19.5 26 Q18.5 21.5 14 20.5 Q18.5 19.5 19.5 14Z" fill={fill} />
          <circle cx="19.5" cy="8.5" r="3" fill={fill} />
          <circle cx="8.5" cy="20.5" r="3" fill={fill} />
        </>
      )}
    </svg>
  );
}
