import { SlidersHorizontal } from 'lucide-react';
import { MemoryPreference, UsageProfile } from '../types/pc';
import { formatTry } from '../utils/format';

interface BudgetWizardBarProps {
  memoryPreference: MemoryPreference;
  onChangeMemoryPreference: (pref: MemoryPreference) => void;
  targetBudget: number | null;
  onChangeTargetBudget: (budget: number | null) => void;
  usageProfile: UsageProfile;
  onChangeUsageProfile: (profile: UsageProfile) => void;
  onAutoMatch: () => void;
  matchFeedback: string | null;
}

const BUDGET_PRESETS = [45000, 75000, 115000, 165000, 250000];

export function BudgetWizardBar({
  memoryPreference,
  onChangeMemoryPreference,
  targetBudget,
  onChangeTargetBudget,
  usageProfile,
  onChangeUsageProfile,
  onAutoMatch,
  matchFeedback,
}: BudgetWizardBarProps) {
  const effectiveBudget = targetBudget ?? 75000;

  return (
    <section
      aria-label="Platform ve Bütçe Filtreleme"
      className="no-print bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 flex-1">
          {/* 1. Platform / Bellek Tercihi */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
              Bellek Mimarisi
            </label>
            <div
              role="group"
              aria-label="Bellek Mimarisi Seçimi"
              className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-lg"
            >
              {(['ALL', 'DDR4', 'DDR5'] as MemoryPreference[]).map((pref) => {
                const label = pref === 'ALL' ? 'Tümü' : pref;
                const active = memoryPreference === pref;
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => onChangeMemoryPreference(pref)}
                    className={`py-2 px-2.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                      active
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Kullanım Profili */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
              Kullanım İhtiyacı
            </label>
            <div
              role="group"
              aria-label="Kullanım İhtiyacı Seçimi"
              className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-lg"
            >
              {(
                [
                  { id: 'gaming', label: 'Oyun' },
                  { id: 'workstation', label: 'Render / İş' },
                  { id: 'office', label: 'Ofis / Günlük' },
                ] as { id: UsageProfile; label: string }[]
              ).map((item) => {
                const active = usageProfile === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeUsageProfile(item.id)}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                      active
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Hedef Bütçe */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="target-budget-input"
                className="text-xs font-medium text-zinc-500"
              >
                Hedef Bütçe Limiti
              </label>
              {targetBudget !== null ? (
                <button
                  type="button"
                  onClick={() => onChangeTargetBudget(null)}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 underline underline-offset-2"
                >
                  Limiti Kaldır
                </button>
              ) : (
                <span className="text-xs text-zinc-400">Limitsiz</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="target-budget-input"
                  type="number"
                  min={15000}
                  max={300000}
                  step={1000}
                  placeholder="Örn. 45000"
                  value={targetBudget ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      onChangeTargetBudget(null);
                      return;
                    }
                    const parsed = parseInt(val, 10);
                    if (!Number.isNaN(parsed)) {
                      onChangeTargetBudget(parsed);
                    }
                  }}
                  className="w-full h-10 pl-3 pr-8 text-sm font-mono-tabular bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-950 focus:bg-white focus:border-[#1D4ED8] focus:outline-none transition-colors"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-500 pointer-events-none">
                  ₺
                </span>
              </div>
              <button
                type="button"
                onClick={onAutoMatch}
                className="h-10 px-4 text-xs sm:text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Bütçeye Göre Eşleştir</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Budget Presets & Slider */}
      <div className="mt-3.5 pt-3.5 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-zinc-500 mr-1">Hızlı Bütçe:</span>
          {BUDGET_PRESETS.map((preset) => {
            const active = targetBudget === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeTargetBudget(preset)}
                className={`px-2.5 py-1 text-xs font-mono-tabular rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                }`}
              >
                {formatTry(preset)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 sm:w-64">
          <input
            aria-label="Bütçe kaydırıcı"
            type="range"
            min={35000}
            max={550000}
            step={5000}
            value={Math.min(Math.max(effectiveBudget, 35000), 550000)}
            onChange={(e) => onChangeTargetBudget(parseInt(e.target.value, 10))}
            className="w-full accent-[#1D4ED8] cursor-pointer"
          />
          <span className="text-xs font-mono-tabular text-zinc-600 whitespace-nowrap w-20 text-right">
            {targetBudget !== null ? formatTry(targetBudget) : 'Sınırsız'}
          </span>
        </div>
      </div>

      {matchFeedback && (
        <p className="mt-2.5 text-xs text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2">
          {matchFeedback}
        </p>
      )}
    </section>
  );
}
