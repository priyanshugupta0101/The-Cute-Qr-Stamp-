import { StampConfig, TabId } from '../../types/stamp';
import { ArtTab } from './tabs/ArtTab';
import { DotsTab } from './tabs/DotsTab';
import { LinkTab } from './tabs/LinkTab';
import { StampTab } from './tabs/StampTab';

interface ControlPanelProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  config: StampConfig;
  gridSize: number;
  onChange: (
    patch: Partial<StampConfig>,
    options?: { recordHistory?: boolean }
  ) => void;
  onImageFile: (file: File) => void;
  onRemoveImage: () => void;
  onSurprise: () => void;
}

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'link', label: 'Link' },
  { id: 'art', label: 'Art' },
  { id: 'dots', label: 'Dots' },
  { id: 'stamp', label: 'Stamp' },
];

export function ControlPanel({
  activeTab,
  onTabChange,
  config,
  gridSize,
  onChange,
  onImageFile,
  onRemoveImage,
  onSurprise,
}: ControlPanelProps) {
  return (
    <section className="ink-card rounded-[30px] bg-white overflow-hidden">
      <div className="p-2.5 bg-[#ebe6fa] border-b-[2.5px] border-ink">
        <div
          role="tablist"
          aria-label="QR stamp customization tabs"
          className="grid grid-cols-4 gap-2"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`py-2.5 px-2 rounded-2xl border-2 font-display font-bold text-sm transition-all whitespace-nowrap ${
                  active
                    ? 'bg-stamp-pink text-ink border-ink shadow-[0_3px_0_#1e1635] -translate-y-0.5'
                    : 'bg-white text-ink/85 border-ink/25 hover:border-ink hover:bg-butter/40'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {activeTab === 'link' && (
          <LinkTab config={config} gridSize={gridSize} onChange={onChange} />
        )}
        {activeTab === 'art' && (
          <ArtTab
            config={config}
            onChange={onChange}
            onImageFile={onImageFile}
            onRemoveImage={onRemoveImage}
            onSurprise={onSurprise}
          />
        )}
        {activeTab === 'dots' && (
          <DotsTab config={config} onChange={onChange} />
        )}
        {activeTab === 'stamp' && (
          <StampTab config={config} onChange={onChange} />
        )}
      </div>
    </section>
  );
}
