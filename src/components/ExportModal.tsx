import { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import { CATEGORY_META } from '../data/catalog';
import { BuildEvaluation, PcBuild } from '../types/pc';
import { formatTry } from '../utils/format';

interface ExportModalProps {
  build: PcBuild;
  evaluation: BuildEvaluation;
  onClose: () => void;
}

export function ExportModal({ build, evaluation, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState(false);

  const lines = CATEGORY_META.map((cat) => {
    const part = build[cat.key];
    if (!part) return null;
    const qty =
      cat.key === 'ram' ? Math.max(1, (part as { quantity?: number }).quantity ?? 1) : 1;
    return `${cat.shortLabel}: ${qty > 1 ? `${qty}× ` : ''}${part.brand} ${part.model} — ${part.price > 0 ? formatTry(part.price) : 'Teklif Al'}`;
  }).filter((x): x is string => x !== null);

  const plainText = [
    `ParçaKur Sistem Listesi (${evaluation.detectedMemoryType ?? 'Özel'})`,
    '----------------------------------------',
    ...lines,
    '----------------------------------------',
    `Toplam Tutar: ${formatTry(evaluation.totalPrice)}`,
    `Tahmini Güç Tüketimi: ~${evaluation.estimatedWattage} W`,
    `Uyumluluk: ${evaluation.isValid ? 'Tüm kontroller uyumlu' : `${evaluation.errors.length} uyumluluk uyarısı`}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-zinc-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 id="export-modal-title" className="text-base font-semibold text-zinc-950">
            Sistem Listesini Dışa Aktar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <pre className="p-3.5 text-xs font-mono-tabular bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
            {plainText}
          </pre>

          <div className="flex items-center justify-end gap-2.5 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Yazdır / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="h-9 px-4 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Kopyalandı' : 'Listeyi Kopyala'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
