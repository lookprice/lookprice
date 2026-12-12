import React, { useState } from "react";
import {
  Building2,
  ChevronDown,
  Filter,
  Home,
  Layers,
  MapPin,
  RotateCcw,
  Sparkles,
  Tag,
} from "lucide-react";
import { getAvailableSubRegions, getAvailableSubTypes } from "../../data/realEstateConfig";

interface MarketplaceRealEstateFiltersProps {
  isMobileFiltersOpen: boolean;
  reFihristTab: string;
  setReFihristTab: (val: any) => void;
  rePropertyType: string;
  setRePropertyType: (val: string) => void;
  reSubPropertyType: string;
  setReSubPropertyType: (val: string) => void;
  reSubPropertyTypes: string[];
  setReSubPropertyTypes: React.Dispatch<React.SetStateAction<string[]>>;
  reRegion: string;
  setReRegion: (val: string) => void;
  reSubRegions: string[];
  setReSubRegions: React.Dispatch<React.SetStateAction<string[]>>;
  reRooms: string[];
  setReRooms: React.Dispatch<React.SetStateAction<string[]>>;
  priceRange: string;
  setPriceRange: (val: string) => void;
  reFurnished: string;
  setReFurnished: (val: string) => void;
  reKocanType: string;
  setReKocanType: (val: string) => void;
  activeTags: string[];
  setActiveTags: React.Dispatch<React.SetStateAction<string[]>>;
  setSearchQuery: (val: string) => void;
}

export const MarketplaceRealEstateFilters: React.FC<MarketplaceRealEstateFiltersProps> = ({
  isMobileFiltersOpen,
  reFihristTab,
  setReFihristTab,
  rePropertyType,
  setRePropertyType,
  reSubPropertyType,
  setReSubPropertyType,
  reSubPropertyTypes,
  setReSubPropertyTypes,
  reRegion,
  setReRegion,
  reSubRegions,
  setReSubRegions,
  reRooms,
  setReRooms,
  priceRange,
  setPriceRange,
  reFurnished,
  setReFurnished,
  reKocanType,
  setReKocanType,
  activeTags,
  setActiveTags,
  setSearchQuery,
}) => {
  const [isSubTypeDropdownOpen, setIsSubTypeDropdownOpen] = useState<boolean>(false);
  const [isRoomsDropdownOpen, setIsRoomsDropdownOpen] = useState<boolean>(false);

  return (
    <div className="space-y-4 pb-4 border-b border-slate-800">
      {/* EMLAK PORTFÖY FİLTRE BAR (RESTATED MODEL) */}
      <div className="bg-slate-950/80 p-4 md:p-5 rounded-2xl border border-blue-500/20 shadow-xl space-y-4">
        <div className={`${isMobileFiltersOpen ? 'block' : 'hidden md:block'} space-y-4`}>
          {/* PRIMARY EMLAK SELECT CONTROLS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {/* 1. İLAN NİYETİ (SATILIK / KİRALIK / TÜMÜ) */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Tag className="w-3 h-3 text-blue-400" /> Durum
              </label>
              <div className="flex p-0.5 bg-slate-900 rounded-xl border border-slate-800">
                <button
                  onClick={() => setReFihristTab("all")}
                  className={`flex-1 py-1.5 text-[11px] font-black rounded-lg transition-all cursor-pointer ${
                    reFihristTab === "all" ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Tümü
                </button>
                <button
                  onClick={() => setReFihristTab("satilik")}
                  className={`flex-1 py-1.5 text-[11px] font-black rounded-lg transition-all cursor-pointer ${
                    reFihristTab === "satilik" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Satılık
                </button>
                <button
                  onClick={() => setReFihristTab("kiralik")}
                  className={`flex-1 py-1.5 text-[11px] font-black rounded-lg transition-all cursor-pointer ${
                    reFihristTab === "kiralik" ? "bg-purple-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Kiralık
                </button>
              </div>
            </div>

            {/* 2. MÜLK TİPİ */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Building2 className="w-3 h-3 text-amber-400" /> Mülk Tipi
              </label>
              <select
                value={rePropertyType}
                onChange={(e) => {
                  setRePropertyType(e.target.value);
                  setReSubPropertyType("all");
                }}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Tipler</option>
                <option value="residence">🏢 Konut / Residence</option>
                <option value="commercial">🏪 Ticari</option>
                <option value="land">🏞️ Arsa</option>
              </select>
            </div>

            {/* 3. ALT MÜLK TİPİ (MULTI-SELECT) */}
            <div className="space-y-1 relative">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3 text-emerald-400" /> Alt Tip
                </span>
                {reSubPropertyTypes.length > 0 && (
                  <span className="text-[9px] text-emerald-400 font-bold">
                    {reSubPropertyTypes.length} Seçili
                  </span>
                )}
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsSubTypeDropdownOpen(!isSubTypeDropdownOpen);
                  setIsRoomsDropdownOpen(false);
                }}
                className={`w-full p-2 bg-slate-900 rounded-xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  reSubPropertyTypes.length > 0
                    ? "border-emerald-500/80 text-emerald-300 ring-1 ring-emerald-500/30"
                    : "border-slate-800 text-white hover:border-slate-700"
                }`}
              >
                <span className="truncate">
                  {reSubPropertyTypes.length === 0
                    ? "Tüm Alt Tipler"
                    : reSubPropertyTypes.length === 1
                      ? reSubPropertyTypes[0]
                      : `${reSubPropertyTypes.length} Alt Tip Seçili`}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isSubTypeDropdownOpen ? 'rotate-180 text-emerald-400' : 'text-slate-400'}`} />
              </button>

              {isSubTypeDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-2 z-50 space-y-1.5 backdrop-blur-md">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 text-[10px] font-bold">
                    <span className="text-slate-400">Alt Mülk Tipleri</span>
                    {reSubPropertyTypes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setReSubPropertyTypes([])}
                        className="text-rose-400 hover:text-rose-300 underline cursor-pointer"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                    {getAvailableSubTypes(rePropertyType).map((sub) => {
                      const isChecked = reSubPropertyTypes.includes(sub);
                      return (
                        <label
                          key={sub}
                          onClick={(e) => {
                            e.preventDefault();
                            setReSubPropertyTypes(prev =>
                              prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]
                            );
                          }}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                            isChecked
                              ? "bg-emerald-950/80 text-emerald-200 border border-emerald-800/80 font-bold"
                              : "text-slate-300 hover:bg-slate-900 border border-transparent"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="w-3.5 h-3.5 rounded border-slate-700 text-emerald-600 focus:ring-0 bg-slate-900 cursor-pointer pointer-events-none"
                          />
                          <span className="truncate">{sub}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 4. ŞEHİR */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <MapPin className="w-3 h-3 text-rose-500" /> Şehir
              </label>
              <select
                value={reRegion}
                onChange={(e) => {
                  setReRegion(e.target.value);
                  setReSubRegions([]);
                }}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Şehirler</option>
                <option value="girne">Girne</option>
                <option value="lefkoşa">Lefkoşa</option>
                <option value="gazimağusa">Gazimağusa</option>
                <option value="iskele">İskele</option>
                <option value="lefke">Lefke</option>
                <option value="güzelyurt">Güzelyurt</option>
              </select>
            </div>

            {/* 5. ODA SAYISI (MULTI-SELECT) */}
            <div className="space-y-1 relative">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Home className="w-3 h-3 text-cyan-400" /> Oda Sayısı
                </span>
                {reRooms.length > 0 && (
                  <span className="text-[9px] text-cyan-400 font-bold">
                    {reRooms.length} Seçili
                  </span>
                )}
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsRoomsDropdownOpen(!isRoomsDropdownOpen);
                  setIsSubTypeDropdownOpen(false);
                }}
                className={`w-full p-2 bg-slate-900 rounded-xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  reRooms.length > 0
                    ? "border-cyan-500/80 text-cyan-300 ring-1 ring-cyan-500/30"
                    : "border-slate-800 text-white hover:border-slate-700"
                }`}
              >
                <span className="truncate">
                  {reRooms.length === 0
                    ? "Tüm Odalar"
                    : reRooms.length === 1
                      ? reRooms[0]
                      : `${reRooms.length} Oda Seçili`}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isRoomsDropdownOpen ? 'rotate-180 text-cyan-400' : 'text-slate-400'}`} />
              </button>

              {isRoomsDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-56 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-2 z-50 space-y-1.5 backdrop-blur-md">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 text-[10px] font-bold">
                    <span className="text-slate-400">Oda Seçenekleri</span>
                    {reRooms.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setReRooms([])}
                        className="text-rose-400 hover:text-rose-300 underline cursor-pointer"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                    {["1+0", "1+1", "2+1", "3+1", "4+1", "5+", "Penthouse"].map((room) => {
                      const isChecked = reRooms.includes(room);
                      return (
                        <label
                          key={room}
                          onClick={(e) => {
                            e.preventDefault();
                            setReRooms(prev =>
                              prev.includes(room) ? prev.filter(r => r !== room) : [...prev, room]
                            );
                          }}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                            isChecked
                              ? "bg-cyan-950/80 text-cyan-200 border border-cyan-800/80 font-bold"
                              : "text-slate-300 hover:bg-slate-900 border border-transparent"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="w-3.5 h-3.5 rounded border-slate-700 text-cyan-600 focus:ring-0 bg-slate-900 cursor-pointer pointer-events-none"
                          />
                          <span className="truncate">{room === "1+0" ? "1+0 (Stüdyo)" : room === "5+" ? "5+1 ve üzeri" : room}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 6. FİYAT ARALIĞI */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-400" /> Fiyat
              </label>
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Fiyatlar</option>
                <option value="0-150000">£150.000 Altı</option>
                <option value="150000-300000">£150k - £300k</option>
                <option value="300000-500000">£300k - £500k</option>
                <option value="500000+">£500.000 Üstü Lüks</option>
              </select>
            </div>
          </div>

          {/* COMPACT 2 SÜTUNLU ALT İLÇE & BÖLGE SEÇ KUTULARI ROW (Only if city selected) */}
          {reRegion !== "all" && (() => {
            const availableSubRegions = getAvailableSubRegions(reRegion);
            if (availableSubRegions.length === 0) return null;
            return (
              <div className="pt-3 space-y-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-purple-400" /> 📍 {reRegion.toUpperCase()} İLÇE VE BÖLGELERİ ({reSubRegions.length > 0 ? `${reSubRegions.length} Bölge Seçili` : 'Tümü'}):
                  </span>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <button
                      onClick={() => setReSubRegions(availableSubRegions)}
                      className="text-purple-400 hover:text-purple-200 cursor-pointer"
                    >
                      Tümünü Seç
                    </button>
                    <span className="text-slate-600">•</span>
                    <button
                      onClick={() => setReSubRegions([])}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      Temizle
                    </button>
                  </div>
                </div>

                {/* Tek Satırda 2 Bölge Kompakt Seç Kutuları */}
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1.5 max-h-48 overflow-y-auto p-2 bg-slate-950/70 rounded-xl border border-slate-800">
                  {availableSubRegions.map((sub) => {
                    const isSelected = reSubRegions.includes(sub);
                    return (
                      <label
                        key={sub}
                        onClick={(e) => {
                          e.preventDefault();
                          setReSubRegions(prev =>
                            prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]
                          );
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all select-none ${
                          isSelected
                            ? "bg-purple-950/80 border-purple-500 text-purple-200 font-bold shadow-sm"
                            : "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:text-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 rounded border-slate-700 text-purple-600 focus:ring-0 bg-slate-900 cursor-pointer pointer-events-none"
                        />
                        <span className="truncate">{sub}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* ACTIVE SELECTION TAGS & RESET BAR */}
          {(reFihristTab !== "all" || rePropertyType !== "all" || reSubPropertyTypes.length > 0 || (reSubPropertyType && reSubPropertyType !== "all") || reRegion !== "all" || reSubRegions.length > 0 || reRooms.length > 0 || priceRange !== "all" || reFurnished !== "all" || reKocanType !== "all" || activeTags.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <span className="text-[10px] font-black uppercase text-slate-400 mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3 text-blue-400" /> Aktif Filtreler:
              </span>

              {reFihristTab !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-600/30 text-blue-300 rounded-lg text-[11px] font-bold border border-blue-500/40">
                  {reFihristTab === "satilik" ? "Satılık" : "Kiralık"}
                  <button onClick={() => setReFihristTab("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {rePropertyType !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-500/20 text-amber-300 rounded-lg text-[11px] font-bold border border-amber-500/30">
                  {rePropertyType === "residence" ? "Konut" : rePropertyType === "commercial" ? "Ticari" : "Arsa"}
                  <button onClick={() => { setRePropertyType("all"); setReSubPropertyTypes([]); }} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {reSubPropertyTypes.map((st) => (
                <span key={st} className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-lg text-[11px] font-bold border border-emerald-500/30">
                  {st}
                  <button onClick={() => setReSubPropertyTypes(prev => prev.filter(s => s !== st))} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              ))}

              {reRegion !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-500/20 text-rose-300 rounded-lg text-[11px] font-bold border border-rose-500/30">
                  📍 {reRegion.toUpperCase()}
                  <button onClick={() => { setReRegion("all"); setReSubRegions([]); }} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {reSubRegions.map((sub) => (
                <span key={sub} className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-purple-500/20 text-purple-300 rounded-lg text-[11px] font-bold border border-purple-500/30">
                  {sub}
                  <button onClick={() => setReSubRegions(prev => prev.filter(s => s !== sub))} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              ))}

              {reRooms.map((room) => (
                <span key={room} className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded-lg text-[11px] font-bold border border-cyan-500/30">
                  {room}
                  <button onClick={() => setReRooms(prev => prev.filter(r => r !== room))} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              ))}

              {priceRange !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-lg text-[11px] font-bold border border-emerald-500/30">
                  {priceRange}
                  <button onClick={() => setPriceRange("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeTags.map(tag => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-800 text-amber-300 rounded-lg text-[11px] font-bold border border-slate-700">
                  #{tag}
                  <button onClick={() => setActiveTags(prev => prev.filter(t => t !== tag))} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              ))}

              <button
                onClick={() => {
                  setReFihristTab("all");
                  setRePropertyType("all");
                  setReSubPropertyTypes([]);
                  setReRegion("all");
                  setReSubRegions([]);
                  setReRooms([]);
                  setPriceRange("all");
                  setReFurnished("all");
                  setReKocanType("all");
                  setActiveTags([]);
                  setSearchQuery("");
                }}
                className="ml-auto text-[10px] font-black text-rose-400 hover:text-rose-300 flex items-center gap-1 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Filtreleri Temizle</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
