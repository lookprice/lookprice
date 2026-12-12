import React from "react";
import {
  Clock,
  Sparkles,
  BedDouble,
  Building2,
  CheckCircle2,
  Users,
  ShieldCheck,
  Camera
} from "lucide-react";
import { Store } from "../../../types";
import { HotelRoom } from "../HotelRoomManagement";
import { BoardOptionKey } from "./cafeTypes";
import {
  getRoomImages,
  isRoomAvailableForDates,
  getRoomBoardList
} from "./cafeHotelPricing";

interface CafeHotelRoomsSectionProps {
  store: Store;
  rooms: HotelRoom[];
  isDarkTheme: boolean;
  searchCheckIn: string;
  searchCheckOut: string;
  searchBoardType: string;
  onViewRoomDetail: (room: HotelRoom) => void;
  onStartBooking: (room: HotelRoom, defaultBoard: BoardOptionKey) => void;
}

export const CafeHotelRoomsSection: React.FC<CafeHotelRoomsSectionProps> = ({
  store,
  rooms,
  isDarkTheme,
  searchCheckIn,
  searchCheckOut,
  searchBoardType,
  onViewRoomDetail,
  onStartBooking
}) => {
  return (
    <section id="rooms" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-xl mx-auto space-y-2 mb-8">
        <div className={`text-[10px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5 ${
          isDarkTheme ? "text-slate-300" : "text-emerald-700 dark:text-emerald-400"
        }`}>
          <Building2 className={`w-3.5 h-3.5 ${isDarkTheme ? "text-slate-300" : "text-emerald-600"}`} />
          <span>OTEL KONAKLAMA & SÜİTLER</span>
        </div>
        <h2 className={`text-2xl md:text-3xl font-black tracking-tight font-sans ${
          isDarkTheme ? "text-white" : "text-slate-900"
        }`}>
          Müsait Odalar ve Pansiyon Seçenekleri
        </h2>
        <p className={`text-xs font-semibold ${
          isDarkTheme ? "text-slate-400" : "text-slate-600"
        }`}>
          Gecelik fiyatlar, oda olanakları ve LookPrice VIP esnek iptal avantajları
        </p>
      </div>

      {/* HOTEL CONCEPT & AMENITIES BAR */}
      <div className="mb-8 p-4 sm:p-5 bg-slate-900 rounded-2xl text-slate-100 shadow-lg space-y-3 border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center text-slate-200 border border-slate-700">
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-wider">
                {store.name} Tesis Olanakları & Konsept Hizmetler
              </h3>
              <p className="text-[10px] text-slate-400 font-mono">
                Giriş: <strong className="text-slate-200">{store.branding?.check_in_time || "14:00"}</strong> • Çıkış: <strong className="text-slate-200">{store.branding?.check_out_time || "12:00"}</strong>
              </p>
            </div>
          </div>

          {store.branding?.cancellation_policy && (
            <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg text-slate-300 text-[10px] font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate max-w-xs">{store.branding.cancellation_policy}</span>
            </div>
          )}
        </div>

        {/* AMENITIES PILLS */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {(store.branding?.hotel_amenities && store.branding.hotel_amenities.length > 0
            ? store.branding.hotel_amenities
            : ["Açık Havuz", "SPA & Wellness", "Özel Plaj", "Ücretsiz Wi-Fi", "Vale & Otopark", "Restoran & Bar", "24/7 Resepsiyon"]
          ).map((amenityItem: string, idx: number) => (
            <span
              key={idx}
              className="px-2.5 py-0.5 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1"
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>{amenityItem}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room) => {
          const isAvailable = isRoomAvailableForDates(room, searchCheckIn, searchCheckOut);
          const boardList = getRoomBoardList(room, searchCheckIn);
          const cheapestBoard = boardList.reduce((min, b) => b.price < min.price ? b : min, boardList[0]);
          const displayedBoard = searchBoardType === 'all' ? cheapestBoard : (boardList.find(b => b.key === searchBoardType) || cheapestBoard);
          const roomPhotoList = getRoomImages(room);

          return (
            <div
              key={room.id}
              className="bg-slate-900 rounded-2xl border border-slate-800 hover:border-slate-700 shadow-sm transition-all duration-300 overflow-hidden flex flex-col justify-between group"
            >
              <div>
                {/* PHOTO COVER */}
                <div className="relative h-48 w-full bg-slate-950 overflow-hidden cursor-pointer" onClick={() => onViewRoomDetail(room)}>
                  <img
                    src={roomPhotoList[0]}
                    alt={room.room_type}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                  />
                  <div className="absolute top-2.5 left-2.5 bg-slate-950/90 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded border border-slate-800">
                    Oda #{room.room_number}
                  </div>

                  {/* DATE-SPECIFIC AVAILABILITY BADGE */}
                  {isAvailable ? (
                    <div className="absolute top-2.5 right-2.5 bg-emerald-600/95 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Müsait
                    </div>
                  ) : (
                    <div className="absolute top-2.5 right-2.5 bg-rose-600/95 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {room.status === 'maintenance' ? 'Bakımda' : 'Seçili Tarihte Dolu'}
                    </div>
                  )}

                  <div className="absolute bottom-2.5 left-2.5 bg-slate-950/80 backdrop-blur-xs text-slate-200 text-[9px] font-black px-2 py-1 rounded-lg border border-slate-800 flex items-center gap-1">
                    <Camera className="w-3 h-3 text-slate-300" />
                    <span>{roomPhotoList.length} Fotoğraf</span>
                  </div>
                </div>

                {/* CONTENT */}
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-black text-white text-base group-hover:text-slate-200 transition-colors flex items-center justify-between font-sans">
                      <a
                        href={`${typeof window !== 'undefined' && window.location.pathname.startsWith('/s/') ? `/s/${window.location.pathname.split('/')[2]}` : ''}/p/room_${encodeURIComponent(String(room.id || room.room_number))}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onViewRoomDetail(room);
                        }}
                        className="inherit"
                      >
                        {room.room_type}
                      </a>
                    </h3>
                    <div className="flex items-center gap-2.5 text-[11px] text-slate-400 font-medium mt-0.5">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-500" />
                        Maks {room.capacity} Kişi
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <BedDouble className="w-3 h-3 text-slate-500" />
                        {room.bed_info || 'Çift Kişilik Yatak'}
                      </span>
                    </div>
                  </div>

                  {/* BOARD RATES TABLE FOR SELECTED DATES */}
                  <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 space-y-1.5 text-xs">
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Pansiyon Seçenekleri</span>
                      <span>Gecelik Fiyat</span>
                    </div>

                    <div className="space-y-1">
                      {boardList.map((opt) => {
                        const isSelected = searchBoardType === 'all'
                          ? opt.key === cheapestBoard.key
                          : opt.key === searchBoardType;

                        return (
                          <div
                            key={opt.key}
                            className={`flex justify-between items-center px-2 py-1 rounded-lg text-[11px] transition-colors ${
                              isSelected
                                ? 'bg-slate-800/90 text-white font-black border border-slate-700'
                                : 'text-slate-300 font-medium hover:bg-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              {isSelected && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
                              <span className="truncate">{opt.label}</span>
                              {opt.isSpecial && (
                                <span className="text-[8px] bg-amber-500/20 text-amber-300 px-1 rounded font-bold">Özel</span>
                              )}
                            </span>
                            <div className="flex items-center shrink-0 ml-2">
                              <span className="font-bold text-slate-100">
                                ₺{opt.price.toLocaleString('tr-TR')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* ACTION FOOTER */}
              <div className="p-4 pt-0 border-t border-slate-800/60 flex items-center justify-between gap-2 mt-3">
                <div>
                  <span className="block text-[8px] font-black uppercase text-slate-400">
                    {searchBoardType === 'all' ? 'Gecelik En Uygun' : `Gecelik (${displayedBoard.label})`}
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-base font-black text-white">
                      ₺{displayedBoard.price.toLocaleString('tr-TR')}
                    </span>
                    {searchBoardType === 'all' && (
                      <span className="text-[9px] text-slate-400 font-bold">'den başlayan</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onViewRoomDetail(room)}
                    className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Detay
                  </button>

                  <button
                    onClick={() => {
                      const defaultBoard = searchBoardType !== 'all' ? (searchBoardType as BoardOptionKey) : cheapestBoard.key;
                      onStartBooking(room, defaultBoard);
                    }}
                    disabled={!isAvailable}
                    className={`px-3.5 py-2 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer shadow-xs ${
                      isAvailable
                        ? "bg-slate-100 hover:bg-white text-slate-950 active:scale-95"
                        : "bg-slate-800 text-slate-500 cursor-not-allowed"
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{isAvailable ? "Rezerve Et" : "Dolu"}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
