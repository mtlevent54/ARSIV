import { AlertTriangle, CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import { BuildEvaluation, PcBuild } from '../types/pc';

interface CompatibilityAuditPanelProps {
  build: PcBuild;
  evaluation: BuildEvaluation;
}

export function CompatibilityAuditPanel({
  build,
  evaluation,
}: CompatibilityAuditPanelProps) {
  const psuHeadroomOk =
    build.psu && evaluation.estimatedWattage > 0
      ? build.psu.wattage >= evaluation.estimatedWattage
      : true;

  return (
    <aside
      id="compatibility-audit-panel"
      aria-label="Uyumluluk Denetimi"
      className="bg-white border border-zinc-200 rounded-xl"
    >
      {/* Header Strip Matching Center & Summary Panels */}
      <div className="px-4 py-2 border-b border-zinc-200 bg-white rounded-t-xl flex items-center justify-between gap-2">
        <h2 className="font-h2 text-sm sm:text-base text-zinc-950">
          Uyumluluk Denetimi
        </h2>
        {evaluation.selectedCount === 0 ? (
          <span className="text-[11px] font-medium text-zinc-400">Bekleniyor</span>
        ) : evaluation.isValid ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Uyumlu</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626]">
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{evaluation.errors.length} Sorun</span>
          </span>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* Power & Wattage Estimate */}
        <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-1">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="text-zinc-500">Tahmini Güç Tüketimi</span>
            <span className="font-mono-tabular font-semibold text-zinc-900">
              {evaluation.estimatedWattage > 0 ? `~${evaluation.estimatedWattage} W` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="text-zinc-500">Önerilen PSU</span>
            <span
              className={`font-mono-tabular font-semibold ${
                !psuHeadroomOk ? 'text-[#DC2626]' : 'text-zinc-800'
              }`}
            >
              {evaluation.recommendedPsuWatts > 0 ? `${evaluation.recommendedPsuWatts} W+` : '—'}
            </span>
          </div>
        </div>

      {/* Compatibility Rules Checklist */}
      <ul className="space-y-2.5">
        {evaluation.rules.map((rule) => (
          <li key={rule.id} className="flex items-start gap-2 text-xs">
            {rule.status === 'pass' && (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
            )}
            {rule.status === 'warning' && (
              <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
            )}
            {rule.status === 'error' && (
              <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
            )}
            {rule.status === 'pending' && (
              <CircleDashed className="w-3.5 h-3.5 text-zinc-300 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p
                className={`font-medium leading-snug ${
                  rule.status === 'error'
                    ? 'text-[#DC2626]'
                    : rule.status === 'warning'
                      ? 'text-[#B45309]'
                      : rule.status === 'pass'
                        ? 'text-zinc-900'
                        : 'text-zinc-500'
                }`}
              >
                {rule.label}
              </p>
              <p className="text-[11px] text-zinc-500 leading-snug mt-0.5">
                {rule.detail}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {evaluation.warnings.length > 0 && (
        <div className="pt-3 border-t border-zinc-200 space-y-1.5">
          {evaluation.warnings.map((warn, idx) =>
            warn.includes('soğutucu çıkmaz') || warn.includes('kutusundan soğutucu çıkmıyor') ? (
              <div key={idx} className="flex items-center gap-2 text-[11.5px] leading-tight">
                <AlertTriangle className="w-6 h-6 text-[#D97706] shrink-0" />
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="font-medium text-[#B45309]">
                    Bu işlemci kutusundan soğutucu çıkmaz.
                  </span>
                  <span className="animate-flash-badge font-bold text-[#DC2626] mt-0.5">
                    Soğutucu Eklemelisiniz
                  </span>
                </div>
              </div>
            ) : warn.includes('adedi 2 yapın') ? (
              <div key={idx} className="flex items-center gap-2 text-[11.5px] leading-tight">
                <AlertTriangle className="w-6 h-6 text-[#D97706] shrink-0" />
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="font-medium text-[#B45309]">
                    Tek kanal (1 adet) RAM seçildi; tek kanal kullanımda uyumsuzluk veya performans düşüşü olabilir.
                  </span>
                  <span className="animate-flash-badge font-bold text-[#DC2626] mt-0.5">
                    Bu RAM&apos;den Adedi 2 Yapın
                  </span>
                </div>
              </div>
            ) : (
              <p
                key={idx}
                className="flex items-start gap-1.5 text-[11.5px] text-[#B45309] leading-snug"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{warn}</span>
              </p>
            )
          )}
        </div>
      )}
      </div>
    </aside>
  );
}
