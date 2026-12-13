import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Check,
  Search,
  Keyboard,
  UserCheck,
  UtensilsCrossed,
  Umbrella,
  Crown,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { TranslateFn } from "./digitalMenuHelpers";

export type WaiterZoneCategory = "tables" | "sunbeds" | "pool" | "vip" | "custom";

interface DigitalMenuTableSelectorDrawerProps {
  showTableSelector: boolean;
  setShowTableSelector: (open: boolean) => void;
  activeTableId: string;
  setActiveTableId: (tableId: string) => void;
  manualTableInput: string;
  setManualTableInput: (val: string) => void;
  tableSearchQuery: string;
  setTableSearchQuery: (val: string) => void;
  waiterZoneCategory: WaiterZoneCategory;
  setWaiterZoneCategory: (cat: WaiterZoneCategory) => void;
  allTables: any[];
  t: TranslateFn;
}

const SUNBED_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const POOL_TAGS = ["Havuz Kenarı 1", "Havuz Kenarı 2", "Havuz Bar", "Plaj Locası"];
const VIP_TAGS = ["Loca VIP 1", "Loca VIP 2", "Loca VIP 3", "Teras Köşe", "Bahçe Kamelya", "Bar Önü"];

export const DigitalMenuTableSelectorDrawer: React.FC<DigitalMenuTableSelectorDrawerProps> = ({
  showTableSelector,
  setShowTableSelector,
  activeTableId,
  setActiveTableId,
  manualTableInput,
  setManualTableInput,
  tableSearchQuery,
  setTableSearchQuery,
  waiterZoneCategory,
  setWaiterZoneCategory,
  allTables,
  t,
}) => {
  const selectZone = (tag: string) => {
    setActiveTableId(tag);
    setManualTableInput(tag);
    setShowTableSelector(false);
  };

  return (
    <AnimatePresence>
      {showTableSelector && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTableSelector(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-2 sm:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-1rem)] max-w-xl bg-white rounded-[2.5rem] shadow-2xl border border-slate-100/80 z-50 max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 leading-tight">
                    {t("Masa Seçimi / Girişi", "Table Selection / Entry", "Επιλογή / Εισαγωγή Τραπεζιού")}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                    {t(
                      "Siparişinizin hangi masaya ait olduğunu belirleyin",
                      "Determine which table your order belongs to",
                      "Καθορίστε σε ποιο τραπέζι ανήκει η παραγγελία σας"
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTableSelector(false)}
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-500 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Zone Category Tabs for Waiters & Staff */}
              <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto text-[11.5px] font-semibold">
                <button
                  type="button"
                  onClick={() => setWaiterZoneCategory("tables")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    waiterZoneCategory === "tables"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("Masalar", "Tables", "Τραπέζια")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWaiterZoneCategory("sunbeds")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    waiterZoneCategory === "sunbeds"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Umbrella className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("Şezlong & Havuz", "Sunbeds & Pool", "Ξαπλώστρες & Πισίνα")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWaiterZoneCategory("vip")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    waiterZoneCategory === "vip"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("Loca & Teras", "Lounge & VIP", "VIP & Βεράντα")}</span>
                </button>
              </div>

              {/* Sunbeds & Pool Quick Select */}
              {waiterZoneCategory === "sunbeds" && (
                <div className="space-y-2.5 p-3 bg-cyan-50/70 rounded-2xl border border-cyan-200/80">
                  <div className="text-[11px] font-semibold text-cyan-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Umbrella className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                    <span>{t("Havuz Kenarı & Şezlong Hızlı Seçim", "Poolside & Sunbed Quick Pick", "Επιλογή Ξαπλώστρας")}</span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {SUNBED_NUMBERS.map((num) => {
                      const tag = `Şezlong #${num}`;
                      const isSelected = activeTableId === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => selectZone(tag)}
                          className={`p-2 rounded-xl border text-xs font-semibold transition-all text-center tabular-nums cursor-pointer ${
                            isSelected
                              ? "bg-cyan-600 text-white border-cyan-600 shadow-sm"
                              : "bg-white text-slate-700 border-cyan-200 hover:bg-cyan-100/60"
                          }`}
                        >
                          #{num}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {POOL_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => selectZone(tag)}
                        className={`p-2 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                          activeTableId === tag
                            ? "bg-cyan-600 text-white border-cyan-600"
                            : "bg-white text-slate-700 border-cyan-200 hover:bg-cyan-50"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* VIP & Lounge Quick Select */}
              {waiterZoneCategory === "vip" && (
                <div className="space-y-2.5 p-3 bg-amber-50/70 rounded-2xl border border-amber-200/80">
                  <div className="text-[11px] font-semibold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>{t("Özel Loca & Teras Alanları", "VIP Lounge & Terrace Areas", "VIP Χώροι")}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {VIP_TAGS.map((tag) => {
                      const isSelected = activeTableId === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => selectZone(tag)}
                          className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                            isSelected
                              ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                              : "bg-white text-slate-700 border-amber-200 hover:bg-amber-100/60"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Garson / Ayakta Sipariş Option */}
              <div className="bg-amber-50/90 p-3 rounded-2xl border border-amber-200/90 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-xs text-amber-950 tracking-tight">
                      {t("Garson Masası (Serbest Sipariş)", "Waiter Floating Order", "Τραπέζι Σερβιτόρου")}
                    </h3>
                    <p className="text-[10.5px] text-amber-800 font-normal">
                      {t("Masa dışı veya hareketli siparişler için", "For free floating orders", "Για παραγγελίες εκτός τραπεζιού")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => selectZone("Garson Masası")}
                  className={`px-3.5 py-2 rounded-xl font-semibold text-xs transition-all shrink-0 cursor-pointer ${
                    activeTableId === "Garson Masası"
                      ? "bg-amber-600 text-white shadow-sm"
                      : "bg-white text-amber-800 border border-amber-300 hover:bg-amber-100/50"
                  }`}
                >
                  {activeTableId === "Garson Masası"
                    ? t("Seçili", "Selected", "Επιλεγμένο")
                    : t("Seç", "Select", "Επιλογή")}
                </button>
              </div>

              {/* Custom / Crisis manual input */}
              <div className="bg-rose-50/50 p-3.5 rounded-2xl border border-rose-100/60 space-y-2">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-rose-600" />
                  <h3 className="font-bold text-xs text-rose-800 uppercase tracking-wider">
                    {t("Özel Alan / Masa / Şezlong Yazın", "Custom Zone / Sunbed / Name", "Χειροκίνητος Ορισμός")}
                  </h3>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualTableInput}
                    onChange={(e) => setManualTableInput(e.target.value)}
                    placeholder={t("Örn: Şezlong 14, Bahçe 2, Loca", "e.g. Sunbed 14, Garden 2", "π.χ. Ξαπλώστρα 14")}
                    className="flex-1 px-3.5 py-2 bg-white border border-rose-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 outline-none focus:border-rose-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = manualTableInput.trim();
                      if (trimmed) {
                        setActiveTableId(trimmed);
                        setShowTableSelector(false);
                      } else {
                        toast.warning(
                          t(
                            "Lütfen geçerli bir masa adı veya numarası girin.",
                            "Please enter a valid table name or number.",
                            "Εισαγάγετε ένα έγκυρο όνομα ή αριθμό τραπεζιού."
                          )
                        );
                      }
                    }}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                  >
                    {t("Onayla", "Confirm", "Επιβεβαίωση")}
                  </button>
                </div>
              </div>

              {/* Pre-defined tables from database */}
              {(waiterZoneCategory === "tables" || allTables.length > 0) && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider">
                      {t("Tanımlı Masalar", "Defined Tables", "Ορισμένα Τραπέζια")}
                    </h3>
                    <div className="relative max-w-[140px] w-full">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={tableSearchQuery}
                        onChange={(e) => setTableSearchQuery(e.target.value)}
                        placeholder={t("Masa Ara...", "Search Table...", "Αναζήτηση...")}
                        className="w-full pl-7 pr-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:border-indigo-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[220px] overflow-y-auto pr-1">
                    {allTables
                      .filter((tbl) =>
                        tbl.table_number.toLowerCase().includes(tableSearchQuery.toLowerCase())
                      )
                      .map((table) => {
                        const isSelected = activeTableId === table.table_number;
                        return (
                          <button
                            key={table.id}
                            type="button"
                            onClick={() => selectZone(table.table_number)}
                            className={`p-2.5 rounded-xl border font-bold text-xs transition-all flex flex-col items-center justify-center relative cursor-pointer ${
                              isSelected
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                                : "bg-white text-slate-700 border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/20"
                            }`}
                          >
                            <span>{table.table_number}</span>
                            {isSelected && <Check className="w-3 h-3 absolute top-1 right-1" />}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
