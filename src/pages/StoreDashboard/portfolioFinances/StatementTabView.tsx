import React from "react";
import {
  Calendar,
  RotateCcw,
  Wallet,
  ChevronDown,
  Building2,
  Plus,
  X,
  Sparkles,
  Search,
  Receipt,
  User,
  Tag,
  Landmark,
  CreditCard,
  FileCheck2,
  Store,
  Check,
  FileText,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { PortfolioTransaction } from "../../../hooks/usePortfolioFinances";
import {
  DatePreset,
  ExpenseCenterItem,
  FinancialAccount,
  PortfolioAnalysisResult,
  StatementAnalysisResult,
  formatMoney,
  getCurrencySymbol
} from "./typesAndHelpers";
import { TreasurySelectorBar } from "./TreasurySelectorBar";

export interface StatementTabViewProps {
  isViewer?: boolean;
  isTr: boolean;
  isPortfolioSector: boolean;
  isShopLPSector: boolean;
  isIyzicoEnabledInSettings: boolean;
  activeAutomotive: boolean;
  normalizedDefaultCurrency: string;
  loadingFinances: boolean;
  datePreset: DatePreset;
  handleSelectDatePreset: (preset: DatePreset) => void;
  startDate: string;
  setStartDate: React.Dispatch<React.SetStateAction<string>>;
  endDate: string;
  setEndDate: React.Dispatch<React.SetStateAction<string>>;
  setDatePreset: React.Dispatch<React.SetStateAction<DatePreset>>;
  currencyFilter: string;
  setCurrencyFilter: React.Dispatch<React.SetStateAction<string>>;
  typeFilter: "all" | "income" | "expense";
  setTypeFilter: React.Dispatch<React.SetStateAction<"all" | "income" | "expense">>;
  categoryFilter: string;
  setCategoryFilter: React.Dispatch<React.SetStateAction<string>>;
  expenseCenterFilter: string;
  setExpenseCenterFilter: React.Dispatch<React.SetStateAction<string>>;
  methodFilter: string;
  setMethodFilter: React.Dispatch<React.SetStateAction<string>>;
  selectedPropertyFilter: string;
  setSelectedPropertyFilter: React.Dispatch<React.SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  showAccountsSummary: boolean;
  setShowAccountsSummary: React.Dispatch<React.SetStateAction<boolean>>;
  selectedCashCurrencies: string[];
  setSelectedCashCurrencies: React.Dispatch<React.SetStateAction<string[]>>;
  selectedAccountIds: string[];
  setSelectedAccountIds: React.Dispatch<React.SetStateAction<string[]>>;
  accounts: FinancialAccount[];
  bankCardAccounts: FinancialAccount[];
  marketplaceVaultAccounts: FinancialAccount[];
  activeCashCurrencies: string[];
  passiveCashCurrencies: string[];
  showPassiveCashCurrencies: boolean;
  setShowPassiveCashCurrencies: React.Dispatch<React.SetStateAction<boolean>>;
  openDropdown: string | null;
  setOpenDropdown: React.Dispatch<React.SetStateAction<string | null>>;
  bankSearchQuery: string;
  setBankSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  syncingMarketplaces: boolean;
  handleSyncMarketplaces: (silent?: boolean) => Promise<void>;
  statementAnalysis: StatementAnalysisResult;
  portfolioAnalysis: PortfolioAnalysisResult;
  properties: any[];
  vehicles: any[];
  categories: { income: Array<{ id: string; label: string }>; expense: Array<{ id: string; label: string }> };
  expenseCenters: ExpenseCenterItem[];
  autoMatchingCenters: boolean;
  handleAutoMatchCenters: () => void;
  filteredTransactions: Array<PortfolioTransaction & { runningBalance: number }>;
  paginatedTransactions: Array<PortfolioTransaction & { runningBalance: number }>;
  filteredTotalsByCurrency: Record<string, { income: number; expense: number; net: number; count: number }>;
  totalPages: number;
  safeCurrentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  ledgerPageSize: number;
  confirmDeleteId: number | null;
  setConfirmDeleteId: React.Dispatch<React.SetStateAction<number | null>>;
  isMarketplaceAccount: (acc?: FinancialAccount | null) => boolean;
  normalizePaymentMethod: (method?: string | null) => "cash" | "bank_transfer" | "credit_card" | "check_promissory" | "marketplace_vault";
  getCategoryLabel: (type: "income" | "expense", id: string) => string;
  getExpenseCenterLabel: (key?: string | null) => string;
  getResolvedAccountName: (t: PortfolioTransaction) => string;
  selectSingleCashVault: (cur: string) => void;
  toggleMultiCashVault: (cur: string) => void;
  selectSingleAccountVault: (accId: string) => void;
  toggleMultiAccountVault: (accId: string) => void;
  clearAllVaultSelections: () => void;
  markUserTouchedVaultSelection: () => void;
  resetVaultSelectionToDefault: () => void;
  handleOpenTransferModal: (opts?: FinancialAccount | { account?: FinancialAccount; cashCurrency?: string; preferMarketplace?: boolean }) => void;
  handleOpenAccountStatement: (target: { accountId?: number; cashCurrency?: string; label: string }) => void;
  setShowAccountsModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleOpenCreateModal: (preselectedPropertyId?: string | number) => void;
  handleOpenEditModal: (tx: PortfolioTransaction) => void;
  handleDelete: (id: number) => void;
  handlePrintReceipt: (tx: PortfolioTransaction) => void;
}

export function StatementTabView(props: StatementTabViewProps) {
  const {
    isViewer = false,
    isTr,
    isPortfolioSector,
    isShopLPSector,
    isIyzicoEnabledInSettings,
    activeAutomotive,
    normalizedDefaultCurrency,
    loadingFinances,
    datePreset,
    handleSelectDatePreset,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    setDatePreset,
    currencyFilter,
    setCurrencyFilter,
    typeFilter,
    setTypeFilter,
    categoryFilter,
    setCategoryFilter,
    expenseCenterFilter,
    setExpenseCenterFilter,
    methodFilter,
    setMethodFilter,
    selectedPropertyFilter,
    setSelectedPropertyFilter,
    searchQuery,
    setSearchQuery,
    showAccountsSummary,
    setShowAccountsSummary,
    selectedCashCurrencies,
    setSelectedCashCurrencies,
    selectedAccountIds,
    setSelectedAccountIds,
    accounts,
    bankCardAccounts,
    marketplaceVaultAccounts,
    activeCashCurrencies,
    passiveCashCurrencies,
    showPassiveCashCurrencies,
    setShowPassiveCashCurrencies,
    openDropdown,
    setOpenDropdown,
    bankSearchQuery,
    setBankSearchQuery,
    syncingMarketplaces,
    handleSyncMarketplaces,
    statementAnalysis,
    portfolioAnalysis,
    properties,
    vehicles,
    categories,
    expenseCenters,
    autoMatchingCenters,
    handleAutoMatchCenters,
    filteredTransactions,
    paginatedTransactions,
    filteredTotalsByCurrency,
    totalPages,
    safeCurrentPage,
    setCurrentPage,
    ledgerPageSize,
    confirmDeleteId,
    setConfirmDeleteId,
    isMarketplaceAccount,
    normalizePaymentMethod,
    getCategoryLabel,
    getExpenseCenterLabel,
    getResolvedAccountName,
    selectSingleCashVault,
    toggleMultiCashVault,
    selectSingleAccountVault,
    toggleMultiAccountVault,
    clearAllVaultSelections,
    markUserTouchedVaultSelection,
    resetVaultSelectionToDefault,
    handleOpenTransferModal,
    handleOpenAccountStatement,
    setShowAccountsModal,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleDelete,
    handlePrintReceipt
  } = props;

  return (
    <>
      {/* 2. Date Range & Period Filter Bar - High Density Single Row */}
      <div className="bg-white border border-slate-200/80 rounded-xl px-2.5 py-1.5 shadow-xs flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tight mr-0.5 flex items-center gap-1 shrink-0">
            <Calendar className="w-3 h-3 text-indigo-500" />
            {isTr ? "Dönem:" : "Period:"}
          </span>
          {[
            { id: "all", label: isTr ? "Genel" : "All" },
            { id: "today", label: isTr ? "Bugün" : "Today" },
            { id: "this_week", label: isTr ? "Bu Hafta" : "This Week" },
            { id: "this_month", label: isTr ? "Bu Ay" : "This Month" }
          ].map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectDatePreset(p.id as DatePreset)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                datePreset === p.id
                  ? "bg-indigo-600 text-white font-semibold"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1 w-full sm:w-auto">
          <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-50 border border-slate-200 rounded-lg px-1.5 sm:px-2 py-0.5 min-w-0">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setDatePreset("custom");
              }}
              className="bg-transparent text-[10.5px] sm:text-[11px] font-medium text-slate-700 focus:outline-none w-[86px] sm:w-24"
            />
            <span className="text-slate-300">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setDatePreset("custom");
              }}
              className="bg-transparent text-[10.5px] sm:text-[11px] font-medium text-slate-700 focus:outline-none w-[86px] sm:w-24"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(() => {
              const isDefaultVaultOnly =
                selectedAccountIds.length === 0 &&
                selectedCashCurrencies.length === 1 &&
                selectedCashCurrencies[0] === normalizedDefaultCurrency;
              const hasActiveFilter = Boolean(
                startDate ||
                endDate ||
                currencyFilter !== "all" ||
                typeFilter !== "all" ||
                categoryFilter !== "all" ||
                expenseCenterFilter !== "all" ||
                methodFilter !== "all" ||
                selectedPropertyFilter !== "all" ||
                searchQuery ||
                !isDefaultVaultOnly
              );
              if (!hasActiveFilter) return null;
              return (
                <button
                  type="button"
                  onClick={() => {
                    handleSelectDatePreset("all");
                    setCurrencyFilter("all");
                    setTypeFilter("all");
                    setCategoryFilter("all");
                    setExpenseCenterFilter("all");
                    setMethodFilter("all");
                    setSelectedPropertyFilter("all");
                    setSearchQuery("");
                    resetVaultSelectionToDefault();
                  }}
                  className="flex items-center justify-center p-1.5 rounded-lg text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition-colors cursor-pointer shrink-0"
                  title={isTr ? "Filtreleri Varsayılana Sıfırla" : "Reset Filters"}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              );
            })()}

            <button
              type="button"
              onClick={() => setShowAccountsSummary(prev => !prev)}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
                showAccountsSummary || selectedCashCurrencies.length > 0 || selectedAccountIds.length > 0
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 border-indigo-200 bg-white"
              }`}
            >
              <Wallet className="w-3 h-3 shrink-0" />
              <span>{isTr ? "Kasalar" : "Ledgers"}</span>
              <ChevronDown className={`w-3 h-3 transition-transform shrink-0 ${showAccountsSummary ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Minimized Collapsible & Multi-Select Dropdown Treasury Selector Bar */}
      {showAccountsSummary && (
        <TreasurySelectorBar
          isTr={isTr}
          isShopLPSector={isShopLPSector}
          isIyzicoEnabledInSettings={isIyzicoEnabledInSettings}
          normalizedDefaultCurrency={normalizedDefaultCurrency}
          accounts={accounts}
          bankCardAccounts={bankCardAccounts}
          marketplaceVaultAccounts={marketplaceVaultAccounts}
          activeCashCurrencies={activeCashCurrencies}
          passiveCashCurrencies={passiveCashCurrencies}
          showPassiveCashCurrencies={showPassiveCashCurrencies}
          setShowPassiveCashCurrencies={setShowPassiveCashCurrencies}
          selectedCashCurrencies={selectedCashCurrencies}
          setSelectedCashCurrencies={setSelectedCashCurrencies}
          selectedAccountIds={selectedAccountIds}
          setSelectedAccountIds={setSelectedAccountIds}
          setCurrencyFilter={setCurrencyFilter}
          setMethodFilter={setMethodFilter}
          openDropdown={openDropdown}
          setOpenDropdown={setOpenDropdown}
          bankSearchQuery={bankSearchQuery}
          setBankSearchQuery={setBankSearchQuery}
          syncingMarketplaces={syncingMarketplaces}
          handleSyncMarketplaces={handleSyncMarketplaces}
          statementAnalysis={statementAnalysis}
          selectSingleCashVault={selectSingleCashVault}
          toggleMultiCashVault={toggleMultiCashVault}
          selectSingleAccountVault={selectSingleAccountVault}
          toggleMultiAccountVault={toggleMultiAccountVault}
          clearAllVaultSelections={clearAllVaultSelections}
          markUserTouchedVaultSelection={markUserTouchedVaultSelection}
          handleOpenTransferModal={handleOpenTransferModal}
          handleOpenAccountStatement={handleOpenAccountStatement}
          setShowAccountsModal={setShowAccountsModal}
        />
      )}

      {/* 4. Seçili Portföy Kâr / Zarar Karnesi (Only shown when a portfolio filter is active in ledger) */}
      {selectedPropertyFilter !== "all" && (() => {
        const prof = portfolioAnalysis.propertyMap[selectedPropertyFilter];
        if (!prof) return null;
        const isProfit = prof.net >= 0;
        const sym = getCurrencySymbol(prof.currency);

        return (
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <span>{prof.property.reference_no ? `[${prof.property.reference_no}] ` : ""}{prof.property.title}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                    isProfit ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                  }`}>
                    {isProfit ? (isTr ? "🟢 KÂRDA" : "PROFIT") : (isTr ? "🔴 MASRAF / ZARARDA" : "LOSS")}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500">
                  {prof.property.price ? `${isTr ? "İlan Değeri:" : "Value:"} ${formatMoney(prof.property.price, prof.currency)} • ` : ""}
                  {prof.txCount} {isTr ? "finansal hareket listeleniyor" : "transactions listed"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase">{isTr ? "Toplam Gelir" : "Income"}</span>
                <span className="font-semibold text-emerald-600">+{sym}{prof.income.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase">{isTr ? "Toplam Masraf" : "Expense"}</span>
                <span className="font-semibold text-rose-600">-{sym}{prof.expense.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="text-right border-l border-indigo-200/80 pl-3">
                <span className="text-[10px] text-slate-400 block uppercase">{isTr ? "Net Kâr / Zarar" : "Net P&L"}</span>
                <span className={`font-semibold text-sm ${isProfit ? "text-emerald-700" : "text-rose-700"}`}>
                  {prof.net < 0 ? "-" : "+"}{sym}{Math.abs(prof.net).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex items-center gap-1.5 pl-2">
                <button
                  type="button"
                  onClick={() => handleOpenCreateModal(selectedPropertyFilter)}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-medium flex items-center gap-1 shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isTr ? "Gelir/Gider Ekle" : "Add Entry"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPropertyFilter("all")}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                  title={isTr ? "Filtreyi Kaldır" : "Clear Filter"}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 5. Statement Ledger Table & Compact Single-Row Filter Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 shadow-xs space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-slate-100 text-xs" data-dropdown-root>
          <div className={`grid ${isPortfolioSector ? "grid-cols-4" : "grid-cols-3"} sm:flex sm:items-center gap-1 sm:gap-1.5 w-full sm:w-auto relative`}>
            {isPortfolioSector && (
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(prev => prev === "filter_property" ? null : "filter_property")}
                  className={`w-full sm:w-auto sm:max-w-[160px] px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10.5px] sm:text-xs font-medium flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                    selectedPropertyFilter !== "all"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-indigo-50/70 border-indigo-200 text-indigo-900 hover:bg-indigo-100/70"
                  }`}
                >
                  <span className="truncate">
                    {selectedPropertyFilter === "all"
                      ? (isTr ? (activeAutomotive ? "Araçlar" : "Portföyler") : "Portfolio")
                      : (() => {
                          const found = properties.find(p => String(p.id) === String(selectedPropertyFilter)) || vehicles.find(v => String(v.id) === String(selectedPropertyFilter));
                          if (!found) return isTr ? "Portföy" : "Portfolio";
                          if (activeAutomotive) return found.plate || `${found.brand || ""} ${found.model || ""}`;
                          return found.reference_no ? `#${found.reference_no}` : found.title;
                        })()}
                  </span>
                  <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
                </button>

                {openDropdown === "filter_property" && (
                  <div className="absolute left-0 top-full mt-1 z-40 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl p-1 max-h-60 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPropertyFilter("all");
                        setOpenDropdown(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        selectedPropertyFilter === "all"
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isTr ? (activeAutomotive ? "Araçlar (Hepsi)" : "Portföyler (Hepsi)") : "Portfolio (All)"}
                    </button>
                    {(activeAutomotive ? vehicles : properties).map((p: any) => {
                      const isSel = String(selectedPropertyFilter) === String(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPropertyFilter(String(p.id));
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer border-t border-slate-50 ${
                            isSel ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <div className="line-clamp-2 text-[11px] leading-snug font-medium break-words">
                            {activeAutomotive ? (
                              `${p.plate || ""} - ${p.brand || ""} ${p.model || ""}`
                            ) : (
                              <>
                                {p.reference_no ? <span className={`font-mono font-semibold mr-1 ${isSel ? "text-indigo-200" : "text-indigo-600"}`}>#{p.reference_no}</span> : null}
                                {p.title}
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. Ödeme Tipi Custom Dropdown */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setOpenDropdown(prev => prev === "filter_method" ? null : "filter_method")}
                className={`w-full sm:w-auto px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10.5px] sm:text-xs font-medium flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                  methodFilter !== "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">
                  {methodFilter === "all"
                    ? (isTr ? "Ödeme Tipi" : "Method")
                    : methodFilter === "cash"
                    ? (isTr ? "Nakit" : "Cash")
                    : methodFilter === "bank_transfer"
                    ? (isTr ? "Havale/EFT" : "Bank")
                    : methodFilter === "credit_card"
                    ? (isTr ? "Kredi Kartı" : "Card")
                    : methodFilter === "marketplace_vault"
                    ? (isTr ? "Pazaryeri" : "Marketplace")
                    : (isTr ? "Çek/Senet" : "Check")}
                </span>
                <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
              </button>

              {openDropdown === "filter_method" && (
                <div className="absolute left-0 top-full mt-1 z-40 w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-1">
                  {[
                    { id: "all", label: isTr ? "Ödeme Tipi (Hepsi)" : "Method (All)" },
                    { id: "cash", label: isTr ? "💵 Nakit Kasa" : "Cash" },
                    { id: "bank_transfer", label: isTr ? "🏦 Banka Havale / EFT" : "Bank Transfer" },
                    { id: "credit_card", label: isTr ? "💳 Kredi Kartı" : "Credit Card" },
                    { id: "check_promissory", label: isTr ? "📝 Çek / Senet" : "Check / Note" },
                    ...(isShopLPSector ? [{ id: "marketplace_vault", label: isTr ? "🛒 Pazaryeri Kasası" : "Marketplace Vault" }] : [])
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        markUserTouchedVaultSelection();
                        setMethodFilter(opt.id);
                        if (opt.id !== "cash") setSelectedCashCurrencies([]);
                        if (opt.id !== "all" && selectedAccountIds.length > 0) {
                          setSelectedAccountIds(prev =>
                            prev.filter(id => {
                              const acc = accounts.find(a => String(a.id) === id);
                              if (!acc) return false;
                              if (opt.id === "bank_transfer") return acc.account_type === "bank";
                              if (opt.id === "credit_card") return acc.account_type === "credit_card";
                              if (opt.id === "marketplace_vault") return isMarketplaceAccount(acc);
                              return false;
                            })
                          );
                        }
                        setOpenDropdown(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                        methodFilter === opt.id
                          ? "bg-indigo-50 text-indigo-700 font-semibold"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Türler Custom Dropdown */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setOpenDropdown(prev => prev === "filter_type" ? null : "filter_type")}
                className={`w-full sm:w-auto px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10.5px] sm:text-xs font-medium flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                  typeFilter !== "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">
                  {typeFilter === "all"
                    ? (isTr ? "Türler" : "Types")
                    : typeFilter === "income"
                    ? (isTr ? "Gelir (+)" : "Income")
                    : (isTr ? "Gider (-)" : "Expense")}
                </span>
                <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
              </button>

              {openDropdown === "filter_type" && (
                <div className="absolute right-0 sm:left-0 top-full mt-1 z-40 w-40 bg-white border border-slate-200 rounded-xl shadow-xl p-1">
                  {[
                    { id: "all", label: isTr ? "Türler (Hepsi)" : "Types (All)" },
                    { id: "income", label: isTr ? "Gelir (+)" : "Income (+)" },
                    { id: "expense", label: isTr ? "Gider (-)" : "Expense (-)" }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTypeFilter(opt.id as any);
                        setCategoryFilter("all");
                        setOpenDropdown(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                        typeFilter === opt.id
                          ? "bg-indigo-50 text-indigo-700 font-semibold"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Kategoriler Single-Line Optimized Custom Dropdown */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setOpenDropdown(prev => prev === "filter_category" ? null : "filter_category")}
                className={`w-full sm:w-auto sm:max-w-[150px] px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10.5px] sm:text-xs font-medium flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                  categoryFilter !== "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">
                  {categoryFilter === "all"
                    ? (isTr ? "Kategoriler" : "Categories")
                    : [...categories.income, ...categories.expense].find(c => c.id === categoryFilter)?.label || (isTr ? "Kategoriler" : "Categories")}
                </span>
                <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
              </button>

              {openDropdown === "filter_category" && (
                <div className="absolute right-0 sm:left-0 top-full mt-1 z-40 w-64 sm:w-72 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-xl shadow-xl p-1 max-h-64 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("all");
                      setOpenDropdown(null);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-[10.5px] sm:text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
                      categoryFilter === "all"
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {isTr ? "Kategoriler (Hepsi)" : "Categories (All)"}
                  </button>

                  {(typeFilter === "all" || typeFilter === "income") && (
                    <div className="mt-1">
                      <div className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50/60 rounded">
                        {isTr ? "Gelirler" : "Incomes"}
                      </div>
                      {categories.income.map(c => (
                        <button
                          key={`inc-${c.id}`}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(c.id);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-[10.5px] sm:text-[11px] leading-tight font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                            categoryFilter === c.id
                              ? "bg-indigo-600 text-white font-semibold"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {(typeFilter === "all" || typeFilter === "expense") && (
                    <div className="mt-1">
                      <div className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50/60 rounded">
                        {isTr ? "Giderler" : "Expenses"}
                      </div>
                      {categories.expense.map(c => (
                        <button
                          key={`exp-${c.id}`}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(c.id);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-[10.5px] sm:text-[11px] leading-tight font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                            categoryFilter === c.id
                              ? "bg-indigo-600 text-white font-semibold"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 5. Gider Yeri Filtresi + Otomatik Eşleştirme */}
            <div className="flex items-center gap-1 min-w-0">
              <select
                value={expenseCenterFilter}
                onChange={(e) => setExpenseCenterFilter(e.target.value)}
                className={`max-w-[155px] px-2 py-1 rounded-lg border text-[10.5px] sm:text-xs font-medium cursor-pointer outline-none transition-colors ${
                  expenseCenterFilter !== "all"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
                title={isTr ? "Gider Yerine Göre Filtrele (Alış Faturalarıyla Ortak)" : "Filter by Expense Center"}
              >
                <option value="all" className="bg-white text-slate-800">{isTr ? "Gider Yeri: Tümü" : "Expense Center: All"}</option>
                {expenseCenters.map((ec) => (
                  <option key={ec.key} value={ec.key} className="bg-white text-slate-800">{ec.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={autoMatchingCenters}
                onClick={handleAutoMatchCenters}
                title={isTr ? "Tanımlı kurallara göre gider yerlerini faturalar ve kasa hareketleriyle otomatik eşleştir" : "Auto-match expense centers"}
                className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Sparkles className={`w-3.5 h-3.5 ${autoMatchingCenters ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-44">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder={isPortfolioSector ? (isTr ? "Ara (başlık, portföy, kişi)..." : "Search...") : (isTr ? "Ara (başlık, kişi, belge)..." : "Search...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
            />
          </div>
        </div>

        {/* High Density Statement Table */}
        <div className="overflow-x-auto">
          {loadingFinances ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-xs text-slate-500">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
              <span>{isTr ? "Kasa hareketleri yükleniyor..." : "Loading statement..."}</span>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-slate-400">
              <Wallet className="w-8 h-8 text-slate-300 stroke-[1.5]" />
              <div className="text-xs font-semibold text-slate-600">
                {isTr ? "Kriterlere uygun kasa hareketi bulunamadı" : "No transactions found"}
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{isTr ? "TARİH / BELGE" : "DATE / REF"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{isPortfolioSector ? (isTr ? "İŞLEM BAŞLIĞI / İLAN / CARİ" : "TITLE / LISTING") : (isTr ? "İŞLEM BAŞLIĞI / CARİ" : "TITLE / CONTACT")}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{isTr ? "KATEGORİ & HESAP" : "CATEGORY & ACCOUNT"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider text-center">{isTr ? "DÖVİZ" : "CUR"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-emerald-700 uppercase tracking-wider text-right">{isTr ? "GİRİŞ (GELİR +)" : "CREDIT (+)"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-rose-700 uppercase tracking-wider text-right">{isTr ? "ÇIKIŞ (GİDER -)" : "DEBIT (-)"}</th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-700 uppercase tracking-wider text-right">
                    {selectedAccountIds.length > 0 && selectedCashCurrencies.length === 0
                      ? (isTr ? "HESAP BAKİYESİ" : "ACCOUNT BALANCE")
                      : (selectedCashCurrencies.length > 0 && selectedAccountIds.length === 0) || (methodFilter === "cash" && selectedAccountIds.length === 0)
                      ? (isTr ? "KASA BAKİYESİ" : "CASH BALANCE")
                      : (methodFilter !== "all" || typeFilter !== "all" || categoryFilter !== "all" || expenseCenterFilter !== "all" || selectedPropertyFilter !== "all" || searchQuery)
                      ? (isTr ? "DÖNEM BAKİYESİ" : "NET BALANCE")
                      : (isTr ? "HESAP / KASA BAKİYESİ" : "BALANCE")}
                  </th>
                  <th className="py-2 px-2.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider text-center w-20">{isTr ? "İŞLEM" : "ACTION"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedTransactions.map((t) => {
                  const sym = getCurrencySymbol(t.currency);
                  const isIncome = t.type === "income";
                  const dateStr = t.date ? new Date(t.date).toLocaleDateString(isTr ? "tr-TR" : "en-US", { year: "numeric", month: "2-digit", day: "2-digit" }) : "-";
                  const cleanPropTitle = t.property_title && t.property_title.trim() !== "-" ? t.property_title.trim() : null;
                  const isNegativeRunning = t.runningBalance < 0;

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2 px-2.5 whitespace-nowrap align-top">
                        <div className="font-medium text-slate-800">{dateStr}</div>
                        {t.reference_no && (
                          <div className="text-[10px] text-slate-400 flex items-center gap-0.5 mt-0.5">
                            <Receipt className="w-2.5 h-2.5" />
                            <span>#{t.reference_no}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-2.5 align-top">
                        <div className="space-y-0.5 max-w-sm">
                          <div className="font-semibold text-slate-800">{t.title}</div>
                          <div className="flex flex-wrap items-center gap-1">
                            {t.contact_name && (
                              <span className="text-[10px] text-slate-600 bg-slate-100 rounded px-1.5 py-0.2 inline-flex items-center gap-0.5">
                                <User className="w-2.5 h-2.5 text-slate-400" />
                                {t.contact_name}
                              </span>
                            )}
                            {isPortfolioSector && cleanPropTitle && (
                              <button
                                type="button"
                                onClick={() => setSelectedPropertyFilter(String(t.property_id))}
                                className="text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded px-1.5 py-0.2 inline-flex items-center gap-0.5 truncate max-w-[200px] cursor-pointer"
                                title={isTr ? "Bu portföyün kâr/zararını filtrele" : "Filter by property"}
                              >
                                <Building2 className="w-2.5 h-2.5 shrink-0" />
                                {cleanPropTitle}
                              </button>
                            )}
                          </div>
                          {t.description && (
                            <div className="text-[10px] text-slate-400 line-clamp-1">
                              {t.description}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-2 px-2.5 align-top whitespace-nowrap">
                        <div className="space-y-0.5">
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium whitespace-nowrap ${
                            t.category === "transfer"
                              ? "bg-indigo-50 text-indigo-700"
                              : isIncome ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                          }`}>
                            <span className={`w-1 h-1 rounded-full shrink-0 ${
                              t.category === "transfer"
                                ? "bg-indigo-500"
                                : isIncome ? "bg-emerald-500" : "bg-rose-500"
                            }`}></span>
                            {getCategoryLabel(t.type, t.category)}
                          </span>

                          {t.expense_center && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap ml-1">
                              <Tag className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                              {getExpenseCenterLabel(t.expense_center)}
                            </span>
                          )}

                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            {normalizePaymentMethod(t.payment_method) === "bank_transfer" ? (
                              <Landmark className="w-2.5 h-2.5 text-slate-400" />
                            ) : normalizePaymentMethod(t.payment_method) === "credit_card" ? (
                              <CreditCard className="w-2.5 h-2.5 text-slate-400" />
                            ) : normalizePaymentMethod(t.payment_method) === "check_promissory" ? (
                              <FileCheck2 className="w-2.5 h-2.5 text-slate-400" />
                            ) : normalizePaymentMethod(t.payment_method) === "marketplace_vault" ? (
                              <Store className="w-2.5 h-2.5 text-amber-600" />
                            ) : (
                              <Wallet className="w-2.5 h-2.5 text-slate-400" />
                            )}
                            <span className="truncate max-w-[160px]">{getResolvedAccountName(t)}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                        <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium text-[10px]">
                          {t.currency}
                        </span>
                      </td>

                      <td className="py-2 px-2.5 text-right align-top whitespace-nowrap">
                        {isIncome ? (
                          <span className="font-semibold text-emerald-600">
                            +{sym}{Number(t.amount).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">—</span>
                        )}
                      </td>

                      <td className="py-2 px-2.5 text-right align-top whitespace-nowrap">
                        {!isIncome ? (
                          <span className="font-semibold text-rose-600">
                            -{sym}{Number(t.amount).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">—</span>
                        )}
                      </td>

                      <td className="py-2 px-2.5 text-right align-top whitespace-nowrap">
                        <span className={`font-semibold px-1.5 py-0.5 rounded ${
                          isNegativeRunning ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-800"
                        }`}>
                          {isNegativeRunning ? "-" : ""}{sym}{Math.abs(t.runningBalance).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                        {confirmDeleteId === t.id ? (
                          <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded p-0.5">
                            <button
                              type="button"
                              onClick={() => handleDelete(t.id)}
                              className="px-1 py-0.5 bg-rose-600 text-white rounded text-[10px] font-medium hover:bg-rose-700"
                              title={isTr ? "Silmeyi Onayla" : "Confirm"}
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1 py-0.5 text-slate-600 hover:bg-slate-200 rounded text-[10px]"
                              title={isTr ? "İptal" : "Cancel"}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-0.5">
                            {isIncome && (
                              <button
                                type="button"
                                onClick={() => handlePrintReceipt(t)}
                                className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                title={isTr ? "Tahsilat / Komisyon Makbuzu Yazdır" : "Print Receipt"}
                              >
                                <FileText className="w-3 h-3 text-emerald-600" />
                              </button>
                            )}
                            {!isViewer && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(t)}
                                  className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                  title={isTr ? "Düzenle" : "Edit"}
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(t.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                  title={isTr ? "Sil" : "Delete"}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Statement Summary Footer per Currency */}
              <tfoot className="bg-slate-900 text-white">
                {Object.entries(filteredTotalsByCurrency).map(([cur, tot]) => {
                  const sym = getCurrencySymbol(cur);
                  const matchingSelectedAccounts = selectedAccountIds
                    .map(id => statementAnalysis.summaryByAccount[id])
                    .filter((s): s is NonNullable<typeof s> => Boolean(s) && s.currency.toUpperCase() === cur.toUpperCase());
                  const includesCashCur = selectedCashCurrencies.includes(cur.toUpperCase()) || (methodFilter === "cash" && selectedAccountIds.length === 0);
                  let closingBal = tot.net;
                  if (matchingSelectedAccounts.length > 0 || includesCashCur) {
                    closingBal = 0;
                    if (includesCashCur) {
                      closingBal += statementAnalysis.summaryByCurrency[cur.toUpperCase()]?.closingBalance ?? 0;
                    }
                    matchingSelectedAccounts.forEach(s => {
                      closingBal += s.closingBalance;
                    });
                  }
                  return (
                    <tr key={`foot-${cur}`} className="border-t border-slate-800 text-[11px]">
                      <td colSpan={3} className="py-2 px-2.5 font-medium text-slate-300">
                        {cur} {isTr ? "Dönem Toplamı" : "Total"} ({tot.count} {isTr ? "işlem" : "tx"})
                      </td>
                      <td className="py-2 px-2.5 text-center font-medium text-indigo-300">{cur}</td>
                      <td className="py-2 px-2.5 text-right font-semibold text-emerald-400">
                        +{sym}{tot.income.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 px-2.5 text-right font-semibold text-rose-400">
                        -{sym}{tot.expense.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 px-2.5 text-right font-semibold text-white">
                        {closingBal < 0 ? "-" : ""}{sym}{Math.abs(closingBal).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 px-2.5"></td>
                    </tr>
                  );
                })}
              </tfoot>
            </table>
          )}
        </div>

        {/* Pagination Bar (Max 25 Records Per Page) */}
        {!loadingFinances && filteredTransactions.length > 0 && (() => {
          const startRow = (safeCurrentPage - 1) * ledgerPageSize + 1;
          const endRow = Math.min(safeCurrentPage * ledgerPageSize, filteredTransactions.length);
          const pageItems: Array<number | "..."> = [];
          if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pageItems.push(i);
          } else {
            pageItems.push(1);
            if (safeCurrentPage > 3) pageItems.push("...");
            const from = Math.max(2, safeCurrentPage - 1);
            const to = Math.min(totalPages - 1, safeCurrentPage + 1);
            for (let i = from; i <= to; i++) pageItems.push(i);
            if (safeCurrentPage < totalPages - 2) pageItems.push("...");
            pageItems.push(totalPages);
          }

          return (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              <div>
                {isTr
                  ? `Gösterilen: ${startRow}–${endRow} / ${filteredTransactions.length} kayıt`
                  : `Showing ${startRow}–${endRow} of ${filteredTransactions.length} records`}
                {totalPages > 1 && (
                  <span className="ml-1.5 text-slate-400">
                    ({isTr ? "Sayfa" : "Page"} {safeCurrentPage} / {totalPages})
                  </span>
                )}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeCurrentPage <= 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    <span>{isTr ? "Önceki" : "Prev"}</span>
                  </button>

                  {pageItems.map((item, idx) =>
                    item === "..." ? (
                      <span key={`dots-${idx}`} className="px-1.5 text-slate-400 select-none">…</span>
                    ) : (
                      <button
                        key={`pg-${item}`}
                        type="button"
                        onClick={() => setCurrentPage(item)}
                        className={`min-w-[26px] px-1.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          safeCurrentPage === item
                            ? "bg-indigo-600 text-white shadow-2xs"
                            : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={safeCurrentPage >= totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span>{isTr ? "Sonraki" : "Next"}</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </>
  );
}
