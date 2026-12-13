import React from 'react';
import {
  Car,
  UserCheck,
  Wrench,
  ClipboardList,
  History,
  AlertTriangle,
  ShieldCheck,
  Plus,
  Download,
  ChevronLeft,
  ChevronRight,
  TrendingDown
} from 'lucide-react';
import { Vehicle } from '../../../types';

export type FleetMainTabId =
  | 'vehicles'
  | 'drivers'
  | 'maintenance'
  | 'assignments'
  | 'mileage'
  | 'incidents'
  | 'obligations';

interface FleetHeaderBannerProps {
  vehicles: Vehicle[];
  branding?: any;
  isViewer?: boolean;
  t: any;
  onAddVehicle: () => void;
  onExportExcel: () => void;
  pendingAlertsCount?: number;
  onOpenAllPriceAlerts?: () => void;
}

export const FleetHeaderBanner: React.FC<FleetHeaderBannerProps> = ({
  vehicles,
  branding,
  isViewer,
  t,
  onAddVehicle,
  onExportExcel,
  pendingAlertsCount = 0,
  onOpenAllPriceAlerts
}) => {
  const isDeveloperProject =
    branding?.store_type === 'project_developer' ||
    branding?.page_layout_settings?.sector === 'project_developer';

  const isAutomotive =
    !isDeveloperProject &&
    (branding?.store_type === 'automotive' ||
      branding?.page_layout_settings?.sector === 'automotive' ||
      branding?.store_type === 'auto_gallery');

  const badgeText = isDeveloperProject
    ? 'PROJELP • FİLO & EKİPMAN'
    : isAutomotive
    ? 'AUTOLP • OTO GALERİ'
    : 'KURUMSAL FİLO YÖNETİMİ';

  const headingText = isDeveloperProject
    ? 'Şirket Filosu, Araç & Şantiye Ekipmanı Yönetimi'
    : isAutomotive
    ? 'Oto Galeri & Araç Portföy Yönetimi'
    : 'Filo, Araç & Bakım Takip Merkezi';

  const activeCountLabel = isAutomotive ? 'Satışta' : 'Aktif Görevde';

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-3 md:p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl text-white flex items-center justify-center font-medium shadow-xs shrink-0 ${
            isDeveloperProject
              ? 'bg-[#101926] border border-[#C5A059]/40'
              : 'bg-gradient-to-br from-indigo-600 to-blue-700'
          }`}
        >
          <Car className={`w-5 h-5 ${isDeveloperProject ? 'text-[#D8B46A]' : ''}`} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[10px] font-medium uppercase tracking-widest px-2 py-0.5 rounded-md border ${
                isDeveloperProject
                  ? 'bg-[#FAF8F4] text-[#7A5B22] border-[#E5D5B5]'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200/60'
              }`}
            >
              {badgeText}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {isDeveloperProject ? '/ araçlar & ekipman' : '/ araçlar'}
            </span>
            {Boolean(branding?.is_demo) && !isDeveloperProject && (
              <span className="text-[9px] font-medium uppercase tracking-wider px-2 py-0.5 bg-amber-50 text-amber-800 rounded-md border border-amber-200/80 flex items-center gap-1 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Demo Korumalı (enrakipsiz.com İzolasyonu)</span>
              </span>
            )}
          </div>
          <h1 className="text-base sm:text-lg font-medium text-slate-900 tracking-tight leading-tight mt-0.5 truncate">
            {headingText}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
        <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200/80 mr-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{vehicles.length} Toplam Araç</span>
          <span className="text-slate-300">|</span>
          <span className={isDeveloperProject ? 'text-slate-900 font-semibold' : 'text-indigo-600'}>
            {vehicles.filter(v => v.status === 'for_sale' || v.status === 'active').length} {activeCountLabel}
          </span>
        </div>

        {isAutomotive && onOpenAllPriceAlerts && (
          <button
            type="button"
            onClick={onOpenAllPriceAlerts}
            title="Fiyatı düşerse WhatsApp'tan haber verilmesini bekleyen müşteriler"
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all border cursor-pointer shadow-2xs ${
              pendingAlertsCount > 0
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Fiyat Alarmı</span>
            {pendingAlertsCount > 0 && (
              <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[10px] font-black tabular-nums">
                {pendingAlertsCount}
              </span>
            )}
          </button>
        )}

        {!isViewer && (
          <button
            onClick={onAddVehicle}
            title={t.addVehicle || 'Araç / Ekipman Ekle'}
            className={`flex items-center justify-center gap-1.5 px-3.5 py-2 text-white rounded-xl text-xs font-medium transition-all shadow-xs active:scale-95 cursor-pointer ${
              isDeveloperProject
                ? 'bg-[#101926] hover:bg-slate-800'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{isDeveloperProject ? 'Araç / Ekipman Ekle' : (t.addVehicle || '+ Araç Ekle')}</span>
          </button>
        )}

        <button
          onClick={onExportExcel}
          title="Excel İndir"
          aria-label="Excel İndir"
          className="p-2 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all border border-slate-200 bg-white cursor-pointer shadow-2xs"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

interface FleetTabsBarProps {
  activeMainTab: FleetMainTabId;
  setActiveMainTab: (tab: FleetMainTabId) => void;
  t: any;
}

export const FleetTabsBar: React.FC<FleetTabsBarProps> = ({
  activeMainTab,
  setActiveMainTab,
  t
}) => {
  const tabs: Array<{ id: FleetMainTabId; icon: any; label: string }> = [
    { id: 'vehicles', icon: Car, label: t.vehicles || 'Araçlar & Ekipman' },
    { id: 'drivers', icon: UserCheck, label: t.drivers || 'Sürücüler / Operatörler' },
    { id: 'maintenance', icon: Wrench, label: t.maintenance || 'Bakım & Servis' },
    { id: 'assignments', icon: ClipboardList, label: t.assignments || 'Zimmetler' },
    { id: 'mileage', icon: History, label: t.mileage || 'Kilometre / Çalışma Saati' },
    { id: 'incidents', icon: AlertTriangle, label: t.incidents || 'Hasar & Olaylar' },
    { id: 'obligations', icon: ShieldCheck, label: t.obligations || 'Sigorta, Muayene & Belgeler' },
  ];

  return (
    <div className="w-full min-w-0">
      {/* Mobile Collapsible Selector */}
      <div className="md:hidden w-full">
        <select
          value={activeMainTab}
          onChange={(e) => setActiveMainTab(e.target.value as FleetMainTabId)}
          aria-label="Filo Bölümü Seçin"
          className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white border border-slate-900 outline-none cursor-pointer"
        >
          {tabs.map((tab) => (
            <option key={tab.id} value={tab.id} className="bg-white text-slate-900">
              {tab.label}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Tab Strip */}
      <div className="hidden md:flex items-center gap-1 bg-gray-100/70 p-1 rounded-xl overflow-x-auto max-w-full no-scrollbar whitespace-nowrap scroll-smooth shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveMainTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-normal transition-all cursor-pointer ${
              activeMainTab === tab.id
                ? 'bg-white text-blue-600 shadow-2xs font-medium'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};

interface FleetPaginationBarProps {
  totalItems: number;
  itemsPerPage: number;
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
}

export const FleetPaginationBar: React.FC<FleetPaginationBarProps> = ({
  totalItems,
  itemsPerPage,
  currentPage,
  setCurrentPage
}) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      <button
        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
        disabled={currentPage === 1}
        className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <div className="flex items-center gap-1">
        {Array.from({ length: totalPages }, (_, i) => (
          <button
            key={i + 1}
            onClick={() => setCurrentPage(i + 1)}
            className={`w-8 h-8 rounded-xl text-sm font-medium transition-all ${
              currentPage === i + 1
                ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <button
        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
        disabled={currentPage === totalPages}
        className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};
