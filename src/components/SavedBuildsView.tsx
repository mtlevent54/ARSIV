import { ArrowRight, Trash2 } from 'lucide-react';
import { CATEGORY_META, findComponentById } from '../data/catalog';
import { SavedBuild } from '../types/pc';
import { formatTry } from '../utils/format';

interface SavedBuildsViewProps {
  savedBuilds: SavedBuild[];
  onLoadBuild: (saved: SavedBuild) => void;
  onDeleteBuild: (id: string) => void;
  onGoToWizard: () => void;
}

const REFERENCE_TEMPLATES: SavedBuild[] = [
  {
    id: 'tpl-ddr4-value',
    name: 'DDR4 Ekonomik 1080p Oyun Sistemi',
    createdAt: 'Referans Şablon',
    memoryType: 'DDR4',
    totalPrice: 55698,
    estimatedWattage: 305,
    componentIds: {
      cpu: 'cpu-r5-5600',
      motherboard: 'mb-b550m-pro-vdh',
      ram: 'ram-d4-fury-16-3200',
      gpu: 'gpu-rx7600',
      storage: 'ssd-nv3-1tb',
      psu: 'psu-a550bn',
      cooler: 'cool-assassin-x',
      case: 'case-forge-m100r',
    },
  },
  {
    id: 'tpl-ddr5-2k',
    name: 'DDR5 Güncel 2K Oyun Sistemi',
    createdAt: 'Referans Şablon',
    memoryType: 'DDR5',
    totalPrice: 156279,
    estimatedWattage: 390,
    componentIds: {
      cpu: 'cpu-r5-7500f',
      motherboard: 'mb-b650-gaming-plus',
      ram: 'ram-d5-flare-32-6000',
      gpu: 'gpu-rtx5070',
      storage: 'ssd-990evo-1tb',
      psu: 'psu-a750gl',
      cooler: 'cool-peerless-120',
      case: 'case-4000d',
    },
  },
  {
    id: 'tpl-ddr5-workstation',
    name: 'DDR5 Üst Düzey Render & İş İstasyonu',
    createdAt: 'Referans Şablon',
    memoryType: 'DDR5',
    totalPrice: 317972,
    estimatedWattage: 545,
    componentIds: {
      cpu: 'cpu-r9-9950x',
      motherboard: 'mb-x870-tomahawk',
      ram: 'ram-d5-trident-64-6000',
      gpu: 'gpu-rtx5070ti',
      storage: 'ssd-990pro-2tb',
      psu: 'psu-rm850x',
      cooler: 'cool-lf3-360',
      case: 'case-lancool-216',
    },
  },
];

export function SavedBuildsView({
  savedBuilds,
  onLoadBuild,
  onDeleteBuild,
  onGoToWizard,
}: SavedBuildsViewProps) {
  const renderCard = (item: SavedBuild, isTemplate: boolean) => {
    const parts = CATEGORY_META.map((cat) => {
      const comp = findComponentById(item.componentIds[cat.key]);
      return comp ? `${cat.shortLabel}: ${comp.brand} ${comp.model}` : null;
    }).filter((x): x is string => x !== null);

    return (
      <div
        key={item.id}
        className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4"
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {item.memoryType} · {item.createdAt}
            </span>
            <span className="font-mono-tabular">~{item.estimatedWattage} W</span>
          </div>

          <h3 className="text-base font-semibold text-zinc-950 mt-1">{item.name}</h3>

          <ul className="mt-3 space-y-1 text-xs text-zinc-600">
            {parts.slice(0, 5).map((line, i) => (
              <li key={i} className="truncate">
                {line}
              </li>
            ))}
            {parts.length > 5 && (
              <li className="text-zinc-400">+{parts.length - 5} diğer bileşen</li>
            )}
          </ul>
        </div>

        <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
          <span className="text-base font-bold font-mono-tabular text-zinc-950">
            {formatTry(item.totalPrice)}
          </span>

          <div className="flex items-center gap-2">
            {!isTemplate && (
              <button
                type="button"
                onClick={() => onDeleteBuild(item.id)}
                aria-label="Kayıtlı sistemi sil"
                className="h-9 w-9 flex items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:text-[#DC2626] hover:border-red-200 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onLoadBuild(item)}
              className="h-9 px-3.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Sihirbaza Yükle</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* User Saved Builds */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-lg font-semibold text-zinc-950">Kayıtlı Sistemleriniz</h1>
            <p className="text-xs text-zinc-500 mt-0.5">
              Tarayıcınıza kaydettiğiniz DDR4 ve DDR5 sistem konfigürasyonları.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToWizard}
            className="px-3.5 py-2 text-xs font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-lg whitespace-nowrap"
          >
            Sihirbaza Dön
          </button>
        </div>

        {savedBuilds.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center">
            <p className="text-sm font-medium text-zinc-900">
              Henüz kayıtlı bir sisteminiz yok.
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Sihirbazda parçalarınızı seçtikten sonra &ldquo;Sistemi Kaydet&rdquo; butonuyla buraya ekleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedBuilds.map((b) => renderCard(b, false))}
          </div>
        )}
      </section>

      {/* Curated DDR4 / DDR5 Reference Templates */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-zinc-950">
            Hazır DDR4 & DDR5 Başlangıç Örnekleri
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Uyumluluğu doğrulanmış örnek sistemlerden birini yükleyip bütçenize göre özelleştirebilirsiniz.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {REFERENCE_TEMPLATES.map((tpl) => renderCard(tpl, true))}
        </div>
      </section>
    </div>
  );
}
