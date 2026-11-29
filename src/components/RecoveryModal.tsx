import { useState } from 'react';
import { Bell, CheckCircle2, Mail, MessageSquare, Sparkles, X } from 'lucide-react';
import { formatTry } from '../utils/format';

interface RecoveryModalProps {
  selectedCount: number;
  totalPrice: number;
  onClose: () => void;
}

export function RecoveryModal({
  selectedCount,
  totalPrice,
  onClose,
}: RecoveryModalProps) {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channels, setChannels] = useState<string[]>(['push', 'email', 'sms']);
  const [submitted, setSubmitted] = useState(false);

  const toggleChannel = (id: string) => {
    setChannels((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-zinc-950 text-white flex items-center justify-between gap-3">
          <div>
            <h2 id="recovery-modal-title" className="font-h2 text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Sistemini Kaybetme · Akıllı Fiyat &amp; Stok Takibi</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {selectedCount} parçalı sistemin ({formatTry(totalPrice)}) için fiyat düşünce haber verelim
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {submitted ? (
            <div className="py-5 text-center space-y-2.5">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="font-h2 text-base text-zinc-950">
                Çok Kanallı Sistem Hatırlatma Planı Aktif!
              </h3>
              <p className="font-body text-xs text-zinc-600">
                Seçili listen <strong>{email}</strong> adresine kaydedildi. Fiyat düşüşü ve kritik
                stok uyarıları seçtiğin kanallardan otomatik iletilecek.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2 rounded-xl bg-zinc-950 text-white font-cta text-xs cursor-pointer"
              >
                Toplamaya Devam Et
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <span className="block font-trust text-xs font-semibold text-zinc-700">
                  Otomatik Hatırlatma &amp; Kurtarma Sırası:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'push', label: '15 dk: Push Bildirimi', icon: Bell },
                    { id: 'email', label: '1 sa: AI E-posta Özeti', icon: Mail },
                    { id: 'sms', label: '24 sa: SMS Stok Uyarısı', icon: MessageSquare },
                  ].map((ch) => {
                    const Icon = ch.icon;
                    const active = channels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleChannel(ch.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-blue-50 border-[#1D4ED8] text-[#1D4ED8] font-semibold'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] leading-tight">{ch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta adresin (sistem listesi + fiyat uyarısı için)"
                  className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Cep telefonu (opsiyonel — kritik stok SMS uyarısı)"
                  className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-cta text-xs sm:text-sm transition-colors cursor-pointer"
              >
                Sistemimi Kaydet &amp; Fiyat Düşünce Bildir
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
