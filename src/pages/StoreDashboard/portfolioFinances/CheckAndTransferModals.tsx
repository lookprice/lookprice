import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FileCheck2,
  X,
  CheckCircle2,
  ArrowLeftRight
} from "lucide-react";
import {
  CheckFormState,
  FinancialAccount,
  SUPPORTED_CURRENCIES,
  StatementAnalysisResult,
  TransferFormState,
  formatMoney
} from "./typesAndHelpers";

export interface CheckAndTransferModalsProps {
  isTr: boolean;
  isShopLPSector: boolean;
  accounts: FinancialAccount[];
  companiesList: any[];
  statementAnalysis: StatementAnalysisResult;
  isMarketplaceAccount: (acc?: FinancialAccount | null) => boolean;

  // Modal 9: Add/Edit Check
  showCheckModal: boolean;
  setShowCheckModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingCheck: any | null;
  checkFormData: CheckFormState;
  setCheckFormData: React.Dispatch<React.SetStateAction<CheckFormState>>;
  handleSaveCheck: (e: React.FormEvent) => void;

  // Modal 10: Settlement
  settlingCheck: any | null;
  setSettlingCheck: React.Dispatch<React.SetStateAction<any | null>>;
  settleAccountId: string;
  setSettleAccountId: React.Dispatch<React.SetStateAction<string>>;
  setSettleAccountName: React.Dispatch<React.SetStateAction<string>>;
  settleDate: string;
  setSettleDate: React.Dispatch<React.SetStateAction<string>>;
  settleNotes: string;
  setSettleNotes: React.Dispatch<React.SetStateAction<string>>;
  settlingSubmitting: boolean;
  handleSettleCheckSubmit: (e: React.FormEvent) => void;

  // Modal 11: Transfer / Virman
  transferModalOpen: boolean;
  setTransferModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  transferForm: TransferFormState;
  setTransferForm: React.Dispatch<React.SetStateAction<TransferFormState>>;
  transferSubmitting: boolean;
  handleTransferSubmit: (e: React.FormEvent) => void;
}

export function CheckAndTransferModals(props: CheckAndTransferModalsProps) {
  const {
    isTr,
    isShopLPSector,
    accounts,
    companiesList,
    statementAnalysis,
    isMarketplaceAccount,
    showCheckModal,
    setShowCheckModal,
    editingCheck,
    checkFormData,
    setCheckFormData,
    handleSaveCheck,
    settlingCheck,
    setSettlingCheck,
    settleAccountId,
    setSettleAccountId,
    setSettleAccountName,
    settleDate,
    setSettleDate,
    settleNotes,
    setSettleNotes,
    settlingSubmitting,
    handleSettleCheckSubmit,
    transferModalOpen,
    setTransferModalOpen,
    transferForm,
    setTransferForm,
    transferSubmitting,
    handleTransferSubmit
  } = props;

  return (
    <>
      {/* 9. Add / Edit Check & Promissory Note Modal */}
      <AnimatePresence>
        {showCheckModal && (
          <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-white rounded-xl w-full max-w-lg p-4 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-indigo-600" />
                  {editingCheck ? (isTr ? "Çek / Senet Kaydını Düzenle" : "Edit Check / Note") : (isTr ? "Yeni Çek / Kambiyo Senedi Ekle" : "New Check / Promissory Note")}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCheckModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCheck} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckFormData(p => ({ ...p, direction: "received" }))}
                    className={`py-2 px-3 rounded-lg font-semibold text-xs border cursor-pointer ${
                      checkFormData.direction === "received"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    {isTr ? "Alınan (Müşteri Çeki/Senedi)" : "Received (Asset)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckFormData(p => ({ ...p, direction: "issued" }))}
                    className={`py-2 px-3 rounded-lg font-semibold text-xs border cursor-pointer ${
                      checkFormData.direction === "issued"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    {isTr ? "Verilen (Firma Çeki/Senedi)" : "Issued (Payable)"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Evrak Türü *" : "Type *"}</label>
                    <select
                      value={checkFormData.instrument_type}
                      onChange={(e) => setCheckFormData(p => ({ ...p, instrument_type: e.target.value as any }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800"
                    >
                      <option value="check">{isTr ? "Çek" : "Check"}</option>
                      <option value="promissory_note">{isTr ? "Kambiyo Senedi" : "Promissory Note"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Evrak / Seri No *" : "Document No *"}</label>
                    <input
                      type="text"
                      required
                      value={checkFormData.document_no}
                      onChange={(e) => setCheckFormData(p => ({ ...p, document_no: e.target.value }))}
                      placeholder="Örn: CK-48102"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Vade Tarihi *" : "Due Date *"}</label>
                    <input
                      type="date"
                      required
                      value={checkFormData.due_date}
                      onChange={(e) => setCheckFormData(p => ({ ...p, due_date: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-6">
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Tutar & Para Birimi *" : "Amount *"}</label>
                    <div className="flex items-center">
                      <input
                        type="number"
                        step="any"
                        required
                        value={checkFormData.amount}
                        onChange={(e) => setCheckFormData(p => ({ ...p, amount: e.target.value }))}
                        placeholder="0.00"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-l-lg font-semibold text-xs text-slate-900"
                      />
                      <select
                        value={checkFormData.currency}
                        onChange={(e) => setCheckFormData(p => ({ ...p, currency: e.target.value }))}
                        className="w-20 shrink-0 px-2 py-1.5 bg-slate-900 text-white border border-slate-900 rounded-r-lg font-medium text-xs"
                      >
                        <option value="TRY">TRY</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Düzenleme" : "Issue Date"}</label>
                    <input
                      type="date"
                      value={checkFormData.issue_date}
                      onChange={(e) => setCheckFormData(p => ({ ...p, issue_date: e.target.value }))}
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Durum" : "Status"}</label>
                    <select
                      value={checkFormData.status}
                      onChange={(e) => setCheckFormData(p => ({ ...p, status: e.target.value }))}
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      <option value="portfolio">{isTr ? "Portföyde" : "Portfolio"}</option>
                      <option value="collected">{isTr ? "Tahsil Edildi" : "Collected"}</option>
                      <option value="paid">{isTr ? "Ödendi" : "Paid"}</option>
                      <option value="endorsed">{isTr ? "Ciro Edildi" : "Endorsed"}</option>
                      <option value="bounced">{isTr ? "Karşılıksız" : "Bounced"}</option>
                      <option value="cancelled">{isTr ? "İptal" : "Cancelled"}</option>
                    </select>
                  </div>
                </div>

                {(checkFormData.status === "collected" || checkFormData.status === "paid") && (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5 space-y-1">
                    <label className="text-[10px] font-semibold text-emerald-800 uppercase block">
                      {isTr ? "Tahsil / Ödeme Yapılan Kasa veya Banka Hesabı" : "Settlement Vault / Account"}
                    </label>
                    <select
                      value={checkFormData.collection_account_id}
                      onChange={(e) => {
                        const val = e.target.value;
                        const acc = accounts.find(a => String(a.id) === val);
                        setCheckFormData(p => ({
                          ...p,
                          collection_account_id: val,
                          collection_account_name: acc ? acc.account_name : `${p.currency} Nakit Kasa`
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-emerald-200 rounded-lg text-xs font-semibold text-slate-800"
                    >
                      <optgroup label={isTr ? "Nakit Kasa" : "Cash Vault"}>
                        <option value="">{checkFormData.currency} Nakit Kasa</option>
                      </optgroup>
                      {accounts.filter(a => !isMarketplaceAccount(a) && (a.account_type === "bank" || a.account_type === "credit_card")).length > 0 && (
                        <optgroup label={isTr ? "Banka Hesapları" : "Bank Accounts"}>
                          {accounts
                            .filter(a => !isMarketplaceAccount(a) && (a.account_type === "bank" || a.account_type === "credit_card"))
                            .map(acc => (
                              <option key={acc.id} value={acc.id}>
                                {acc.account_name} ({acc.bank_name || acc.account_type}) — {acc.currency}
                              </option>
                            ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Bağlı Cari Hesap (Opsiyonel)" : "Linked Company"}</label>
                    <select
                      value={checkFormData.company_id}
                      onChange={(e) => {
                        const val = e.target.value;
                        const comp = companiesList.find((c: any) => String(c.id) === val);
                        setCheckFormData(p => ({
                          ...p,
                          company_id: val,
                          contact_name: comp ? (comp.title || comp.name || p.contact_name) : p.contact_name
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    >
                      <option value="">{isTr ? "— Cari Seçin (Opsiyonel) —" : "— Optional —"}</option>
                      {companiesList.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.title || c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "İlgili Kişi / Kurum" : "Contact"}</label>
                    <input
                      type="text"
                      value={checkFormData.contact_name}
                      onChange={(e) => setCheckFormData(p => ({ ...p, contact_name: e.target.value }))}
                      placeholder={isTr ? "Firma veya kişi adı" : "Party name"}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Banka Adı" : "Bank"}</label>
                    <input
                      type="text"
                      value={checkFormData.bank_name}
                      onChange={(e) => setCheckFormData(p => ({ ...p, bank_name: e.target.value }))}
                      placeholder="Örn: Garanti BBVA"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Şube" : "Branch"}</label>
                    <input
                      type="text"
                      value={checkFormData.branch_name}
                      onChange={(e) => setCheckFormData(p => ({ ...p, branch_name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Keşideci" : "Drawer"}</label>
                    <input
                      type="text"
                      value={checkFormData.drawer_name}
                      onChange={(e) => setCheckFormData(p => ({ ...p, drawer_name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">{isTr ? "Notlar" : "Notes"}</label>
                  <textarea
                    rows={2}
                    value={checkFormData.notes}
                    onChange={(e) => setCheckFormData(p => ({ ...p, notes: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCheckModal(false)}
                    className="px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-medium cursor-pointer"
                  >
                    {isTr ? "Vazgeç" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold cursor-pointer"
                  >
                    {editingCheck ? (isTr ? "Güncelle" : "Update") : (isTr ? "Portföye Kaydet" : "Save")}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 10. One-Click Check/Note Settlement Modal ("Tahsil Et / Öde") */}
      <AnimatePresence>
        {settlingCheck && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-white rounded-xl w-full max-w-md p-4 shadow-2xl border border-slate-200 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {settlingCheck.direction === "received"
                    ? (isTr ? "Çek / Senet Tahsil Et" : "Collect Check / Note")
                    : (isTr ? "Çek / Senet Ödemesi Yap" : "Pay Check / Note")}
                </h3>
                <button
                  type="button"
                  onClick={() => setSettlingCheck(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSettleCheckSubmit} className="space-y-3">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isTr ? "Evrak No:" : "Doc No:"}</span>
                    <span className="font-semibold text-slate-800">{settlingCheck.document_no}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isTr ? "Tutar:" : "Amount:"}</span>
                    <span className="font-semibold text-indigo-700">{formatMoney(settlingCheck.amount, settlingCheck.currency)} {settlingCheck.currency}</span>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                    {settlingCheck.direction === "received"
                      ? (isTr ? "Çek Kasasından Virman Edilecek Hedef Kasa / Banka *" : "Destination Cash / Bank Account *")
                      : (isTr ? "Ödemenin Çıkacağı Kasa / Banka Hesabı *" : "Source Cash / Bank Account *")}
                  </label>
                  <select
                    value={settleAccountId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSettleAccountId(val);
                      const acc = accounts.find(a => String(a.id) === val);
                      setSettleAccountName(acc ? acc.account_name : `${(settlingCheck.currency || "TRY").toUpperCase()} Nakit Kasa`);
                    }}
                    className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
                  >
                    <optgroup label={isTr ? "Nakit Kasa" : "Physical Cash Vault"}>
                      <option value="">{(settlingCheck.currency || "TRY").toUpperCase()} Nakit Kasa</option>
                    </optgroup>
                    {accounts.filter(a => !isMarketplaceAccount(a) && (a.account_type === "bank" || a.account_type === "credit_card")).length > 0 && (
                      <optgroup label={isTr ? "Banka Hesapları" : "Bank Accounts"}>
                        {accounts
                          .filter(a => !isMarketplaceAccount(a) && (a.account_type === "bank" || a.account_type === "credit_card"))
                          .map(acc => (
                            <option key={acc.id} value={acc.id}>
                              {acc.account_name} {acc.bank_name ? `(${acc.bank_name})` : ""} — {acc.currency}
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">{isTr ? "İşlem Tarihi" : "Settlement Date"}</label>
                  <input
                    type="date"
                    required
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">{isTr ? "Not" : "Notes"}</label>
                  <input
                    type="text"
                    value={settleNotes}
                    onChange={(e) => setSettleNotes(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSettlingCheck(null)}
                    className="px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-medium cursor-pointer"
                  >
                    {isTr ? "Vazgeç" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={settlingSubmitting}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {settlingSubmitting ? (isTr ? "İşleniyor..." : "Processing...") : (settlingCheck.direction === "received" ? (isTr ? "Tahsil Et & Kasaya İşle" : "Collect") : (isTr ? "Öde & Kasadan Düş" : "Pay"))}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 11. Universal Virman / Hesaplar Arası Aktarım Modal */}
      <AnimatePresence>
        {transferModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-white rounded-xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden text-xs max-h-[90dvh] flex flex-col"
            >
              <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                    <ArrowLeftRight className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {isShopLPSector
                        ? (isTr ? "Hesaplar Arası Virman / Hakediş Aktarımı" : "Internal Transfer / Payout Virman")
                        : (isTr ? "Kasa & Banka Hesapları Arası Virman" : "Cash & Bank Internal Transfer")}
                    </h3>
                    <p className="text-[10px] text-slate-300 truncate">
                      {isShopLPSector
                        ? (isTr ? "Nakit kasa ↔ banka, banka ↔ banka veya e-market hakedişlerini çift gelir yazmadan virman eder." : "Transfer funds between cash, bank, and marketplace vaults cleanly.")
                        : (isTr ? "Nakit kasadan bankaya yatırma, bankadan kasaya çekme veya bankalar arası virman işlemi." : "Move funds between cash vaults and bank accounts accurately.")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="p-1 text-slate-300 hover:text-white rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleTransferSubmit} className="p-4 space-y-3 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                      {isTr ? "Kaynak Kasa / Hesap (Çıkış -)" : "Source Account (-)"}
                    </label>
                    <select
                      required
                      value={transferForm.from_key}
                      onChange={(e) => {
                        const val = e.target.value;
                        const accId = val.startsWith("acc:") ? val.slice(4) : "";
                        const acc = accId ? accounts.find(a => String(a.id) === accId) : null;
                        const bal = accId
                          ? (statementAnalysis.summaryByAccount[accId]?.closingBalance ?? 0)
                          : (val.startsWith("cash:") ? (statementAnalysis.summaryByCurrency[val.slice(5)]?.closingBalance ?? 0) : 0);
                        setTransferForm(p => ({
                          ...p,
                          from_key: val,
                          amount: bal > 0 ? String(Number(bal.toFixed(2))) : p.amount,
                          title: acc && isMarketplaceAccount(acc) ? `${acc.account_name} Hakediş Virmanı` : p.title
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      <option value="">{isTr ? "— Kaynak Seçin —" : "— Select Source —"}</option>
                      <optgroup label={isTr ? "Nakit Kasalar" : "Cash Vaults"}>
                        {SUPPORTED_CURRENCIES.map(cur => {
                          const bal = statementAnalysis.summaryByCurrency[cur]?.closingBalance ?? 0;
                          return (
                            <option key={cur} value={`cash:${cur}`}>
                              {cur} {isTr ? "Nakit Kasa" : "Cash"} ({formatMoney(bal, cur)})
                            </option>
                          );
                        })}
                      </optgroup>
                      {accounts.filter(a => !isMarketplaceAccount(a) && a.account_type === "bank").length > 0 && (
                        <optgroup label={isTr ? "Banka Hesapları" : "Bank Accounts"}>
                          {accounts.filter(a => !isMarketplaceAccount(a) && a.account_type === "bank").map(acc => {
                            const bal = statementAnalysis.summaryByAccount[String(acc.id)]?.closingBalance ?? 0;
                            return (
                              <option key={acc.id} value={`acc:${acc.id}`}>
                                {acc.account_name} ({formatMoney(bal, acc.currency)})
                              </option>
                            );
                          })}
                        </optgroup>
                      )}
                      {isShopLPSector && accounts.filter(a => isMarketplaceAccount(a)).length > 0 && (
                        <optgroup label={isTr ? "E-Market Kasaları" : "Marketplace Vaults"}>
                          {accounts.filter(a => isMarketplaceAccount(a)).map(acc => {
                            const bal = statementAnalysis.summaryByAccount[String(acc.id)]?.closingBalance ?? 0;
                            return (
                              <option key={acc.id} value={`acc:${acc.id}`}>
                                {acc.account_name} ({formatMoney(bal, acc.currency)})
                              </option>
                            );
                          })}
                        </optgroup>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                      {isTr ? "Hedef Kasa / Hesap (Giriş +)" : "Destination Account (+)"}
                    </label>
                    <select
                      required
                      value={transferForm.to_key}
                      onChange={(e) => setTransferForm(p => ({ ...p, to_key: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      <option value="">{isTr ? "— Hedef Seçin —" : "— Select Destination —"}</option>
                      {accounts.filter(a => !isMarketplaceAccount(a) && a.account_type === "bank").length > 0 && (
                        <optgroup label={isTr ? "Banka Hesapları" : "Bank Accounts"}>
                          {accounts.filter(a => !isMarketplaceAccount(a) && a.account_type === "bank").map(acc => (
                            <option key={acc.id} value={`acc:${acc.id}`}>
                              {acc.account_name} {acc.bank_name ? `(${acc.bank_name})` : ""} — {acc.currency}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label={isTr ? "Nakit Kasalar" : "Cash Vaults"}>
                        {SUPPORTED_CURRENCIES.map(cur => (
                          <option key={cur} value={`cash:${cur}`}>{cur} {isTr ? "Nakit Kasa" : "Cash"}</option>
                        ))}
                      </optgroup>
                      {isShopLPSector && accounts.filter(a => isMarketplaceAccount(a)).length > 0 && (
                        <optgroup label={isTr ? "E-Market Kasaları" : "Marketplace Vaults"}>
                          {accounts.filter(a => isMarketplaceAccount(a)).map(acc => (
                            <option key={acc.id} value={`acc:${acc.id}`}>
                              {acc.account_name} ({acc.currency})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-5">
                    <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                      {isTr ? "Aktarılacak Tutar *" : "Amount *"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={transferForm.amount}
                      onChange={(e) => setTransferForm(p => ({ ...p, amount: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                      {isTr ? "Aktarım Tarihi *" : "Date *"}
                    </label>
                    <input
                      type="date"
                      required
                      value={transferForm.date}
                      onChange={(e) => setTransferForm(p => ({ ...p, date: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                      {isTr ? "Dekont No" : "Ref No"}
                    </label>
                    <input
                      type="text"
                      placeholder="HKD-01"
                      value={transferForm.reference_no}
                      onChange={(e) => setTransferForm(p => ({ ...p, reference_no: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                    {isTr ? "İşlem Başlığı (Opsiyonel)" : "Title (Optional)"}
                  </label>
                  <input
                    type="text"
                    placeholder={isTr ? "Örn: N11 Haftalık Hakediş Ödemesi" : "e.g. Weekly Marketplace Payout"}
                    value={transferForm.title}
                    onChange={(e) => setTransferForm(p => ({ ...p, title: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-600 uppercase block mb-1">
                    {isTr ? "Açıklama / Not" : "Notes"}
                  </label>
                  <input
                    type="text"
                    placeholder={isTr ? "Banka dekont açıklaması veya mutabakat notu..." : "Reconciliation notes..."}
                    value={transferForm.description}
                    onChange={(e) => setTransferForm(p => ({ ...p, description: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setTransferModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-medium cursor-pointer"
                  >
                    {isTr ? "Vazgeç" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={transferSubmitting}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>{transferSubmitting ? (isTr ? "Aktarılıyor..." : "Transferring...") : (isTr ? "Virmanı Kaydet" : "Confirm Transfer")}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
