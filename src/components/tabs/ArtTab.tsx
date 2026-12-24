import React, { useRef } from 'react';
import { ImagePlus, Shuffle, Trash2 } from 'lucide-react';
import { ART_TEMPLATES, StampConfig } from '../../types';

interface ArtTabProps {
  config: StampConfig;
  onChange: (patch: Partial<StampConfig>) => void;
  onImageFile: (file: File) => void;
  onSurprise: () => void;
}

export function ArtTab({
  config,
  onChange,
  onImageFile,
  onSurprise,
}: ArtTabProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageFile(file);
    }
    e.target.value = '';
  };

  const hasAnyArt =
    Boolean(config.uploadedImage) || config.artTemplate !== 'none';

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
            Pick your stamp art
          </h2>
          <p className="mt-1 text-sm text-ink/70 leading-relaxed">
            Upload a photo, drop it on the preview, or choose a cute preset.
          </p>
        </div>
      </div>

      {/* Upload + Surprise actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="ink-btn flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-butter text-ink font-display font-bold text-sm whitespace-nowrap"
        >
          <ImagePlus className="w-4.5 h-4.5 stroke-[2.5]" />
          <span>{config.uploadedImage ? 'Replace pic' : 'Upload a pic'}</span>
        </button>

        <button
          type="button"
          onClick={onSurprise}
          className="ink-btn inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-sm whitespace-nowrap shrink-0"
        >
          <Shuffle className="w-4 h-4 stroke-[2.5]" />
          <span>Surprise</span>
        </button>

        {config.uploadedImage && (
          <button
            type="button"
            onClick={() =>
              onChange({
                uploadedImage: null,
                artZoom: 1,
                artOffsetX: 0,
                artOffsetY: 0,
              })
            }
            aria-label="Remove uploaded image"
            className="ink-btn w-11 h-11 rounded-2xl bg-white flex items-center justify-center text-ink shrink-0"
          >
            <Trash2 className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}
      </div>

      {/* Built-in cute templates */}
      <div className="space-y-2.5">
        <span className="block text-sm font-bold text-ink">Cute templates</span>
        <div className="grid grid-cols-4 gap-2.5">
          {ART_TEMPLATES.map((tpl) => {
            const active =
              !config.uploadedImage && config.artTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  onChange({
                    artTemplate: tpl.id,
                    uploadedImage: null,
                    paperColor: tpl.suggestedPaper,
                    inkColor: tpl.suggestedInk,
                    artOpacity: tpl.id === 'none' ? 0 : 100,
                  })
                }
                className={`group flex flex-col items-center gap-1.5 p-1.5 rounded-2xl border-2 transition-all ${
                  active
                    ? 'border-ink bg-butter/40 shadow-[0_3px_0_#15141a] -translate-y-0.5'
                    : 'border-ink/20 bg-white hover:border-ink'
                }`}
              >
                <div
                  className="w-full aspect-square rounded-xl border-2 border-ink/80 overflow-hidden relative"
                  style={{ background: tpl.previewBg }}
                >
                  {tpl.id === 'sunset' && (
                    <div
                      className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[58%] h-[58%] rounded-full"
                      style={{
                        background:
                          'linear-gradient(180deg, #ff531a 0%, #ff7b1c 100%)',
                      }}
                    />
                  )}
                  {tpl.id === 'none' && (
                    <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-ink/45">
                      Off
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-bold text-ink whitespace-nowrap">
                  {tpl.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Image / Art tuning sliders */}
      {hasAnyArt && (
        <div className="space-y-3.5 pt-3 border-t border-ink/10">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-ink">
              <label htmlFor="art-opacity">Art visibility</label>
              <span className="font-mono tabular-nums text-ink/70">
                {config.artOpacity}%
              </span>
            </div>
            <input
              id="art-opacity"
              type="range"
              min={20}
              max={100}
              step={2}
              value={config.artOpacity}
              onChange={(e) =>
                onChange({ artOpacity: parseInt(e.target.value, 10) })
              }
              className="stamp-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-ink">
              <label htmlFor="art-brightness">Brightness</label>
              <span className="font-mono tabular-nums text-ink/70">
                {config.artBrightness}%
              </span>
            </div>
            <input
              id="art-brightness"
              type="range"
              min={70}
              max={135}
              step={1}
              value={config.artBrightness}
              onChange={(e) =>
                onChange({ artBrightness: parseInt(e.target.value, 10) })
              }
              className="stamp-slider"
            />
          </div>

          {config.uploadedImage && (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-ink">
                  <label htmlFor="art-zoom">Photo zoom</label>
                  <span className="font-mono tabular-nums text-ink/70">
                    {config.artZoom.toFixed(2)}×
                  </span>
                </div>
                <input
                  id="art-zoom"
                  type="range"
                  min={1}
                  max={2.2}
                  step={0.05}
                  value={config.artZoom}
                  onChange={(e) =>
                    onChange({ artZoom: parseFloat(e.target.value) })
                  }
                  className="stamp-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-ink">
                    <label htmlFor="art-x">Move X</label>
                    <span className="font-mono tabular-nums text-ink/60">
                      {config.artOffsetX}%
                    </span>
                  </div>
                  <input
                    id="art-x"
                    type="range"
                    min={-50}
                    max={50}
                    step={2}
                    value={config.artOffsetX}
                    onChange={(e) =>
                      onChange({ artOffsetX: parseInt(e.target.value, 10) })
                    }
                    className="stamp-slider"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-ink">
                    <label htmlFor="art-y">Move Y</label>
                    <span className="font-mono tabular-nums text-ink/60">
                      {config.artOffsetY}%
                    </span>
                  </div>
                  <input
                    id="art-y"
                    type="range"
                    min={-50}
                    max={50}
                    step={2}
                    value={config.artOffsetY}
                    onChange={(e) =>
                      onChange({ artOffsetY: parseInt(e.target.value, 10) })
                    }
                    className="stamp-slider"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
