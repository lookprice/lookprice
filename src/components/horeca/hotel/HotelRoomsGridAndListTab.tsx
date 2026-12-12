import React from "react";
import {
  BedDouble,
  BedSingle,
  Bed,
  User,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  Plus,
  Edit3,
  Trash2,
  Search,
  Sparkles,
  Receipt,
  Wrench,
  ShieldAlert,
  UserCheck,
  Info,
  X,
  Baby,
  CalendarRange,
  LayoutGrid,
  List,
} from "lucide-react";
import { HotelRoom, parseBedAndCapacity } from "./hotelTypes";

export type RoomStatusFilter = "all" | "vacant" | "occupied" | "reserved" | "checkout_today" | "maintenance" | "staff";

interface HotelRoomsGridAndListTabProps {
  isTr: boolean;
  todayStr: string;
  filteredRooms: HotelRoom[];
  statusFilter: RoomStatusFilter;
  setStatusFilter: (f: RoomStatusFilter) => void;
  searchTerm: string;
  setSearchTerm: (s: string) => void;
  roomDisplayMode: "grid" | "list";
  handleSetRoomDisplayMode: (mode: "grid" | "list") => void;
  showServisDisiInfo: boolean;
  setShowServisDisiInfo: (v: boolean) => void;
  isServisDisiDetailsOpen: boolean;
  setIsServisDisiDetailsOpen: (v: boolean) => void;
  stats: {
    totalRooms: number;
    occupiedRooms: number;
    reservedRooms: number;
    todayCheckOuts: number;
    availableRooms: number;
    maintenanceRooms: number;
    staffRooms: number;
    occupancyRate: number;
  };
  getEffectiveRoomStatus: (room: HotelRoom) => "vacant" | "occupied" | "maintenance" | "staff" | "reserved";
  isTodayCheckOut: (room: HotelRoom) => boolean;
  formatDisplayDate: (dateStr?: string, customFormat?: string) => string;
  onSelectRoomDetail: (room: HotelRoom) => void;
  onOpenRoomCalendar: (roomId: string) => void;
  onQuickStatusChange: (roomId: string, newStatus: HotelRoom["status"]) => void;
  onAddExpenseRoom: (room: HotelRoom) => void;
  onOpenCheckInDirect: (room: HotelRoom) => void;
  onOpenCheckInModal: (room: HotelRoom) => void;
  onCheckOutRoom: (room: HotelRoom) => void;
  onEditRoom: (room: HotelRoom) => void;
  onDeleteRoom: (roomId: string) => void;
}

const BedAndCapacityBadges: React.FC<{ room: HotelRoom; layout: "stacked" | "inline" }> = ({ room, layout }) => {
  const details = parseBedAndCapacity(room);

  const bedIcons = (
    <>
      {Array.from({ length: details.doubleBeds }).map((_, i) => (
        <span
          key={`db-${i}`}
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400"
          title="Çift Kişilik Yatak"
        >
          <BedDouble className="h-3.5 w-3.5" />
        </span>
      ))}
      {Array.from({ length: details.singleBeds }).map((_, i) => (
        <span
          key={`sb-${i}`}
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400"
          title={`Tek Kişilik Yatak ${details.hasBunk ? "(Ranza)" : ""}`}
        >
          <BedSingle className="h-3.5 w-3.5" />
        </span>
      ))}
      {details.doubleBeds === 0 && details.singleBeds === 0 && (
        <span
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
          title={details.rawBedInfo || "Standart Yatak"}
        >
          <Bed className="h-3.5 w-3.5" />
        </span>
      )}
    </>
  );

  const guestIcons = (
    <>
      {Array.from({ length: details.adults }).map((_, i) => (
        <span
          key={`ad-${i}`}
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400"
          title="Yetişkin Misafir"
        >
          <User className="h-4 w-4" />
        </span>
      ))}
      {Array.from({ length: details.children }).map((_, i) => (
        <span
          key={`ch-${i}`}
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400"
          title="Çocuk / Bebek"
        >
          <Baby className="h-4 w-4" />
        </span>
      ))}
    </>
  );

  if (layout === "stacked") {
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1 flex-wrap">{bedIcons}</div>
        <div className="flex items-center gap-1 flex-wrap">{guestIcons}</div>
      </div>
    );
  }

  return (
    <>
      {bedIcons}
      {guestIcons}
    </>
  );
};

export const HotelRoomsGridAndListTab: React.FC<HotelRoomsGridAndListTabProps> = ({
  isTr,
  todayStr,
  filteredRooms,
  statusFilter,
  setStatusFilter,
  searchTerm,
  setSearchTerm,
  roomDisplayMode,
  handleSetRoomDisplayMode,
  showServisDisiInfo,
  setShowServisDisiInfo,
  isServisDisiDetailsOpen,
  setIsServisDisiDetailsOpen,
  stats,
  getEffectiveRoomStatus,
  isTodayCheckOut,
  formatDisplayDate,
  onSelectRoomDetail,
  onOpenRoomCalendar,
  onQuickStatusChange,
  onAddExpenseRoom,
  onOpenCheckInDirect,
  onOpenCheckInModal,
  onCheckOutRoom,
  onEditRoom,
  onDeleteRoom,
}) => {
  const {
    totalRooms,
    occupiedRooms,
    reservedRooms,
    todayCheckOuts,
    availableRooms,
    maintenanceRooms,
    staffRooms,
    occupancyRate,
  } = stats;

  return (
    <div className="space-y-6">
      {/* DASHBOARD MATRIX STATS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
            statusFilter === "all"
              ? "bg-white dark:bg-slate-800 border-indigo-500 ring-2 ring-indigo-400 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
          }`}
        >
          <p className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">
            {isTr ? "Toplam Oda" : "Total Rooms"}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-slate-900 dark:text-white">{totalRooms}</span>
            <BedDouble className="h-3.5 w-3.5 text-slate-400" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("occupied")}
          className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
            statusFilter === "occupied"
              ? "bg-rose-50 dark:bg-rose-950/60 border-rose-500 ring-2 ring-rose-400 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-rose-300"
          }`}
        >
          <p className="text-[9px] font-bold uppercase text-rose-700 dark:text-rose-400 tracking-wider flex items-center gap-1">
            <span>🔴</span>
            <span>{isTr ? "Dolu (Bugün)" : "Occupied"}</span>
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-rose-700 dark:text-rose-400">{occupiedRooms}</span>
            <Users className="h-3.5 w-3.5 text-rose-600" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("reserved")}
          className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
            statusFilter === "reserved"
              ? "bg-amber-50 dark:bg-amber-950/60 border-amber-500 ring-2 ring-amber-400 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-300"
          }`}
        >
          <p className="text-[9px] font-bold uppercase text-amber-800 dark:text-amber-300 tracking-wider flex items-center gap-1">
            <span>🟠</span>
            <span>{isTr ? "Rezerve" : "Reserved"}</span>
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-amber-800 dark:text-amber-300">{reservedRooms}</span>
            <Calendar className="h-3.5 w-3.5 text-amber-600" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("checkout_today")}
          className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
            statusFilter === "checkout_today"
              ? "bg-amber-100 dark:bg-amber-950 border-amber-600 ring-2 ring-amber-500 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-300"
          }`}
        >
          <p className="text-[9px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
            {isTr ? "Bugün Çıkış" : "Check-outs"}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-amber-900 dark:text-amber-200">{todayCheckOuts}</span>
            <Clock className="h-3.5 w-3.5 text-amber-600" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("vacant")}
          className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
            statusFilter === "vacant"
              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-400 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300"
          }`}
        >
          <p className="text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-400 tracking-wider flex items-center gap-1">
            <span>🟢</span>
            <span>{isTr ? "Boş / Müsait" : "Vacant"}</span>
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-emerald-700 dark:text-emerald-400">
              {availableRooms}
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("maintenance")}
          className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
            statusFilter === "maintenance"
              ? "bg-purple-50 dark:bg-purple-950/60 border-purple-500 ring-2 ring-purple-400 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-purple-300"
          }`}
        >
          <p className="text-[9px] font-bold uppercase text-purple-700 dark:text-purple-400 tracking-wider">
            {isTr ? "Tadilat / Servis" : "Maintenance"}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-purple-700 dark:text-purple-400">
              {maintenanceRooms + staffRooms}
            </span>
            <Wrench className="h-3.5 w-3.5 text-purple-600" />
          </div>
        </button>

        <div className="p-2 sm:p-3 bg-slate-900 text-white rounded-xl shadow-xs space-y-1">
          <p className="text-[9px] font-bold uppercase text-emerald-200 tracking-wider">
            {isTr ? "Doluluk" : "Occupancy"}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-xl font-black text-white">%{occupancyRate}</span>
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
          </div>
        </div>
      </div>

      {/* SERVİS DIŞI & ODA KULLANIM BİLGİLENDİRME BANT DÜZEYİ */}
      {showServisDisiInfo && (
        <div className="p-3 bg-indigo-50/90 dark:bg-indigo-950/60 rounded-2xl border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setIsServisDisiDetailsOpen(!isServisDisiDetailsOpen)}
              className="flex items-center gap-2 text-left cursor-pointer hover:opacity-80 transition-opacity"
            >
              <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="font-black text-xs text-indigo-950 dark:text-indigo-100 flex items-center gap-1.5">
                {isTr ? "💡 Oda Durumu & 'Servis Dışı' Nedir?" : "💡 Room Status & Maintenance Info"}
                <span className="text-[10px] font-bold text-indigo-500 underline decoration-dotted">
                  {isServisDisiDetailsOpen
                    ? isTr
                      ? "(Gizle)"
                      : "(Hide)"
                    : isTr
                    ? "(Detayları Göster)"
                    : "(Show Details)"}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowServisDisiInfo(false)}
              className="p-1 hover:bg-indigo-100 dark:hover:bg-indigo-900 rounded-lg transition-colors shrink-0 text-indigo-500 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {isServisDisiDetailsOpen && (
            <div className="pl-6 text-[11px] leading-relaxed font-medium border-l border-indigo-200 dark:border-indigo-700 mt-1">
              <p>
                {isTr
                  ? "Oda üzerindeki 'Servis Dışı' ibaresi; odanın boya, temizlik, arıza veya bakım nedeniyle geçici olarak müşteri satışına kapatıldığını gösterir. Odayı tekrar satışa ve girişe açmak için oda kartındaki durum menüsünden 'Boş / Hazır' seçeneğini tıklamanız yeterlidir."
                  : "The 'Maintenance / Servis Dışı' label means the room is temporarily out of service due to repairs or cleaning. To reactivate it, simply set its status to 'Vacant / Ready'."}
              </p>
            </div>
          )}
        </div>
      )}

      {/* FILTER, SEARCH & LAYOUT TOGGLE BAR */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={isTr ? "Oda no, misafir adı, TC veya oda tipi ile ara..." : "Search room no, guest name, ID..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          {/* LAYOUT MODE SWITCHER */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleSetRoomDisplayMode("grid")}
              className={`p-2.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 ${
                roomDisplayMode === "grid"
                  ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs font-black"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
              title={isTr ? "Kart Görünümü" : "Grid View"}
            >
              <LayoutGrid className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-indigo-500" />
              <span className="hidden sm:inline">{isTr ? "Kart" : "Grid"}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetRoomDisplayMode("list")}
              className={`p-2.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 ${
                roomDisplayMode === "list"
                  ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs font-black"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
              title={isTr ? "Liste Görünümü" : "List View"}
            >
              <List className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-indigo-500" />
              <span className="hidden sm:inline">{isTr ? "Liste" : "List"}</span>
            </button>
          </div>

          {/* HORIZONTAL NON-WRAP SCROLL FILTER ROW */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none pb-1 sm:pb-0 w-full sm:w-auto">
            {[
              { id: "all", label: isTr ? "Tüm Odalar" : "All", icon: <BedDouble className="h-5 w-5 sm:h-3.5 sm:w-3.5 shrink-0" /> },
              { id: "occupied", label: isTr ? "🔴 Dolu" : "Occupied", icon: <Users className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-rose-600 shrink-0" /> },
              { id: "checkout_today", label: isTr ? "⚠️ Çıkışlar" : "Checkouts", alert: true, icon: <Clock className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-amber-600 dark:text-amber-400 shrink-0" /> },
              { id: "vacant", label: isTr ? "🟢 Boş" : "Vacant", icon: <CheckCircle2 className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-emerald-600 shrink-0" /> },
              { id: "maintenance", label: isTr ? "Servis" : "Maint.", icon: <Wrench className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-purple-600 shrink-0" /> },
              { id: "staff", label: isTr ? "Personel" : "Staff", icon: <ShieldAlert className="h-5 w-5 sm:h-3.5 sm:w-3.5 text-purple-600 shrink-0" /> },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id as RoomStatusFilter)}
                className={`p-2.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center min-w-[40px] h-10 sm:h-auto sm:min-w-0 ${
                  statusFilter === f.id
                    ? f.alert
                      ? "bg-amber-600 text-white border border-amber-700 shadow-xs font-black ring-1 ring-amber-400"
                      : "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : f.alert
                    ? "bg-amber-100 dark:bg-amber-950/70 text-amber-950 dark:text-amber-100 border border-amber-300 dark:border-amber-700 font-extrabold hover:bg-amber-200 dark:hover:bg-amber-900"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
                title={f.label}
              >
                {f.icon}
                <span className="hidden sm:inline ml-1">{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ROOM DISPLAY SECTION: LIST (TABLE) OR GRID */}
      {roomDisplayMode === "list" ? (
        /* MINIMALIST LIST VIEW FOR MULTI-ROOM HOTELS */
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-3.5 pl-5">Oda No</th>
                  <th className="p-3.5">Kapasite</th>
                  <th className="p-3.5">Gecelik Fiyat</th>
                  <th className="p-3.5">Oda Durumu</th>
                  <th className="p-3.5">Konaklayan Misafir</th>
                  <th className="p-3.5">Folio / Adisyon</th>
                  <th className="p-3.5 pr-5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200">
                {(filteredRooms?.length || 0) === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 font-medium">
                      Arama kriterlerine uygun oda bulunamadı.
                    </td>
                  </tr>
                ) : (
                  (filteredRooms || []).map((room) => {
                    const isTodayOut = isTodayCheckOut(room);
                    const folioAmount = room.folio?.total_amount || 0;
                    const effStatus = getEffectiveRoomStatus(room);

                    return (
                      <tr key={room.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-3.5 pl-5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectRoomDetail(room)}
                              className="text-left hover:opacity-80 cursor-pointer group"
                              title="Oda & Misafir Detayı"
                            >
                              <span className="text-sm font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                Oda #{room.room_number}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenRoomCalendar(room.id)}
                              className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                              title={`Oda #${room.room_number} Takvimini Aç`}
                            >
                              <CalendarRange className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <BedAndCapacityBadges room={room} layout="stacked" />
                        </td>
                        <td className="p-3.5 font-black text-slate-900 dark:text-white">
                          ₺{(room.price_per_night || 2500).toLocaleString("tr-TR")}
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <select
                              value={effStatus}
                              onChange={(e) => onQuickStatusChange(room.id, e.target.value as any)}
                              className={`px-2.5 py-1 rounded-xl text-xs font-black cursor-pointer border outline-none transition-all ${
                                effStatus === "occupied"
                                  ? "bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-800"
                                  : effStatus === "vacant"
                                  ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800"
                                  : effStatus === "maintenance"
                                  ? "bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-200 border-purple-300 dark:border-purple-800"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300"
                              }`}
                            >
                              <option value="vacant" className="text-slate-900 bg-white">🟢 Boş</option>
                              <option value="occupied" className="text-slate-900 bg-white">🔴 Dolu (Bugün)</option>
                              <option value="maintenance" className="text-slate-900 bg-white">🛠️ Bakımda</option>
                              <option value="staff" className="text-slate-900 bg-white">👤 Personel</option>
                              <option value="disabled" className="text-slate-900 bg-white">⛔ Pasif</option>
                            </select>
                            {isTodayOut && (
                              <span className="px-2 py-0.5 bg-amber-500 text-white rounded text-[10px] font-black animate-pulse whitespace-nowrap">
                                Bugün Çıkış
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5">
                          {(() => {
                            if (effStatus === "occupied" && room.current_guest) {
                              return (
                                <button
                                  type="button"
                                  onClick={() => onSelectRoomDetail(room)}
                                  className="text-left hover:opacity-80 cursor-pointer group"
                                  title="Misafir Kimlik Künyesi Aç"
                                >
                                  <div className="font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                                    <Users className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                                    <span>
                                      {room.current_guest.first_name} {room.current_guest.last_name}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 font-medium">
                                    {formatDisplayDate(room.current_guest.check_in_date)} ➔{" "}
                                    {formatDisplayDate(room.current_guest.check_out_date)}
                                  </div>
                                </button>
                              );
                            }

                            if (effStatus === "maintenance" || effStatus === "staff") {
                              return (
                                <span className="text-[11px] text-purple-600 dark:text-purple-400 italic font-medium">
                                  {room.notes || (effStatus === "staff" ? "Personel Tahsisli" : "Bakımda / Kullanıma kapalı")}
                                </span>
                              );
                            }

                            const futureList: Array<{ name: string; checkIn: string; checkOut: string }> = [];
                            if (room.current_guest && room.current_guest.check_in_date > todayStr) {
                              futureList.push({
                                name: `${room.current_guest.first_name} ${room.current_guest.last_name}`,
                                checkIn: room.current_guest.check_in_date,
                                checkOut: room.current_guest.check_out_date,
                              });
                            }
                            if (Array.isArray(room.reservations)) {
                              room.reservations.forEach((r) => {
                                if ((r as any).status !== "cancelled" && r.check_in_date > todayStr) {
                                  const name = `${r.first_name} ${r.last_name}`;
                                  if (!futureList.some((f) => f.name === name && f.checkIn === r.check_in_date)) {
                                    futureList.push({
                                      name,
                                      checkIn: r.check_in_date,
                                      checkOut: r.check_out_date,
                                    });
                                  }
                                }
                              });
                            }
                            futureList.sort((a, b) => a.checkIn.localeCompare(b.checkIn));

                            if (futureList.length === 0) {
                              return (
                                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center gap-1">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                                  <span>Boş / Müsait</span>
                                </span>
                              );
                            }

                            const nextRes = futureList[0];
                            const remainingCount = futureList.length - 1;

                            return (
                              <button
                                type="button"
                                onClick={() => onOpenRoomCalendar(room.id)}
                                className="text-left group cursor-pointer block"
                                title={`Oda #${room.room_number} için ${futureList.length} adet gelecek rezervasyon var. Takvimde görmek için tıklayın.`}
                              >
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-black text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                    <Calendar className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <span>
                                      Gelecek Rez: {nextRes.name} ({formatDisplayDate(nextRes.checkIn)})
                                    </span>
                                  </span>

                                  {remainingCount > 0 && (
                                    <span className="text-[10px] font-black text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/80 border border-indigo-300 dark:border-indigo-800 px-1.5 py-0.5 rounded-md">
                                      +{remainingCount} Rezervasyon Daha
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                                  (Bugün Müsait)
                                </div>
                              </button>
                            );
                          })()}
                        </td>
                        <td className="p-3.5">
                          {effStatus === "occupied" ? (
                            <div className="flex items-center gap-2">
                              <span className="font-black text-rose-600 dark:text-rose-400">
                                ₺{folioAmount.toLocaleString("tr-TR")}
                              </span>
                              <button
                                onClick={() => onAddExpenseRoom(room)}
                                className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
                                title="Adisyon Ekle"
                              >
                                + Adisyon
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-3.5 pr-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectRoomDetail(room)}
                              className="p-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                              title="Detay / Misafirler"
                            >
                              <Info className="h-4 w-4" />
                            </button>
                            {(effStatus === "vacant" || effStatus === "reserved") && (
                              <button
                                onClick={() => onOpenCheckInDirect(room)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>{isTr ? "Giriş Ekle" : "Check-In"}</span>
                              </button>
                            )}
                            {effStatus === "occupied" && (
                              <button
                                onClick={() => onCheckOutRoom(room)}
                                className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Receipt className="h-3.5 w-3.5" />
                                <span>{isTr ? "Çıkış" : "Checkout"}</span>
                              </button>
                            )}
                            {effStatus === "maintenance" && (
                              <button
                                onClick={() => onQuickStatusChange(room.id, "vacant")}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                                title="Odayı Aktifleştir"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{isTr ? "Aktifleştir" : "Activate"}</span>
                              </button>
                            )}
                            <button
                              onClick={() => onEditRoom(room)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Düzenle"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => onDeleteRoom(room.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                              title="Odayı Sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ROOM MATRIX GRID */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredRooms.map((room) => {
            const isTodayOut = isTodayCheckOut(room);
            const folioAmount = room.folio?.total_amount || 0;
            const effStatus = getEffectiveRoomStatus(room);

            return (
              <div
                key={room.id}
                className={`relative rounded-2xl p-4 border transition-all duration-200 flex flex-col justify-between space-y-3 shadow-xs bg-white dark:bg-slate-900 ${
                  isTodayOut
                    ? "border-amber-400 dark:border-amber-600/80 border-t-4 border-t-amber-500"
                    : effStatus === "occupied"
                    ? "border-rose-300 dark:border-rose-800/80 border-t-4 border-t-rose-600 shadow-rose-500/5"
                    : effStatus === "reserved"
                    ? "border-amber-300 dark:border-amber-800/80 border-t-4 border-t-amber-500 shadow-amber-500/5"
                    : effStatus === "vacant"
                    ? "border-emerald-200 dark:border-emerald-800/80 border-t-4 border-t-emerald-500 hover:border-emerald-300"
                    : effStatus === "staff"
                    ? "border-indigo-200 dark:border-indigo-800/80 border-t-4 border-t-indigo-500"
                    : "border-purple-200 dark:border-purple-800/80 border-t-4 border-t-purple-500"
                }`}
              >
                {/* TOP ROOM CARD HEADER */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onSelectRoomDetail(room)}
                        className="text-base font-bold text-slate-900 dark:text-white tracking-tight hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer text-left"
                        title="Oda & Misafir Detayını Aç"
                      >
                        Oda #{room.room_number}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRoomCalendar(room.id)}
                        className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title={`Oda #${room.room_number} Takvimini Aç`}
                      >
                        <CalendarRange className="h-4 w-4" />
                      </button>

                      {/* REAL-TIME STATUS BADGE PILL */}
                      {effStatus === "occupied" && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 border border-rose-300 dark:border-rose-800 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                          🔴 Dolu (Bugün)
                        </span>
                      )}
                      {effStatus === "vacant" && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          🟢 Boş / Müsait
                        </span>
                      )}
                      {effStatus === "maintenance" && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200 border border-purple-300 dark:border-purple-800 flex items-center gap-1">
                          🛠️ Bakımda
                        </span>
                      )}
                      {effStatus === "staff" && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-800 flex items-center gap-1">
                          👤 Personel
                        </span>
                      )}
                    </div>

                    {/* SPECS BADGES - CLEAN HORIZONTAL BADGES */}
                    <div className="flex items-center gap-1 flex-wrap mt-1.5">
                      <BedAndCapacityBadges room={room} layout="inline" />

                      <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 h-6 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
                        ₺{(room.price_per_night || 2500).toLocaleString("tr-TR")}/gece
                      </span>
                    </div>
                  </div>

                  {/* QUICK STATUS CHANGE DROPDOWN ON CARD */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isTodayOut && (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-amber-600 text-white uppercase tracking-wider flex items-center gap-1 shadow-xs whitespace-nowrap">
                        <Clock className="h-2.5 w-2.5" />
                        Çıkış Günü
                      </span>
                    )}
                    <select
                      value={effStatus}
                      onChange={(e) => onQuickStatusChange(room.id, e.target.value as any)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer border outline-none transition-all max-w-[85px] ${
                        effStatus === "occupied"
                          ? "bg-rose-100 dark:bg-rose-950 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-700"
                          : effStatus === "vacant"
                          ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700"
                          : effStatus === "maintenance"
                          ? "bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border-purple-300 dark:border-purple-700"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-200 border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      <option value="vacant" className="text-slate-900 bg-white">🟢 Boş</option>
                      <option value="occupied" className="text-slate-900 bg-white">🔴 Dolu</option>
                      <option value="maintenance" className="text-slate-900 bg-white">🛠️ Bakımda</option>
                      <option value="staff" className="text-slate-900 bg-white">👤 Personel</option>
                      <option value="disabled" className="text-slate-900 bg-white">⛔ Pasif</option>
                    </select>
                  </div>
                </div>

                {/* GUEST INFO / RESERVATION DETAILS BASED ON EFFECTIVE STATUS */}
                {effStatus === "occupied" && room.current_guest && (
                  <div className="p-2.5 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200/80 dark:border-rose-900/40 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {room.current_guest.first_name} {room.current_guest.last_name}
                        </span>
                      </div>
                      {room.current_guest.discount_rate > 0 && (
                        <span className="text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded">
                          %{room.current_guest.discount_rate} İndirim
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 space-y-0.5">
                      <p className="flex justify-between">
                        <span>Konaklama Tarihleri:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {formatDisplayDate(room.current_guest.check_in_date)} ➔{" "}
                          {formatDisplayDate(room.current_guest.check_out_date)}
                        </span>
                      </p>
                      {Array.isArray(room.additional_guests) && room.additional_guests.length > 0 && (
                        <p className="flex justify-between">
                          <span>Ek Misafir:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            +{room.additional_guests.length} Kişi
                          </span>
                        </p>
                      )}
                    </div>

                    {/* FOLIO HARCAMA HESABI */}
                    <div className="pt-1.5 border-t border-rose-200/60 dark:border-rose-900/40 flex items-center justify-between">
                      <div>
                        <p className="text-[9px] font-bold uppercase text-slate-400">Adisyon Borcu</p>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          ₺{folioAmount.toLocaleString("tr-TR")}
                        </p>
                      </div>

                      <button
                        onClick={() => onAddExpenseRoom(room)}
                        className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 rounded-lg text-[10px] font-bold text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Adisyon Ekle</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* FUTURE BOOKING INFO WHEN VACANT */}
                {effStatus === "vacant" &&
                  Boolean(
                    (room.current_guest && room.current_guest.check_in_date > todayStr) ||
                      (Array.isArray(room.reservations) &&
                        room.reservations.some((res) => (res as any).status !== "cancelled" && res.check_in_date > todayStr))
                  ) && (
                    <div className="p-2 bg-amber-50/80 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/80 space-y-0.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                          <Calendar className="w-3 h-3 text-amber-600" />
                          <span>Gelecek Rezervasyon Var</span>
                        </div>
                        <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-1 py-0.2 rounded">
                          Bugün Müsait
                        </span>
                      </div>
                      {(() => {
                        const futureGuest =
                          room.current_guest && room.current_guest.check_in_date > todayStr
                            ? room.current_guest
                            : room.reservations?.find(
                                (res) => (res as any).status !== "cancelled" && res.check_in_date > todayStr
                              );
                        if (!futureGuest) return null;
                        return (
                          <>
                            <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">
                              {futureGuest.first_name} {futureGuest.last_name}
                            </p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                              {formatDisplayDate(futureGuest.check_in_date)} ➔ {formatDisplayDate(futureGuest.check_out_date)}
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  )}

                {/* NOTES IF MAINTENANCE/STAFF */}
                {(effStatus === "maintenance" || effStatus === "staff") && (
                  <div className="p-2.5 bg-purple-50/70 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-900/60 space-y-2">
                    <p className="text-[11px] font-medium text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 shrink-0 text-purple-600" />
                      <span>{room.notes || "Oda bakım veya teknik servise alınmıştır."}</span>
                    </p>
                    {effStatus === "maintenance" && (
                      <button
                        onClick={() => onQuickStatusChange(room.id, "vacant")}
                        className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isTr ? "Aktifleştir" : "Activate"}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* ACTION BUTTONS */}
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectRoomDetail(room)}
                    className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                    title="Detay / Misafirler"
                  >
                    <Info className="h-4 w-4 text-slate-500" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onEditRoom(room)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="Oda Ayarları"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => onDeleteRoom(room.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                      title="Odayı Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {(effStatus === "vacant" || effStatus === "reserved") && (
                    <button
                      onClick={() => onOpenCheckInModal(room)}
                      className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>{isTr ? "Giriş Ekle" : "Check-In"}</span>
                    </button>
                  )}

                  {effStatus === "occupied" && (
                    <button
                      onClick={() => onCheckOutRoom(room)}
                      className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span>{isTr ? "Çıkış" : "Checkout"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
