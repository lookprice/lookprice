import React, { Suspense } from "react";
import { translations } from "@/translations";
import { useLanguage } from "../contexts/LanguageContext";
import ErrorBoundary from "../components/ErrorBoundary";

// Core Dashboard Components
import { SuperAdminStats } from "../components/superadmin/SuperAdminStats";
import { SuperAdminStoresTable } from "../components/superadmin/SuperAdminStoresTable";
import {
  SlideModal,
  AdModal,
  LeadModal,
  EditStoreModal,
  StoreDetailsModal,
  DeleteStoreModal,
  AddStoreModal,
} from "../components/superadmin/SuperAdminModals";
import { SuperAdminHeader } from "../components/superadmin/dashboard/SuperAdminHeader";
import { useSuperAdminDashboard } from "../components/superadmin/dashboard/useSuperAdminDashboard";

// Lazy Secondary SuperAdmin Tabs
const SuperAdminLeads = React.lazy(() =>
  import("../components/superadmin/SuperAdminLeads").then((m) => ({
    default: m.SuperAdminLeads,
  }))
);
const SuperAdminRegistrations = React.lazy(() =>
  import("../components/superadmin/SuperAdminRegistrations").then((m) => ({
    default: m.SuperAdminRegistrations,
  }))
);
const EnrakipsizPortalManager = React.lazy(() =>
  import("../components/superadmin/EnrakipsizPortalManager").then((m) => ({
    default: m.EnrakipsizPortalManager,
  }))
);
const IntegratorHub = React.lazy(() =>
  import("../components/IntegratorHub").then((m) => ({
    default: m.IntegratorHub,
  }))
);
const SuperAdminVideosManager = React.lazy(() =>
  import("../components/superadmin/SuperAdminVideosManager").then((m) => ({
    default: m.SuperAdminVideosManager,
  }))
);
const SuperAdminAuditLogs = React.lazy(() =>
  import("../components/superadmin/SuperAdminAuditLogs").then((m) => ({
    default: m.SuperAdminAuditLogs,
  }))
);
const SuperAdminProfile = React.lazy(() =>
  import("../components/superadmin/SuperAdminProfile").then((m) => ({
    default: m.SuperAdminProfile,
  }))
);
const SuperAdminMarketingHub = React.lazy(() =>
  import("../components/superadmin/SuperAdminMarketingHub").then((m) => ({
    default: m.SuperAdminMarketingHub,
  }))
);
const SuperAdminReferencesPartners = React.lazy(() =>
  import("../components/superadmin/SuperAdminReferencesPartners").then((m) => ({
    default: m.SuperAdminReferencesPartners,
  }))
);
const SuperAdminGlobalAgencyPool = React.lazy(() =>
  import("../components/superadmin/SuperAdminGlobalAgencyPool").then((m) => ({
    default: m.SuperAdminGlobalAgencyPool,
  }))
);
const SuperAdminPharmacyPool = React.lazy(() =>
  import("../components/superadmin/SuperAdminPharmacyPool").then((m) => ({
    default: m.SuperAdminPharmacyPool,
  }))
);

interface SuperAdminDashboardProps {
  token: string;
  onLogout: () => void;
}

export default function SuperAdminDashboard({
  onLogout,
}: SuperAdminDashboardProps) {
  const { lang } = useLanguage();
  const st = translations[lang].superAdmin;
  const vm = useSuperAdminDashboard(lang);
  const safeLeads = Array.isArray(vm.leads) ? vm.leads : [];
  const safeRegistrations = Array.isArray(vm.registrationRequests) ? vm.registrationRequests : [];
  const safeStores = Array.isArray(vm.stores) ? vm.stores : [];

  return (
    <ErrorBoundary lang={lang}>
      <div className="h-full h-[100dvh] max-h-screen max-h-[100dvh] flex flex-col overflow-hidden bg-slate-100/60 font-sans relative operator-compact-layout">
        <SuperAdminHeader
          activeTab={vm.activeTab}
          setActiveTab={vm.setActiveTab}
          requestsBadgeCount={safeLeads.length + safeRegistrations.length}
          registerNewStoreLabel={st.registerNewStore}
          onOpenAddStore={() => vm.setShowAdd(true)}
          onLogout={onLogout}
        />

        <main
          ref={vm.mainScrollRef}
          className="dashboard-scroll-area flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3"
        >
          <div className="max-w-[1440px] mx-auto space-y-3 pb-36">
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm font-medium text-slate-500">
                  Yükleniyor...
                </div>
              }
            >
              {vm.activeTab === "requests" ? (
                <div className="space-y-4">
                  <SuperAdminRegistrations
                    registrationRequests={safeRegistrations}
                    st={st}
                    handleApproveRegistration={vm.handleApproveRegistration}
                    handleRejectRegistration={vm.handleRejectRegistration}
                    handleDeleteRegistrationRequest={
                      vm.handleDeleteRegistrationRequest
                    }
                  />
                  <SuperAdminLeads
                    leads={safeLeads}
                    leadSearchTerm={vm.leadSearchTerm}
                    setLeadSearchTerm={vm.setLeadSearchTerm}
                    leadFilter={vm.leadFilter}
                    setLeadFilter={vm.setLeadFilter}
                    st={st}
                    setSelectedLead={vm.setSelectedLead}
                    handleDeleteLead={vm.handleDeleteLead}
                  />
                </div>
              ) : vm.activeTab === "marketing" ? (
                <SuperAdminMarketingHub lang={lang} />
              ) : vm.activeTab === "references" ? (
                <SuperAdminReferencesPartners />
              ) : vm.activeTab === "agency_pool" ? (
                <SuperAdminGlobalAgencyPool />
              ) : vm.activeTab === "pharmacy_pool" ? (
                <SuperAdminPharmacyPool />
              ) : vm.activeTab === "enrakipsiz" ? (
                <EnrakipsizPortalManager
                  lang={lang}
                  st={st}
                  enrakipsizSettings={vm.enrakipsizSettings}
                  setEnrakipsizSettings={vm.setEnrakipsizSettings}
                  loadingEnrakipsiz={vm.loadingEnrakipsiz}
                  savingSettings={vm.savingSettings}
                  handleSaveSettings={vm.handleSaveSettings}
                  handleSaveStoreFeatured={vm.handleSaveStoreFeatured}
                  savingFeaturedStoreId={vm.savingFeaturedStoreId}
                  featuredSearchTerm={vm.featuredSearchTerm}
                  setFeaturedSearchTerm={vm.setFeaturedSearchTerm}
                  showOnlySponsors={vm.showOnlySponsors}
                  setShowOnlySponsors={vm.setShowOnlySponsors}
                  stores={safeStores}
                />
              ) : vm.activeTab === "videos" ? (
                <SuperAdminVideosManager lang={lang} />
              ) : vm.activeTab === "integrator" ? (
                <IntegratorHub />
              ) : vm.activeTab === "audit" ? (
                <SuperAdminAuditLogs lang={lang} />
              ) : vm.activeTab === "profile" ? (
                <SuperAdminProfile lang={lang} />
              ) : (
                <>
                  <SuperAdminStats
                    stats={vm.stats}
                    stores={safeStores}
                    leadsCount={safeLeads.length}
                    pendingRegistrationsCount={
                      safeRegistrations.filter(
                        (r: any) => r.status === "pending"
                      ).length
                    }
                    onOpenRequestsTab={() => vm.setActiveTab("requests")}
                    activeSegment={vm.storeSegment}
                    onSelectSegment={vm.handleSelectSegment}
                    supabaseStatus={vm.supabaseStatus}
                    checkingSupabase={vm.checkingSupabase}
                    onRefreshSupabaseStatus={() => vm.fetchSupabaseStatus(true)}
                    drive5TBStatus={vm.drive5TBStatus}
                    backingUpDrive5TB={vm.backingUpDrive5TB}
                    archivingDrive5TB={vm.archivingDrive5TB}
                    onConnectDrive5TB={vm.handleConnectDrive5TB}
                    onTriggerDrive5TBBackup={vm.handleTriggerDrive5TBBackup}
                    onTriggerDrive5TBArchive={vm.handleTriggerDrive5TBArchive}
                    st={st}
                  />
                  <SuperAdminStoresTable
                    stores={safeStores}
                    storeSearchTerm={vm.storeSearchTerm}
                    setStoreSearchTerm={vm.setStoreSearchTerm}
                    storeFilter={vm.storeFilter}
                    setStoreFilter={vm.setStoreFilter}
                    exportStoresToExcel={vm.exportStoresToExcel}
                    st={st}
                    setSelectedStore={vm.setSelectedStore}
                    setEditingStore={vm.setEditingStore}
                    setStoreToDelete={vm.setStoreToDelete}
                    onToggleHotel={vm.handleToggleHotel}
                    onToggleBookstore={vm.handleToggleBookstore}
                    onTogglePharmacyPool={vm.handleTogglePharmacyPool}
                    onNavigateToMultiTenancy={() => vm.setActiveTab("dashboard")}
                    activeSegment={vm.storeSegment}
                    onSelectSegment={vm.handleSelectSegment}
                  />
                </>
              )}
            </Suspense>
          </div>
        </main>

        {/* Modals */}
        <SlideModal
          isOpen={vm.showSlideModal}
          onClose={() => vm.setShowSlideModal(false)}
          slide={vm.editingSlide || {}}
          setSlide={vm.setEditingSlide}
          onSave={vm.handleSaveSlide}
        />
        <AdModal
          isOpen={vm.showAdModal}
          onClose={() => vm.setShowAdModal(false)}
          ad={vm.editingAd || {}}
          setAd={vm.setEditingAd}
          onSave={vm.handleSaveAd}
        />
        <LeadModal
          isOpen={!!vm.selectedLead}
          onClose={() => vm.setSelectedLead(null)}
          lead={vm.selectedLead || {}}
          setLead={vm.setSelectedLead}
          onSave={vm.handleUpdateLead}
          st={st}
        />
        <EditStoreModal
          isOpen={!!vm.editingStore}
          onClose={() => vm.setEditingStore(null)}
          store={vm.editingStore || {}}
          setStore={vm.setEditingStore}
          onSave={vm.handleUpdateStore}
          stores={safeStores}
          st={st}
        />
        <StoreDetailsModal
          isOpen={!!vm.selectedStore}
          onClose={() => vm.setSelectedStore(null)}
          store={vm.selectedStore || {}}
          st={st}
        />
        <DeleteStoreModal
          isOpen={!!vm.storeToDelete}
          onClose={() => {
            vm.setStoreToDelete(null);
            vm.setDeletePassword("");
            vm.setDeleteStoreError(null);
          }}
          store={vm.storeToDelete || {}}
          password={vm.deletePassword}
          setPassword={(val) => {
            vm.setDeletePassword(val);
            if (vm.deleteStoreError) vm.setDeleteStoreError(null);
          }}
          onDelete={vm.handleDeleteStore}
          isDeleting={vm.deletingStore}
          errorMessage={vm.deleteStoreError}
        />
        <AddStoreModal
          isOpen={vm.showAdd}
          onClose={() => vm.setShowAdd(false)}
          newStore={vm.newStore}
          setNewStore={vm.setNewStore}
          onSave={vm.handleAddStore}
          stores={vm.stores}
          st={st}
        />
      </div>
    </ErrorBoundary>
  );
}
