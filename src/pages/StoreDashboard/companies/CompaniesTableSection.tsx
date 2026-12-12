import React from "react";
import {
  Plus,
  Search,
  FileText,
  Download,
  Trash2,
  Edit2,
  FileCheck,
  History,
  X,
  Layers,
  MoreVertical,
  ChevronDown,
} from "lucide-react";

interface CompaniesTableSectionProps {
  t: any;
  isTr: boolean;
  isViewer: boolean;
  storeId: number | string;
  search: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  onNewCompany?: () => void;
  onOpenReconHistory: () => void;
  isMerging: boolean;
  onMergeDuplicates: () => void;
  onExportReport: () => void;
  includeZero: boolean;
  onIncludeZeroChange: (val: boolean) => void;
  showMobileToolbarMenu: boolean;
  setShowMobileToolbarMenu: React.Dispatch<React.SetStateAction<boolean>>;
  openRowMenuId: string | number | null;
  setOpenRowMenuId: React.Dispatch<React.SetStateAction<string | number | null>>;
  filteredCompanies: any[];
  paginatedCompanies: any[];
  page: number;
  totalPages: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  defaultCurrency: string;
  onViewTransactions: (company: any) => void;
  onCreateCompanyReconciliation: (company: any) => void;
  onEdit: (company: any) => void;
  onDelete: (id: any) => void;
}

export const CompaniesTableSection: React.FC<CompaniesTableSectionProps> = ({
  t,
  isTr,
  isViewer,
  search,
  onSearchChange,
  onClearSearch,
  onNewCompany,
  onOpenReconHistory,
  isMerging,
  onMergeDuplicates,
  onExportReport,
  includeZero,
  onIncludeZeroChange,
  showMobileToolbarMenu,
  setShowMobileToolbarMenu,
  openRowMenuId,
  setOpenRowMenuId,
  filteredCompanies,
  paginatedCompanies,
  page,
  totalPages,
  setPage,
  defaultCurrency,
  onViewTransactions,
  onCreateCompanyReconciliation,
  onEdit,
  onDelete,
}) => {
  return (
    <>
      {/* Compact Single-Row Toolbar (Desktop) & Collapsible Action Menu (Mobile) */}
      <div className="flex items-center gap-2 bg-slate-50/70 p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-xs relative">
        {/* Expanded Search Input */}
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={
              t.searchCompany ||
              (isTr ? "Cari unvan, yetkili, telefon veya VKN ara..." : "Search company...")
            }
            className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-500/10 focus:border-slate-400 transition-all text-xs sm:text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              title={isTr ? "Aramayı Temizle" : "Clear search"}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Always Visible Primary Button: Yeni Cari */}
        {onNewCompany && !isViewer && (
          <button
            type="button"
            onClick={onNewCompany}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-indigo-600 text-white px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isTr ? "Yeni Cari" : "New Account"}</span>
          </button>
        )}

        {/* Desktop Single-Row Secondary Controls */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenReconHistory}
            className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-2 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-all cursor-pointer whitespace-nowrap"
            title={isTr ? "Mutabakat Geçmişi & Durum Takibi" : "Reconciliation History & Status"}
          >
            <History className="h-3.5 w-3.5" />
            <span>{isTr ? "Mutabakatlar" : "Reconciliations"}</span>
          </button>

          {!isViewer && (
            <button
              type="button"
              onClick={onMergeDuplicates}
              disabled={isMerging}
              className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-2 rounded-xl text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
              title={
                isTr
                  ? "Aynı VKN/TCKN ve unvana sahip mükerrer cari hesapları ve hareketlerini tek bir çatı altında birleştirir"
                  : "Consolidate duplicate accounts with same Tax ID/VKN"
              }
            >
              <Layers className={`h-3.5 w-3.5 text-emerald-600 ${isMerging ? "animate-spin" : ""}`} />
              <span>
                {isMerging
                  ? isTr
                    ? "Birleştiriliyor..."
                    : "Merging..."
                  : isTr
                    ? "Birleştir (VKN)"
                    : "Merge (VKN)"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onExportReport && (onExportReport as any)(filteredCompanies, includeZero)}
            className="flex items-center gap-1.5 bg-white text-slate-700 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>{t.export || (isTr ? "Dışa Aktar" : "Export")}</span>
          </button>

          <label className="flex items-center gap-1.5 cursor-pointer bg-white border border-slate-200 px-2.5 py-2 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900/10 transition-all cursor-pointer"
              checked={includeZero}
              onChange={(e) => onIncludeZeroChange(e.target.checked)}
            />
            <span className="text-[11px] font-semibold text-slate-600">
              {isTr ? "0 Bakiyeler" : "Show 0"}
            </span>
          </label>
        </div>

        {/* Mobile / Tablet Collapsible Dropdown Trigger */}
        <div className="lg:hidden relative shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setShowMobileToolbarMenu((prev) => !prev)}
            className="flex items-center gap-1 bg-white text-slate-700 border border-slate-200 px-2.5 py-2 rounded-xl text-xs font-bold hover:bg-slate-100 transition-all cursor-pointer"
            title={isTr ? "Diğer İşlemler" : "More Actions"}
          >
            <MoreVertical className="h-4 w-4 text-slate-600" />
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-500 transition-transform ${showMobileToolbarMenu ? "rotate-180" : ""}`}
            />
          </button>

          {showMobileToolbarMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 z-40 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setShowMobileToolbarMenu(false);
                  onOpenReconHistory();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors text-left"
              >
                <History className="h-4 w-4 shrink-0" />
                <span>{isTr ? "Mutabakatlar (Durum Takibi)" : "Reconciliations"}</span>
              </button>

              {!isViewer && (
                <button
                  type="button"
                  disabled={isMerging}
                  onClick={() => {
                    setShowMobileToolbarMenu(false);
                    onMergeDuplicates();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 transition-colors text-left"
                >
                  <Layers className="h-4 w-4 shrink-0" />
                  <span>{isTr ? "Mükerrer Birleştir (VKN)" : "Merge Duplicates (VKN)"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowMobileToolbarMenu(false);
                  if (onExportReport) (onExportReport as any)(filteredCompanies, includeZero);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors text-left"
              >
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
                <span>{t.export || (isTr ? "Dışa Aktar (Excel)" : "Export")}</span>
              </button>

              <div className="border-t border-slate-100 pt-1 mt-1">
                <label className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900/10 cursor-pointer"
                    checked={includeZero}
                    onChange={(e) => onIncludeZeroChange(e.target.checked)}
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    {t.showZeroBalance || (isTr ? "Bakiyesi 0 olanları göster" : "Show 0 balances")}
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-visible zebra-border">
        {/* Table View */}
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200">
                <th className="py-3 px-4 sm:px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {t.companyTitle}
                </th>
                <th className="py-3 px-4 sm:px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {t.taxInfo}
                </th>
                <th className="py-3 px-4 sm:px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {t.contactPerson}
                </th>
                <th className="py-3 px-4 sm:px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {t.balance}
                </th>
                <th className="py-3 px-4 sm:px-6 text-xs font-medium text-slate-500 uppercase tracking-wider text-right">
                  {t.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedCompanies.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 text-sm font-medium">
                    {t.noCompanies || "Kayıtlı cari hesap bulunamadı."}
                  </td>
                </tr>
              ) : (
                paginatedCompanies.map((c, rowIdx) => {
                  const isMenuOpen = openRowMenuId === c.id;
                  const openUpwards =
                    rowIdx >= paginatedCompanies.length - 2 && paginatedCompanies.length > 3;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 font-medium text-sm shrink-0 border border-slate-200">
                            {c.title ? c.title.charAt(0).toUpperCase() : "C"}
                          </div>
                          <div>
                            <p
                              className="font-semibold text-slate-900 text-[13px] tracking-tight truncate max-w-[220px]"
                              title={c.title}
                            >
                              {c.title}
                            </p>
                            <p className="text-xs text-slate-500 font-medium">
                              {c.phone || c.email || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 sm:px-6">
                        <p className="text-xs font-medium text-slate-800">{c.tax_office || "-"}</p>
                        <p className="text-xs font-mono text-slate-500">{c.tax_number || "-"}</p>
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-xs font-medium text-slate-700">
                        {c.contact_person || "-"}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {c.balances && Object.keys(c.balances).length > 0 ? (
                            Object.entries(c.balances || {}).map(([currency, bal]) => {
                              const numBal = Number(bal);
                              if (numBal === 0) return null;
                              const isDebt = numBal > 0;
                              return (
                                <div
                                  key={currency}
                                  className={`flex items-center gap-2 pl-3 pr-2 py-1 rounded-lg border transition-all ${
                                    isDebt
                                      ? "bg-rose-50 border-rose-100 text-rose-700"
                                      : "bg-emerald-50 border-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  <div className="flex flex-col items-end leading-none">
                                    <span className="text-xs font-medium font-mono tabular-nums">
                                      {Math.abs(numBal).toLocaleString(isTr ? "tr-TR" : "en-US")}
                                    </span>
                                    <span className="text-[8px] font-medium uppercase tracking-widest opacity-70">
                                      {isDebt ? t.statements.debt : t.statements.credit}
                                    </span>
                                  </div>
                                  <div
                                    className={`px-1.5 py-0.5 rounded md text-[10px] font-medium ${
                                      isDebt ? "bg-rose-600/10" : "bg-emerald-600/10"
                                    }`}
                                  >
                                    {currency.substring(0, 3)}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex items-center gap-2 pl-3 pr-2 py-1 rounded-lg border bg-slate-50 border-slate-100 text-slate-400 opacity-60">
                              <span className="text-xs font-medium font-mono">0</span>
                              <div className="px-1.5 py-0.5 rounded md text-[10px] font-medium bg-slate-200">
                                {defaultCurrency}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                        <div
                          className="inline-flex items-center justify-end gap-1.5 relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Primary Visible Action: Hareketleri Gör */}
                          <button
                            type="button"
                            onClick={() => onViewTransactions(c)}
                            className="p-2 text-indigo-600 bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200/70 rounded-lg transition-all cursor-pointer"
                            title={
                              t.viewTransactions || (isTr ? "Hareketleri Gör" : "View Statement")
                            }
                          >
                            <FileText className="h-4 w-4" />
                          </button>

                          {/* Collapsible Dropdown Trigger for Other Actions (Desktop & Mobile) */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenRowMenuId((prev) => (prev === c.id ? null : c.id))}
                              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                                isMenuOpen
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "text-slate-500 hover:text-slate-800 bg-slate-50/70 hover:bg-slate-100 border-slate-200/70"
                              }`}
                              title={isTr ? "Diğer Seçenekler" : "More Options"}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {isMenuOpen && (
                              <div
                                className={`absolute right-0 ${
                                  openUpwards ? "bottom-full mb-1.5" : "top-full mt-1.5"
                                } w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 z-40 text-left space-y-0.5`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    onCreateCompanyReconciliation(c);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                                >
                                  <FileCheck className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    {isTr ? "Dijital Mutabakat Gönder" : "Send Reconciliation"}
                                  </span>
                                </button>

                                {!isViewer && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null);
                                        onEdit(c);
                                      }}
                                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 transition-colors cursor-pointer"
                                    >
                                      <Edit2 className="h-3.5 w-3.5 shrink-0" />
                                      <span>{t.edit || (isTr ? "Düzenle" : "Edit")}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null);
                                        onDelete(c.id);
                                      }}
                                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                      <span>{t.delete || (isTr ? "Sil" : "Delete")}</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-200 flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">
              {filteredCompanies.length} {t.companies}
            </p>
            <div className="flex items-center space-x-3">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 disabled:opacity-50 hover:bg-slate-50 transition-all cursor-pointer"
              >
                {t.prev}
              </button>
              <div className="text-xs font-medium text-slate-600 tabular-nums">
                {page} <span className="text-slate-300 mx-1">/</span> {totalPages}
              </div>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 disabled:opacity-50 hover:bg-slate-50 transition-all cursor-pointer"
              >
                {t.next}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
