import React from "react";
import {
  Calendar,
  Car,
  CheckCircle2,
  Filter,
  Fuel,
  Layers,
  RotateCcw,
  Settings,
  Shield,
  Tag,
} from "lucide-react";
import {
  getVehicleCategoryDisplayName,
  normalizeVehicleCategory,
} from "../../utils/formatUtils";

interface MarketplaceVehicleFiltersProps {
  isVehicleMobileFiltersOpen: boolean;
  vehicleCategories: string[];
  vehicleBrands: string[];
  vehicleModels: string[];
  vehicleYears: string[];
  activeVehicleCategory: string;
  setActiveVehicleCategory: (val: string) => void;
  activeVehicleBrand: string;
  setActiveVehicleBrand: (val: string) => void;
  activeVehicleModel: string;
  setActiveVehicleModel: (val: string) => void;
  activeVehicleTransmission: string;
  setActiveVehicleTransmission: (val: string) => void;
  activeVehicleFuel: string;
  setActiveVehicleFuel: (val: string) => void;
  activeVehicleYear: string;
  setActiveVehicleYear: (val: string) => void;
  activeVehicleBodyType: string;
  setActiveVehicleBodyType: (val: string) => void;
  activeVehicleTradeIn: string;
  setActiveVehicleTradeIn: (val: string) => void;
}

export const MarketplaceVehicleFilters: React.FC<MarketplaceVehicleFiltersProps> = ({
  isVehicleMobileFiltersOpen,
  vehicleCategories,
  vehicleBrands,
  vehicleModels,
  vehicleYears,
  activeVehicleCategory,
  setActiveVehicleCategory,
  activeVehicleBrand,
  setActiveVehicleBrand,
  activeVehicleModel,
  setActiveVehicleModel,
  activeVehicleTransmission,
  setActiveVehicleTransmission,
  activeVehicleFuel,
  setActiveVehicleFuel,
  activeVehicleYear,
  setActiveVehicleYear,
  activeVehicleBodyType,
  setActiveVehicleBodyType,
  activeVehicleTradeIn,
  setActiveVehicleTradeIn,
}) => {
  return (
    <div className="space-y-4 pb-4 border-b border-slate-800">
      {/* VEHICLE PORTFOLIO FILTER BAR */}
      <div className="bg-slate-950/80 p-4 md:p-5 rounded-2xl border border-rose-500/20 shadow-xl space-y-4">
        <div className={`${isVehicleMobileFiltersOpen ? 'block' : 'hidden md:block'} space-y-4`}>
          {/* PRIMARY VEHICLE SELECT CONTROLS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 gap-2.5">
            {/* 1. İLAN KATEGORİSİ */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Tag className="w-3 h-3 text-rose-400" /> İlan Kategorisi
              </label>
              <select
                value={activeVehicleCategory}
                onChange={(e) => {
                  setActiveVehicleCategory(e.target.value);
                  setActiveVehicleModel("all");
                }}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Kategoriler</option>
                <option value="otomobil">Otomobil</option>
                <option value="suv">SUV / Arazi Aracı</option>
                <option value="hafif_ticari">Hafif Ticari</option>
                <option value="pickup">Pick-up</option>
                {vehicleCategories.map(cat => {
                  const norm = normalizeVehicleCategory(cat);
                  if (['otomobil', 'suv', 'hafif_ticari', 'pickup', 'all', ''].includes(norm)) return null;
                  return (
                    <option key={cat} value={norm}>{getVehicleCategoryDisplayName(cat)}</option>
                  );
                })}
              </select>
            </div>

            {/* 2. MARKA */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Shield className="w-3 h-3 text-amber-400" /> Marka
              </label>
              <select
                value={activeVehicleBrand}
                onChange={(e) => {
                  setActiveVehicleBrand(e.target.value);
                  setActiveVehicleModel("all");
                }}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Markalar</option>
                {vehicleBrands.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* 3. MODEL ADI */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Layers className="w-3 h-3 text-emerald-400" /> Model Adı
              </label>
              <select
                value={activeVehicleModel}
                onChange={(e) => setActiveVehicleModel(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Modeller</option>
                {vehicleModels.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* 4. ŞANZIMAN TİPİ */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Settings className="w-3 h-3 text-cyan-400" /> Şanzıman Tipi
              </label>
              <select
                value={activeVehicleTransmission}
                onChange={(e) => setActiveVehicleTransmission(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Şanzımanlar</option>
                <option value="automatic">Otomatik</option>
                <option value="manual">Manuel</option>
                <option value="semi_automatic">Yarı Otomatik</option>
              </select>
            </div>

            {/* 5. YAKIT TÜRÜ */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Fuel className="w-3 h-3 text-amber-400" /> Yakıt Türü
              </label>
              <select
                value={activeVehicleFuel}
                onChange={(e) => setActiveVehicleFuel(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Yakıt Türleri</option>
                <option value="gasoline">Benzin</option>
                <option value="diesel">Dizel</option>
                <option value="hybrid">Hibrit</option>
                <option value="electric">Elektrik</option>
                <option value="lpg">LPG</option>
              </select>
            </div>

            {/* 6. ÜRETİM YILI */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Calendar className="w-3 h-3 text-purple-400" /> Üretim Yılı
              </label>
              <select
                value={activeVehicleYear}
                onChange={(e) => setActiveVehicleYear(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Yıllar</option>
                {vehicleYears.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            {/* 7. KASA TİPİ */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <Car className="w-3 h-3 text-blue-400" /> Kasa Tipi
              </label>
              <select
                value={activeVehicleBodyType}
                onChange={(e) => setActiveVehicleBodyType(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Kasa Tipleri</option>
                <option value="sedan">Sedan</option>
                <option value="hatchback">Hatchback</option>
                <option value="suv">SUV</option>
                <option value="coupe">Kupe</option>
                <option value="cabrio">Cabrio</option>
                <option value="pickup">Pick-up</option>
                <option value="station">Station Wagon</option>
              </select>
            </div>

            {/* 8. TAKAS KABUL EDİLİYOR */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Takas
              </label>
              <select
                value={activeVehicleTradeIn}
                onChange={(e) => setActiveVehicleTradeIn(e.target.value)}
                className="w-full p-2 bg-slate-900 rounded-xl border border-slate-800 text-white text-xs font-bold focus:border-rose-500 focus:outline-none cursor-pointer"
              >
                <option value="all">Tümü</option>
                <option value="yes">Takas Kabul Edilir</option>
              </select>
            </div>
          </div>

          {/* ACTIVE FILTER TAGS & RESET BAR FOR VEHICLES */}
          {(activeVehicleCategory !== "all" || activeVehicleBrand !== "all" || activeVehicleModel !== "all" || activeVehicleTransmission !== "all" || activeVehicleFuel !== "all" || activeVehicleYear !== "all" || activeVehicleBodyType !== "all" || activeVehicleTradeIn !== "all") && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <span className="text-[10px] font-black uppercase text-slate-400 mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3 text-rose-400" /> Aktif Araç Filtreleri:
              </span>

              {activeVehicleCategory !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-600/30 text-rose-300 rounded-lg text-[11px] font-bold border border-rose-500/40">
                  Kategori: {getVehicleCategoryDisplayName(activeVehicleCategory)}
                  <button onClick={() => setActiveVehicleCategory("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleBrand !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-500/20 text-amber-300 rounded-lg text-[11px] font-bold border border-amber-500/30">
                  Marka: {activeVehicleBrand}
                  <button onClick={() => setActiveVehicleBrand("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleModel !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-lg text-[11px] font-bold border border-emerald-500/30">
                  Model: {activeVehicleModel}
                  <button onClick={() => setActiveVehicleModel("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleTransmission !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded-lg text-[11px] font-bold border border-cyan-500/30">
                  Şanzıman: {activeVehicleTransmission}
                  <button onClick={() => setActiveVehicleTransmission("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleFuel !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-purple-500/20 text-purple-300 rounded-lg text-[11px] font-bold border border-purple-500/30">
                  Yakıt: {activeVehicleFuel}
                  <button onClick={() => setActiveVehicleFuel("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleYear !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-500/20 text-blue-300 rounded-lg text-[11px] font-bold border border-blue-500/30">
                  Yıl: {activeVehicleYear}
                  <button onClick={() => setActiveVehicleYear("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleBodyType !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-lg text-[11px] font-bold border border-indigo-500/30">
                  Kasa: {activeVehicleBodyType}
                  <button onClick={() => setActiveVehicleBodyType("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              {activeVehicleTradeIn !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-600/20 text-emerald-300 rounded-lg text-[11px] font-bold border border-emerald-500/30">
                  Takas Kabul Edilir
                  <button onClick={() => setActiveVehicleTradeIn("all")} className="hover:text-white cursor-pointer ml-1">✕</button>
                </span>
              )}

              <button
                onClick={() => {
                  setActiveVehicleCategory("all");
                  setActiveVehicleBrand("all");
                  setActiveVehicleModel("all");
                  setActiveVehicleTransmission("all");
                  setActiveVehicleFuel("all");
                  setActiveVehicleYear("all");
                  setActiveVehicleBodyType("all");
                  setActiveVehicleTradeIn("all");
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
