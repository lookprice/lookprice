import React from "react";
import {
  Wallet,
  ChevronDown,
  Check,
  ArrowLeftRight,
  FileText,
  Landmark,
  Plus,
  Search,
  CreditCard,
  Store,
  RefreshCw,
  X
} from "lucide-react";
import {
  FinancialAccount,
  StatementAnalysisResult,
  getCurrencySymbol
} from "./typesAndHelpers";

export interface TreasurySelectorBarProps {
  isTr: boolean;
  isShopLPSector: boolean;
  isIyzicoEnabledInSettings: boolean;
  normalizedDefaultCurrency: string;
  accounts: FinancialAccount[];
  bankCardAccounts: FinancialAccount[];
  marketplaceVaultAccounts: FinancialAccount[];
  activeCashCurrencies: string[];
  passiveCashCurrencies: string[];
  showPassiveCashCurrencies: boolean;
  setShowPassiveCashCurrencies: React.Dispatch<React.SetStateAction<boolean>>;
  selectedCashCurrencies: string[];
  setSelectedCashCurrencies: React.Dispatch<React.SetStateAction<string[]>>;
  selectedAccountIds: string[];
  setSelectedAccountIds: React.Dispatch<React.SetStateAction<string[]>>;
  setCurrencyFilter: React.Dispatch<React.SetStateAction<string>>;
  setMethodFilter: React.Dispatch<React.SetStateAction<string>>;
  openDropdown: string | null;
  setOpenDropdown: React.Dispatch<React.SetStateAction<string | null>>;
  bankSearchQuery: string;
  setBankSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  syncingMarketplaces: boolean;
  handleSyncMarketplaces: (silent?: boolean) => Promise<void>;
  statementAnalysis: StatementAnalysisResult;
  selectSingleCashVault: (cur: string) => void;
  toggleMultiCashVault: (cur: string) => void;
  selectSingleAccountVault: (accId: string) => void;
  toggleMultiAccountVault: (accId: string) => void;
  clearAllVaultSelections: () => void;
  markUserTouchedVaultSelection: () => void;
  handleOpenTransferModal: (opts?: FinancialAccount | { account?: FinancialAccount; cashCurrency?: string; preferMarketplace?: boolean }) => void;
  handleOpenAccountStatement: (target: { accountId?: number; cashCurrency?: string; label: string }) => void;
  setShowAccountsModal: React.Dispatch<React.SetStateAction<boolean>>;
}

export function TreasurySelectorBar({
  isTr,
  isShopLPSector,
  isIyzicoEnabledInSettings,
  normalizedDefaultCurrency,
  accounts,
  bankCardAccounts,
  marketplaceVaultAccounts,
  activeCashCurrencies,
  passiveCashCurrencies,
  showPassiveCashCurrencies,
  setShowPassiveCashCurrencies,
  selectedCashCurrencies,
  setSelectedCashCurrencies,
  selectedAccountIds,
  setSelectedAccountIds,
  setCurrencyFilter,
  setMethodFilter,
  openDropdown,
  setOpenDropdown,
  bankSearchQuery,
  setBankSearchQuery,
  syncingMarketplaces,
  handleSyncMarketplaces,
  statementAnalysis,
  selectSingleCashVault,
  toggleMultiCashVault,
  selectSingleAccountVault,
  toggleMultiAccountVault,
  clearAllVaultSelections,
  markUserTouchedVaultSelection,
  handleOpenTransferModal,
  handleOpenAccountStatement,
  setShowAccountsModal
}: TreasurySelectorBarProps) {
  const selectedBankIds = selectedAccountIds.filter(id => bankCardAccounts.some(a => String(a.id) === id));
  const selectedMpIds = selectedAccountIds.filter(id => marketplaceVaultAccounts.some(a => String(a.id) === id));
  const totalMpNetReceivable = marketplaceVaultAccounts.reduce((sum, acc) => {
    const bal = statementAnalysis.summaryByAccount[String(acc.id)]?.closingBalance ?? Number(acc.initial_balance || 0);
    return sum + bal;
  }, 0);
  const bankSearchLower = bankSearchQuery.toLowerCase().trim();
  const filteredBankCardAccounts = !bankSearchLower
    ? bankCardAccounts
    : bankCardAccounts.filter(acc =>
        `${acc.account_name || ""} ${acc.bank_name || ""} ${acc.account_number || ""} ${acc.currency || ""}`.toLowerCase().includes(bankSearchLower)
      );

  const totalSelectedCount = selectedCashCurrencies.length + selectedAccountIds.length;
  const singleSelectedCash = totalSelectedCount === 1 && selectedCashCurrencies.length === 1 ? selectedCashCurrencies[0] : null;
  const singleSelectedAccount = totalSelectedCount === 1 && selectedAccountIds.length === 1
    ? accounts.find(a => String(a.id) === selectedAccountIds[0]) || null
    : null;

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl px-2.5 py-2 shadow-xs text-xs space-y-1.5" data-dropdown-root>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        {/* Left: Categorized Collapsible Multi-Select Dropdown Triggers */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* 3A. Nakit Kasalar Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown(prev => prev === "vault_cash" ? null : "vault_cash")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                selectedCashCurrencies.length > 0
                  ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                  : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <Wallet className={`w-3.5 h-3.5 shrink-0 ${selectedCashCurrencies.length > 0 ? "text-indigo-300" : "text-indigo-600"}`} />
              <span>{isTr ? "Nakit Kasalar" : "Cash Vaults"}</span>
              {selectedCashCurrencies.length === 1 ? (() => {
                const cur = selectedCashCurrencies[0];
                const bal = statementAnalysis.summaryByCurrency[cur]?.closingBalance ?? 0;
                const sym = getCurrencySymbol(cur);
                return (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    bal < 0 ? "bg-rose-500/25 text-rose-200" : "bg-emerald-500/25 text-emerald-200"
                  }`}>
                    {cur} {bal < 0 ? "-" : ""}{sym}{Math.abs(bal).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                );
              })() : selectedCashCurrencies.length > 1 ? (
                <span className="px-1.5 py-0.2 rounded bg-indigo-500/30 text-indigo-100 text-[10px] font-bold">
                  {selectedCashCurrencies.length} {isTr ? "seçili" : "selected"}
                </span>
              ) : (
                <span className="px-1.5 py-0.2 rounded bg-white text-slate-600 border border-slate-200 text-[10px] font-semibold">
                  {activeCashCurrencies.length}
                </span>
              )}
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${openDropdown === "vault_cash" ? "rotate-180" : ""}`} />
            </button>

            {openDropdown === "vault_cash" && (
              <div className="absolute left-0 top-full mt-1 z-40 w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-800">{isTr ? "Nakit Kasalar" : "Cash Vaults"}</span>
                  <div className="flex items-center gap-1.5">
                    {activeCashCurrencies.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          markUserTouchedVaultSelection();
                          setSelectedCashCurrencies([...activeCashCurrencies]);
                          setSelectedAccountIds([]);
                          setCurrencyFilter("all");
                          setMethodFilter("all");
                        }}
                        className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                      >
                        {isTr ? "Tümünü Seç" : "Select All"}
                      </button>
                    )}
                    {selectedCashCurrencies.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          markUserTouchedVaultSelection();
                          setSelectedCashCurrencies([]);
                        }}
                        className="text-[10px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        {isTr ? "Temizle" : "Clear"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 p-1">
                  {(showPassiveCashCurrencies ? [...activeCashCurrencies, ...passiveCashCurrencies] : activeCashCurrencies).map(cur => {
                    const data = statementAnalysis.summaryByCurrency[cur] || {
                      closingBalance: 0,
                      periodIncome: 0,
                      periodExpense: 0,
                      txCount: 0
                    };
                    const sym = getCurrencySymbol(cur);
                    const isNetNegative = data.closingBalance < 0;
                    const isChecked = selectedCashCurrencies.includes(cur);
                    const isDefaultCur = cur === normalizedDefaultCurrency;
                    const isPassive = passiveCashCurrencies.includes(cur);

                    return (
                      <div
                        key={cur}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
                          isChecked ? "bg-indigo-50/90" : "hover:bg-slate-50"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleMultiCashVault(cur);
                          }}
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            isChecked
                              ? "bg-indigo-600 border-indigo-600 text-white"
                              : "bg-white border-slate-300 hover:border-indigo-400"
                          }`}
                          title={isTr ? "Çoklu seçime ekle / çıkar" : "Toggle multi-select"}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5" />}
                        </button>

                        <div
                          onClick={() => selectSingleCashVault(cur)}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-[11px] font-semibold text-slate-800 truncate">
                                {cur} {isTr ? "Kasa" : "Cash"}
                              </span>
                              {isDefaultCur && (
                                <span className="px-1 py-0.2 rounded bg-indigo-100 text-indigo-700 text-[9px] font-semibold shrink-0">
                                  {isTr ? "Varsayılan" : "Default"}
                                </span>
                              )}
                              {isPassive && (
                                <span className="px-1 py-0.2 rounded bg-slate-100 text-slate-500 text-[9px] font-medium shrink-0">
                                  {isTr ? "Pasif" : "Unused"}
                                </span>
                              )}
                            </div>
                            <span className={`text-[11px] font-bold shrink-0 ${
                              isNetNegative ? "text-rose-600" : "text-emerald-700"
                            }`}>
                              {isNetNegative ? "-" : ""}{sym}{Math.abs(data.closingBalance).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[9.5px] text-slate-400 mt-0.5">
                            <span>{data.txCount} {isTr ? "işlem" : "tx"}</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-emerald-600">+{sym}{data.periodIncome.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                              <span className="text-rose-500">-{sym}{data.periodExpense.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenDropdown(null);
                              handleOpenTransferModal({ cashCurrency: cur });
                            }}
                            className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 cursor-pointer"
                            title={isTr ? `${cur} Nakit Kasadan Bankaya Virman` : "Transfer"}
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenDropdown(null);
                              handleOpenAccountStatement({
                                cashCurrency: cur,
                                label: `${cur} ${isTr ? "Nakit Kasa" : "Cash Vault"}`
                              });
                            }}
                            className="p-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 cursor-pointer"
                            title={isTr ? `${cur} Nakit Kasa Ekstresi` : "Statement"}
                          >
                            <FileText className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {passiveCashCurrencies.length > 0 && (
                  <div className="px-2.5 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowPassiveCashCurrencies(prev => !prev)}
                      className="text-[10px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassiveCashCurrencies
                        ? (isTr ? "Pasif para birimlerini gizle" : "Hide unused currencies")
                        : (isTr ? `Pasif para birimlerini göster (${passiveCashCurrencies.join(", ")})` : `Show unused (${passiveCashCurrencies.join(", ")})`)}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3B. Banka & Kredi Kartları Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown(prev => prev === "vault_bank" ? null : "vault_bank")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                selectedBankIds.length > 0
                  ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                  : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <Landmark className={`w-3.5 h-3.5 shrink-0 ${selectedBankIds.length > 0 ? "text-emerald-300" : "text-emerald-600"}`} />
              <span>{isTr ? "Banka & Kartlar" : "Banks & Cards"}</span>
              {selectedBankIds.length === 1 ? (() => {
                const acc = bankCardAccounts.find(a => String(a.id) === selectedBankIds[0]);
                const bal = acc ? (statementAnalysis.summaryByAccount[String(acc.id)]?.closingBalance ?? Number(acc.initial_balance || 0)) : 0;
                const sym = getCurrencySymbol(acc?.currency || "TRY");
                return (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold max-w-[160px] truncate ${
                    bal < 0 ? "bg-rose-500/25 text-rose-200" : "bg-emerald-500/25 text-emerald-200"
                  }`}>
                    {acc?.account_name} • {bal < 0 ? "-" : ""}{sym}{Math.abs(bal).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                );
              })() : selectedBankIds.length > 1 ? (
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/30 text-emerald-100 text-[10px] font-bold">
                  {selectedBankIds.length} {isTr ? "seçili" : "selected"}
                </span>
              ) : (
                <span className="px-1.5 py-0.2 rounded bg-white text-slate-600 border border-slate-200 text-[10px] font-semibold">
                  {bankCardAccounts.length}
                </span>
              )}
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${openDropdown === "vault_bank" ? "rotate-180" : ""}`} />
            </button>

            {openDropdown === "vault_bank" && (
              <div className="absolute left-0 top-full mt-1 z-40 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-800">
                    {isTr ? "Banka Hesapları & Kredi Kartları" : "Banks & Credit Cards"} ({bankCardAccounts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      setShowAccountsModal(true);
                    }}
                    className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isTr ? "Hesap Ekle" : "Add"}</span>
                  </button>
                </div>

                {bankCardAccounts.length > 4 && (
                  <div className="p-2 border-b border-slate-100 bg-white">
                    <div className="relative">
                      <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={bankSearchQuery}
                        onChange={(e) => setBankSearchQuery(e.target.value)}
                        placeholder={isTr ? "Banka, kart veya döviz ara..." : "Search bank or card..."}
                        className="w-full pl-7 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800 placeholder-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {filteredBankCardAccounts.length === 0 ? (
                  <div className="p-4 text-center text-[11px] text-slate-500">
                    {bankCardAccounts.length === 0
                      ? (isTr ? "Henüz tanımlı banka veya kredi kartı yok." : "No banks or cards defined yet.")
                      : (isTr ? "Aramaya uygun banka hesabı bulunamadı." : "No matching accounts.")}
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 p-1">
                    {filteredBankCardAccounts.map(acc => {
                      const accSummary = statementAnalysis.summaryByAccount[String(acc.id)] || {
                        closingBalance: Number(acc.initial_balance || 0),
                        periodIncome: 0,
                        periodExpense: 0,
                        txCount: 0
                      };
                      const sym = getCurrencySymbol(acc.currency);
                      const isChecked = selectedAccountIds.includes(String(acc.id));
                      const isCard = acc.account_type === "credit_card";
                      const isAccNegative = accSummary.closingBalance < 0;

                      return (
                        <div
                          key={acc.id}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
                            isChecked ? "bg-indigo-50/90" : "hover:bg-slate-50"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMultiAccountVault(String(acc.id));
                            }}
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isChecked
                                ? "bg-indigo-600 border-indigo-600 text-white"
                                : "bg-white border-slate-300 hover:border-indigo-400"
                            }`}
                            title={isTr ? "Çoklu seçime ekle / çıkar" : "Toggle multi-select"}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5" />}
                          </button>

                          <div
                            onClick={() => selectSingleAccountVault(String(acc.id))}
                            className="flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1 min-w-0">
                                {isCard ? (
                                  <CreditCard className="w-3 h-3 text-indigo-500 shrink-0" />
                                ) : (
                                  <Landmark className="w-3 h-3 text-emerald-600 shrink-0" />
                                )}
                                <span className="text-[11px] font-semibold text-slate-800 truncate">
                                  {acc.account_name}
                                </span>
                                <span className="px-1 py-0.2 rounded bg-slate-100 text-slate-600 text-[9px] font-semibold shrink-0">
                                  {acc.currency}
                                </span>
                              </div>
                              <span className={`text-[11px] font-bold shrink-0 ${
                                isAccNegative ? "text-rose-600" : "text-emerald-700"
                              }`}>
                                {isAccNegative ? "-" : ""}{sym}{Math.abs(accSummary.closingBalance).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[9.5px] text-slate-400 mt-0.5">
                              <span className="truncate">{acc.bank_name ? `${acc.bank_name} • ` : ""}{accSummary.txCount} {isTr ? "kayıt" : "tx"}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-emerald-600">+{sym}{accSummary.periodIncome.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                                <span className="text-rose-500">-{sym}{accSummary.periodExpense.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            {!isCard && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenDropdown(null);
                                  handleOpenTransferModal({ account: acc });
                                }}
                                className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 cursor-pointer"
                                title={isTr ? `${acc.account_name} Virman` : "Transfer"}
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenDropdown(null);
                                handleOpenAccountStatement({
                                  accountId: acc.id,
                                  label: acc.account_name
                                });
                              }}
                              className="p-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 cursor-pointer"
                              title={isTr ? `${acc.account_name} Ekstresi` : "Statement"}
                            >
                              <FileText className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {bankCardAccounts.length > 0 && (
                  <div className="px-2.5 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        markUserTouchedVaultSelection();
                        setSelectedAccountIds(bankCardAccounts.map(a => String(a.id)));
                        setSelectedCashCurrencies([]);
                        setCurrencyFilter("all");
                        setMethodFilter("all");
                      }}
                      className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      {isTr ? "Tüm Bankaları Seç" : "Select All Banks"}
                    </button>
                    {selectedBankIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          markUserTouchedVaultSelection();
                          setSelectedAccountIds(prev => prev.filter(id => !selectedBankIds.includes(id)));
                        }}
                        className="text-[10px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        {isTr ? "Banka Seçimini Temizle" : "Clear Banks"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3C. E-Market & İyzico Kasaları Dropdown (Marketplaces strictly shopLP only per AGENTS.md Rule 0; İyzico Kasası shown when Iyzico is enabled) */}
          {(isShopLPSector || isIyzicoEnabledInSettings || marketplaceVaultAccounts.length > 0) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(prev => prev === "vault_marketplace" ? null : "vault_marketplace")}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                  selectedMpIds.length > 0
                    ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                    : "bg-amber-50/70 hover:bg-amber-100/70 text-amber-900 border-amber-200/90"
                }`}
              >
                <Store className={`w-3.5 h-3.5 shrink-0 ${selectedMpIds.length > 0 ? "text-amber-300" : "text-amber-600"}`} />
                <span>{isShopLPSector ? (isTr ? "E-Market Kasaları" : "Marketplace Vaults") : (isTr ? "İyzico Kasası" : "Iyzico Vault")}</span>
                {selectedMpIds.length === 1 ? (() => {
                  const acc = marketplaceVaultAccounts.find(a => String(a.id) === selectedMpIds[0]);
                  const bal = acc ? (statementAnalysis.summaryByAccount[String(acc.id)]?.closingBalance ?? Number(acc.initial_balance || 0)) : 0;
                  const sym = getCurrencySymbol(acc?.currency || "TRY");
                  return (
                    <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold max-w-[165px] truncate ${
                      bal < 0 ? "bg-rose-500/25 text-rose-200" : "bg-amber-500/25 text-amber-200"
                    }`}>
                      {acc?.account_name} • {bal < 0 ? "-" : ""}{sym}{Math.abs(bal).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  );
                })() : selectedMpIds.length > 1 ? (
                  <span className="px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-100 text-[10px] font-bold">
                    {selectedMpIds.length} {isTr ? "seçili" : "selected"}
                  </span>
                ) : marketplaceVaultAccounts.length > 0 ? (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    totalMpNetReceivable < 0 ? "bg-rose-100 text-rose-700" : "bg-white text-emerald-700 border border-amber-200"
                  }`}>
                    {totalMpNetReceivable < 0 ? "-" : ""}₺{Math.abs(totalMpNetReceivable).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                ) : (
                  <span className="px-1.5 py-0.2 rounded bg-white text-amber-700 border border-amber-200 text-[10px] font-semibold">0</span>
                )}
                <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${openDropdown === "vault_marketplace" ? "rotate-180" : ""}`} />
              </button>

              {openDropdown === "vault_marketplace" && (
                <div className="absolute left-0 sm:left-auto sm:right-0 lg:left-0 lg:right-auto top-full mt-1 z-40 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
                  <div className="px-3 py-2 bg-amber-50/80 border-b border-amber-200/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Store className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-800 truncate">{isTr ? "E-Market Kasaları" : "Marketplace Vaults"}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={syncingMarketplaces}
                        onClick={() => handleSyncMarketplaces(false)}
                        className="px-1.5 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title={isTr ? "Tüm e-market kasalarını ve sipariş/gider kayıtlarını eşitle" : "Sync marketplace vaults"}
                      >
                        <RefreshCw className={`w-2.5 h-2.5 ${syncingMarketplaces ? "animate-spin" : ""}`} />
                        <span>{syncingMarketplaces ? (isTr ? "Eşitleniyor..." : "Syncing...") : (isTr ? "Eşitle" : "Sync")}</span>
                      </button>
                    </div>
                  </div>

                  {marketplaceVaultAccounts.length === 0 ? (
                    <div className="p-3.5 text-center space-y-2">
                      <p className="text-[11px] text-slate-600">
                        {isTr
                          ? "E-market kasalarını oluşturmak ve sipariş/gider kayıtlarını eşitlemek için tıklayın."
                          : "Click below to initialize & sync marketplace vaults."}
                      </p>
                      <button
                        type="button"
                        disabled={syncingMarketplaces}
                        onClick={() => handleSyncMarketplaces(false)}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        {isTr ? "Kasaları Oluştur & Eşitle" : "Initialize & Sync"}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 p-1">
                        {marketplaceVaultAccounts.map(acc => {
                          const accSummary = statementAnalysis.summaryByAccount[String(acc.id)] || {
                            closingBalance: Number(acc.initial_balance || 0),
                            periodIncome: 0,
                            periodExpense: 0,
                            txCount: 0
                          };
                          const sym = getCurrencySymbol(acc.currency);
                          const isChecked = selectedAccountIds.includes(String(acc.id));
                          const isAccNegative = accSummary.closingBalance < 0;

                          return (
                            <div
                              key={acc.id}
                              className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
                                isChecked ? "bg-amber-50/90" : "hover:bg-slate-50"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleMultiAccountVault(String(acc.id));
                                }}
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  isChecked
                                    ? "bg-amber-600 border-amber-600 text-white"
                                    : "bg-white border-slate-300 hover:border-amber-400"
                                }`}
                                title={isTr ? "Çoklu seçime ekle / çıkar" : "Toggle multi-select"}
                              >
                                {isChecked && <Check className="w-2.5 h-2.5" />}
                              </button>

                              <div
                                onClick={() => selectSingleAccountVault(String(acc.id))}
                                className="flex-1 min-w-0 cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[11px] font-semibold text-slate-900 truncate">
                                    {acc.account_name}
                                  </span>
                                  <span className={`text-[11px] font-bold shrink-0 ${
                                    isAccNegative ? "text-rose-600" : "text-emerald-700"
                                  }`}>
                                    {isAccNegative ? "-" : ""}{sym}{Math.abs(accSummary.closingBalance).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[9.5px] text-slate-400 mt-0.5">
                                  <span>{accSummary.txCount} {isTr ? "kayıt" : "tx"}</span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-emerald-600">+{sym}{accSummary.periodIncome.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                                    <span className="text-rose-500">-{sym}{accSummary.periodExpense.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenDropdown(null);
                                    handleOpenTransferModal({ account: acc });
                                  }}
                                  className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 cursor-pointer"
                                  title={isTr ? "Hakedişi Bankaya Virman Et" : "Transfer Payout"}
                                >
                                  <ArrowLeftRight className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenDropdown(null);
                                    handleOpenAccountStatement({
                                      accountId: acc.id,
                                      label: acc.account_name
                                    });
                                  }}
                                  className="p-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 cursor-pointer"
                                  title={isTr ? `${acc.account_name} Ekstresi` : "Statement"}
                                >
                                  <FileText className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="px-2.5 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            markUserTouchedVaultSelection();
                            setSelectedAccountIds(marketplaceVaultAccounts.map(a => String(a.id)));
                            setSelectedCashCurrencies([]);
                            setCurrencyFilter("all");
                            setMethodFilter("all");
                          }}
                          className="text-[10px] font-semibold text-amber-700 hover:text-amber-800 cursor-pointer"
                        >
                          {isTr ? "Tüm E-Marketleri Seç" : "Select All"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenDropdown(null);
                            handleOpenTransferModal({ preferMarketplace: true });
                          }}
                          className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeftRight className="w-2.5 h-2.5" />
                          <span>{isTr ? "Hakediş Virmanı" : "Payout"}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Active Selection Quick Actions & Summary */}
        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
          {singleSelectedCash && (() => {
            const data = statementAnalysis.summaryByCurrency[singleSelectedCash] || {
              closingBalance: 0,
              periodIncome: 0,
              periodExpense: 0,
              txCount: 0
            };
            const sym = getCurrencySymbol(singleSelectedCash);
            return (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-lg px-2 py-1 text-[10.5px]">
                <span className="text-emerald-600 font-semibold">+{sym}{data.periodIncome.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                <span className="text-rose-500 font-semibold">-{sym}{data.periodExpense.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => handleOpenTransferModal({ cashCurrency: singleSelectedCash })}
                  className="text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  <ArrowLeftRight className="w-2.5 h-2.5" />
                  <span>{isTr ? "Virman" : "Xfer"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAccountStatement({ cashCurrency: singleSelectedCash, label: `${singleSelectedCash} ${isTr ? "Nakit Kasa" : "Cash Vault"}` })}
                  className="text-indigo-700 hover:text-indigo-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  <FileText className="w-2.5 h-2.5" />
                  <span>{isTr ? "Ekstre" : "Stmt"}</span>
                </button>
              </div>
            );
          })()}

          {singleSelectedAccount && (() => {
            const accSummary = statementAnalysis.summaryByAccount[String(singleSelectedAccount.id)] || {
              closingBalance: Number(singleSelectedAccount.initial_balance || 0),
              periodIncome: 0,
              periodExpense: 0,
              txCount: 0
            };
            const sym = getCurrencySymbol(singleSelectedAccount.currency);
            return (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-lg px-2 py-1 text-[10.5px]">
                <span className="text-emerald-600 font-semibold">+{sym}{accSummary.periodIncome.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                <span className="text-rose-500 font-semibold">-{sym}{accSummary.periodExpense.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}</span>
                <span className="text-slate-300">|</span>
                {singleSelectedAccount.account_type !== "credit_card" && (
                  <button
                    type="button"
                    onClick={() => handleOpenTransferModal({ account: singleSelectedAccount })}
                    className="text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-2.5 h-2.5" />
                    <span>{isTr ? "Virman" : "Xfer"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenAccountStatement({ accountId: singleSelectedAccount.id, label: singleSelectedAccount.account_name })}
                  className="text-indigo-700 hover:text-indigo-800 font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  <FileText className="w-2.5 h-2.5" />
                  <span>{isTr ? "Ekstre" : "Stmt"}</span>
                </button>
              </div>
            );
          })()}

          {totalSelectedCount > 0 ? (
            <button
              type="button"
              onClick={clearAllVaultSelections}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold cursor-pointer transition-colors"
            >
              {isTr ? "Tüm Hesaplar" : "All Accounts"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => selectSingleCashVault(normalizedDefaultCurrency)}
              className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 text-[10.5px] font-semibold cursor-pointer transition-colors"
            >
              {normalizedDefaultCurrency} {isTr ? "Kasa (Varsayılan)" : "Default Cash"}
            </button>
          )}
        </div>
      </div>

      {/* Multi-select Removable Chips (shown only when > 1 vaults are selected together) */}
      {totalSelectedCount > 1 && (
        <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-100">
          <span className="text-[10px] font-medium text-slate-400 mr-0.5">{isTr ? "Seçili:" : "Active:"}</span>
          {selectedCashCurrencies.map(cur => (
            <span
              key={`chip-cash-${cur}`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200/80 text-[10px] font-semibold"
            >
              <span>{cur} {isTr ? "Kasa" : "Cash"}</span>
              <button
                type="button"
                onClick={() => toggleMultiCashVault(cur)}
                className="text-indigo-500 hover:text-indigo-800 cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
          {selectedAccountIds.map(accId => {
            const acc = accounts.find(a => String(a.id) === accId);
            if (!acc) return null;
            return (
              <span
                key={`chip-acc-${accId}`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-semibold"
              >
                <span>{acc.account_name}</span>
                <button
                  type="button"
                  onClick={() => toggleMultiAccountVault(accId)}
                  className="text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
