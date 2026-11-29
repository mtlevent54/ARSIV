import { ShoppingBag } from 'lucide-react';
import {
  AnyCategory,
  AnyComponent,
  BuildEvaluation,
  ExtraSelections,
  MemoryPreference,
  MotherboardComponent,
  PcBuild,
  SocketType,
} from '../types/pc';
import { formatTry } from '../utils/format';
import { FREE_SHIPPING_THRESHOLD_TRY } from '../utils/pricing';
import { BuildSummaryPanel } from './BuildSummaryPanel';
import { CompatibilityAuditPanel } from './CompatibilityAuditPanel';
import { PartSelectorPanel } from './PartSelectorPanel';

interface BuilderWorkspaceProps {
  build: PcBuild;
  extras: ExtraSelections;
  evaluation: BuildEvaluation;
  activeCategory: AnyCategory | null;
  onToggleCategory: (category: AnyCategory | null) => void;
  memoryPreference: MemoryPreference;
  targetBudget: number | null;
  fetchedBasePrices: Record<string, number>;
  productLinks: Record<string, string>;
  liveMotherboards: MotherboardComponent[];
  syncedChipsets: string[];
  isMbSyncing: boolean;
  mbSyncTarget: string | null;
  isFetchingChipset: boolean;
  onFetchMotherboards: (params: { socket?: SocketType; chipset?: string }) => void;
  onSyncAllMotherboards: () => void;
  onFetchedBasePrices: (updates: Record<string, number>) => void;
  onSelectPart: (category: AnyCategory, item: AnyComponent, advanceCategory?: boolean) => void;
  onRemovePart: (category: AnyCategory) => void;
  onSaveBuild: (name: string) => void;
  onResetBuild: () => void;
  onOpenExport: () => void;
  onOpenCheckout: () => void;
  onOpenRecovery: () => void;
}

export function BuilderWorkspace({
  build,
  extras,
  evaluation,
  activeCategory,
  onToggleCategory,
  memoryPreference,
  targetBudget,
  fetchedBasePrices,
  productLinks,
  liveMotherboards,
  syncedChipsets,
  isMbSyncing,
  mbSyncTarget,
  isFetchingChipset,
  onFetchMotherboards,
  onSyncAllMotherboards,
  onFetchedBasePrices,
  onSelectPart,
  onRemovePart,
  onSaveBuild,
  onResetBuild,
  onOpenExport,
  onOpenCheckout,
  onOpenRecovery,
}: BuilderWorkspaceProps) {
  const currentCategory: AnyCategory = activeCategory ?? 'cpu';
  const remainingBudget =
    targetBudget !== null ? targetBudget - evaluation.totalPrice : null;

  const isFreeShipping = evaluation.totalPrice >= FREE_SHIPPING_THRESHOLD_TRY;

  const scrollToSummary = () => {
    const el = document.getElementById('build-summary-panel');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  void onRemovePart;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_285px] xl:grid-cols-[260px_minmax(0,1fr)_315px] 2xl:grid-cols-[280px_minmax(0,1fr)_340px] gap-3.5 items-start pb-20 lg:pb-4">
      {/* Left Column: Sticky Compatibility Audit Panel */}
      <div className="order-2 lg:order-1 lg:sticky lg:top-[calc(var(--top-menu-height,84px)+8px)]">
        <CompatibilityAuditPanel build={build} evaluation={evaluation} />
      </div>

      {/* Center Fluid Workspace: Tabular Part List */}
      <div className="order-1 lg:order-2 min-w-0">
        {/* Wide Active Category Filter & Tabular Checklist Workspace */}
        <PartSelectorPanel
          category={currentCategory}
          build={build}
          extras={extras}
          hasPcBuild={evaluation.selectedCount > 0}
          memoryPreference={memoryPreference}
          remainingBudget={remainingBudget}
          fetchedBasePrices={fetchedBasePrices}
          productLinks={productLinks}
          liveMotherboards={liveMotherboards}
          syncedChipsets={syncedChipsets}
          isMbSyncing={isMbSyncing}
          mbSyncTarget={mbSyncTarget}
          isFetchingChipset={isFetchingChipset}
          onFetchMotherboards={onFetchMotherboards}
          onSyncAllMotherboards={onSyncAllMotherboards}
          onFetchedBasePrices={onFetchedBasePrices}
          onSelect={(c, item, advanceCategory) => {
            onSelectPart(c, item, advanceCategory);
          }}
        />
      </div>

      {/* Right Column: Sticky System Summary */}
      <div className="order-3 lg:sticky lg:top-[calc(var(--top-menu-height,84px)+8px)]">
        <BuildSummaryPanel
          build={build}
          extras={extras}
          evaluation={evaluation}
          targetBudget={targetBudget}
          onJumpToCategory={(cat) => onToggleCategory(cat)}
          onSaveBuild={onSaveBuild}
          onResetBuild={onResetBuild}
          onOpenExport={onOpenExport}
          onOpenCheckout={onOpenCheckout}
          onOpenRecovery={onOpenRecovery}
        />
      </div>

      {/* Mobile Thumb-Zone Sticky Checkout Bar */}
      <div className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-zinc-200 px-4 py-2.5 flex items-center justify-between gap-2.5 shadow-lg">
        <div className="min-w-0">
          <p className="text-[11px] font-trust text-zinc-600 truncate">
            {evaluation.selectedCount}/8 parça ·{' '}
            {isFreeShipping ? 'Ücretsiz Kargo ✓' : '₺25.000+ Ücretsiz Kargo'}
          </p>
          <p className="text-base font-price-regular text-zinc-950">
            {formatTry(evaluation.totalPrice)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={scrollToSummary}
            className="h-11 px-3 text-xs font-medium text-zinc-800 bg-zinc-100 rounded-xl whitespace-nowrap cursor-pointer"
          >
            Özet
          </button>
          <button
            type="button"
            disabled={evaluation.selectedCount === 0}
            onClick={onOpenCheckout}
            className="h-11 px-4 text-xs font-cta text-white bg-[#1D4ED8] hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-400 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Satın Al</span>
          </button>
        </div>
      </div>
    </div>
  );
}
