import { useState, useRef, useEffect } from 'react';
import { Cpu, Send, Sparkles, X, Gauge } from 'lucide-react';
import { PcBuild, UsageProfile } from '../types/pc';
import { CATEGORY_META } from '../data/catalog';
import { formatTry } from '../utils/format';

interface RabaiMessage {
  role: 'user' | 'model';
  text: string;
}

interface RabaiAssistantModalProps {
  build: PcBuild;
  totalPrice: number;
  targetBudget: number | null;
  usageProfile: UsageProfile;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Seçili sistemim Valorant, CS2 ve Cyberpunk 2077’de kaç FPS verir?',
  'NVIDIA / AMD ekran kartında maksimum FPS için hangi ayarları açmalıyım?',
  'Bu sistemde darboğaz var mı? En yüksek FPS için ilk neyi yükseltmeliyim?',
  'BIOS, XMP/EXPO ve Windows tarafında FPS artıran en kritik ayarlar neler?',
];

export function RabaiAssistantModal({
  build,
  totalPrice,
  targetBudget,
  usageProfile,
  onClose,
}: RabaiAssistantModalProps) {
  const [messages, setMessages] = useState<RabaiMessage[]>([
    {
      role: 'model',
      text: 'Merhaba, ben RABAI — FPS ve donanım optimizasyon asistanın. Seçili parçalarını analiz ederek oyun bazlı tahmini FPS değerlerini, NVIDIA/AMD ayarlarını ve sıfır darboğazla en yüksek FPS’i alman için parça önerilerini paylaşabilirim. Hangi oyunu veya ayarı konuşalım?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading]);

  const selectedPartsSummary = CATEGORY_META.map((cat) => {
    const p = build[cat.key];
    if (!p) return null;
    const qty =
      cat.key === 'ram' ? Math.max(1, (p as { quantity?: number }).quantity ?? 1) : 1;
    return `${cat.shortLabel}: ${qty > 1 ? `${qty}× ` : ''}${p.brand} ${p.model} (${p.price > 0 ? formatTry(p.price) : 'Teklif Al'})`;
  })
    .filter(Boolean)
    .join('\n');

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages: RabaiMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch('/api/rabai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          buildSummary: selectedPartsSummary || 'Henüz parça seçilmedi.',
          totalPrice,
          targetBudget,
          usageProfile,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'RABAI yanıt veremedi.');
      }

      setMessages((prev) => [...prev, { role: 'model', text: data.reply! }]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Bağlantı hatası oluştu, lütfen tekrar deneyin.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rabai-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-zinc-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-zinc-950 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
              <Gauge className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="rabai-modal-title" className="text-base font-bold tracking-tight">
                  RABAI — En İyi FPS Yapay Zeka Asistanı
                </h2>
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 rounded border border-emerald-400/30">
                  CANLI
                </span>
              </div>
              <p className="text-xs text-zinc-400 truncate">
                NVIDIA / AMD sürücü optimizasyonu, darboğaz analizi ve FPS tahmini
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="RABAI penceresini kapat"
            className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Build Context Strip */}
        <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
            <span className="truncate">
              {build.cpu || build.gpu
                ? `${build.cpu ? `${build.cpu.brand} ${build.cpu.model}` : 'İşlemci seçilmedi'} · ${build.gpu ? `${build.gpu.brand} ${build.gpu.model}` : 'Ekran kartı seçilmedi'}`
                : 'Sihirbazda parça seçtikçe RABAI sistemini otomatik tanır'}
            </span>
          </div>
          {totalPrice > 0 && (
            <span className="font-mono-tabular font-semibold text-zinc-900 shrink-0">
              Toplam: {formatTry(totalPrice)}
            </span>
          )}
        </div>

        {/* Chat Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#FAFAFA]"
        >
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#1D4ED8] text-white rounded-br-sm'
                    : 'bg-white border border-zinc-200 text-zinc-800 rounded-bl-sm shadow-xs'
                }`}
              >
                {msg.role === 'model' && (
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8] mb-1 uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    <span>RABAI</span>
                  </div>
                )}
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-zinc-200 rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-zinc-500 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1D4ED8] animate-pulse" />
                <span>RABAI FPS analizi hazırlıyor...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Quick Prompts */}
        <div className="px-5 py-2.5 bg-white border-t border-zinc-100 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(q)}
              className="px-2.5 py-1 text-[11px] font-medium bg-zinc-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-zinc-700 rounded-lg border border-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="px-5 py-3.5 bg-white border-t border-zinc-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Oyun adı, GPU/CPU veya FPS hedefini sor (ör: CS2 300+ FPS için ne seçmeliyim?)"
            className="flex-1 h-10 px-3.5 text-sm bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-10 px-4 rounded-xl bg-zinc-950 hover:bg-[#1D4ED8] disabled:bg-zinc-200 disabled:text-zinc-400 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
          >
            <span>Sor</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
