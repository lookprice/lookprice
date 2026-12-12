import React, { useEffect, useState } from "react";
import {
  Truck,
  Building2,
  Banknote,
  RefreshCw,
  Globe,
  Landmark
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../../services/api";

interface SettingsPosPaymentBankSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  resolvedStoreId?: number;
  isCafeRestaurant: boolean;
  txt: (tr: string, en: string, el: string) => string;
}

export const SettingsPosPaymentBankSection: React.FC<SettingsPosPaymentBankSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  resolvedStoreId,
  isCafeRestaurant,
  txt
}) => {
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [loadingBankAccounts, setLoadingBankAccounts] = useState(false);
  const [togglingBankId, setTogglingBankId] = useState<number | null>(null);

  const fetchStoreBankAccounts = async () => {
    if (!resolvedStoreId) return;
    setLoadingBankAccounts(true);
    try {
      const list = await api.getFinancialAccounts(resolvedStoreId);
      const banks = (Array.isArray(list) ? list : []).filter((a: any) => a?.account_type === 'bank');
      setBankAccounts(banks);
    } catch {
      // non-fatal
    } finally {
      setLoadingBankAccounts(false);
    }
  };

  useEffect(() => {
    if (resolvedStoreId) {
      fetchStoreBankAccounts();
    }
  }, [resolvedStoreId]);

  const handleToggleBankOnWebsite = async (acc: any) => {
    if (!resolvedStoreId) return;
    const nextVal = !acc.show_on_website;
    setTogglingBankId(acc.id);
    try {
      await api.updateFinancialAccount(
        acc.id,
        {
          account_type: acc.account_type,
          account_name: acc.account_name,
          bank_name: acc.bank_name || "",
          account_number: acc.account_number || "",
          currency: acc.currency || "TRY",
          initial_balance: acc.initial_balance || 0,
          show_on_website: nextVal
        },
        resolvedStoreId
      );
      setBankAccounts((prev) =>
        prev.map((item) => (item.id === acc.id ? { ...item, show_on_website: nextVal } : item))
      );
      toast.success(
        nextVal
          ? (lang === "tr" ? `"${acc.account_name}" web sepetinde aktif edildi.` : `"${acc.account_name}" enabled on web checkout.`)
          : (lang === "tr" ? `"${acc.account_name}" web sepetinden gizlendi.` : `"${acc.account_name}" hidden from web checkout.`)
      );
    } catch {
      toast.error(lang === "tr" ? "Banka hesabı güncellenemedi." : "Failed to update bank account.");
    } finally {
      setTogglingBankId(null);
    }
  };

  const isCodActive = branding.payment_settings?.cod_enabled !== false && branding.payment_settings?.hotel_pay_at_hotel_enabled !== false;
  const isBankActive = branding.payment_settings?.bank_transfer_enabled !== false && branding.payment_settings?.hotel_bank_transfer_enabled !== false;
  const receiptMode = branding.payment_settings?.bank_transfer_receipt_mode === 'required' ? 'required' : 'optional';
  const approvalMode = branding.payment_settings?.bank_transfer_approval_mode === 'auto_complete_on_receipt' ? 'auto_complete_on_receipt' : 'operator_approval';

  const storeDefCurr = String(branding?.default_currency || 'TRY').toUpperCase();
  const isForeignStore = storeDefCurr !== 'TRY' && storeDefCurr !== 'TL';
  const isConvActive = branding.payment_settings?.allow_web_currency_conversion !== false;

  return (
    <>
      {/* COD */}
      <div className={`flex items-center justify-between p-4 rounded-xl border transition-all ${isCodActive ? 'bg-amber-50/40 border-amber-200/80' : 'bg-slate-50/50 border-slate-200 opacity-70'}`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border ${isCodActive ? 'bg-amber-500 text-white border-amber-600' : 'bg-white text-slate-400 border-slate-200'}`}>
            {(isCafeRestaurant || branding.hotel_module_enabled) ? <Banknote className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-slate-900">
                {(isCafeRestaurant || branding.hotel_module_enabled)
                  ? txt('Otelde / Kapıda Ödeme', 'Pay at Front Desk / Delivery', 'Πληρωμή στη ρεσεψιόν')
                  : txt('Kapıda Ödeme', 'Cash on Delivery', 'Πληρωμή κατά την παράδοση')}
              </h4>
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${isCodActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                {isCodActive ? txt('Aktif', 'Active', 'Ενεργό') : txt('Pasif', 'Inactive', 'Ανενεργό')}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              {txt('Teslimat esnasında veya resepsiyonda nakit/kart ile tahsilat.', 'Collect cash or card on delivery or check-in.', 'Είπραξη με αντικαταβολή ή στη ρεσεψιόν.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const nextVal = !isCodActive;
            onBrandingChange('payment_settings', {
              ...(branding.payment_settings || {}),
              cod_enabled: nextVal,
              hotel_pay_at_hotel_enabled: nextVal
            });
          }}
          className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${isCodActive ? 'bg-amber-500' : 'bg-slate-300'}`}
        >
          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isCodActive ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
        </button>
      </div>

      {/* Bank Transfer */}
      <div className={`p-4 rounded-xl border transition-all ${isBankActive ? 'bg-indigo-50/40 border-indigo-200/80' : 'bg-slate-50/50 border-slate-200 opacity-70'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg border ${isBankActive ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-slate-400 border-slate-200'}`}>
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold text-slate-900">
                  {txt('Banka Havalesi / EFT (IBAN)', 'Bank Transfer / EFT', 'Τραπεζική Κατάθεση')}
                </h4>
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${isBankActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                  {isBankActive ? txt('Aktif', 'Active', 'Ενεργό') : txt('Pasif', 'Inactive', 'Ανενεργό')}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                {txt('Müşterilere hesap numaralarınızı sunarak havale ile tahsilat yapın.', 'Display IBAN info to receive bank transfers.', 'Πληρωμή μέσω IBAN.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextVal = !isBankActive;
              onBrandingChange('payment_settings', {
                ...(branding.payment_settings || {}),
                bank_transfer_enabled: nextVal,
                hotel_bank_transfer_enabled: nextVal
              });
            }}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${isBankActive ? 'bg-indigo-600' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isBankActive ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
          </button>
        </div>

        {isBankActive && (
          <div className="mt-3 space-y-3.5 border-t border-indigo-100 pt-3">
            {/* 1. Gelir & Gider / Kasalar Banka Hesapları Seçimi */}
            <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-900">
                      {txt(
                        'Web Sepetinde Gösterilecek Banka Hesapları',
                        'Bank Accounts Shown on Website Checkout',
                        'Τραπεζικοί Λογαριασμοί Ιστοσελίδας'
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      {txt(
                        'Gelir & Gider / Kasalar modülünde tanımlı banka hesaplarınızdan web müşterilerine görünecek olanları seçin.',
                        'Select which defined bank accounts from Finance & Vaults appear on your web checkout.',
                        'Επιλέξτε ποιοι λογαριασμοί θα εμφανίζονται στο καλάθι.'
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fetchStoreBankAccounts}
                  disabled={loadingBankAccounts}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingBankAccounts ? 'animate-spin' : ''}`} />
                  {txt('Yenile', 'Refresh', 'Ανανέωση')}
                </button>
              </div>

              {loadingBankAccounts ? (
                <div className="py-3 text-center text-[11px] text-slate-400">
                  {txt('Banka hesapları yükleniyor...', 'Loading bank accounts...', 'Φόρτωση...')}
                </div>
              ) : bankAccounts.length === 0 ? (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-[11px] text-slate-500">
                  {txt(
                    'Henüz Gelir & Gider / Kasalar modülünde tanımlı banka hesabınız yok. Oradan banka hesabı ve IBAN eklediğinizde burada otomatik listelenecek ve tek tıkla web sitenize açabileceksiniz.',
                    'No bank accounts defined in Finance & Vaults yet. Add your bank accounts there to enable them here with one click.',
                    'Δεν υπάρχουν τραπεζικοί λογαριασμοί ακόμη.'
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5">
                  {bankAccounts.map((acc) => {
                    const curr = String(acc.currency || 'TRY').toUpperCase();
                    const currStyle =
                      curr === 'EUR'
                        ? 'bg-blue-600 text-white'
                        : curr === 'GBP'
                        ? 'bg-purple-600 text-white'
                        : curr === 'USD'
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white';
                    const isShown = Boolean(acc.show_on_website);
                    return (
                      <div
                        key={acc.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-all ${
                          isShown ? 'bg-emerald-50/60 border-emerald-200' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider ${currStyle}`}>
                              {curr}
                            </span>
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {acc.bank_name ? `${acc.bank_name} — ${acc.account_name}` : acc.account_name}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-600 mt-0.5 truncate">
                            {acc.account_number || txt('IBAN tanımlanmamış (Kasalar modülünden düzenleyin)', 'IBAN not set', 'Χωρίς IBAN')}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={togglingBankId === acc.id}
                          onClick={() => handleToggleBankOnWebsite(acc)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                            isShown
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          <Globe className="w-3 h-3" />
                          {isShown
                            ? txt("Web'de Gösteriliyor", 'Visible on Web', 'Εμφανές')
                            : txt("Web'de Gizli", 'Hidden', 'Κρυφό')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Dekont Yükleme Politikası */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-2">
                <div className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider">
                  {txt('1. Müşteri Dekont Yükleme Kuralı', '1. Customer Receipt Upload Policy', 'Κανόνας Απόδειξης')}
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onBrandingChange('payment_settings', {
                      ...(branding.payment_settings || {}),
                      bank_transfer_receipt_mode: 'optional'
                    })}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                      receiptMode === 'optional'
                        ? 'bg-indigo-50 border-indigo-400 ring-1 ring-indigo-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-900">
                        {txt('Esnek / Nazik Yönlendirme (Önerilen)', 'Flexible / Optional (Recommended)', 'Προαιρετικό')}
                      </span>
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${receiptMode === 'optional' ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'}`}>
                        {receiptMode === 'optional' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                      {txt(
                        'Müşteri dilerse sepet ekranında hemen, dilerse siparişi oluşturduktan sonra tek tıkla dekont yükler.',
                        'Customer can upload receipt immediately at checkout or right after placing the order.',
                        'Προαιρετική μεταφόρτωση.'
                      )}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBrandingChange('payment_settings', {
                      ...(branding.payment_settings || {}),
                      bank_transfer_receipt_mode: 'required'
                    })}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                      receiptMode === 'required'
                        ? 'bg-indigo-50 border-indigo-400 ring-1 ring-indigo-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-900">
                        {txt('Zorunlu (Dekontsuz Sipariş Kapalı)', 'Required (Receipt Mandatory)', 'Υποχρεωτικό')}
                      </span>
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${receiptMode === 'required' ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'}`}>
                        {receiptMode === 'required' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                      {txt(
                        'Müşteri havale dekontunu yüklemeden siparişi oluşturamaz; sahte ve ödenmeyen siparişleri önler.',
                        'Prevents unpaid or spam orders by requiring receipt upload before checkout completes.',
                        'Υποχρεωτική απόδειξη πριν την ολοκλήρωση.'
                      )}
                    </p>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-2">
                <div className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider">
                  {txt('2. Dekont Sonrası Sipariş Statüsü', '2. Order Status After Receipt Upload', 'Κατάσταση Παραγγελίας')}
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onBrandingChange('payment_settings', {
                      ...(branding.payment_settings || {}),
                      bank_transfer_approval_mode: 'operator_approval'
                    })}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                      approvalMode === 'operator_approval'
                        ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-900">
                        {txt('Operatör Onayı ile Tamamlansın (Güvenli)', 'Complete on Operator Approval (Safe)', 'Έγκριση Διαχειριστή')}
                      </span>
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${approvalMode === 'operator_approval' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'}`}>
                        {approvalMode === 'operator_approval' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                      {txt(
                        'Sipariş "Dekont Yüklendi / Onay Bekliyor" olarak düşer. Operatör dekontu inceleyip tahsilatın geldiği bankayı seçerek tamamlar.',
                        'Order arrives pending verification. Operator inspects receipt, selects the receiving bank account, and approves.',
                        'Η παραγγελία ολοκληρώνεται μετά τον έλεγχο.'
                      )}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBrandingChange('payment_settings', {
                      ...(branding.payment_settings || {}),
                      bank_transfer_approval_mode: 'auto_complete_on_receipt'
                    })}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                      approvalMode === 'auto_complete_on_receipt'
                        ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-900">
                        {txt('Dekont Yüklendiğinde Otomatik Tamamlandı', 'Auto-Complete When Receipt Uploaded', 'Αυτόματη Ολοκλήρωση')}
                      </span>
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${approvalMode === 'auto_complete_on_receipt' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'}`}>
                        {approvalMode === 'auto_complete_on_receipt' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                      {txt(
                        'Müşteri dekontu yüklediği anda sipariş otomatik "Tamamlandı" olur; operatör yine dekontu görüp kasaya işlenecek bankayı seçebilir.',
                        'Order immediately turns Completed upon receipt upload; operator can still inspect receipt and book it to the chosen bank.',
                        'Αυτόματη ολοκλήρωση με την απόδειξη.'
                      )}
                    </p>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Ek Havale Notu / Yedek Banka Metni */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                {txt(
                  'EK HAVALE AÇIKLAMASI / YEDEK BANKA METNİ (OPSİYONEL)',
                  'EXTRA TRANSFER NOTE / FALLBACK BANK TEXT (OPTIONAL)',
                  'ΣΗΜΕΙΩΣΗ ΤΡΑΠΕΖΑΣ (ΠΡΟΑΙΡΕΤΙΚΟ)'
                )}
              </label>
              <textarea
                className="w-full h-16 p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-indigo-500/20 outline-none resize-none"
                placeholder={txt(
                  'Örn: Havale açıklama kısmına Ad Soyad veya Sipariş Numaranızı yazınız...',
                  'e.g., Please include your order number in the transfer description...',
                  'Σημείωση μεταφοράς...'
                )}
                value={branding.payment_settings?.bank_details || branding.payment_settings?.hotel_bank_details || ''}
                onChange={(e) => onBrandingChange('payment_settings', {
                  ...(branding.payment_settings || {}),
                  bank_details: e.target.value,
                  hotel_bank_details: e.target.value
                })}
              />
            </div>
          </div>
        )}
      </div>

      {/* Web Checkout Multi-Currency Conversion (for USD / EUR / GBP default stores) */}
      {isForeignStore && (
        <div className={`p-4 rounded-xl border transition-all ${isConvActive ? 'bg-emerald-50/40 border-emerald-200/80' : 'bg-slate-50/50 border-slate-200'}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`p-2 rounded-lg border shrink-0 ${isConvActive ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-slate-400 border-slate-200'}`}>
                <Globe className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-xs font-bold text-slate-900">
                    {txt(
                      `Web Sepetinde Alternatif Para Birimi ile Ödeme (${storeDefCurr} → TL / Diğer)`,
                      `Multi-Currency Web Checkout Conversion (${storeDefCurr} → TRY / Other)`,
                      `Πληρωμή σε Εναλλακτικό Νόμισμα (${storeDefCurr})`
                    )}
                  </h4>
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${isConvActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    {isConvActive ? txt('Aktif', 'Active', 'Ενεργό') : txt('Sadece Baz Kur', 'Base Only', 'Μόνο Βασικό')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
                  {txt(
                    `Müşterileriniz ${storeDefCurr} fiyatlı sepeti, web'de aktif banka hesaplarınızın para birimine (örn. TL) veya İyzico üzerinden TL'ye güncel mağaza kuruyla çevirerek ödeyebilir. Global satışta sadece ${storeDefCurr} tahsilat istiyorsanız kapatabilirsiniz.`,
                    `Allows web customers to pay a ${storeDefCurr} basket in your website-enabled bank currencies (e.g. TRY) using live store exchange rates. Disable for global-only ${storeDefCurr} checkout.`,
                    `Επιτρέπει πληρωμή σε εναλλακτικό νόμισμα.`
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onBrandingChange('payment_settings', {
                  ...(branding.payment_settings || {}),
                  allow_web_currency_conversion: !isConvActive
                });
              }}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${isConvActive ? 'bg-emerald-600' : 'bg-slate-300'}`}
            >
              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isConvActive ? 'translate-x-[1.3rem]' : 'translate-x-[0.2rem]'}`} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
