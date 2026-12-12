import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Landmark,
  X,
  Globe,
  CreditCard,
  Store,
  FileText,
  Edit3,
  Trash2,
  Printer,
  FileSpreadsheet,
  RefreshCw
} from "lucide-react";
import {
  AccountFormState,
  FinancialAccount,
  formatMoney
} from "./typesAndHelpers";

export interface AccountsAndStatementModalsProps {
  isTr: boolean;
  isShopLPSector: boolean;
  showAccountsModal: boolean;
  setShowAccountsModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingAccount: FinancialAccount | null;
  setEditingAccount: React.Dispatch<React.SetStateAction<FinancialAccount | null>>;
  accountFormData: AccountFormState;
  setAccountFormData: React.Dispatch<React.SetStateAction<AccountFormState>>;
  handleSaveAccount: (e: React.FormEvent) => void;
  accounts: FinancialAccount[];
  loadingAccounts: boolean;
  handleToggleAccountWebsite: (acc: FinancialAccount) => void;
  handleOpenAccountStatement: (target: { accountId?: number; cashCurrency?: string; label: string }) => void;
  handleDeleteAccount: (id: number) => void;

  statementModalOpen: boolean;
  setStatementModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  statementTarget: { accountId?: number; cashCurrency?: string; label: string } | null;
  statementStartDate: string;
  setStatementStartDate: React.Dispatch<React.SetStateAction<string>>;
  statementEndDate: string;
  setStatementEndDate: React.Dispatch<React.SetStateAction<string>>;
  statementLoading: boolean;
  statementData: any | null;
  loadAccountStatement: (target: { accountId?: number; cashCurrency?: string; label: string }, sDate?: string, eDate?: string) => void;
  handlePrintAccountStatement: () => void;
  handleExportAccountStatementExcel: () => void;
}

export function AccountsAndStatementModals(props: AccountsAndStatementModalsProps) {
  const {
    isTr,
    isShopLPSector,
    showAccountsModal,
    setShowAccountsModal,
    editingAccount,
    setEditingAccount,
    accountFormData,
    setAccountFormData,
    handleSaveAccount,
    accounts,
    loadingAccounts,
    handleToggleAccountWebsite,
    handleOpenAccountStatement,
    handleDeleteAccount,
    statementModalOpen,
    setStatementModalOpen,
    statementTarget,
    statementStartDate,
    setStatementStartDate,
    statementEndDate,
    setStatementEndDate,
    statementLoading,
    statementData,
    loadAccountStatement,
    handlePrintAccountStatement,
    handleExportAccountStatementExcel
  } = props;

  return (
    <>
      {/* 6. Bank Accounts & Credit Cards Definition Modal */}
      <AnimatePresence>
        {showAccountsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-white rounded-xl w-full max-w-2xl p-4 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-3.5 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-xs font-semibold text-slate-800">
                    {isTr ? "Banka Hesapları & Kredi Kartı Tanımlamaları" : "Bank & Card Accounts Management"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAccountsModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Account Form */}
              <form onSubmit={handleSaveAccount} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2.5">
                <div className="font-semibold text-slate-700 text-xs flex items-center justify-between">
                  <span>{editingAccount ? (isTr ? "Hesabı Düzenle" : "Edit Account") : (isTr ? "Yeni Hesap / Kart Tanımla" : "Define New Account")}</span>
                  {editingAccount && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAccount(null);
                        setAccountFormData({
                          account_type: "bank",
                          account_name: "",
                          bank_name: "",
                          account_number: "",
                          currency: "TRY",
                          initial_balance: "0",
                          show_on_website: false
                        });
                      }}
                      className="text-[11px] text-slate-500 hover:underline cursor-pointer"
                    >
                      {isTr ? "Yeni Ekleme Moduna Dön" : "Switch to Add New"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                      {isTr ? "Hesap Türü *" : "Account Type *"}
                    </label>
                    <select
                      value={accountFormData.account_type}
                      onChange={(e) => setAccountFormData(p => ({ ...p, account_type: e.target.value as any }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      <option value="bank">{isTr ? "Banka Hesabı" : "Bank Account"}</option>
                      <option value="credit_card">{isTr ? "Kredi Kartı" : "Credit Card"}</option>
                      <option value="cash">{isTr ? "Nakit Kasa" : "Cash Vault"}</option>
                      <option value="check">{isTr ? "Çek / Senet Portföyü" : "Check / Note"}</option>
                      {isShopLPSector && (
                        <option value="marketplace">{isTr ? "Pazaryeri Kasası" : "Marketplace Vault"}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                      {isTr ? "Hesap / Kart Adı *" : "Account Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={isTr ? "Örn: İş Bankası Ticari TRY" : "e.g. Business Checking"}
                      value={accountFormData.account_name}
                      onChange={(e) => setAccountFormData(p => ({ ...p, account_name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                      {isTr ? "Para Birimi *" : "Currency *"}
                    </label>
                    <select
                      value={accountFormData.currency}
                      onChange={(e) => setAccountFormData(p => ({ ...p, currency: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      <option value="TRY">TRY (₺)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="USD">USD ($)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                      {isTr ? "Banka Adı (İsteğe Bağlı)" : "Bank Name"}
                    </label>
                    <input
                      type="text"
                      placeholder={isTr ? "Örn: İş Bankası, Garanti..." : "e.g. Chase, Barclays"}
                      value={accountFormData.bank_name}
                      onChange={(e) => setAccountFormData(p => ({ ...p, bank_name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                      {accountFormData.account_type === "credit_card" ? (isTr ? "Son 4 Hane" : "Last 4 Digits") : (isTr ? "IBAN / Hesap No" : "IBAN / Account No")}
                    </label>
                    <input
                      type="text"
                      placeholder={accountFormData.account_type === "credit_card" ? "Örn: 4128" : "TR..."}
                      value={accountFormData.account_number}
                      onChange={(e) => setAccountFormData(p => ({ ...p, account_number: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase block mb-0.5">
                      {isTr ? "Açılış / Devir Bakiye" : "Opening Balance"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={accountFormData.initial_balance}
                      onChange={(e) => setAccountFormData(p => ({ ...p, initial_balance: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    />
                  </div>
                </div>

                {accountFormData.account_type === "bank" && (
                  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-indigo-50/70 border border-indigo-200/80">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
                      <div>
                        <div className="text-[11px] font-bold text-slate-800">
                          {isTr ? "Web Sitesi Sepetinde Göster (Havale / EFT)" : "Show on Website Checkout (Bank Transfer)"}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {isTr
                            ? "Aktif edildiğinde bu banka hesabı ve IBAN bilgisi müşterilerinize sepet ödeme ekranında kart olarak sunulur."
                            : "When enabled, this bank account and IBAN appear as a transfer card at web checkout."}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAccountFormData(p => ({ ...p, show_on_website: !p.show_on_website }))}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${accountFormData.show_on_website ? "bg-indigo-600" : "bg-slate-300"}`}
                      aria-label={isTr ? "Web sitesinde göster" : "Show on website"}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${accountFormData.show_on_website ? "translate-x-[1.3rem]" : "translate-x-[0.2rem]"}`} />
                    </button>
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-xs shadow-2xs cursor-pointer"
                  >
                    {editingAccount ? (isTr ? "Değişiklikleri Kaydet" : "Update") : (isTr ? "Hesabı Tanımla" : "Save Account")}
                  </button>
                </div>
              </form>

              {/* Defined Accounts List */}
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-700 text-xs">
                  {isTr ? "Tanımlı Hesaplar & Kartlar" : "Defined Accounts"} ({accounts.length})
                </div>

                {loadingAccounts ? (
                  <div className="py-6 text-center text-slate-400 text-xs">{isTr ? "Yükleniyor..." : "Loading..."}</div>
                ) : accounts.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                    {isTr ? "Henüz tanımlı banka hesabı veya kredi kartı bulunmuyor." : "No defined bank or card accounts yet."}
                  </div>
                ) : (
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    {accounts.map(acc => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/70 hover:bg-slate-100/70 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {acc.account_type === "credit_card" ? (
                            <CreditCard className="w-4 h-4 text-indigo-500 shrink-0" />
                          ) : acc.account_type === "marketplace" ? (
                            <Store className="w-4 h-4 text-amber-600 shrink-0" />
                          ) : (
                            <Landmark className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          <div>
                            <div className="font-semibold text-slate-800">
                              {acc.account_name}
                              <span className="ml-1.5 px-1.5 py-0.2 rounded text-[10px] bg-white border border-slate-200 text-slate-600 font-medium">
                                {acc.currency}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {acc.bank_name ? `${acc.bank_name} • ` : ""}
                              {acc.account_number ? `${acc.account_number} • ` : ""}
                              {isTr ? "Açılış:" : "Initial:"} {formatMoney(acc.initial_balance, acc.currency)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {acc.account_type === "bank" && (
                            <button
                              type="button"
                              onClick={() => handleToggleAccountWebsite(acc)}
                              className={`px-1.5 py-0.5 text-[10px] font-semibold rounded cursor-pointer flex items-center gap-1 transition-colors ${
                                acc.show_on_website
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-200"
                                  : "bg-slate-200/70 text-slate-600 hover:bg-slate-200 border border-slate-200"
                              }`}
                              title={isTr ? "Web sitesi sepetinde görünürlüğü aç/kapat" : "Toggle visibility on website checkout"}
                            >
                              <Globe className="w-3 h-3" />
                              <span>{acc.show_on_website ? (isTr ? "Web'de Aktif" : "On Web") : (isTr ? "Web'de Gizli" : "Hidden")}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenAccountStatement({ accountId: acc.id, label: acc.account_name })}
                            className="px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded cursor-pointer flex items-center gap-0.5"
                            title={isTr ? "Hesap Ekstresini Gör" : "View Statement"}
                          >
                            <FileText className="w-3 h-3" />
                            <span>{isTr ? "Ekstre" : "Stmt"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAccount(acc);
                              setAccountFormData({
                                account_type: acc.account_type,
                                account_name: acc.account_name,
                                bank_name: acc.bank_name || "",
                                account_number: acc.account_number || "",
                                currency: acc.currency,
                                initial_balance: String(acc.initial_balance || 0),
                                show_on_website: Boolean(acc.show_on_website)
                              });
                            }}
                            className="p-1 text-slate-400 hover:text-indigo-600 rounded cursor-pointer"
                            title={isTr ? "Düzenle" : "Edit"}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAccount(acc.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title={isTr ? "Sil" : "Delete"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 8. Dedicated Account / Cash Vault Statement ("Ekstre") Modal */}
      <AnimatePresence>
        {statementModalOpen && statementTarget && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="bg-white rounded-xl w-full max-w-5xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden text-xs"
            >
              {/* Dark High-Contrast Header */}
              <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {statementData?.account?.account_name || statementTarget.label} — {isTr ? "Hesap Ekstresi" : "Account Statement"}
                    </h3>
                    <div className="text-[10px] text-slate-300 truncate">
                      {statementData?.account?.bank_name ? `${statementData.account.bank_name} • ` : ""}
                      {statementData?.account?.account_number ? `${statementData.account.account_number} • ` : ""}
                      {statementData?.account?.currency || ""}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrintAccountStatement}
                    disabled={statementLoading || !statementData}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[11px] font-medium cursor-pointer disabled:opacity-40"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportAccountStatementExcel}
                    disabled={statementLoading || !statementData}
                    className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-medium cursor-pointer disabled:opacity-40"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatementModalOpen(false)}
                    className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-slate-500">{isTr ? "Tarih Aralığı:" : "Date Range:"}</span>
                  <input
                    type="date"
                    value={statementStartDate}
                    onChange={(e) => setStatementStartDate(e.target.value)}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800"
                  />
                  <span className="text-slate-400">-</span>
                  <input
                    type="date"
                    value={statementEndDate}
                    onChange={(e) => setStatementEndDate(e.target.value)}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => loadAccountStatement(statementTarget, statementStartDate, statementEndDate)}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${statementLoading ? "animate-spin" : ""}`} />
                    <span>{isTr ? "Sorgula" : "Apply"}</span>
                  </button>
                  {(statementStartDate || statementEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatementStartDate("");
                        setStatementEndDate("");
                        loadAccountStatement(statementTarget, "", "");
                      }}
                      className="px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-[11px] font-medium cursor-pointer"
                    >
                      {isTr ? "Tümünü Göster" : "Reset"}
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">
                  {statementData?.transactions ? `${statementData.transactions.length} ${isTr ? "hareket" : "movements"}` : ""}
                </div>
              </div>

              {/* KPI Strip & Movement Table */}
              <div className="p-4 overflow-y-auto space-y-3 flex-1">
                {statementLoading ? (
                  <div className="py-12 text-center text-slate-400 text-xs">{isTr ? "Ekstre hesaplanıyor..." : "Loading statement..."}</div>
                ) : statementData ? (
                  <>
                    {(() => {
                      const cur = statementData.account?.currency || "TRY";
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                            <span className="text-[10px] font-semibold text-slate-500 uppercase block">{isTr ? "Devir / Açılış Bakiye" : "Opening Balance"}</span>
                            <div className="text-sm font-semibold text-slate-800 mt-0.5">
                              {statementData.openingBalance < 0 ? "-" : ""}{formatMoney(statementData.openingBalance, cur)}
                            </div>
                          </div>
                          <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-2.5">
                            <span className="text-[10px] font-semibold text-emerald-700 uppercase block">{isTr ? "Dönem Giriş (+)" : "Inflows (+)"}</span>
                            <div className="text-sm font-semibold text-emerald-700 mt-0.5">
                              +{formatMoney(statementData.periodIncome, cur)}
                            </div>
                          </div>
                          <div className="bg-rose-50/60 border border-rose-200/70 rounded-xl p-2.5">
                            <span className="text-[10px] font-semibold text-rose-700 uppercase block">{isTr ? "Dönem Çıkış (-)" : "Outflows (-)"}</span>
                            <div className="text-sm font-semibold text-rose-700 mt-0.5">
                              -{formatMoney(statementData.periodExpense, cur)}
                            </div>
                          </div>
                          <div className="bg-slate-900 text-white rounded-xl p-2.5">
                            <span className="text-[10px] font-semibold text-slate-300 uppercase block">{isTr ? "Kapanış / Güncel Bakiye" : "Closing Balance"}</span>
                            <div className={`text-sm font-semibold mt-0.5 ${statementData.closingBalance < 0 ? "text-rose-300" : "text-emerald-300"}`}>
                              {statementData.closingBalance < 0 ? "-" : ""}{formatMoney(statementData.closingBalance, cur)}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "Tarih" : "Date"}</th>
                            <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "İşlem Başlığı / Açıklama" : "Description"}</th>
                            <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase">{isTr ? "İlgili / Belge No" : "Party / Ref"}</th>
                            <th className="py-2 px-2.5 text-[10px] font-semibold text-emerald-700 uppercase text-right">{isTr ? "Giriş (+)" : "In (+)"}</th>
                            <th className="py-2 px-2.5 text-[10px] font-semibold text-rose-700 uppercase text-right">{isTr ? "Çıkış (-)" : "Out (-)"}</th>
                            <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-700 uppercase text-right">{isTr ? "Bakiye" : "Balance"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(statementData.transactions || []).length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-400">
                                {isTr ? "Seçili dönemde bu hesap/kasa için hareket bulunmuyor." : "No movements in this period."}
                              </td>
                            </tr>
                          ) : (
                            (statementData.transactions || []).map((tx: any) => {
                              const cur = statementData.account?.currency || tx.currency || "TRY";
                              return (
                                <tr key={tx.id} className="hover:bg-slate-50/70">
                                  <td className="py-2 px-2.5 whitespace-nowrap text-slate-600">
                                    {tx.date ? new Date(tx.date).toLocaleDateString("tr-TR") : "-"}
                                  </td>
                                  <td className="py-2 px-2.5">
                                    <div className="font-medium text-slate-800">{tx.title}</div>
                                    {tx.description && <div className="text-[10px] text-slate-400 line-clamp-1">{tx.description}</div>}
                                  </td>
                                  <td className="py-2 px-2.5 text-slate-600">
                                    <div>{tx.contact_name || "-"}</div>
                                    {tx.reference_no && <div className="text-[10px] font-mono text-slate-400">{tx.reference_no}</div>}
                                  </td>
                                  <td className="py-2 px-2.5 text-right whitespace-nowrap font-semibold text-emerald-600">
                                    {tx.type === "income" ? `+${formatMoney(tx.amount, cur)}` : "—"}
                                  </td>
                                  <td className="py-2 px-2.5 text-right whitespace-nowrap font-semibold text-rose-600">
                                    {tx.type === "expense" ? `-${formatMoney(tx.amount, cur)}` : "—"}
                                  </td>
                                  <td className="py-2 px-2.5 text-right whitespace-nowrap font-semibold text-slate-900">
                                    {tx.running_balance < 0 ? "-" : ""}{formatMoney(tx.running_balance, cur)}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : null}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
