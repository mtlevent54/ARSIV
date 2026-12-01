import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { CATEGORY_META } from '../data/catalog';
import { BuildEvaluation, PcBuild } from '../types/pc';
import { formatTry } from '../utils/format';
import { FREE_SHIPPING_THRESHOLD_TRY } from '../utils/pricing';

interface CheckoutModalProps {
  build: PcBuild;
  evaluation: BuildEvaluation;
  onClose: () => void;
}

type PaymentMethod = 'card' | 'bnpl' | 'onetap' | 'transfer';

export function CheckoutModal({
  build,
  evaluation,
  onClose,
}: CheckoutModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [bnplMonths, setBnplMonths] = useState<3 | 6>(6);

  // Optimal 7-Field Guest Checkout Form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cityDistrict, setCityDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [assemblyOption, setAssemblyOption] = useState<'assembled' | 'boxed'>(
    'assembled'
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string>('');

  const selectedParts = CATEGORY_META.map((cat) => ({
    label: cat.shortLabel,
    part: build[cat.key],
  })).filter((row) => row.part !== null);

  const isFreeShipping = evaluation.totalPrice >= FREE_SHIPPING_THRESHOLD_TRY;
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_TRY - evaluation.totalPrice
  );
  const shippingFee = isFreeShipping || evaluation.totalPrice === 0 ? 0 : 249;
  const transferDiscount =
    paymentMethod === 'transfer' ? Math.round(evaluation.totalPrice * 0.02) : 0;
  const payableTotal = Math.max(
    0,
    evaluation.totalPrice + shippingFee - transferDiscount
  );

  const handleAutoFillAddress = () => {
    setFullName((prev) => prev || 'Kerem Yılmaz');
    setEmail((prev) => prev || 'kerem.yilmaz@example.com');
    setPhone((prev) => prev || '0532 555 01 99');
    setCityDistrict('Kadıköy / İstanbul');
    setAddress('Bağdat Caddesi No: 184 Daire: 6');
    setPostalCode('34728');
    setFormError(null);
  };

  const handleOneTapExpress = (provider: 'Apple Pay' | 'Google Pay') => {
    setFormError(null);
    if (!fullName.trim()) setFullName('Hızlı Misafir Alıcı');
    if (!email.trim()) setEmail('hizli.odeme@rabicon.tr');
    if (!cityDistrict.trim()) setCityDistrict('İstanbul');
    if (!address.trim()) setAddress('Cihaz Kayıtlı Express Teslimat Adresi');
    setPaymentMethod('onetap');
    setOrderNumber(
      `RC-${Math.floor(100000 + Math.random() * 900000)} (${provider})`
    );
    setStep(3);
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !fullName.trim() ||
      !email.includes('@') ||
      phone.trim().length < 7 ||
      !cityDistrict.trim() ||
      !address.trim() ||
      !postalCode.trim()
    ) {
      setFormError('Lütfen teslimat için 7 alanı da eksiksiz doldurun.');
      return;
    }

    setStep(2);
  };

  const handleCompleteOrder = () => {
    setOrderNumber(`RC-${Math.floor(100000 + Math.random() * 900000)}`);
    setStep(3);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar + Multi-Step Progress */}
        <div className="px-5 py-4 bg-zinc-950 text-white flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="checkout-modal-title" className="font-h2 text-base sm:text-lg">
              Misafir Hızlı Ödeme — Kayıt Zorunlu Değil
            </h2>
            <p className="font-trust text-xs text-zinc-400">
              7 kısa alan · 4+ ödeme yöntemi · 60 gün koşulsuz iade
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ödeme ekranını kapat"
            className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Step Progress Indicator */}
        <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between gap-2 text-xs font-trust">
          {[
            { num: 1, label: '1. Misafir Teslimat (7 Alan)' },
            { num: 2, label: '2. Ödeme & Taksit / BNPL' },
            { num: 3, label: '3. Sipariş Onayı' },
          ].map((s) => (
            <div
              key={s.num}
              className={`flex items-center gap-1.5 font-semibold ${
                step === s.num
                  ? 'text-[#1D4ED8]'
                  : step > s.num
                    ? 'text-emerald-700'
                    : 'text-zinc-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                  step === s.num
                    ? 'bg-[#1D4ED8] text-white'
                    : step > s.num
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-200 text-zinc-500'
                }`}
              >
                {step > s.num ? <Check className="w-3 h-3" /> : s.num}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 7 Columns: Checkout Form / Payment / Confirmation */}
          <div className="lg:col-span-7 space-y-5">
            {step === 1 && (
              <>
                {/* One-Tap Mobile / Desktop Express Payment */}
                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-trust text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>One-Tap Hızlı Ödeme (12 saniyede tamamla)</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleOneTapExpress('Apple Pay')}
                      className="h-11 rounded-xl bg-black hover:bg-zinc-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Apple Pay ile Öde</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOneTapExpress('Google Pay')}
                      className="h-11 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Google Pay ile Öde</span>
                    </button>
                  </div>
                </div>

                {/* 7-Field Streamlined Guest Form */}
                <form onSubmit={handleContinueToPayment} className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-h2 text-sm text-zinc-950">
                      Misafir Teslimat Bilgileri (Hesapsız)
                    </h3>
                    <button
                      type="button"
                      onClick={handleAutoFillAddress}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Kayıtlı Adresimi Otomatik Doldur
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        1. Ad Soyad
                      </label>
                      <input
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Adınız ve Soyadınız"
                        className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        2. E-posta (Fatura &amp; Test Raporu)
                      </label>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ornek@eposta.com"
                        className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        3. Cep Telefonu (Kargo SMS)
                      </label>
                      <input
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        4. İlçe / İl
                      </label>
                      <input
                        type="text"
                        autoComplete="address-level1"
                        value={cityDistrict}
                        onChange={(e) => setCityDistrict(e.target.value)}
                        placeholder="Kadıköy / İstanbul"
                        className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      5. Açık Teslimat Adresi
                    </label>
                    <input
                      type="text"
                      autoComplete="street-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Mahalle, sokak, bina ve daire no"
                      className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        6. Posta Kodu
                      </label>
                      <input
                        type="text"
                        autoComplete="postal-code"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="34000"
                        className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        7. Sistem Montaj Tercihi
                      </label>
                      <select
                        value={assemblyOption}
                        onChange={(e) =>
                          setAssemblyOption(
                            e.target.value as 'assembled' | 'boxed'
                          )
                        }
                        className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                      >
                        <option value="assembled">
                          Ücretsiz Montaj + 24s BIOS Stress Testi
                        </option>
                        <option value="boxed">
                          Parçalar Kapalı Kutusunda Gönderilsin
                        </option>
                      </select>
                    </div>
                  </div>

                  {formError && (
                    <p className="text-xs font-semibold text-[#DC2626]">{formError}</p>
                  )}

                  {/* Security + Return Guarantee directly above Checkout CTA */}
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-trust text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-700" />
                      <span>256-Bit SSL Güvenli Ödeme</span>
                    </span>
                    <span>·</span>
                    <span>60 Gün Koşulsuz İade</span>
                    <span>·</span>
                    <span>{isFreeShipping ? 'Ücretsiz Sigortalı Kargo ✓' : 'Hızlı Kargo'}</span>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-cta text-sm shadow-sm shadow-blue-600/20 active:scale-[0.985] transition-all cursor-pointer"
                  >
                    Ödeme Yöntemine Geç →
                  </button>
                </form>
              </>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-h2 text-base text-zinc-950">
                    Ödeme Yöntemi Seçin (4+ Seçenek &amp; BNPL)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs text-zinc-500 hover:text-zinc-950 cursor-pointer"
                  >
                    ← Teslimat Bilgilerini Düzenle
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-product text-xs text-zinc-950">
                        Kredi / Banka Kartı
                      </span>
                      <CreditCard className="w-4 h-4 text-[#1D4ED8]" />
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Visa · Mastercard · Troy · 12 Ay Taksit
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bnpl')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      paymentMethod === 'bnpl'
                        ? 'border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-product text-xs text-zinc-950">
                        BNPL — Şimdi Al Sonra Öde
                      </span>
                      <Sparkles className="w-4 h-4 text-amber-600" />
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Kartsız 3 veya 6 Eşit Taksit (Aylık{' '}
                      {formatTry(Math.round(payableTotal / bnplMonths))})
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('onetap')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      paymentMethod === 'onetap'
                        ? 'border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-product text-xs text-zinc-950">
                        Apple Pay / Google Pay
                      </span>
                      <Smartphone className="w-4 h-4 text-zinc-800" />
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Tek dokunuşla anında onay
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transfer')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      paymentMethod === 'transfer'
                        ? 'border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-product text-xs text-zinc-950">
                        Havale / EFT (%2 İndirim)
                      </span>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-[11px] text-emerald-700 font-medium mt-1">
                      -{formatTry(Math.round(evaluation.totalPrice * 0.02))} anında indirim
                    </p>
                  </button>
                </div>

                {paymentMethod === 'bnpl' && (
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-zinc-900">
                      BNPL Taksit Planı Seçin:
                    </span>
                    <div className="flex items-center gap-2">
                      {([3, 6] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setBnplMonths(m)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                            bnplMonths === m
                              ? 'bg-zinc-950 text-white border-zinc-950'
                              : 'bg-white text-zinc-700 border-zinc-300'
                          }`}
                        >
                          {m} × {formatTry(Math.round(payableTotal / m))}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Security Badges & Return Policy RIGHT ABOVE Checkout CTA */}
                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-trust text-zinc-800">
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                      <Lock className="w-3.5 h-3.5" />
                      <span>256-Bit SSL Şifreli &amp; 3D Secure Korumalı</span>
                    </span>
                    <span>Visa · Mastercard · Troy · Apple Pay · Google Pay</span>
                  </div>
                  <p className="text-[11px] font-trust text-zinc-500">
                    60 Gün Koşulsuz İade · Ücretsiz Sigortalı Kargo Koruması · Parçalar 2-3 Yıl Resmi Türkiye Distribütör Garantili
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCompleteOrder}
                  className="w-full h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-cta text-sm shadow-sm shadow-blue-600/20 active:scale-[0.985] transition-all cursor-pointer"
                >
                  Siparişi Güvenle Tamamla · {formatTry(payableTotal)}
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="py-6 px-4 text-center space-y-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl">
                <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="font-trust text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Sipariş #{orderNumber} Onaylandı — Hazırlanıyor
                  </span>
                  <h3 className="font-h2 text-xl text-zinc-950 mt-1">
                    Sisteminiz Montaj &amp; 24 Saat Test Sırasına Alındı
                  </h3>
                  <p className="font-body text-xs sm:text-sm text-zinc-600 mt-1.5 max-w-md mx-auto">
                    {fullName} adına hazırlanan test ve kargo takip bağlantısı{' '}
                    <strong>{email}</strong> adresine gönderildi.
                  </p>
                </div>
                <div className="inline-flex flex-wrap justify-center gap-3 pt-2 text-xs font-trust text-zinc-700">
                  <span>Ödenen Tutar: <strong className="font-price-regular">{formatTry(payableTotal)}</strong></span>
                  <span>·</span>
                  <span>{isFreeShipping ? 'Ücretsiz Sigortalı Kargo' : 'Standart Kargo'}</span>
                  <span>·</span>
                  <span>60 Gün İade Garantisi</span>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-2 px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-cta text-xs cursor-pointer"
                  >
                    PC Toplama Sayfasına Dön
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 Columns: Sticky Order Summary + Free Shipping Bar */}
          <div className="lg:col-span-5">
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h3 className="font-h2 text-sm text-zinc-950">Sabit Sipariş Özeti</h3>
                <span className="font-mono-tabular text-xs text-zinc-500">
                  {selectedParts.length} parça
                </span>
              </div>

              {/* Free Shipping Threshold Indicator in Checkout */}
              <div className="p-3 rounded-xl bg-white border border-zinc-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-trust">
                  <span className="flex items-center gap-1.5 font-semibold text-zinc-800">
                    <Truck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>
                      {isFreeShipping
                        ? 'Ücretsiz Sigortalı Kargo Aktif'
                        : `Ücretsiz kargo için ${formatTry(remainingForFreeShipping)} kaldı`}
                    </span>
                  </span>
                </div>
                <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      isFreeShipping ? 'bg-emerald-600' : 'bg-[#1D4ED8]'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((evaluation.totalPrice / FREE_SHIPPING_THRESHOLD_TRY) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {selectedParts.map(({ label, part }) => {
                  const qty =
                    part!.category === 'ram'
                      ? Math.max(1, (part as { quantity?: number }).quantity ?? 1)
                      : 1;
                  return (
                    <li
                      key={part!.id}
                      className="flex items-baseline justify-between gap-2 text-xs"
                    >
                      <span className="text-zinc-500 shrink-0">{label}</span>
                      <span className="truncate flex-1 text-right font-medium text-zinc-900">
                        {qty > 1 ? `${qty}× ` : ''}
                        {part!.brand} {part!.model}
                      </span>
                      <span className="font-price-regular text-zinc-800 shrink-0">
                        {part!.price > 0 ? formatTry(part!.price) : 'Teklif Al'}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="pt-3 border-t border-zinc-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Parça Ara Toplam</span>
                  <span className="font-price-regular text-zinc-900">
                    {formatTry(evaluation.totalPrice)}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Sigortalı Express Kargo</span>
                  <span className={isFreeShipping ? 'font-semibold text-emerald-700' : ''}>
                    {isFreeShipping ? 'ÜCRETSİZ' : formatTry(shippingFee)}
                  </span>
                </div>
                {transferDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Havale / EFT (%2 İndirim)</span>
                    <span>-{formatTry(transferDiscount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-zinc-200 flex items-baseline justify-between">
                  <span className="font-h2 text-sm text-zinc-950">Ödenecek Tutar</span>
                  <span className="font-price-regular text-xl text-zinc-950">
                    {formatTry(payableTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
