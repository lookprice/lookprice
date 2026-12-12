import React from "react";
import {
  Building2,
  ChevronDown,
  Plus,
  SlidersHorizontal,
  FileText,
  BedDouble,
  CalendarDays,
  Users,
  Bell,
  ShieldAlert,
  X,
} from "lucide-react";

interface HotelPmsHeaderAndBannersProps {
  isTr: boolean;
  isPmsExpanded: boolean;
  setIsPmsExpanded: (val: boolean) => void;
  activeViewMode: "grid" | "calendar" | "guests" | "online_reservations";
  setActiveViewMode: (mode: "grid" | "calendar" | "guests" | "online_reservations") => void;
  pendingReservationsCount: number;
  capacityWarning: string | null;
  setCapacityWarning: (val: string | null) => void;
  onAddQuickBooking: () => void;
  onOpenAgePolicy: () => void;
  onExportExcel: () => void;
  onAddNewRoom: () => void;
}

export const HotelPmsHeaderAndBanners: React.FC<HotelPmsHeaderAndBannersProps> = ({
  isTr,
  isPmsExpanded,
  setIsPmsExpanded,
  activeViewMode,
  setActiveViewMode,
  pendingReservationsCount,
  capacityWarning,
  setCapacityWarning,
  onAddQuickBooking,
  onOpenAgePolicy,
  onExportExcel,
  onAddNewRoom,
}) => {
  return (
    <>
      {/* HEADER SECTION - RECONSTRUCTED & COLLAPSIBLE / MINIMALIST */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-col gap-3">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-700 text-white rounded-xl shadow-xs shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-xs tracking-wide text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg">
              Horeca PMS
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsPmsExpanded(!isPmsExpanded)}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 cursor-pointer flex items-center gap-1 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700"
          >
            <span className="text-[11px]">
              {isTr
                ? isPmsExpanded
                  ? "İşlemleri Gizle"
                  : "İşlemleri Göster"
                : isPmsExpanded
                ? "Hide Actions"
                : "Show Actions"}
            </span>
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isPmsExpanded ? "rotate-180" : ""}`} />
          </button>
        </div>

        {isPmsExpanded && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 transition-all">
            {/* REZERVASYON EKLE */}
            <button
              type="button"
              onClick={onAddQuickBooking}
              className="p-2.5 sm:px-3 sm:py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              title={isTr ? "Rezervasyon Ekle" : "Add Booking"}
            >
              <Plus className="h-5 w-5 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">{isTr ? "Rezervasyon Ekle" : "Add Booking"}</span>
            </button>

            {/* İNDİRİMLER */}
            <button
              type="button"
              onClick={onOpenAgePolicy}
              className="p-2.5 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs border border-slate-200 dark:border-slate-700 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              title={isTr ? "İndirimler (Yaş Politikaları)" : "Discounts"}
            >
              <SlidersHorizontal className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-slate-500 shrink-0" />
              <span className="hidden sm:inline">{isTr ? "İndirimler" : "Discounts"}</span>
            </button>

            {/* EXCEL RAPORU */}
            <button
              type="button"
              onClick={onExportExcel}
              className="p-2.5 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
              title={isTr ? "Excel Raporu Al" : "Export Excel"}
            >
              <FileText className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{isTr ? "Excel Raporu" : "Excel"}</span>
            </button>

            {/* YENİ ODA EKLE */}
            <button
              type="button"
              onClick={onAddNewRoom}
              className="p-2.5 sm:px-3 sm:py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-xl font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              title={isTr ? "Yeni Oda Ekle" : "Add Room"}
            >
              <Building2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">{isTr ? "Yeni Oda Ekle" : "Add Room"}</span>
            </button>
          </div>
        )}
      </div>

      {/* MAIN VIEW MODE SWITCHER TABS */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs gap-1.5 max-w-full">
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveViewMode("grid")}
            className={`px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer flex-1 sm:flex-initial ${
              activeViewMode === "grid"
                ? "bg-emerald-700 text-white shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/80"
            }`}
          >
            <BedDouble className="h-4 w-4 shrink-0" />
            <span>{isTr ? "Odalar" : "Rooms"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveViewMode("calendar")}
            className={`px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer flex-1 sm:flex-initial ${
              activeViewMode === "calendar"
                ? "bg-emerald-700 text-white shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/80"
            }`}
          >
            <CalendarDays className="h-4 w-4 shrink-0" />
            <span>{isTr ? "Takvim" : "Calendar"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveViewMode("guests")}
            className={`px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer flex-1 sm:flex-initial ${
              activeViewMode === "guests"
                ? "bg-emerald-700 text-white shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/80"
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>{isTr ? "Misafirler" : "Guests"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveViewMode("online_reservations")}
            className={`px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer flex-1 sm:flex-initial relative ${
              activeViewMode === "online_reservations"
                ? "bg-emerald-700 text-white shadow-xs font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/80"
            }`}
          >
            <Bell className="h-4 w-4 shrink-0" />
            <span>{isTr ? "Web Rezervasyonları" : "Web Bookings"}</span>
            {pendingReservationsCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-rose-600 text-white font-bold text-[10px] rounded-full shadow-xs">
                {pendingReservationsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ONLINE WEB RESERVATION WARNING ALERT BANNER */}
      {pendingReservationsCount > 0 && activeViewMode !== "online_reservations" && (
        <div className="p-3.5 sm:p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/80 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 shrink-0">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isTr
                    ? `Web Rezervasyon Talepleri (${pendingReservationsCount} Bekleyen)`
                    : `Web Hotel Bookings (${pendingReservationsCount})`}
                </h3>
                <span className="px-2 py-0.5 bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 text-[10px] font-bold rounded-md uppercase">
                  {isTr ? "Onay Bekliyor" : "Pending"}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                {isTr
                  ? "Web sitesinden yeni oda rezervasyonu alındı. Odaya yerleştirmek veya onaylamak için inceleyiniz."
                  : "New room reservations have been submitted. Review to assign rooms."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveViewMode("online_reservations")}
            className="w-full md:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>{isTr ? "Talepleri İncele" : "Review"}</span>
            <span>→</span>
          </button>
        </div>
      )}

      {/* OVER CAPACITY WARNING BANNER */}
      {capacityWarning && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-700/80 rounded-2xl flex items-center justify-between text-amber-900 dark:text-amber-200 shadow-sm animate-pulse">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-xs font-bold leading-relaxed">{capacityWarning}</p>
          </div>
          <button
            onClick={() => setCapacityWarning(null)}
            className="p-1 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
};
