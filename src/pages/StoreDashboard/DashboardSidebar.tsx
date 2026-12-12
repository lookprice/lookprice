import React, { useState, useEffect } from "react";
import {
  LogOut,
  Globe,
  Scan,
  QrCode,
  ChevronUp,
  ChevronDown,
  UtensilsCrossed,
  PanelLeftClose,
  UserCheck,
  CheckSquare
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import StoreLogo from "../../components/StoreLogo";
import { useLanguage } from "../../contexts/LanguageContext";
import { resolveStorePanelTheme } from "./dashboard/panelTheme";

interface SidebarProps {
  navItems: any[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  branding: any;
  publicUrl: string;
  scanUrl: string;
  isPortfolio: boolean;
  isRealEstate: boolean;
  isAutomotive: boolean;
  isDeveloperProject?: boolean;
  isCafeRestaurant?: boolean;
  isCorporateWebsite?: boolean;
  currentStoreId?: number;
  onLogout: () => void;
  setShowQrModal: (show: boolean) => void;
  activeStaffRole?: string;
  onOpenRoleModal?: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  desktopSidebarCollapsed: boolean;
  setDesktopSidebarCollapsed: (collapsed: boolean) => void;
  translations: any;
  startTransition: any;
}

export const DashboardSidebar = ({
  navItems,
  activeTab,
  setActiveTab,
  branding,
  publicUrl,
  scanUrl,
  isPortfolio,
  isDeveloperProject,
  isCafeRestaurant,
  isCorporateWebsite,
  currentStoreId,
  onLogout,
  setShowQrModal,
  activeStaffRole,
  onOpenRoleModal,
  sidebarOpen,
  setSidebarOpen,
  desktopSidebarCollapsed,
  setDesktopSidebarCollapsed,
  translations: t,
  startTransition
}: SidebarProps) => {
  const { lang } = useLanguage();
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    project_hub: true,
    corporate_ops: true,
    website_cms: true,
    dashboard: false,
    sales: true,
    operations: true,
    real_estate: true,
    finance_operations: true,
    team: true,
    integrations: false,
    settings: false
  });

  useEffect(() => {
    setOpenCategories((prev) => ({
      ...prev,
      project_hub: prev.project_hub ?? true,
      corporate_ops: prev.corporate_ops ?? true
    }));
  }, [navItems]);

  const storeLogoUrl = branding?.logo_url || branding?.logo;
  const rawDisplayName =
    branding?.store_name && !/^lookprice$/i.test(branding.store_name.trim())
      ? branding.store_name.trim()
      : branding?.name && !/^lookprice$/i.test(branding.name.trim())
      ? branding.name.trim()
      : "Seçkin Mağaza";
  const displayName = rawDisplayName.replace(/\s*\(projectLP\)\s*/gi, "").trim();
  const panelTheme = resolveStorePanelTheme(branding);

  const handleCloseMenu = () => {
    setSidebarOpen(false);
    setDesktopSidebarCollapsed(true);
    localStorage.setItem("desktopSidebarCollapsed", "true");
  };

  // Standard across ALL sectors: automatically hide sidebar once a module is selected
  const handleSelectNavItem = (tabId: string) => {
    startTransition(() => {
      setActiveTab(tabId);
    });
    setSidebarOpen(false);
    setDesktopSidebarCollapsed(true);
    localStorage.setItem("desktopSidebarCollapsed", "true");
  };

  const isDrawerOpen = sidebarOpen || !desktopSidebarCollapsed;

  return (
    <>
      {/* Backdrop overlay when sidebar drawer is open */}
      <AnimatePresence>
        {isDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCloseMenu}
            className="fixed inset-0 bg-slate-950/40 z-40 backdrop-blur-[2px] transition-opacity"
          />
        )}
      </AnimatePresence>

      <aside
        style={{ backgroundColor: panelTheme.sidebarBg, borderColor: panelTheme.borderColor }}
        className={`
          fixed inset-y-0 left-0 w-64 text-slate-800 z-50 transition-transform duration-200 ease-out shrink-0 border-r select-none shadow-2xl
          ${isDrawerOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex flex-col h-full font-display">
          {/* Brand-Synced Header Block */}
          <div
            style={{ backgroundColor: panelTheme.sidebarHeaderBg, borderColor: panelTheme.borderColor }}
            className="px-3.5 py-2.5 border-b flex items-center justify-between shrink-0"
          >
            <div className="flex items-center space-x-2 min-w-0">
              <StoreLogo logoUrl={storeLogoUrl} storeName={displayName} size="xs" />
              <div className="min-w-0">
                <h1
                  className="text-[13px] font-semibold text-slate-950 tracking-tight leading-snug truncate"
                  title={displayName}
                >
                  {displayName}
                </h1>
                <div className="flex items-center space-x-1 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: panelTheme.accentColor }} />
                  <p className="text-[9.5px] font-semibold text-slate-500 uppercase tracking-wider">
                    {isDeveloperProject
                      ? "Proje Yönetim Paneli"
                      : lang === "tr"
                      ? "Yönetim Paneli"
                      : "Control Panel"}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleCloseMenu}
              className="flex items-center justify-center p-1.5 rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-200/70 transition-colors shrink-0 cursor-pointer"
              title={t?.collapseSidebar || (lang === "tr" ? "Menüyü Gizle" : "Close Menu")}
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1 custom-scrollbar">
            {navItems.map((navItem) => {
              if (navItem.type === "category") {
                const isCategoryOpen = openCategories[navItem.key] !== false;
                return (
                  <div key={navItem.key} className="mb-0.5">
                    <button
                      onClick={() =>
                        setOpenCategories({
                          ...openCategories,
                          [navItem.key]: !isCategoryOpen
                        })
                      }
                      className="flex items-center justify-between w-full text-[9.5px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-1.5 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      <span>{navItem.title}</span>
                      {isCategoryOpen ? (
                        <ChevronUp className="h-3 w-3 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                    <AnimatePresence>
                      {isCategoryOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden space-y-0.5"
                        >
                          {navItem.items.map((item: any) => {
                            const isActive = activeTab === item.id;
                            return (
                              <button
                                key={item.id}
                                onClick={() => handleSelectNavItem(item.id)}
                                style={
                                  isActive
                                    ? {
                                        backgroundColor: panelTheme.primaryBg,
                                        color: panelTheme.primaryText,
                                      }
                                    : undefined
                                }
                                className={`w-full group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] leading-tight transition-all duration-150 cursor-pointer ${
                                  isActive
                                    ? "shadow-xs font-medium"
                                    : "text-slate-700 hover:bg-stone-100/80 hover:text-slate-950 font-medium"
                                }`}
                              >
                                <div className="flex items-center space-x-2 min-w-0">
                                  <item.icon
                                    className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                                      isActive
                                        ? "text-white"
                                        : "text-slate-500 group-hover:text-slate-900"
                                    }`}
                                    style={isActive ? { color: panelTheme.accentColor } : undefined}
                                  />
                                  <span className="truncate tracking-tight">{item.label}</span>
                                </div>
                                {item.badge > 0 && (
                                  <span
                                    className={`flex items-center justify-center min-w-[18px] h-4 px-1 rounded-full text-[9px] font-mono font-medium shrink-0 ${
                                      isActive
                                        ? "bg-white/20 text-white"
                                        : item.badgeType === "error"
                                        ? "bg-rose-100 text-rose-800 border border-rose-200"
                                        : "bg-slate-100 text-slate-700 border border-slate-200"
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              } else {
                const isActive = activeTab === navItem.id;
                return (
                  <button
                    key={navItem.id}
                    onClick={() => handleSelectNavItem(navItem.id)}
                    style={
                      isActive
                        ? {
                            backgroundColor: panelTheme.primaryBg,
                            color: panelTheme.primaryText,
                          }
                        : undefined
                    }
                    className={`w-full group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] leading-tight transition-all duration-150 cursor-pointer ${
                      isActive
                        ? "shadow-xs font-medium"
                        : "text-slate-700 hover:bg-stone-100/80 hover:text-slate-950 font-medium"
                    }`}
                  >
                    <div className="flex items-center space-x-2 min-w-0">
                      <navItem.icon
                        className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                          isActive ? "text-white" : "text-slate-500 group-hover:text-slate-900"
                        }`}
                        style={isActive ? { color: panelTheme.accentColor } : undefined}
                      />
                      <span className="truncate tracking-tight">{navItem.label}</span>
                    </div>
                    {navItem.badge > 0 && (
                      <span
                        className={`flex items-center justify-center min-w-[18px] h-4 px-1 rounded-full text-[9px] font-mono font-medium shrink-0 ${
                          isActive
                            ? "bg-white/20 text-white"
                            : navItem.badgeType === "error"
                            ? "bg-rose-100 text-rose-800 border border-rose-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {navItem.badge}
                      </span>
                    )}
                  </button>
                );
              }
            })}

            <div className="pt-2.5 mt-2 border-t border-slate-200 space-y-1">
              <div className="text-[9.5px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-0.5">
                {lang === "tr" ? "KISAYOLLAR" : "SHORTCUTS"}
              </div>
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleCloseMenu()}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-slate-700 hover:bg-stone-100/80 hover:text-slate-950 transition-all cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-slate-500" />
                <span className="truncate tracking-tight">{t.storeWebsite}</span>
              </a>
              {!isPortfolio && !isCafeRestaurant && !isCorporateWebsite && (
                <a
                  href={scanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleCloseMenu()}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-slate-700 hover:bg-stone-100/80 hover:text-slate-950 transition-all cursor-pointer"
                >
                  <Scan className="h-3.5 w-3.5 text-slate-500" />
                  <span className="truncate tracking-tight">{t.barcodeScanner}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowQrModal(true);
                  handleCloseMenu();
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-amber-950 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-all cursor-pointer group"
                title={
                  isCorporateWebsite
                    ? lang === "tr"
                      ? "Kurumsal Web Sitesi QR Kodu"
                      : "Corporate Website QR Code"
                    : !isPortfolio && !isCafeRestaurant
                    ? lang === "tr"
                      ? "Mağaza İçi 'Fiyat Gör' Barkod QR Kodu & Yazdırılabilir Afiş"
                      : "In-Store Price Check QR & Printable Poster"
                    : isCafeRestaurant
                    ? lang === "tr"
                      ? "Dijital Menü & Web QR Kodu"
                      : "Digital Menu & Web QR Code"
                    : lang === "tr"
                    ? "Web Vitrini & Portföy QR Kodu"
                    : "Web Showcase & Portfolio QR Code"
                }
              >
                <div className="flex items-center space-x-2 min-w-0">
                  <QrCode className="h-3.5 w-3.5 text-amber-700 shrink-0 group-hover:scale-105 transition-transform" />
                  <span className="truncate tracking-tight">
                    {isCorporateWebsite
                      ? lang === "tr"
                        ? "Web Sitesi QR Kodu"
                        : "Website QR Code"
                      : !isPortfolio && !isCafeRestaurant
                      ? lang === "tr"
                        ? "Fiyat Gör QR & Afiş"
                        : "Price Check QR & Poster"
                      : isCafeRestaurant
                      ? lang === "tr"
                        ? "Menü & Vitrin QR"
                        : "Menu & Web QR"
                      : lang === "tr"
                        ? "Vitrin QR Kodu"
                        : "Store QR Code"}
                  </span>
                </div>
                <span className="text-[9px] bg-amber-200/80 text-amber-950 px-1.5 py-0.5 rounded font-mono font-semibold uppercase">
                  {!isPortfolio && !isCafeRestaurant && !isCorporateWebsite ? "Afiş" : "QR"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("open-tasks-notes-hub", { detail: { section: "tasks" } })
                  );
                  handleCloseMenu();
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-amber-950 bg-amber-50/70 hover:bg-amber-100 border border-amber-200 transition-all group cursor-pointer"
                title={
                  lang === "tr"
                    ? "Görevler & Sarı Yapışkan Notlar (Ajanda)"
                    : "Tasks & Sticky Notes"
                }
              >
                <div className="flex items-center space-x-2 min-w-0">
                  <CheckSquare className="h-3.5 w-3.5 text-amber-700 shrink-0 group-hover:scale-105 transition-transform" />
                  <span className="truncate tracking-tight">
                    {lang === "tr" ? "Görevler & Notlar" : "Tasks & Notes"}
                  </span>
                </div>
                <span className="text-[9px] bg-amber-500 text-white font-semibold px-1.5 py-0.5 rounded uppercase font-mono">
                  Ajanda
                </span>
              </button>
              {isCafeRestaurant && currentStoreId && (
                <a
                  href={`${window.location.origin}/digital-menu/${currentStoreId}/garson`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleCloseMenu()}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-slate-700 hover:bg-stone-100/80 hover:text-slate-950 transition-all cursor-pointer"
                >
                  <UtensilsCrossed className="h-3.5 w-3.5 text-slate-500" />
                  <span className="truncate tracking-tight">
                    {t.barcodeScanner === "Barcode Scanner"
                      ? "Menu / Order Screen"
                      : "Menü / Sipariş Ekranı"}
                  </span>
                </a>
              )}
            </div>
          </nav>

          <div
            style={{ backgroundColor: panelTheme.sidebarHeaderBg, borderColor: panelTheme.borderColor }}
            className="p-2.5 border-t space-y-1.5 shrink-0"
          >
            {isCafeRestaurant && onOpenRoleModal && (
              <button
                onClick={onOpenRoleModal}
                className="flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-amber-950 bg-amber-50 hover:bg-amber-100 transition-all border border-amber-200 group cursor-pointer"
              >
                <div className="flex items-center space-x-2">
                  <UserCheck className="h-3.5 w-3.5 text-amber-700" />
                  <span>
                    {activeStaffRole === "manager"
                      ? "Yönetici"
                      : activeStaffRole === "cashier"
                      ? "Kasiyer"
                      : "Garson"}
                  </span>
                </div>
                <span className="text-[9px] bg-amber-200/80 text-amber-950 px-1.5 py-0.5 rounded uppercase font-mono">
                  Değiştir
                </span>
              </button>
            )}

            <button
              onClick={onLogout}
              className="flex w-full items-center space-x-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 transition-all border border-rose-200 group cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-600" />
              <span>{t.logout}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
