import React, { Suspense } from "react";
import { motion } from "motion/react";
import { api } from "../../../services/api";
import { User } from "../../../types";
import { ShieldAlert, Lock } from "lucide-react";
import { DashboardStaffRole, SectorNavCatalogCategory } from "./buildDashboardNav";
import { canManageModule } from "../../../utils/modulePermissions";
import {
  resolvePurchaseInvoiceProductForModal,
  resolveSalesInvoiceProductForModal,
} from "./dashboardHelpers";

// Lazy Tabs (preserved for minimal initial bundle size)
const ProductsTab = React.lazy(() => import("../ProductsTab"));
const CategoriesTab = React.lazy(() => import("../CategoriesTab"));
const PurchaseInvoices = React.lazy(() => import("../../../components/PurchaseInvoices"));
const SalesInvoices = React.lazy(() => import("../../../components/SalesInvoices"));
const AnalyticsTab = React.lazy(() => import("../AnalyticsTab"));
const PortfolioAnalyticsTab = React.lazy(() => import("../PortfolioAnalyticsTab"));
const PortfolioNotificationsTab = React.lazy(() => import("../PortfolioNotificationsTab").then(m => ({ default: m.PortfolioNotificationsTab })));
const PortfolioWebsiteGeneratorTab = React.lazy(() => import("../PortfolioWebsiteGenerator").then(m => ({ default: m.PortfolioWebsiteGenerator })));
const TeamCrmTab = React.lazy(() => import("../TeamCrmTab").then(m => ({ default: m.TeamCrmTab })));
const RealEstateCrmTab = React.lazy(() => import("../RealEstateCrmTab"));
const QuotationsTab = React.lazy(() => import("../QuotationsTab"));
const CompaniesTab = React.lazy(() => import("../CompaniesTab"));
const PosTab = React.lazy(() => import("../PosTab"));
const FastPosTab = React.lazy(() => import("../../../components/FastPosTab"));
const AuditLogTab = React.lazy(() => import("../../../components/AuditLogTab"));
const SettingsTab = React.lazy(() => import("../SettingsTab"));
const BlogTab = React.lazy(() => import("../BlogTab"));
const ProcurementTab = React.lazy(() => import("../ProcurementTab").then(m => ({ default: m.ProcurementTab })));
const ServiceTab = React.lazy(() => import("../ServiceTab").then(m => ({ default: m.ServiceTab })));
const StockTransferTab = React.lazy(() => import("../StockTransferTab"));
const WarehouseTab = React.lazy(() => import("../warehouse/WarehouseTab"));
const AuthorityTransferTab = React.lazy(() => import("../AuthorityTransferTab"));
const FleetTab = React.lazy(() => import("../FleetTab"));
const MetaIntegrationTab = React.lazy(() => import("../MetaIntegrationTab"));
const GoogleMerchantTab = React.lazy(() => import("../GoogleMerchantTab"));
const RealEstateTab = React.lazy(() => import("../RealEstateTab"));
const RealEstateValuationTab = React.lazy(() => import("../RealEstateValuationTab"));
const RadarAlertsTab = React.lazy(() => import("../RadarAlertsTab").then(m => ({ default: m.RadarAlertsTab })));
const PortfolioFinancesTab = React.lazy(() => import("../PortfolioFinancesTab"));
const SEOTab = React.lazy(() => import("../SEOTab"));
const EWaybillsTab = React.lazy(() => import("../../../components/EWaybillsTab"));
const FaqTab = React.lazy(() => import("../FaqTab"));
const HotelRoomManagement = React.lazy(() => import("../../../components/horeca/HotelRoomManagement").then(m => ({ default: m.HotelRoomManagement })));
const CorporateWebsiteStudioTab = React.lazy(() => import("../CorporateWebsiteStudioTab"));
const DeveloperProjectSuite = React.lazy(() => import("../../../components/developer/DeveloperProjectSuite").then(m => ({ default: m.DeveloperProjectSuite })));
const SettingsDeveloperWebTab = React.lazy(() => import("../settings/SettingsDeveloperWebTab").then(m => ({ default: m.SettingsDeveloperWebTab })));
const HrPersonnelTab = React.lazy(() => import("../HrPersonnelTab"));
const PharmacyPoolTab = React.lazy(() => import("../PharmacyPoolTab"));

export interface DashboardTabContentProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  permittedTabIds: Set<string>;
  sectorCatalog?: SectorNavCatalogCategory[];
  isPending: boolean;
  lang: string;
  isTr: boolean;
  t: any;
  user: User;
  isViewer: boolean;
  branding: any;
  setBranding: React.Dispatch<React.SetStateAction<any>>;
  onBrandingChange: (field: string, value: any) => void;
  handleSaveBranding: (_e?: any, overrideBranding?: any) => Promise<void>;
  savingBranding: boolean;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'favicon' | 'banner') => Promise<void>;
  currentStoreId?: number;
  domainId: string;
  isPortfolio: boolean;
  isRealEstate: boolean;
  isAutomotive: boolean;
  isDeveloperProject: boolean;
  isCafeRestaurant: boolean;
  isHotelModuleActive: boolean;
  isShopLp: boolean;
  isCorporateWebsite: boolean;
  activeStaffRole: DashboardStaffRole;

  // Products & Branches
  products: any[];
  loading: boolean;
  productsError: string | null;
  includeBranches: boolean;
  setIncludeBranches: React.Dispatch<React.SetStateAction<boolean>>;
  branches: any[];
  fetchProductsData: () => Promise<void>;
  fetchData: (isSilent?: boolean) => Promise<void>;
  setInitialProductModalTab: React.Dispatch<React.SetStateAction<'general' | 'variants' | 'placement'>>;
  setEditingProduct: React.Dispatch<React.SetStateAction<any>>;
  setShowProductModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowImportModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowBulkPriceModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowQrModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleDeleteAllProducts: () => Promise<void>;
  handleBulkDelete: (ids: number[]) => Promise<void>;
  handleBulkWebSale: (ids: number[], enabled: boolean) => Promise<void>;
  handleBulkCategoryAssign: (ids: number[], category: string) => Promise<void>;
  handleDeleteProduct: (id: number) => Promise<void>;
  handleExportProducts: (filteredProducts?: any[]) => void;
  handleApplyTaxRule: (category: string, taxRate: number) => Promise<void>;
  handleBulkRecalculatePrice2: () => Promise<void>;
  handleBulkAdd: (items: any[]) => Promise<void>;
  handleBulkRename: (updates: any[]) => Promise<void>;
  handleReformatProductNames: () => Promise<void>;
  bulkPriceForm: any;
  setBulkPriceForm: React.Dispatch<React.SetStateAction<any>>;
  handleBulkPriceSubmit: (e: React.FormEvent) => Promise<void>;

  // Real Estate & CRM
  properties: any[];
  contacts: any[];
  realEstateLoading: boolean;
  saveProperty: (prop: any) => Promise<any>;
  deleteProperty: (id: number) => Promise<any>;
  saveContact: (contact: any) => Promise<any>;
  deleteContact: (id: number) => Promise<any>;
  realEstateStatusFilter: string;
  setRealEstateStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  teamCrmInitialSubTab?: 'agents' | 'branches' | 'pipeline';
  setTeamCrmInitialSubTab: React.Dispatch<React.SetStateAction<'agents' | 'branches' | 'pipeline' | undefined>>;
  teamCrmInitialView?: 'leads' | 'portfolio' | 'calendar';
  setTeamCrmInitialView: React.Dispatch<React.SetStateAction<'leads' | 'portfolio' | 'calendar' | undefined>>;
  realEstateCrmInitialFilter: 'all' | 'new' | 'owner' | 'investor';
  setRealEstateCrmInitialFilter: React.Dispatch<React.SetStateAction<'all' | 'new' | 'owner' | 'investor'>>;

  // Analytics & Notifications
  analytics: any;
  fetchAnalytics: (start?: string, end?: string) => Promise<void>;
  notifications: any;
  fetchNotifications: () => Promise<void>;

  // Sales & POS
  sales: any[];
  salesLoading: boolean;
  salesStatusFilter: string;
  setSalesStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  salesStartDate: string;
  setSalesStartDate: React.Dispatch<React.SetStateAction<string>>;
  salesEndDate: string;
  setSalesEndDate: React.Dispatch<React.SetStateAction<string>>;
  setSelectedSale: React.Dispatch<React.SetStateAction<any>>;
  setShowSaleDetailsModal: React.Dispatch<React.SetStateAction<boolean>>;
  setSaleToCancel: React.Dispatch<React.SetStateAction<number | null>>;
  showCancelReasonModal: boolean;
  setShowCancelReasonModal: React.Dispatch<React.SetStateAction<boolean>>;
  cancelReason: string;
  setCancelReason: React.Dispatch<React.SetStateAction<string>>;
  handleCancelSale: () => Promise<void>;
  handleExportSales: () => void;
  fetchSales: () => Promise<void>;
  handleSaleSuccess: (saleId?: any) => Promise<void>;
  setShowQuickProductModal: React.Dispatch<React.SetStateAction<boolean>>;
  setQuickProductForm: React.Dispatch<React.SetStateAction<any>>;

  // Invoices
  salesInvoicesInitialFilter: string;
  setSalesInvoicesInitialFilter: React.Dispatch<React.SetStateAction<string>>;
  purchaseInvoicesInitialFilter: string;
  setPurchaseInvoicesInitialFilter: React.Dispatch<React.SetStateAction<string>>;
  handleFetchSalesInvoiceDetails: (id: number) => Promise<void>;
  handleFetchPurchaseInvoiceDetails: (id: number) => Promise<void>;

  // Quotations
  quotationList: any[];
  setSelectedQuotationDetails: React.Dispatch<React.SetStateAction<any>>;
  setShowQuotationDetailsModal: React.Dispatch<React.SetStateAction<boolean>>;
  onDownloadQuotationPDF: (q: any) => Promise<void>;
  handleApproveQuotation: (id: number) => Promise<void>;
  handleCancelQuotation: (id: number) => Promise<void>;
  setSelectedQuotation: React.Dispatch<React.SetStateAction<any>>;
  setShowSaleModal: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingQuotation: React.Dispatch<React.SetStateAction<any>>;
  setQuotationItems: React.Dispatch<React.SetStateAction<any[]>>;
  setShowQuotationModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleDeleteQuotation: (id: number) => Promise<void>;
  setQuotationSearch: React.Dispatch<React.SetStateAction<string>>;
  quotationStatusFilter: string;
  setQuotationStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  handleExportQuotations: () => Promise<void>;

  // Companies & Users
  companyList: any[];
  setSelectedCompany: React.Dispatch<React.SetStateAction<any>>;
  setShowTransactionModal: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingCompany: React.Dispatch<React.SetStateAction<any>>;
  setShowCompanyModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleDeleteCompany: (id: number) => Promise<void>;
  handleExportCompanies: () => void;
  includeZeroBalance: boolean;
  setIncludeZeroBalance: React.Dispatch<React.SetStateAction<boolean>>;
  fetchCompanies: () => Promise<void>;
  companiesInitialOpenRecon: boolean;
  setCompaniesInitialOpenRecon: React.Dispatch<React.SetStateAction<boolean>>;
  companiesInitialReconFilter: 'all' | 'confirmed' | 'disputed' | 'pending';
  setCompaniesInitialReconFilter: React.Dispatch<React.SetStateAction<'all' | 'confirmed' | 'disputed' | 'pending'>>;
  users: any[];
  setShowUserModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleDeleteUser: (id: number) => Promise<void>;
}

export function DashboardTabContent(props: DashboardTabContentProps) {
  const {
    activeTab,
    setActiveTab,
    permittedTabIds,
    sectorCatalog,
    isPending,
    lang,
    isTr,
    t,
    user,
    isViewer,
    branding,
    setBranding,
    onBrandingChange,
    handleSaveBranding,
    savingBranding,
    handleFileUpload,
    currentStoreId,
    domainId,
    isPortfolio,
    isRealEstate,
    isAutomotive,
    isDeveloperProject,
    isCafeRestaurant,
    isHotelModuleActive,
    isShopLp,
    isCorporateWebsite,
    activeStaffRole,
    products,
    loading,
    productsError,
    includeBranches,
    setIncludeBranches,
    branches,
    fetchProductsData,
    fetchData,
    setInitialProductModalTab,
    setEditingProduct,
    setShowProductModal,
    setShowImportModal,
    setShowBulkPriceModal,
    setShowQrModal,
    handleDeleteAllProducts,
    handleBulkDelete,
    handleBulkWebSale,
    handleBulkCategoryAssign,
    handleDeleteProduct,
    handleExportProducts,
    handleApplyTaxRule,
    handleBulkRecalculatePrice2,
    handleBulkAdd,
    handleBulkRename,
    handleReformatProductNames,
    bulkPriceForm,
    setBulkPriceForm,
    handleBulkPriceSubmit,
    properties,
    contacts,
    realEstateLoading,
    saveProperty,
    deleteProperty,
    saveContact,
    deleteContact,
    realEstateStatusFilter,
    setRealEstateStatusFilter,
    teamCrmInitialSubTab,
    setTeamCrmInitialSubTab,
    teamCrmInitialView,
    setTeamCrmInitialView,
    realEstateCrmInitialFilter,
    setRealEstateCrmInitialFilter,
    analytics,
    fetchAnalytics,
    notifications,
    fetchNotifications,
    sales,
    salesLoading,
    salesStatusFilter,
    setSalesStatusFilter,
    salesStartDate,
    setSalesStartDate,
    salesEndDate,
    setSalesEndDate,
    setSelectedSale,
    setShowSaleDetailsModal,
    setSaleToCancel,
    showCancelReasonModal,
    setShowCancelReasonModal,
    cancelReason,
    setCancelReason,
    handleCancelSale,
    handleExportSales,
    fetchSales,
    handleSaleSuccess,
    setShowQuickProductModal,
    setQuickProductForm,
    salesInvoicesInitialFilter,
    setSalesInvoicesInitialFilter,
    purchaseInvoicesInitialFilter,
    setPurchaseInvoicesInitialFilter,
    handleFetchSalesInvoiceDetails,
    handleFetchPurchaseInvoiceDetails,
    quotationList,
    setSelectedQuotationDetails,
    setShowQuotationDetailsModal,
    onDownloadQuotationPDF,
    handleApproveQuotation,
    handleCancelQuotation,
    setSelectedQuotation,
    setShowSaleModal,
    setEditingQuotation,
    setQuotationItems,
    setShowQuotationModal,
    handleDeleteQuotation,
    setQuotationSearch,
    quotationStatusFilter,
    setQuotationStatusFilter,
    handleExportQuotations,
    companyList,
    setSelectedCompany,
    setShowTransactionModal,
    setEditingCompany,
    setShowCompanyModal,
    handleDeleteCompany,
    handleExportCompanies,
    includeZeroBalance,
    setIncludeZeroBalance,
    fetchCompanies,
    companiesInitialOpenRecon,
    setCompaniesInitialOpenRecon,
    companiesInitialReconFilter,
    setCompaniesInitialReconFilter,
    users,
    setShowUserModal,
    handleDeleteUser,
  } = props;

  const txt = (tr: string, en: string, el: string) => {
    if (lang === 'tr') return tr;
    if (lang === 'el') return el;
    return en;
  };

  const effectiveTabForPerm = activeTab === "settings_yedekleme" ? "settings" : activeTab;
  const tabReadOnly = isViewer || !canManageModule(user, effectiveTabForPerm);

  if (permittedTabIds.size === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-lg mx-auto my-8 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-3">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-base font-black text-slate-900">
          {isTr ? "Görüntülenebilir Modül Yetkisi Bulunamadı" : "No Accessible Modules Assigned"}
        </h3>
        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
          {isTr
            ? "Hesabınız için sol menüdeki modüllerden henüz inceleme veya yönetim yetkisi tanımlanmamış. Lütfen mağaza yöneticinizle iletişime geçin."
            : "Your account does not currently have view or manage permissions for any panel module. Please contact your store administrator."}
        </p>
      </div>
    );
  }

  return (
    <div
      key={activeTab}
      className={`transition-opacity duration-150 max-w-full ${isPending ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}
    >
      {tabReadOnly && permittedTabIds.has(activeTab) && (
        <div className="mb-2.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2 text-xs font-semibold">
          <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>
            {isTr
              ? "İnceleme Modu (Salt Okunur): Bu modülde yalnızca inceleme yetkiniz bulunuyor; ekleme, düzenleme ve silme işlemleri kapalıdır."
              : "View-Only Mode: You only have view permission for this module; creating, editing, and deleting are disabled."}
          </span>
        </div>
      )}

      <Suspense fallback={<div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>}>
        {activeTab === "corporate-website" && permittedTabIds.has("corporate-website") && (
          <CorporateWebsiteStudioTab
            branding={branding}
            setBranding={setBranding}
            currentStoreId={currentStoreId}
            onSaveBranding={tabReadOnly ? (async () => {}) : handleSaveBranding}
            savingBranding={savingBranding}
            onLogoUpload={(e) => handleFileUpload(e, 'logo')}
            onFaviconUpload={(e) => handleFileUpload(e, 'favicon')}
          />
        )}

        {activeTab === "dev_web" && isDeveloperProject && permittedTabIds.has("dev_web") && (
          <SettingsDeveloperWebTab
            branding={branding}
            setBranding={setBranding}
            currentStoreId={currentStoreId || null}
            onSaveBranding={tabReadOnly ? (async () => {}) : handleSaveBranding}
            savingBranding={savingBranding}
            onLogoUpload={(e) => handleFileUpload(e, 'logo')}
            onFaviconUpload={(e) => handleFileUpload(e, 'favicon')}
          />
        )}

        {["dev_showcase", "dev_inventory", "dev_compare", "dev_agencies", "dev_leads", "dev_vip_leads", "dev_events", "dev_portal"].includes(activeTab) && permittedTabIds.has(activeTab) && (
          <DeveloperProjectSuite
            storeId={currentStoreId!}
            branding={branding}
            user={user}
            isViewer={tabReadOnly}
            permittedTabIds={permittedTabIds}
            isStandaloneDeveloperStore={true}
            initialSection={
              activeTab === "dev_inventory" ? "inventory" :
              activeTab === "dev_compare" ? "compare" :
              activeTab === "dev_agencies" ? "agencies" :
              activeTab === "dev_leads" ? "leads_contracts" :
              activeTab === "dev_vip_leads" ? "vip_leads" :
              activeTab === "dev_events" ? "events" :
              activeTab === "dev_portal" ? "b2b_portal_preview" :
              "showcase"
            }
          />
        )}

        {activeTab === "faq" && (isCafeRestaurant || isCorporateWebsite || isShopLp) && permittedTabIds.has("faq") && (
          <FaqTab branding={branding} />
        )}

        {activeTab === "products" && permittedTabIds.has("products") && (
          <ProductsTab
            products={products}
            loading={loading}
            productsError={productsError}
            isViewer={tabReadOnly || (isCafeRestaurant && activeStaffRole !== 'manager')}
            onDeleteAll={handleDeleteAllProducts}
            onBulkDelete={handleBulkDelete}
            onBulkWebSale={handleBulkWebSale}
            onBulkCategoryAssign={handleBulkCategoryAssign}
            onEdit={(p) => { setInitialProductModalTab('general'); setEditingProduct(p); setShowProductModal(true); }}
            onOpenPlacement={(p) => { setInitialProductModalTab('placement'); setEditingProduct(p); setShowProductModal(true); }}
            onAddNew={() => { setInitialProductModalTab('general'); setEditingProduct(null); setShowProductModal(true); }}
            onImport={() => setShowImportModal(true)}
            onDelete={handleDeleteProduct}
            onExportReport={handleExportProducts}
            onApplyTaxRule={handleApplyTaxRule}
            onBulkPriceUpdate={() => setShowBulkPriceModal(true)}
            onBulkRecalculatePrice2={handleBulkRecalculatePrice2}
            onBulkAdd={handleBulkAdd}
            onBulkRename={handleBulkRename}
            onReformatNames={handleReformatProductNames}
            onShowQr={() => setShowQrModal(true)}
            branding={branding}
            setBranding={setBranding}
            isCafeRestaurant={isCafeRestaurant}
            showStoreName={branding?.show_store_name}
            currentStoreId={currentStoreId!}
            includeBranches={includeBranches}
            branches={branches}
            setIncludeBranches={setIncludeBranches}
            propertiesCount={properties.length}
            onSwitchTab={(tab) => setActiveTab(tab)}
            onRefresh={fetchProductsData}
          />
        )}

        {activeTab === "categories" && permittedTabIds.has("categories") && (
          <CategoriesTab
            mode="tab"
            products={products}
            branding={branding}
            setBranding={setBranding}
            currentStoreId={currentStoreId!}
            isViewer={tabReadOnly || (isCafeRestaurant && activeStaffRole !== 'manager')}
            onRefreshProducts={fetchProductsData}
            onApplyTaxRule={handleApplyTaxRule}
            onNavigateToProducts={(cat) => {
              if (cat && typeof window !== "undefined") {
                localStorage.setItem(`productsTabCategory_${currentStoreId || 'default'}`, cat);
                localStorage.setItem("productsTabCategory", cat);
              }
              setActiveTab("products");
            }}
          />
        )}

        {activeTab === "real_estate" && permittedTabIds.has("real_estate") && (
          <RealEstateTab
            properties={properties}
            loading={realEstateLoading}
            onSave={saveProperty}
            onDelete={deleteProperty}
            user={user}
            branding={branding}
            initialStatusFilter={realEstateStatusFilter}
            onResetStatusFilter={() => setRealEstateStatusFilter("all")}
            storeId={currentStoreId!}
            isViewer={tabReadOnly}
          />
        )}

        {activeTab === "real_estate_valuation" && permittedTabIds.has("real_estate_valuation") && (
          <RealEstateValuationTab
            storeId={currentStoreId!}
            branding={branding}
            properties={properties}
          />
        )}

        {activeTab === "fleet" && permittedTabIds.has("fleet") && (
          <FleetTab storeId={currentStoreId!} isViewer={tabReadOnly} branding={branding} />
        )}

        {activeTab === "analytics" && permittedTabIds.has("analytics") && (
          isPortfolio ? (
            <PortfolioAnalyticsTab
              analytics={analytics}
              branding={branding}
              loading={loading}
              onDateChange={(start, end) => fetchAnalytics(start, end)}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          ) : (
            <AnalyticsTab
              analytics={analytics}
              branding={branding}
              onDateChange={(start, end) => fetchAnalytics(start, end)}
              loading={loading}
            />
          )
        )}

        {activeTab === "pos" && permittedTabIds.has("pos") && (
          <PosTab
            sales={sales}
            loading={salesLoading}
            statusFilter={salesStatusFilter}
            onStatusFilterChange={setSalesStatusFilter}
            startDate={salesStartDate}
            onStartDateChange={setSalesStartDate}
            endDate={salesEndDate}
            onEndDateChange={setSalesEndDate}
            onViewDetails={(s) => { setSelectedSale(s); setShowSaleDetailsModal(true); }}
            onDeleteSale={(id) => { setSaleToCancel(id); setShowCancelReasonModal(true); }}
            onExportReport={handleExportSales}
            isViewer={tabReadOnly}
            activeStoreId={currentStoreId}
            onRefreshSales={fetchSales}
            branding={branding}
          />
        )}

        {showCancelReasonModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6"
            >
              <h3 className="text-lg font-bold text-slate-900 mb-4">{txt('İptal Sebebi', 'Cancellation Reason', 'Λόγος Ακύρωσης')}</h3>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mb-4"
                rows={3}
                placeholder={txt('İptal nedenini girin...', 'Enter cancellation reason...', 'Εισαγάγετε τον λόγο ακύρωσης...')}
              />
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowCancelReasonModal(false)} className="px-4 py-2 text-slate-500 font-bold">{t.cancel}</button>
                <button onClick={handleCancelSale} className="px-4 py-2 bg-rose-600 text-white rounded-xl font-bold">{txt('İptal Et', 'Cancel', 'Ακύρωση')}</button>
              </div>
            </motion.div>
          </div>
        )}

        {activeTab === "fast-pos" && permittedTabIds.has("fast-pos") && (
          <FastPosTab
            branding={branding}
            onSaleComplete={handleSaleSuccess}
            storeId={currentStoreId || branding?.id || user?.store_id}
            activeStaffRole={activeStaffRole}
            setShowQuickProductModal={setShowQuickProductModal}
            setQuickProductForm={setQuickProductForm}
          />
        )}

        {activeTab === "sales_invoices" && !isPortfolio && permittedTabIds.has("sales_invoices") && (
          <SalesInvoices
            storeId={currentStoreId}
            role={user.role}
            isViewer={tabReadOnly}
            lang={lang}
            api={api}
            branding={branding}
            companies={companyList}
            initialStatusFilter={salesInvoicesInitialFilter}
            onClearInitialFilter={() => setSalesInvoicesInitialFilter('all')}
            onViewTransactions={(c: any) => { setSelectedCompany(c); setShowTransactionModal(true); }}
            onFetchDetails={handleFetchSalesInvoiceDetails}
            products={products}
            onEditProduct={(item: any) => {
              setEditingProduct(resolveSalesInvoiceProductForModal(item, products));
              setShowProductModal(true);
            }}
          />
        )}

        {activeTab === "e_waybills" && !isPortfolio && permittedTabIds.has("e_waybills") && (
          <EWaybillsTab
            storeId={currentStoreId || branding?.id || user?.store_id}
            lang={lang}
            api={api}
            branding={branding}
          />
        )}

        {activeTab === "quotations" && permittedTabIds.has("quotations") && (
          <QuotationsTab
            quotations={quotationList}
            isViewer={tabReadOnly}
            onViewDetails={(q) => { setSelectedQuotationDetails(q); setShowQuotationDetailsModal(true); }}
            onGeneratePDF={onDownloadQuotationPDF}
            onApprove={handleApproveQuotation}
            onCancel={handleCancelQuotation}
            onConvertToSale={(q) => { setSelectedQuotation(q); setShowSaleModal(true); }}
            onEdit={(q) => { setEditingQuotation(q); setQuotationItems(q.items || []); setShowQuotationModal(true); }}
            onDelete={handleDeleteQuotation}
            onSearchChange={setQuotationSearch}
            onStatusFilterChange={setQuotationStatusFilter}
            onExportReport={handleExportQuotations}
            statusFilter={quotationStatusFilter}
            onShowQr={() => setShowQrModal(true)}
            onNewQuotation={() => { setEditingQuotation(null); setQuotationItems([]); setShowQuotationModal(true); }}
          />
        )}

        {activeTab === "companies" && permittedTabIds.has("companies") && (
          <CompaniesTab
            companies={companyList}
            isViewer={tabReadOnly}
            onViewTransactions={(c) => { setSelectedCompany(c); setShowTransactionModal(true); }}
            onEdit={(c) => { setEditingCompany(c); setShowCompanyModal(true); }}
            onDelete={handleDeleteCompany}
            onExportReport={handleExportCompanies}
            includeZero={includeZeroBalance}
            onIncludeZeroChange={setIncludeZeroBalance}
            defaultCurrency={branding.default_currency}
            onNewCompany={() => { setEditingCompany(null); setShowCompanyModal(true); }}
            onRefresh={fetchCompanies}
            initialOpenRecon={companiesInitialOpenRecon}
            initialReconFilter={companiesInitialReconFilter}
          />
        )}

        {activeTab === "procurements" && permittedTabIds.has("procurements") && (
          <ProcurementTab storeId={currentStoreId!} isViewer={tabReadOnly} />
        )}

        {activeTab === "purchase_invoices" && !isPortfolio && permittedTabIds.has("purchase_invoices") && (
          <PurchaseInvoices
            storeId={currentStoreId}
            role={user.role}
            isViewer={tabReadOnly}
            lang={lang}
            api={api}
            branding={branding}
            companies={companyList}
            initialFilter={purchaseInvoicesInitialFilter}
            onClearInitialFilter={() => setPurchaseInvoicesInitialFilter('all')}
            onViewTransactions={(c: any) => { setSelectedCompany(c); setShowTransactionModal(true); }}
            onFetchDetails={handleFetchPurchaseInvoiceDetails}
            products={products}
            onSave={async () => {
              await fetchProductsData();
            }}
            onEditProduct={(item: any) => {
              setEditingProduct(resolvePurchaseInvoiceProductForModal(item, products, branding?.default_currency));
              setShowProductModal(true);
            }}
          />
        )}

        {activeTab === "stock_transfer" && permittedTabIds.has("stock_transfer") && (
          <StockTransferTab
            storeId={currentStoreId!}
            products={products}
            isViewer={tabReadOnly}
            includeBranches={includeBranches}
            onUpdate={fetchData}
            branding={branding}
          />
        )}

        {activeTab === "warehouse" && isShopLp && !isCafeRestaurant && !isPortfolio && permittedTabIds.has("warehouse") && (
          <WarehouseTab
            storeId={currentStoreId!}
            products={products}
            onRefreshDashboard={() => fetchData(true)}
          />
        )}

        {activeTab === "service" && permittedTabIds.has("service") && (
          <ServiceTab
            storeId={currentStoreId!}
            isViewer={tabReadOnly}
            products={products}
            role={user.role}
            onTabChange={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === "audit-logs" && permittedTabIds.has("audit-logs") && (
          <AuditLogTab storeId={currentStoreId!} />
        )}

        {(activeTab === "settings" || activeTab === "settings_yedekleme") && permittedTabIds.has(activeTab) && (
          <SettingsTab
            branding={branding}
            setBranding={setBranding}
            onBrandingChange={onBrandingChange}
            onSaveBranding={tabReadOnly ? (() => {}) : handleSaveBranding}
            onLogoUpload={(e) => handleFileUpload(e, 'logo')}
            onFaviconUpload={(e) => handleFileUpload(e, 'favicon')}
            onBannerUpload={(e) => handleFileUpload(e, 'banner')}
            onAddUser={() => setShowUserModal(true)}
            onDeleteUser={handleDeleteUser}
            users={users}
            currentUser={user}
            currentStoreId={currentStoreId!}
            products={products}
            onRefresh={() => fetchData(true)}
            bulkPriceForm={bulkPriceForm}
            setBulkPriceForm={setBulkPriceForm}
            handleBulkPriceSubmit={handleBulkPriceSubmit}
            initialSubTab={activeTab === "settings_yedekleme" ? "integrations" : undefined}
            savingBranding={savingBranding}
            sectorCatalog={sectorCatalog}
            isViewer={tabReadOnly}
          />
        )}

        {activeTab === "blog" && permittedTabIds.has("blog") && (
          <BlogTab
            storeId={currentStoreId!}
            storeName={branding?.store_name || branding?.name || ""}
            isTr={lang === 'tr'}
          />
        )}

        {activeTab === "seo" && permittedTabIds.has("seo") && (
          <SEOTab storeId={currentStoreId!} />
        )}

        {activeTab === "meta" && permittedTabIds.has("meta") && (
          <MetaIntegrationTab storeId={currentStoreId!} />
        )}

        {activeTab === "google-merchant" && permittedTabIds.has("google-merchant") && (
          <GoogleMerchantTab storeId={currentStoreId!} />
        )}

        {activeTab === "hotel-rooms" && isHotelModuleActive && permittedTabIds.has("hotel-rooms") && (
          <HotelRoomManagement
            storeId={currentStoreId!}
            isTr={isTr}
            initialRooms={branding?.hotel_rooms}
            onRoomsUpdated={(updatedRooms) => {
              setBranding((prev: any) => prev ? { ...prev, hotel_rooms: updatedRooms } : prev);
            }}
          />
        )}

        {activeTab === "notifications" && permittedTabIds.has("notifications") && (
          <PortfolioNotificationsTab
            analytics={analytics}
            notifications={notifications}
            onRefreshNotifications={fetchNotifications}
            onNavigateTab={(tab: string, filter?: string) => {
              if (tab === "companies") {
                if (filter === "disputed" || filter === "confirmed" || filter === "pending" || filter === "all") {
                  setCompaniesInitialOpenRecon(true);
                  setCompaniesInitialReconFilter(filter as any);
                }
              } else if (tab === "quotations") {
                if (filter) {
                  setQuotationStatusFilter(filter);
                }
              } else if (tab === "sales_invoices") {
                if (filter) {
                  setSalesInvoicesInitialFilter(filter);
                }
              } else if (tab === "purchase_invoices") {
                if (filter) {
                  setPurchaseInvoicesInitialFilter(filter);
                }
              } else if (tab === "pos") {
                if (filter) {
                  setSalesStatusFilter(filter);
                }
              } else if (tab === "team-crm") {
                if (filter === "calendar") {
                  setTeamCrmInitialSubTab("pipeline");
                  setTeamCrmInitialView("calendar");
                } else if (filter === "portfolio") {
                  setTeamCrmInitialSubTab("pipeline");
                  setTeamCrmInitialView("portfolio");
                }
              } else if (tab === "real_estate_crm") {
                if (filter === "new" || filter === "owner" || filter === "investor" || filter === "all") {
                  setRealEstateCrmInitialFilter(filter);
                }
              }
              setActiveTab(tab);
            }}
            storeId={currentStoreId!}
            isTr={isTr}
            branding={branding}
          />
        )}

        {activeTab === "website-generator" && !isDeveloperProject && permittedTabIds.has("website-generator") && (
          <PortfolioWebsiteGeneratorTab storeId={currentStoreId!} />
        )}

        {activeTab === "team-crm" && permittedTabIds.has("team-crm") && (
          <TeamCrmTab
            storeId={currentStoreId!}
            storeName={branding?.store_name || branding?.name || ""}
            branding={branding}
            isAutomotive={isAutomotive}
            isRealEstate={isRealEstate}
            initialSubTab={teamCrmInitialSubTab}
            initialCrmView={teamCrmInitialView}
          />
        )}

        {activeTab === "real_estate_crm" && permittedTabIds.has("real_estate_crm") && (
          <RealEstateCrmTab
            contacts={contacts}
            onSaveContact={saveContact}
            onDeleteContact={deleteContact}
            isAutomotive={isAutomotive}
            isViewer={tabReadOnly}
            initialFilter={realEstateCrmInitialFilter}
            storeId={currentStoreId!}
            properties={properties}
            branding={branding}
            user={user}
            onSaveProperty={saveProperty}
            onNavigateToPipeline={() => {
              setTeamCrmInitialSubTab("pipeline");
              setTeamCrmInitialView("leads");
              setActiveTab("team-crm");
            }}
          />
        )}

        {activeTab === "radar_alerts" && permittedTabIds.has("radar_alerts") && (
          <RadarAlertsTab sector={branding?.sector || branding?.store_type} />
        )}

        {activeTab === "authority_transfer" && permittedTabIds.has("authority_transfer") && (
          <AuthorityTransferTab
            storeId={currentStoreId!}
            properties={properties}
            isViewer={tabReadOnly}
            includeBranches={includeBranches}
            onUpdate={fetchData}
          />
        )}

        {activeTab === "portfolio_finances" && permittedTabIds.has("portfolio_finances") && (
          <PortfolioFinancesTab
            storeId={currentStoreId!}
            isAutomotive={isAutomotive}
            isRealEstate={isRealEstate || isDeveloperProject}
            domainId={domainId}
            branding={branding}
            isViewer={tabReadOnly}
          />
        )}

        {activeTab === "hr_personnel" && permittedTabIds.has("hr_personnel") && (
          <HrPersonnelTab
            storeId={currentStoreId!}
            branding={branding}
            users={users}
            domainId={domainId}
            isViewer={tabReadOnly}
          />
        )}

        {activeTab === "pharmacy_pool" &&
          isShopLp &&
          Boolean(branding?.pharmacy_pool_enabled || branding?.pharmacy_license_enabled) &&
          permittedTabIds.has("pharmacy_pool") && (
            <PharmacyPoolTab storeId={currentStoreId!} isTr={isTr} />
          )}
      </Suspense>
    </div>
  );
}
