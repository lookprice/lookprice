import React, { useState } from "react";
import { CreditCard, Copy, Check } from "lucide-react";
import { toast } from "sonner";

interface SettingsPosPaymentCardSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  isCafeRestaurant: boolean;
  isPortfolio: boolean;
  txt: (tr: string, en: string, el: string) => string;
}

const DEFAULT_INSTALLMENT_PLANS = [
  { count: 1, ratePercent: 0, enabled: true },
  { count: 2, ratePercent: 0, enabled: true },
  { count: 3, ratePercent: 0, enabled: true },
  { count: 4, ratePercent: 2.5, enabled: false },
  { count: 6, ratePercent: 4.5, enabled: true },
  { count: 9, ratePercent: 8.5, enabled: true },
  { count: 12, ratePercent: 12.5, enabled: true }
];

export const SettingsPosPaymentCardSection: React.FC<SettingsPosPaymentCardSectionProps> = ({
  branding,
  onBrandingChange,
  isCafeRestaurant,
  isPortfolio,
  txt
}) => {
  const [copiedIyzicoCallback, setCopiedIyzicoCallback] = useState(false);

  const ps = branding.payment_settings || {};
  const isCardActive = ps.credit_card_enabled !== false && ps.hotel_credit_card_enabled !== false;

  const slugLower = String(branding?.slug || '').trim().toLowerCase();
  const storeOrigin = branding?.custom_domain
    ? `https://${String(branding.custom_domain).replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`
    : slugLower === 'gap'
    ? 'https://gapbilisim.com'
    : slugLower === 'medikalist'
    ? 'https://medikalist.net'
    : slugLower === 'gunes' || slugLower === 'dgbooks'
    ? 'https://dgbooks.net'
    : slugLower
    ? `https://${slugLower}.lookprice.net`
    : window.location.origin;
  const iyzicoCallbackUrl = `${storeOrigin}/api/payment/webhook`;

  const isCardOrPosActive = ps.credit_card_enabled === true || ps.iyzico_enabled === true;
  const isInstallmentsActive = isCardOrPosActive && ps.installments_enabled === true;

  const existingPlans: Array<{ count: number; ratePercent: number; enabled: boolean }> =
    Array.isArray(ps.installment_plans) && ps.installment_plans.length > 0
      ? DEFAULT_INSTALLMENT_PLANS.map((def) => {
          const found = ps.installment_plans.find((p: any) => Number(p.count) === def.count);
          return found
            ? {
                count: def.count,
                ratePercent: Number(found.ratePercent ?? found.rate_percent ?? def.ratePercent) || 0,
                enabled: found.enabled !== false
              }
            : def;
        })
      : DEFAULT_INSTALLMENT_PLANS;

  const updateInstallmentPlans = (nextPlans: typeof existingPlans, forceEnabled?: boolean) => {
    onBrandingChange('payment_settings', {
      ...ps,
      installments_enabled: forceEnabled !== undefined ? forceEnabled : Boolean(ps.installments_enabled),
      installment_plans: nextPlans
    });
  };

  return (
    <>
      {/* Direct Credit Card */}
      <div className={`p-4 rounded-xl border transition-all ${isCardActive ? 'bg-blue-50/40 border-blue-200/80' : 'bg-slate-50/50 border-slate-200 opacity-70'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg border ${isCardActive ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-slate-400 border-slate-200'}`}>
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold text-slate-900">
                  {txt('Kredi Kartı (Online / Sanal POS)', 'Credit Card (Online Virtual POS)', 'Πιστωτική Κάρτα')}
                </h4>
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${isCardActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                  {isCardActive ? txt('Aktif', 'Active', 'Ενεργό') : txt('Pasif', 'Inactive', 'Ανενεργό')}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                {txt('Web sitenizde güvenli kredi kartı ödemesini etkinleştirin.', 'Enable secure online credit card collection.', 'Ενεργοποίηση πληρωμών με κάρτα.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextVal = !isCardActive;
              onBrandingChange('payment_settings', {
                ...ps,
                credit_card_enabled: nextVal,
                hotel_credit_card_enabled: nextVal
              });
            }}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${isCardActive ? 'bg-blue-600' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isCardActive ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
          </button>
        </div>
      </div>

      {/* Iyzico POS */}
      <div className={`p-4 rounded-xl border transition-all ${ps.iyzico_enabled ? 'bg-blue-50/40 border-blue-200/80' : 'bg-slate-50/50 border-slate-200'}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg shadow-2xs border border-slate-200 text-blue-600">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">Iyzico Sanal POS</h4>
              <p className="text-[10px] text-slate-500 font-bold uppercase">{txt('Türkiye Sanal POS Gateway', 'TR Virtual POS Gateway', 'TR Virtual POS')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBrandingChange('payment_settings', { ...ps, iyzico_enabled: !ps.iyzico_enabled })}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${ps.iyzico_enabled ? 'bg-blue-600' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${ps.iyzico_enabled ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
          </button>
        </div>
        {ps.iyzico_enabled && (
          <div className="mt-3 space-y-3 pt-3 border-t border-blue-100">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">API Key</label>
                <input
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 outline-none"
                  value={ps.iyzico_api_key || ''}
                  onChange={(e) => onBrandingChange('payment_settings', { ...ps, iyzico_api_key: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Secret Key</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 outline-none"
                  value={ps.iyzico_secret_key || ''}
                  onChange={(e) => onBrandingChange('payment_settings', { ...ps, iyzico_secret_key: e.target.value })}
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white border border-blue-200/80 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-black text-blue-800 uppercase tracking-wider">
                  {txt('İyzico Panel Callback / Webhook URL (Bu Mağaza İçin)', 'Iyzico Panel Callback / Webhook URL (This Store)', 'URL Επιστροφής Iyzico')}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(iyzicoCallbackUrl).catch(() => {});
                    setCopiedIyzicoCallback(true);
                    toast.success(txt('Callback URL kopyalandı.', 'Callback URL copied.', 'Αντιγράφηκε.'));
                    window.setTimeout(() => setCopiedIyzicoCallback(false), 2000);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                    copiedIyzicoCallback
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {copiedIyzicoCallback ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedIyzicoCallback ? txt('Kopyalandı', 'Copied', 'Αντιγράφηκε') : txt('Linki Kopyala', 'Copy URL', 'Αντιγραφή')}</span>
                </button>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] font-bold text-slate-800 break-all select-all">
                {iyzicoCallbackUrl}
              </div>
              <p className="text-[10px] text-slate-500 leading-snug">
                {txt(
                  'İyzico üye işyeri panelindeki Callback / Webhook alanına bu adresi yapıştırabilirsiniz. Ödeme başlatılırken sistem ayrıca sipariş numarasını da bu adrese otomatik ekler ve mağazanızı otomatik tanır.',
                  'Paste this URL into your Iyzico merchant panel Callback / Webhook field. Checkout requests also attach the order ID automatically.',
                  'Επικολλήστε αυτή τη διεύθυνση στον πίνακα Iyzico.'
                )}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Installment Options & Interest / Commission Rates Control (ShopLP / Retail) */}
      {!isCafeRestaurant && !isPortfolio && (
        <div className={`p-4 rounded-xl border transition-all md:col-span-2 ${isInstallmentsActive ? 'bg-emerald-50/40 border-emerald-200/90' : 'bg-slate-50/60 border-slate-200'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`p-2 bg-white rounded-lg border border-slate-200 ${isInstallmentsActive ? 'text-emerald-600' : 'text-slate-400'}`}>
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    {txt('Taksit Seçenekleri & Vade Oranları Yönetimi', 'Installment Options & Interest Rates', 'Δόσεις & Επιτόκια')}
                  </h4>
                  {!isCardOrPosActive ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                      {txt('Kredi Kartı / Sanal POS Pasif — Vitrinde Gösterilmez', 'Card / Virtual POS Disabled — Hidden on Storefront', 'Ανενεργό')}
                    </span>
                  ) : isInstallmentsActive ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {txt('Vitrinde Aktif', 'Active on Storefront', 'Ενεργό')}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200 text-slate-700">
                      {txt('Pasif (Mağaza İnisiyatifinde Kapalı)', 'Disabled by Store', 'Κλειστό')}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                  {txt(
                    'Ürün detay sayfasındaki Taksit & Ödeme Seçenekleri tablosunun gösterimini, aktif taksit sayılarını ve vade farkı (%) oranlarını buradan yönetin.',
                    'Control whether the installment table is shown on product pages, which installment tiers are offered, and their interest rates (%).',
                    'Διαχείριση επιλογών δόσεων.'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!isCardOrPosActive}
              onClick={() => {
                if (!isCardOrPosActive) return;
                const nextEnabled = !ps.installments_enabled;
                updateInstallmentPlans(existingPlans, nextEnabled);
              }}
              title={!isCardOrPosActive ? txt('Önce Kredi Kartı veya Sanal POS seçeneğini aktif edin', 'Enable Credit Card or Virtual POS first', 'Ενεργοποιήστε πρώτα την κάρτα') : ''}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 ${
                !isCardOrPosActive
                  ? 'bg-slate-200 opacity-60 cursor-not-allowed'
                  : isInstallmentsActive
                  ? 'bg-emerald-600 cursor-pointer'
                  : 'bg-slate-300 cursor-pointer'
              }`}
            >
              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isInstallmentsActive ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
            </button>
          </div>

          {!isCardOrPosActive && (
            <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
              {txt(
                'Not: Mağazanızda Kredi Kartı ve Sanal POS pasif olduğu için ürün detaylarında taksit tablosu otomatik olarak gizlenmiştir. Taksit sunmak için yukarıdan Kredi Kartı veya Iyzico Sanal POS seçeneğini aktif edip bu anahtarı açabilirsiniz.',
                'Note: Because Credit Card and Virtual POS are disabled for your store, the installment table is automatically hidden on product pages.',
                'Οι δόσεις είναι κρυφές όταν η κάρτα είναι ανενεργή.'
              )}
            </div>
          )}

          {isInstallmentsActive && (
            <div className="mt-3 pt-3 border-t border-emerald-200/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider">
                  {txt('Taksit Kademeleri & Vade Farkı Oranları (%0 = Peşin Fiyatına)', 'Installment Tiers & Interest Rates (0% = Interest-Free)', 'Κλίμακες Δόσεων')}
                </span>
                <button
                  type="button"
                  onClick={() => updateInstallmentPlans(DEFAULT_INSTALLMENT_PLANS, true)}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  {txt('Varsayılan Oranlara Sıfırla', 'Reset to Default Rates', 'Επαναφορά')}
                </button>
              </div>

              <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                      <th className="px-3 py-2 text-left">{txt('Durum', 'Active', 'Κατάσταση')}</th>
                      <th className="px-3 py-2 text-left">{txt('Taksit Sayısı', 'Installment', 'Δόσεις')}</th>
                      <th className="px-3 py-2 text-left">{txt('Vade Farkı / Oran (%)', 'Interest Rate (%)', 'Επιτόκιο (%)')}</th>
                      <th className="px-3 py-2 text-left">{txt('Vitrin Etiketi', 'Storefront Label', 'Ετικέτα')}</th>
                      <th className="px-3 py-2 text-right">{txt('Örnek (1.000 ₺ İçin)', 'Example (for 1,000)', 'Παράδειγμα')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {existingPlans.map((plan) => {
                      const sampleTotal = 1000 * (1 + (Number(plan.ratePercent) || 0) / 100);
                      const sampleMonthly = sampleTotal / plan.count;
                      return (
                        <tr key={plan.count} className={plan.enabled ? 'bg-white' : 'bg-slate-50/70 opacity-60'}>
                          <td className="px-3 py-1.5">
                            <input
                              type="checkbox"
                              checked={plan.enabled}
                              onChange={(e) => {
                                const next = existingPlans.map((p) =>
                                  p.count === plan.count ? { ...p, enabled: e.target.checked } : p
                                );
                                updateInstallmentPlans(next);
                              }}
                              className="w-4 h-4 accent-emerald-600 cursor-pointer rounded"
                            />
                          </td>
                          <td className="px-3 py-1.5 font-black text-slate-900">
                            {plan.count === 1 ? txt('Tek Çekim (1x)', 'Single Payment (1x)', 'Εφάπαξ (1x)') : `${plan.count} ${txt('Taksit', 'Installments', 'Δόσεις')}`}
                          </td>
                          <td className="px-3 py-1.5">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="100"
                                disabled={plan.count === 1 || !plan.enabled}
                                value={plan.count === 1 ? 0 : plan.ratePercent}
                                onChange={(e) => {
                                  const val = Math.max(0, parseFloat(e.target.value) || 0);
                                  const next = existingPlans.map((p) =>
                                    p.count === plan.count ? { ...p, ratePercent: val } : p
                                  );
                                  updateInstallmentPlans(next);
                                }}
                                className="w-20 px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-emerald-600 disabled:opacity-50"
                              />
                              <span className="text-[11px] font-bold text-slate-500">%</span>
                            </div>
                          </td>
                          <td className="px-3 py-1.5 text-[11px] font-semibold text-slate-600">
                            {plan.count === 1
                              ? txt('Tek Çekim', 'Single Payment', 'Εφάπαξ')
                              : Number(plan.ratePercent) === 0
                              ? `${plan.count} ${txt('Taksit (Peşin Fiyatına)', 'Installments (0%)', 'Άτοκες Δόσεις')}`
                              : `${plan.count} ${txt('Taksit', 'Installments', 'Δόσεις')} (%${plan.ratePercent})`}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-[11px] font-bold text-slate-800">
                            {plan.count} x {sampleMonthly.toFixed(2)} ₺ = <span className="text-indigo-700 font-black">{sampleTotal.toFixed(2)} ₺</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PayPal */}
      <div className={`p-4 rounded-xl border transition-all ${ps.paypal_enabled ? 'bg-indigo-50/40 border-indigo-200/80' : 'bg-slate-50/50 border-slate-200'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg border border-slate-200 text-blue-600">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">PayPal Express</h4>
              <p className="text-[10px] text-slate-500 font-bold uppercase">{txt('Uluslararası Ödeme', 'Global Checkout', 'Διεθνείς Πληρωμές')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBrandingChange('payment_settings', { ...ps, paypal_enabled: !ps.paypal_enabled })}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${ps.paypal_enabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${ps.paypal_enabled ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
          </button>
        </div>
        {ps.paypal_enabled && (
          <div className="mt-3 pt-3 border-t border-indigo-100">
            <label className="text-[10px] font-bold text-slate-500 uppercase">PayPal Client ID</label>
            <input
              type="text"
              autoComplete="off"
              data-lpignore="true"
              className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 outline-none"
              value={ps.paypal_client_id || ''}
              onChange={(e) => onBrandingChange('payment_settings', { ...ps, paypal_client_id: e.target.value })}
            />
          </div>
        )}
      </div>
    </>
  );
};
