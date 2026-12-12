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
  ChevronRight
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
}

export const FleetHeaderBanner: React.FC<FleetHeaderBannerProps> = ({
  vehicles,
  branding,
  isViewer,
  t,
  onAddVehicle,
  onExportExcel
}) => {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-3 md:p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center font-medium shadow-xs shrink-0">
          <Car className="w-5 h-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-medium uppercase tracking-widest px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-200/60">
              AUTOLP &bull; OTO GALERİ
            </span>
            <span className="text-[11px] font-medium text-slate-400">/ araçlar</span>
            {Boolean(branding?.is_demo) && (
              <span className="text-[9px] font-medium uppercase tracking-wider px-2 py-0.5 bg-amber-50 text-amber-800 rounded-md border border-amber-200/80 flex items-center gap-1 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Demo Korumalı (enrakipsiz.com İzolasyonu)</span>
              </span>
            )}
          </div>
          <h1 className="text-base sm:text-lg font-medium text-slate-900 tracking-tight leading-tight mt-0.5">
            Oto Galeri & Araç Portföy Yönetimi
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
        <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200/80 mr-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{vehicles.length} Toplam Araç</span>
          <span className="text-slate-300">|</span>
          <span className="text-indigo-600">{vehicles.filter(v => v.status === 'for_sale' || v.status === 'active').length} Satışta</span>
        </div>

        {!isViewer && (
          <button
            onClick={onAddVehicle}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t.addVehicle || '+ Araç Ekle'}</span>
          </button>
        )}

        <button
          onClick={onExportExcel}
          title="Excel İndir"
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
  return (
    <div className="flex items-center gap-1 bg-gray-100/70 p-1 rounded-xl overflow-x-auto max-w-full no-scrollbar whitespace-nowrap scroll-smooth shrink-0">
      {[
        { id: 'vehicles', icon: Car, label: t.vehicles },
        { id: 'drivers', icon: UserCheck, label: t.drivers },
        { id: 'maintenance', icon: Wrench, label: t.maintenance },
        { id: 'assignments', icon: ClipboardList, label: t.assignments },
        { id: 'mileage', icon: History, label: t.mileage },
        { id: 'incidents', icon: AlertTriangle, label: t.incidents },
        { id: 'obligations', icon: ShieldCheck, label: t.obligations },
      ].map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveMainTab(tab.id as FleetMainTabId)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-normal transition-all ${
            activeMainTab === tab.id
              ? 'bg-white text-blue-600 shadow-2xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
          }`}
        >
          <tab.icon className="w-3.5 h-3.5" />
          {tab.label}
        </button>
      ))}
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
