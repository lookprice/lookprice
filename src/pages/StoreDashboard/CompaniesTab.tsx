import React, { useState, useDeferredValue, useEffect, useCallback, useMemo } from "react";
import { normalizeSearch } from "../../lib/searchUtils";
import { api } from "../../services/api";
import { translations } from "../../translations";
import { useLanguage } from "../../contexts/LanguageContext";
import {
  readLocalReconciliations,
  buildCompanyReconciliationObject,
  RecentlyCreatedRecon,
} from "./companies/reconciliationHelpers";
import { CompaniesTableSection } from "./companies/CompaniesTableSection";
import { ReconciliationHistoryModal } from "./companies/ReconciliationHistoryModal";

interface CompaniesTabProps {
  companies: any[];
  isViewer: boolean;
  onViewTransactions: (company: any) => void;
  onEdit: (company: any) => void;
  onDelete: (id: any) => void;
  onExportReport: () => void;
  includeZero: boolean;
  onIncludeZeroChange: (val: boolean) => void;
  defaultCurrency?: string;
  branding?: any;
  onNewCompany?: () => void;
  onRefresh?: () => void;
  initialOpenRecon?: boolean;
  initialReconFilter?: "all" | "confirmed" | "disputed" | "pending";
}

const CompaniesTab = ({
  companies,
  isViewer,
  onViewTransactions,
  onEdit,
  onDelete,
  onExportReport,
  includeZero,
  onIncludeZeroChange,
  defaultCurrency = "TRY",
  branding,
  onNewCompany,
  onRefresh,
  initialOpenRecon,
  initialReconFilter,
}: CompaniesTabProps) => {
  const { lang } = useLanguage();
  const t = translations[lang].dashboard;
  const isTr = lang === "tr";
  const storeId = companies[0]?.store_id || branding?.id || 1;
  const [search, setSearch] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlQ = urlParams.get("q") || urlParams.get("search");
      if (urlQ) return urlQ;
      const sId = companies[0]?.store_id || branding?.id || 1;
      return localStorage.getItem(`companies_search_${sId}`) || "";
    } catch {
      return "";
    }
  });
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);
  const itemsPerPage = 15;
  const [showMobileToolbarMenu, setShowMobileToolbarMenu] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | number | null>(null);

  useEffect(() => {
    const handleClickOutside = () => {
      setOpenRowMenuId(null);
      setShowMobileToolbarMenu(false);
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    try {
      if (search) {
        localStorage.setItem(`companies_search_${storeId}`, search);
      } else {
        localStorage.removeItem(`companies_search_${storeId}`);
      }
    } catch {}
  }, [search, storeId]);

  const [showReconHistory, setShowReconHistory] = useState(false);
  const [reconViewMode, setReconViewMode] = useState<"active" | "archived">("active");
  const [reconStatusFilter, setReconStatusFilter] = useState<
    "all" | "confirmed" | "disputed" | "pending"
  >("all");
  const [reconCompanyFilter, setReconCompanyFilter] = useState<string>("ALL");
  const [reconPeriodFilter, setReconPeriodFilter] = useState<string>("ALL");
  const [reconSearch, setReconSearch] = useState<string>("");
  const [isLoadingRecons, setIsLoadingRecons] = useState<boolean>(false);
  const [editingDisputeId, setEditingDisputeId] = useState<number | string | null>(null);
  const [editingDisputeText, setEditingDisputeText] = useState<string>("");
  const [selectedReconDetail, setSelectedReconDetail] = useState<any | null>(null);
  const [recentlyCreatedRecon, setRecentlyCreatedRecon] = useState<RecentlyCreatedRecon | null>(
    null
  );
  const [copiedBannerLink, setCopiedBannerLink] = useState<boolean>(false);

  useEffect(() => {
    if (initialOpenRecon) {
      setShowReconHistory(true);
      if (initialReconFilter) {
        setReconStatusFilter(initialReconFilter);
      }
    }
  }, [initialOpenRecon, initialReconFilter]);

  const getLocalReconciliations = useCallback(
    () => readLocalReconciliations(storeId),
    [storeId]
  );

  const [reconciliations, setReconciliations] = useState<any[]>(() => getLocalReconciliations());

  const syncAndLoadReconciliations = useCallback(async () => {
    setIsLoadingRecons(true);
    try {
      const localItems = getLocalReconciliations();
      let serverItems: any[] = [];

      if (localItems.length > 0) {
        const syncRes = await api.syncReconciliations(localItems, storeId);
        if (syncRes && Array.isArray(syncRes.reconciliations)) {
          serverItems = syncRes.reconciliations;
        }
      } else {
        const listRes = await api.getReconciliations(storeId);
        if (listRes && Array.isArray(listRes.reconciliations)) {
          serverItems = listRes.reconciliations;
        }
      }

      if (serverItems.length > 0) {
        setReconciliations(serverItems);
        try {
          localStorage.setItem(`storeReconciliations_${storeId}`, JSON.stringify(serverItems));
        } catch {
          // ignore storage quota
        }
      } else if (localItems.length > 0) {
        setReconciliations(localItems);
      }
    } catch (e) {
      console.error("Failed to sync/load reconciliations from server:", e);
      setReconciliations(getLocalReconciliations());
    } finally {
      setIsLoadingRecons(false);
    }
  }, [storeId, getLocalReconciliations]);

  useEffect(() => {
    syncAndLoadReconciliations();
  }, [syncAndLoadReconciliations]);

  const openReconWithPayload = useCallback(
    (r: any, link: string) => {
      setReconciliations((prev) => {
        const filtered = prev.filter((item) => String(item.id) !== String(r.id));
        return [r, ...filtered];
      });
      setReconViewMode("active");
      setReconStatusFilter("all");
      setReconCompanyFilter("ALL");
      setReconPeriodFilter("ALL");
      setSelectedReconDetail(r);
      setRecentlyCreatedRecon({
        id: r.id,
        link,
        companyTitle: r.companyTitle || "",
        periodMonthName: r.periodMonthName || "",
        balance: Number(r.balance || 0),
        currency: r.currency || defaultCurrency || "TRY",
      });
      setShowReconHistory(true);
      syncAndLoadReconciliations();
    },
    [defaultCurrency, syncAndLoadReconciliations]
  );

  useEffect(() => {
    const handleOpenReconCenter = (ev: any) => {
      const detail = ev?.detail;
      if (detail && detail.reconObj) {
        const r = detail.reconObj;
        const link = detail.link || `${window.location.origin}/reconciliation/${r.id}`;
        openReconWithPayload(r, link);
      } else {
        setShowReconHistory(true);
        syncAndLoadReconciliations();
      }
    };
    window.addEventListener("open-recon-center", handleOpenReconCenter);
    return () => window.removeEventListener("open-recon-center", handleOpenReconCenter);
  }, [openReconWithPayload, syncAndLoadReconciliations]);

  useEffect(() => {
    try {
      const pendingRaw = sessionStorage.getItem("pendingOpenReconCenter");
      if (pendingRaw) {
        sessionStorage.removeItem("pendingOpenReconCenter");
        const parsed = JSON.parse(pendingRaw);
        if (parsed && parsed.reconObj) {
          const r = parsed.reconObj;
          const link = parsed.link || `${window.location.origin}/reconciliation/${r.id}`;
          openReconWithPayload(r, link);
        }
      }
    } catch {}
  }, [openReconWithPayload]);

  const handleRefreshRecons = () => {
    syncAndLoadReconciliations();
  };

  const handleUpdateReconItem = async (
    reconId: number | string,
    updates: {
      status?: string;
      disputeNote?: string;
      isArchived?: boolean;
      archiveNote?: string;
      notes?: string;
    }
  ) => {
    try {
      setReconciliations((prev) => {
        const next = prev.map((r) =>
          String(r.id) === String(reconId)
            ? {
                ...r,
                ...updates,
                archivedAt:
                  updates.isArchived === true
                    ? new Date().toISOString()
                    : updates.isArchived === false
                      ? null
                      : r.archivedAt,
                updatedAt: new Date().toISOString(),
              }
            : r
        );
        try {
          localStorage.setItem(`storeReconciliations_${storeId}`, JSON.stringify(next));
          const updatedItem = next.find((r) => String(r.id) === String(reconId));
          if (updatedItem) localStorage.setItem(`recon_${reconId}`, JSON.stringify(updatedItem));
        } catch {}
        return next;
      });

      const res = await api.updateReconciliation(reconId, updates, storeId);
      if (res && res.reconciliation) {
        setReconciliations((prev) => {
          const next = prev.map((r) =>
            String(r.id) === String(reconId) ? res.reconciliation : r
          );
          try {
            localStorage.setItem(`storeReconciliations_${storeId}`, JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    } catch (e) {
      console.error("Failed to update reconciliation:", e);
    }
  };

  const handleBulkArchiveCompleted = async (onlyConfirmed = true) => {
    const targetList = reconciliations.filter(
      (r) =>
        !r.isArchived &&
        (onlyConfirmed
          ? r.status === "confirmed"
          : r.status === "confirmed" || r.status === "disputed")
    );
    if (targetList.length === 0) {
      alert(
        isTr
          ? "Arşivlenecek tamamlanmış (onaylı) mutabakat kaydı bulunamadı."
          : "No completed reconciliations found to archive."
      );
      return;
    }
    try {
      setIsLoadingRecons(true);
      const ids = targetList.map((r) => r.id);
      await api.bulkArchiveReconciliations({ ids, onlyConfirmed }, storeId);
      await syncAndLoadReconciliations();
    } catch (e) {
      console.error("Error bulk archiving:", e);
    } finally {
      setIsLoadingRecons(false);
    }
  };

  const reconPeriods = useMemo(() => {
    const set = new Set<string>();
    reconciliations.forEach((r) => {
      if (r.periodMonthName) set.add(r.periodMonthName);
    });
    return Array.from(set);
  }, [reconciliations]);

  const reconCompaniesList = useMemo(() => {
    const map = new Map<
      string,
      {
        title: string;
        count: number;
        archivedCount: number;
        confirmedCount: number;
        disputedCount: number;
        pendingCount: number;
      }
    >();
    reconciliations.forEach((r) => {
      const key = (r.companyTitle || "Bilinmeyen Cari").trim();
      const existing = map.get(key) || {
        title: key,
        count: 0,
        archivedCount: 0,
        confirmedCount: 0,
        disputedCount: 0,
        pendingCount: 0,
      };
      existing.count += 1;
      if (r.isArchived) existing.archivedCount += 1;
      const st = r.status || "pending";
      if (st === "confirmed") existing.confirmedCount += 1;
      else if (st === "disputed") existing.disputedCount += 1;
      else existing.pendingCount += 1;
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [reconciliations]);

  const filteredReconciliations = useMemo(() => {
    return reconciliations.filter((r) => {
      const isArch = Boolean(r.isArchived);
      if (reconViewMode === "active" && isArch) return false;
      if (reconViewMode === "archived" && !isArch) return false;

      const st = r.status || "pending";
      if (reconStatusFilter !== "all" && st !== reconStatusFilter) return false;

      if (reconCompanyFilter !== "ALL" && (r.companyTitle || "").trim() !== reconCompanyFilter)
        return false;
      if (reconPeriodFilter !== "ALL" && (r.periodMonthName || "") !== reconPeriodFilter)
        return false;

      if (reconSearch.trim()) {
        const q = normalizeSearch(reconSearch);
        const matchTitle = normalizeSearch(r.companyTitle || "").includes(q);
        const matchTax = String(r.taxNumber || "").includes(q);
        const matchId = String(r.id || "").includes(q);
        const matchPeriod = normalizeSearch(r.periodMonthName || "").includes(q);
        const matchNote = normalizeSearch(r.disputeNote || "").includes(q);
        if (!matchTitle && !matchTax && !matchId && !matchPeriod && !matchNote) return false;
      }
      return true;
    });
  }, [
    reconciliations,
    reconViewMode,
    reconStatusFilter,
    reconCompanyFilter,
    reconPeriodFilter,
    reconSearch,
  ]);

  const reconStats = useMemo(() => {
    const scopeList = reconciliations.filter((r) =>
      reconViewMode === "archived" ? Boolean(r.isArchived) : !r.isArchived
    );
    const total = scopeList.length;
    const confirmed = scopeList.filter((r) => r.status === "confirmed").length;
    const disputed = scopeList.filter((r) => r.status === "disputed").length;
    const pending = scopeList.filter((r) => !r.status || r.status === "pending").length;
    const totalArchived = reconciliations.filter((r) => Boolean(r.isArchived)).length;
    const totalActive = reconciliations.filter((r) => !r.isArchived).length;
    return { total, confirmed, disputed, pending, totalArchived, totalActive };
  }, [reconciliations, reconViewMode]);

  const [isMerging, setIsMerging] = useState(false);
  const handleMergeDuplicates = async () => {
    if (
      !window.confirm(
        isTr
          ? "Aynı Vergi Kimlik Numarası (VKN/TCKN) veya eşleşen unvana sahip mükerrer cari hesaplar tek bir ana cari kartı altında birleştirilecek, tüm faturalar ve hesap hareketleri konsolide edilecektir. Onaylıyor musunuz?"
          : "Duplicate accounts sharing the same Tax ID (VKN/TCKN) or title will be consolidated into a single primary account with all invoices and transactions merged. Proceed?"
      )
    ) {
      return;
    }
    try {
      setIsMerging(true);
      const res: any = await api.mergeDuplicateCompanies(storeId);
      if (res && res.success) {
        if (res.mergedCount > 0) {
          alert(
            isTr
              ? `İşlem tamamlandı! ${res.mergedCount} adet mükerrer cari hesap başarıyla tekilleştirildi ve tüm hareketleri konsolide edildi.`
              : `Consolidation complete! Successfully merged ${res.mergedCount} duplicate accounts.`
          );
        } else {
          alert(
            isTr
              ? "Mükerrer cari hesap bulunamadı. Tüm VKN/TCKN ve unvan kayıtlarınız tekil ve düzenlidir."
              : "No duplicate accounts found. All accounts and Tax IDs are unique."
          );
        }
      }
      onRefresh?.();
    } catch (e: any) {
      console.error("Merge error:", e);
      alert(
        isTr
          ? `Birleştirme hatası: ${e.message || "Bilinmeyen hata"}`
          : `Merge error: ${e.message}`
      );
    } finally {
      setIsMerging(false);
    }
  };

  const filteredCompanies = companies.filter((c) => {
    const searchTerms = normalizeSearch(deferredSearch).split(/\s+/).filter(Boolean);
    const matchesSearch =
      searchTerms.length === 0
        ? true
        : searchTerms.every(
            (term) =>
              normalizeSearch(c.title).includes(term) || (c.tax_number || "").includes(term)
          );

    const hasBalance = Object.values(c.balances || {}).some((bal) => Number(bal) !== 0);

    if (!includeZero && !hasBalance) {
      return false;
    }

    return matchesSearch;
  });

  const paginatedCompanies = filteredCompanies.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );
  const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);

  const handleCreateCompanyReconciliation = async (c: any) => {
    try {
      const curr = defaultCurrency || "TRY";
      const currentStoreId = c.store_id || branding?.id || storeId || 1;

      let allTransactions: any[] = [];
      try {
        const res = await api.getCompanyTransactions(c.id, "", "", currentStoreId);
        allTransactions = res.transactions || res || [];
      } catch (e) {
        console.error("Error fetching transactions for reconciliation:", e);
      }

      const { reconId, periodMonthName, runningBalance, reconObj } =
        buildCompanyReconciliationObject({
          company: c,
          allTransactions,
          curr,
          currentStoreId,
          branding,
          isTr,
        });

      const existing = JSON.parse(
        localStorage.getItem(`storeReconciliations_${currentStoreId}`) || "[]"
      );
      localStorage.setItem(
        `storeReconciliations_${currentStoreId}`,
        JSON.stringify([reconObj, ...existing])
      );
      localStorage.setItem(`recon_${reconId}`, JSON.stringify(reconObj));

      try {
        await api.createReconciliation(reconObj, currentStoreId || 1);
      } catch (dbErr) {
        console.warn("Could not persist reconciliation to DB immediately, cached locally:", dbErr);
      }

      const link = `${window.location.origin}/reconciliation/${reconId}`;
      navigator.clipboard.writeText(link);
      setReconciliations((prev) => [
        reconObj,
        ...prev.filter((item) => String(item.id) !== String(reconId)),
      ]);
      setReconViewMode("active");
      setReconStatusFilter("all");
      setReconCompanyFilter("ALL");
      setReconPeriodFilter("ALL");
      setSelectedReconDetail(reconObj);
      setRecentlyCreatedRecon({
        id: reconId,
        link,
        companyTitle: c.title,
        periodMonthName: periodMonthName,
        balance: runningBalance,
        currency: curr,
      });
      setShowReconHistory(true);
      alert(
        isTr
          ? `🔗 Dijital Mutabakat Linki Oluşturuldu & Panoya Kopyalandı!\n\n${link}\n\nMüşterinize/Tedarikçinize WhatsApp üzerinden ileterek online onay alabilirsiniz. Şimdi "Dijital Mutabakat Geçmişi & Canlı Durum Takibi" ekranına yönlendiriliyorsunuz.`
          : `Digital Reconciliation Link created & copied!\n\n${link}\n\nRedirecting to Digital Reconciliation History & Live Status Tracking.`
      );
      handleRefreshRecons();
    } catch (err) {
      console.error("Failed to create reconciliation link:", err);
      alert(
        isTr
          ? "Mutabakat linki oluşturulurken bir hata oluştu."
          : "Failed to create reconciliation link."
      );
    }
  };

  return (
    <div className="space-y-4">
      <CompaniesTableSection
        t={t}
        isTr={isTr}
        isViewer={isViewer}
        storeId={storeId}
        search={search}
        onSearchChange={setSearch}
        onClearSearch={() => {
          setSearch("");
          try {
            localStorage.removeItem(`companies_search_${storeId}`);
          } catch {}
        }}
        onNewCompany={onNewCompany}
        onOpenReconHistory={() => {
          handleRefreshRecons();
          setShowReconHistory(true);
        }}
        isMerging={isMerging}
        onMergeDuplicates={handleMergeDuplicates}
        onExportReport={onExportReport}
        includeZero={includeZero}
        onIncludeZeroChange={onIncludeZeroChange}
        showMobileToolbarMenu={showMobileToolbarMenu}
        setShowMobileToolbarMenu={setShowMobileToolbarMenu}
        openRowMenuId={openRowMenuId}
        setOpenRowMenuId={setOpenRowMenuId}
        filteredCompanies={filteredCompanies}
        paginatedCompanies={paginatedCompanies}
        page={page}
        totalPages={totalPages}
        setPage={setPage}
        defaultCurrency={defaultCurrency}
        onViewTransactions={onViewTransactions}
        onCreateCompanyReconciliation={handleCreateCompanyReconciliation}
        onEdit={onEdit}
        onDelete={onDelete}
      />

      {showReconHistory && (
        <ReconciliationHistoryModal
          isTr={isTr}
          isViewer={isViewer}
          onClose={() => setShowReconHistory(false)}
          reconViewMode={reconViewMode}
          setReconViewMode={setReconViewMode}
          reconStatusFilter={reconStatusFilter}
          setReconStatusFilter={setReconStatusFilter}
          reconCompanyFilter={reconCompanyFilter}
          setReconCompanyFilter={setReconCompanyFilter}
          reconPeriodFilter={reconPeriodFilter}
          setReconPeriodFilter={setReconPeriodFilter}
          reconSearch={reconSearch}
          setReconSearch={setReconSearch}
          isLoadingRecons={isLoadingRecons}
          onRefreshRecons={handleRefreshRecons}
          reconciliations={reconciliations}
          filteredReconciliations={filteredReconciliations}
          reconPeriods={reconPeriods}
          reconCompaniesList={reconCompaniesList}
          reconStats={reconStats}
          recentlyCreatedRecon={recentlyCreatedRecon}
          setRecentlyCreatedRecon={setRecentlyCreatedRecon}
          copiedBannerLink={copiedBannerLink}
          setCopiedBannerLink={setCopiedBannerLink}
          editingDisputeId={editingDisputeId}
          setEditingDisputeId={setEditingDisputeId}
          editingDisputeText={editingDisputeText}
          setEditingDisputeText={setEditingDisputeText}
          selectedReconDetail={selectedReconDetail}
          setSelectedReconDetail={setSelectedReconDetail}
          onUpdateReconItem={handleUpdateReconItem}
          onBulkArchiveCompleted={handleBulkArchiveCompleted}
        />
      )}
    </div>
  );
};

export default CompaniesTab;
