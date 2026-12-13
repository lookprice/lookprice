import React from "react";
import {
  Search,
  UserPlus,
  X,
  LayoutList,
  LayoutGrid,
  Home,
  Car,
  Globe,
  Briefcase,
  Filter,
  FileSignature,
  FileCheck,
} from "lucide-react";
import { RealEstateContact } from "../../../types";
import {
  AuthContractTemplateId,
  ContactIntentType,
  ContactPropertyType,
  KKTC_REGIONS,
} from "./crmHelpers";

interface CrmFilterBarProps {
  isTr: boolean;
  isAutomotive: boolean;
  isViewer?: boolean;
  searchPlaceholder: string;
  addLabel: string;
  search: string;
  setSearch: (v: string) => void;
  viewMode: "table" | "grid";
  setViewMode: (v: "table" | "grid") => void;
  quickFilter: "all" | "new" | "owner" | "investor";
  setQuickFilter: (v: "all" | "new" | "owner" | "investor") => void;
  intentFilter: "all" | ContactIntentType;
  setIntentFilter: (v: "all" | ContactIntentType) => void;
  propertyTypeFilter: "all" | ContactPropertyType;
  setPropertyTypeFilter: (v: "all" | ContactPropertyType) => void;
  regionFilter: string;
  setRegionFilter: (v: string) => void;
  totalContactsCount: number;
  newLeadsCount: number;
  ownersCount: number;
  investorsCount: number;
  filteredContactsCount: number;
  onOpenAddModal: () => void;
  onOpenOwnerAuthContract: (
    contact: RealEstateContact,
    property: any,
    templateId: AuthContractTemplateId,
    forcedIntent?: "rent" | "sale"
  ) => void;
}

export const CrmFilterBar: React.FC<CrmFilterBarProps> = ({
  isTr,
  isAutomotive,
  isViewer = false,
  searchPlaceholder,
  addLabel,
  search,
  setSearch,
  viewMode,
  setViewMode,
  quickFilter,
  setQuickFilter,
  intentFilter,
  setIntentFilter,
  propertyTypeFilter,
  setPropertyTypeFilter,
  regionFilter,
  setRegionFilter,
  totalContactsCount,
  newLeadsCount,
  ownersCount,
  investorsCount,
  filteredContactsCount,
  onOpenAddModal,
  onOpenOwnerAuthContract,
}) => {
  return (
    <div className="flex flex-col gap-2.5 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2.5">
        <div className="flex items-center gap-2 flex-1 w-full max-w-2xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500 shadow-2xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="bg-slate-100 p-0.5 rounded-xl flex items-center border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === "table"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Satır / Tablo Görünümü"
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Satır Tipi</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === "grid"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Kart Görünümü"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Kartlar</span>
            </button>
          </div>
        </div>

        {!isViewer && (
          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto justify-end shrink-0">
            {!isAutomotive && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onOpenOwnerAuthContract(
                      { name: "", phone: "", type: "owner" },
                      null,
                      "sales_authorization",
                      "sale"
                    )
                  }
                  className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-300 px-2.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer shadow-2xs"
                  title="Henüz Portföye Alınmamış Satılık Mülk İçin Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek) Al (Ön Portföy Oluşturur)"
                >
                  <FileSignature size={13} className="text-indigo-700" />
                  <span>Satış Yetki Al</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenOwnerAuthContract(
                      { name: "", phone: "", type: "owner" },
                      null,
                      "exclusivity_agreement",
                      "rent"
                    )
                  }
                  className="flex items-center gap-1 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 px-2.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer shadow-2xs"
                  title="Henüz Portföye Alınmamış Kiralık Mülk İçin Tek Yetkili Kiralama Sözleşmesi Al (Ön Portföy Oluşturur)"
                >
                  <FileSignature size={13} className="text-sky-700" />
                  <span>Kira Tek Yetki Al</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenOwnerAuthContract(
                      { name: "", phone: "", type: "owner" },
                      null,
                      "rental_authorization",
                      "rent"
                    )
                  }
                  className="flex items-center gap-1 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 px-2.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer shadow-2xs"
                  title="Henüz Portföye Alınmamış Mülk İçin Kiralama Yetki Belgesi Al (Ön Portföy Oluşturur)"
                >
                  <FileCheck size={13} className="text-teal-700" />
                  <span>Kira Yetki Al</span>
                </button>
              </>
            )}
            <button
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
            >
              <UserPlus size={15} className="stroke-[2.5]" />
              <span>{isTr ? "Yeni Kişi Ekle" : addLabel}</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setQuickFilter("all")}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border transition-all cursor-pointer ${
            quickFilter === "all"
              ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
          }`}
        >
          Tümü ({totalContactsCount})
        </button>
        <button
          type="button"
          onClick={() => setQuickFilter("new")}
          title="Web sitenizdeki 'Mülkümü Sat/Kirala' veya 'İletişim' formundan gelen yeni başvurular"
          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border transition-all flex items-center gap-1 cursor-pointer ${
            quickFilter === "new"
              ? "bg-amber-500 text-slate-950 border-amber-600 shadow-2xs"
              : newLeadsCount > 0
              ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
          }`}
        >
          <Globe size={11} />
          <span>Web Başvuruları ({newLeadsCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setQuickFilter("owner")}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border transition-all flex items-center gap-1 cursor-pointer ${
            quickFilter === "owner"
              ? "bg-indigo-600 text-white border-indigo-700 shadow-2xs"
              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
          }`}
        >
          {isAutomotive ? <Car size={11} /> : <Home size={11} />}
          <span>
            {isAutomotive
              ? `Araç Sahibi / Konsinye (${ownersCount})`
              : `Mülk Sahipleri (${ownersCount})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setQuickFilter("investor")}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border transition-all flex items-center gap-1 cursor-pointer ${
            quickFilter === "investor"
              ? "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
          }`}
        >
          <Briefcase size={11} />
          <span>
            {isAutomotive ? `Alıcı / Filo (${investorsCount})` : `Yatırımcılar (${investorsCount})`}
          </span>
        </button>
      </div>

      {/* Sub-Category Filters (Satılık/Kiralık, Mülk Tipi, Bölge) */}
      {!isAutomotive && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100">
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-500 mr-1">
            <Filter size={11} className="text-indigo-600" />
            <span>Alt Kırılım:</span>
          </span>

          {/* Intent Pills: Tümü / Satılık / Kiralık / Kat Karşılığı */}
          <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            {(
              [
                { id: "all", label: "Tüm İşlemler" },
                { id: "satilik", label: "Satılık" },
                { id: "kiralik", label: "Kiralık" },
                { id: "kat_karsiligi", label: "Kat Karşılığı" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIntentFilter(item.id)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                  intentFilter === item.id
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Property Type Sub-Filter */}
          <select
            value={propertyTypeFilter}
            onChange={(e) => setPropertyTypeFilter(e.target.value as any)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black border outline-none cursor-pointer transition-all ${
              propertyTypeFilter !== "all"
                ? "bg-indigo-600 text-white border-indigo-700"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <option value="all" className="bg-white text-slate-900">
              Tüm Mülk Tipleri
            </option>
            <option value="daire" className="bg-white text-slate-900">
              Daire / Konut
            </option>
            <option value="villa" className="bg-white text-slate-900">
              Villa / Müstakil
            </option>
            <option value="arsa" className="bg-white text-slate-900">
              Arsa / Arazi
            </option>
            <option value="ticari" className="bg-white text-slate-900">
              Ticari / İşyeri
            </option>
            <option value="proje" className="bg-white text-slate-900">
              Bina / Proje
            </option>
          </select>

          {/* Region Sub-Filter */}
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black border outline-none cursor-pointer transition-all ${
              regionFilter !== "all"
                ? "bg-rose-600 text-white border-rose-700"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <option value="all" className="bg-white text-slate-900">
              Tüm Bölgeler
            </option>
            {KKTC_REGIONS.map((reg) => (
              <option key={reg} value={reg} className="bg-white text-slate-900">
                {reg}
              </option>
            ))}
          </select>

          {(intentFilter !== "all" || propertyTypeFilter !== "all" || regionFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setIntentFilter("all");
                setPropertyTypeFilter("all");
                setRegionFilter("all");
              }}
              className="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-black flex items-center gap-1 cursor-pointer"
            >
              <X size={10} />
              <span>Sıfırla ({filteredContactsCount})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
