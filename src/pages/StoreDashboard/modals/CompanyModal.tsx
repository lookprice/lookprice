import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { X, ShieldCheck } from "lucide-react";
import { formatDecimalInputTR, parseDecimalInputTR } from "../../../utils/formatUtils";

interface CompanyModalProps {
  showCompanyModal: boolean;
  setShowCompanyModal: (show: boolean) => void;
  editingCompany: any;
  setEditingCompany: (c: any) => void;
  handleAddCompany?: (e: React.FormEvent) => void;
  isTr: boolean;
  branding: any;
  translations: any;
}

const CURRENCIES = [
  { code: "TRY", label: "TRY (₺)" },
  { code: "USD", label: "USD ($)" },
  { code: "EUR", label: "EUR (€)" },
  { code: "GBP", label: "GBP (£)" },
];

export const CompanyModal = ({
  showCompanyModal,
  setShowCompanyModal,
  editingCompany,
  setEditingCompany,
  handleAddCompany,
  isTr,
  branding,
  translations: t,
}: CompanyModalProps) => {
  const defaultStoreCurrency = (
    editingCompany?.currency ||
    branding?.default_currency ||
    branding?.currency ||
    "TRY"
  ).toUpperCase();

  const [accountCurrency, setAccountCurrency] = useState<string>(defaultStoreCurrency);
  const [creditInput, setCreditInput] = useState<string>("");
  const [creditCurrency, setCreditCurrency] = useState<string>(defaultStoreCurrency);
  const [creditCurrTouched, setCreditCurrTouched] = useState<boolean>(false);
  const [debitInput, setDebitInput] = useState<string>("");
  const [debitCurrency, setDebitCurrency] = useState<string>(defaultStoreCurrency);
  const [debitCurrTouched, setDebitCurrTouched] = useState<boolean>(false);

  useEffect(() => {
    if (showCompanyModal) {
      const initCurr = (
        editingCompany?.currency ||
        branding?.default_currency ||
        branding?.currency ||
        "TRY"
      ).toUpperCase();
      setAccountCurrency(initCurr);
      setCreditInput("");
      setCreditCurrency(initCurr);
      setCreditCurrTouched(false);
      setDebitInput("");
      setDebitCurrency(initCurr);
      setDebitCurrTouched(false);
    }
  }, [showCompanyModal, editingCompany, branding]);

  if (!showCompanyModal) return null;

  const parsedCreditAmount = Math.max(0, parseDecimalInputTR(creditInput));
  const parsedDebitAmount = Math.max(0, parseDecimalInputTR(debitInput));

  const handleMainCurrencyChange = (nextCurr: string) => {
    setAccountCurrency(nextCurr);
    if (!creditCurrTouched) setCreditCurrency(nextCurr);
    if (!debitCurrTouched) setDebitCurrency(nextCurr);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden border border-slate-200"
      >
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold uppercase tracking-wider text-white">
              {editingCompany
                ? isTr
                  ? "Cari Hesap Düzenle"
                  : "Edit Client Account"
                : isTr
                ? "Yeni Cari Hesap (Müşteri/Tedarikçi) Kaydet"
                : "Add Client Account"}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              {isTr
                ? "Müşteri, satıcı ve diğer tedarikçi cari kayıtlarını yönetin."
                : "Manage customers suppliers accounting."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowCompanyModal(false);
              setEditingCompany(null);
            }}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          key={editingCompany ? `edit-${editingCompany.id}` : "new-company"}
          onSubmit={(e) => {
            if (handleAddCompany) handleAddCompany(e);
          }}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                {isTr ? "Cari Hesap / Ticari Ünvan *" : "Company / Business Title *"}
              </label>
              <input
                type="text"
                name="title"
                required
                placeholder={isTr ? "örn: Akdeniz İnşaat Ltd." : "Company business name"}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-semibold text-sm text-slate-900"
                defaultValue={editingCompany?.title || ""}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8 space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "İlgili Kişi / Temsilci" : "Contact Person"}
                </label>
                <input
                  type="text"
                  name="representative"
                  placeholder={isTr ? "örn: Ahmet Yılmaz" : "Representative contact"}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-sm text-slate-900"
                  defaultValue={editingCompany?.representative || ""}
                />
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "Cari Para Birimi" : "Currency"}
                </label>
                <select
                  name="currency"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-bold text-slate-800 text-xs h-[42px] cursor-pointer"
                  value={accountCurrency}
                  onChange={(e) => handleMainCurrencyChange(e.target.value)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "Vergi Dairesi" : "Tax Office"}
                </label>
                <input
                  type="text"
                  name="tax_office"
                  placeholder={isTr ? "Lefkoşa Vergi Dairesi" : "Tax location"}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-xs sm:text-sm text-slate-900"
                  defaultValue={editingCompany?.tax_office || ""}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "Vergi No / VKN / TCKN" : "Tax / Registration No"}
                </label>
                <input
                  type="text"
                  name="tax_number"
                  placeholder="0123456789"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-mono font-medium text-xs sm:text-sm text-slate-900"
                  defaultValue={editingCompany?.tax_number || ""}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "E-Posta Adresi" : "Email Address"}
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder="info@example.com"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-xs sm:text-sm text-slate-900"
                  defaultValue={editingCompany?.email || ""}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "Telefon Numarası" : "Phone Number"}
                </label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="+90533..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-xs sm:text-sm text-slate-800"
                  defaultValue={editingCompany?.phone || ""}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                  {isTr ? "Adres / Lokasyon" : "Physical Address"}
                </label>
                <textarea
                  name="address"
                  rows={2}
                  placeholder={isTr ? "Cari firmanın fiziki adresi" : "Address details"}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-xs text-slate-800"
                  defaultValue={editingCompany?.address || ""}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-rose-600 uppercase tracking-wider ml-1">
                  {isTr ? "Sevk Adresi (2. Adres)" : "Dispatch Address"}
                </label>
                <textarea
                  name="delivery_address"
                  rows={2}
                  placeholder={isTr ? "Sevkiyat ve irsaliyeler için 2. adres" : "Alternative delivery address"}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-xs text-slate-800"
                  defaultValue={editingCompany?.delivery_address || ""}
                />
              </div>
            </div>

            {/* Vade ve Finansal Koşullar Kartı */}
            <div className="p-3 bg-indigo-50/70 border border-indigo-200/70 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                  {isTr ? "Vade ve Finansal Koşullar" : "Payment Terms & Late Fee"}
                </span>
                <span className="text-[10px] text-indigo-700 font-semibold">
                  {isTr ? "Otomatik Fatura Entegrasyonu" : "Auto-Invoice Sync"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-0.5">
                  <label className="text-[10px] font-semibold text-slate-700 uppercase tracking-wider ml-1">
                    {isTr ? "Vade Süresi (Gün)" : "Due Term (Days)"}
                  </label>
                  <input
                    type="number"
                    name="due_days"
                    min="0"
                    max="365"
                    placeholder={isTr ? "örn: 30" : "e.g. 30"}
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl focus:border-indigo-600 focus:ring-0 transition-all font-semibold text-slate-900 text-xs text-center"
                    defaultValue={editingCompany?.due_days ?? 0}
                  />
                  <span className="text-[9px] text-slate-500 block px-1">
                    {isTr ? "0 = Peşin / Vadesiz" : "0 = Cash on Delivery"}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <label className="text-[10px] font-semibold text-slate-700 uppercase tracking-wider ml-1">
                    {isTr ? "Aylık Vade Farkı (%)" : "Monthly Late Fee (%)"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="late_interest_rate"
                    min="0"
                    max="100"
                    placeholder={isTr ? "örn: 3.50" : "e.g. 3.50"}
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl focus:border-indigo-600 focus:ring-0 transition-all font-semibold text-slate-900 text-xs text-center"
                    defaultValue={editingCompany?.late_interest_rate ?? 0}
                  />
                  <span className="text-[9px] text-slate-500 block px-1">
                    {isTr ? "Geciken günler için oran" : "Rate for overdue terms"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                {isTr ? "Cari Özel Notlar / Açıklamalar" : "Company Notes / Remarks"}
              </label>
              <textarea
                name="notes"
                rows={2}
                placeholder={isTr ? "Cari hakkında özel notlar, hatırlatmalar..." : "Special notes about company..."}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all font-medium text-slate-800 text-xs"
                defaultValue={editingCompany?.notes || ""}
              />
            </div>

            {!editingCompany && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                      {isTr ? "Açılış Devir Bakiyesi" : "Opening Carry-Over Balance"}
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      {isTr
                        ? "İsteğe bağlıdır. Kayıtlı tutarlar yalnızca Cari Bakiyesine işlenir."
                        : "Optional. Recorded strictly to the client ledger."}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[10px] font-semibold text-indigo-800">
                    <ShieldCheck className="h-3 w-3 text-indigo-600 shrink-0" />
                    {isTr ? "Kasa & Bankayı Etkilemez" : "No Cashbox Impact"}
                  </span>
                </div>

                {/* Normalized numeric payloads read by FormData */}
                <input type="hidden" name="opening_credit_amount" value={parsedCreditAmount} />
                <input type="hidden" name="opening_debit_amount" value={parsedDebitAmount} />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* ALACAKLI (Cari bizden alacaklı = credit) */}
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-emerald-900 uppercase tracking-wider">
                        {isTr ? "ALACAKLI" : "CREDITOR (ALACAK)"}
                      </span>
                      <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                        {isTr ? "Cari Alacağı" : "Payable"}
                      </span>
                    </div>
                    <p className="text-[10px] text-emerald-800/80 leading-tight">
                      {isTr
                        ? "Cari bizden alacaklı ise (Firmaya borcumuz)"
                        : "If we owe this account"}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={creditInput}
                        onChange={(e) => setCreditInput(formatDecimalInputTR(e.target.value))}
                        placeholder="0,00"
                        className="flex-1 min-w-0 px-2.5 py-2 bg-white border border-emerald-300 rounded-lg focus:border-emerald-600 focus:ring-0 font-mono font-bold text-sm text-slate-900 text-right"
                      />
                      <select
                        name="opening_credit_currency"
                        value={creditCurrency}
                        onChange={(e) => {
                          setCreditCurrency(e.target.value);
                          setCreditCurrTouched(true);
                        }}
                        className="w-24 shrink-0 px-2 py-2 bg-white border border-emerald-300 rounded-lg focus:border-emerald-600 focus:ring-0 font-bold text-xs text-slate-800 cursor-pointer"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* BORÇLU (Cari bize borçlu = debt) */}
                  <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-rose-900 uppercase tracking-wider">
                        {isTr ? "BORÇLU" : "DEBTOR (BORÇ)"}
                      </span>
                      <span className="text-[9px] font-semibold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                        {isTr ? "Cari Borcu" : "Receivable"}
                      </span>
                    </div>
                    <p className="text-[10px] text-rose-800/80 leading-tight">
                      {isTr
                        ? "Cari bize borçlu ise (Firmadan alacağımız)"
                        : "If this account owes us"}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={debitInput}
                        onChange={(e) => setDebitInput(formatDecimalInputTR(e.target.value))}
                        placeholder="0,00"
                        className="flex-1 min-w-0 px-2.5 py-2 bg-white border border-rose-300 rounded-lg focus:border-rose-600 focus:ring-0 font-mono font-bold text-sm text-slate-900 text-right"
                      />
                      <select
                        name="opening_debit_currency"
                        value={debitCurrency}
                        onChange={(e) => {
                          setDebitCurrency(e.target.value);
                          setDebitCurrTouched(true);
                        }}
                        className="w-24 shrink-0 px-2 py-2 bg-white border border-rose-300 rounded-lg focus:border-rose-600 focus:ring-0 font-bold text-xs text-slate-800 cursor-pointer"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {(parsedCreditAmount > 0 || parsedDebitAmount > 0) && (
                  <div className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-[11px] text-slate-700 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-bold text-slate-900">
                      {isTr ? "Açılış Devri Özeti:" : "Opening Summary:"}
                    </span>
                    {parsedCreditAmount > 0 && (
                      <span className="font-mono font-bold text-emerald-700">
                        {parsedCreditAmount.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        {creditCurrency} ({isTr ? "Alacaklı" : "Credit"})
                      </span>
                    )}
                    {parsedDebitAmount > 0 && (
                      <span className="font-mono font-bold text-rose-700">
                        {parsedDebitAmount.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        {debitCurrency} ({isTr ? "Borçlu" : "Debit"})
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setShowCompanyModal(false);
                setEditingCompany(null);
              }}
              className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold text-xs uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-[2] py-3 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all cursor-pointer"
            >
              {isTr ? "Cariyi Kaydet" : "Save Client Account"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
