import React from "react";
import { Truck, Plus, Trash2, MapPin } from "lucide-react";
import { motion } from "motion/react";

interface StoreOpsShippingSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  allStoreCategories: string[];
  allStoreSubCategories: string[];
  getOtherAssignedCategories: (currIdx: number) => Record<string, string>;
  getOtherAssignedSubCategories: (currIdx: number) => Record<string, string>;
}

export const StoreOpsShippingSection: React.FC<StoreOpsShippingSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  allStoreCategories,
  allStoreSubCategories,
  getOtherAssignedCategories,
  getOtherAssignedSubCategories,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="shipping"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-3 text-xs"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {txt('Kargo & Teslimat Profilleri', 'Shipping Profiles', 'Ρυθμίσεις Μεταφορικών')}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            const newProfiles = [...(branding.shipping_profiles || []), { id: Date.now().toString(), name: '', cost: 0, currency: branding.default_currency || 'TRY' }];
            onBrandingChange('shipping_profiles', newProfiles);
          }}
          className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Yeni Profil</span>
        </button>
      </div>

      <div className="space-y-2">
        {(branding.shipping_profiles || []).map((profile: any, index: number) => (
          <div key={profile.id || index} className="p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2 items-center">
              <input
                value={profile.name}
                onChange={(e) => {
                  const p = [...branding.shipping_profiles];
                  p[index].name = e.target.value;
                  onBrandingChange('shipping_profiles', p);
                }}
                placeholder="Profil Adı (Örn: Standart Kargo)"
                className="flex-1 w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              />
              <div className="flex gap-1.5 w-full sm:w-auto">
                <input
                  type="number"
                  value={profile.cost}
                  onChange={(e) => {
                    const p = [...branding.shipping_profiles];
                    p[index].cost = parseFloat(e.target.value);
                    onBrandingChange('shipping_profiles', p);
                  }}
                  placeholder="Ücret"
                  className="w-24 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
                <input disabled value={profile.currency || 'TRY'} className="w-16 px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-center" />
                <button
                  type="button"
                  onClick={() => {
                    const p = [...branding.shipping_profiles];
                    p.splice(index, 1);
                    onBrandingChange('shipping_profiles', p);
                  }}
                  className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Category & Subcategory Group Assignments */}
            {(() => {
              const otherAssignedCats = getOtherAssignedCategories(index);
              const otherAssignedSubs = getOtherAssignedSubCategories(index);
              const selectedCats = profile.categories_str ? profile.categories_str.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
              const selectedSubs = profile.sub_categories_str ? profile.sub_categories_str.split(',').map((s: string) => s.trim()).filter(Boolean) : [];

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Eşleşen Kategoriler</span>
                    <div className="flex flex-wrap gap-1 mb-1 items-center">
                      {selectedCats.map((cat: string) => (
                        <span key={cat} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-100 dark:border-indigo-900/50">
                          {cat}
                          <button
                            type="button"
                            onClick={() => {
                              const updated = selectedCats.filter((c: string) => c !== cat);
                              const p = [...branding.shipping_profiles];
                              p[index].categories_str = updated.join(', ');
                              onBrandingChange('shipping_profiles', p);
                            }}
                            className="text-indigo-400 hover:text-indigo-600 font-bold ml-1 text-[11px]"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) return;
                        const p = [...branding.shipping_profiles];
                        const updated = [...selectedCats, val];
                        p[index].categories_str = updated.join(', ');
                        onBrandingChange('shipping_profiles', p);
                      }}
                      className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                    >
                      <option value="">{lang === 'tr' ? "+ Kategori Seç..." : "+ Choose Category..."}</option>
                      {allStoreCategories.map((cat: string) => {
                        const isAssignedToCurrent = selectedCats.includes(cat);
                        const assignedToProfile = otherAssignedCats[cat];
                        if (isAssignedToCurrent) return null;
                        return (
                          <option key={cat} value={cat} disabled={!!assignedToProfile}>
                            {cat} {assignedToProfile ? `(${assignedToProfile})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Eşleşen Alt Kategoriler</span>
                    <div className="flex flex-wrap gap-1 mb-1 items-center">
                      {selectedSubs.map((sub: string) => (
                        <span key={sub} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-bold border border-amber-100 dark:border-amber-900/50">
                          {sub}
                          <button
                            type="button"
                            onClick={() => {
                              const updated = selectedSubs.filter((s: string) => s !== sub);
                              const p = [...branding.shipping_profiles];
                              p[index].sub_categories_str = updated.join(', ');
                              onBrandingChange('shipping_profiles', p);
                            }}
                            className="text-amber-400 hover:text-amber-600 font-bold ml-1 text-[11px]"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) return;
                        const p = [...branding.shipping_profiles];
                        const updated = [...selectedSubs, val];
                        p[index].sub_categories_str = updated.join(', ');
                        onBrandingChange('shipping_profiles', p);
                      }}
                      className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                    >
                      <option value="">{lang === 'tr' ? "+ Alt Kategori Seç..." : "+ Choose Sub-Category..."}</option>
                      {allStoreSubCategories.map((sub: string) => {
                        const isAssignedToCurrent = selectedSubs.includes(sub);
                        const assignedToProfile = otherAssignedSubs[sub];
                        if (isAssignedToCurrent) return null;
                        return (
                          <option key={sub} value={sub} disabled={!!assignedToProfile}>
                            {sub} {assignedToProfile ? `(${assignedToProfile})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              );
            })()}
          </div>
        ))}
      </div>
    </motion.div>
  );
};

interface StoreOpsLocationsSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  isPortfolio: boolean;
}

export const StoreOpsLocationsSection: React.FC<StoreOpsLocationsSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  isPortfolio,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="locations"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-3 text-xs"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-amber-500" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {isPortfolio ? (lang === 'tr' ? 'Ofis / Şube Konumları' : 'Office Locations') : (lang === 'tr' ? 'Mağaza Konumları & Rezervasyon' : 'Locations & Reservation')}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onBrandingChange('locations', [...(branding.locations || []), { name: '', address: '', active: true, lat: 0, lng: 0 }])}
          className="px-3 py-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold cursor-pointer"
        >
          {isPortfolio ? (lang === 'tr' ? '+ Ofis Ekle' : '+ Add Office') : (lang === 'tr' ? '+ Mağaza Ekle' : '+ Add Location')}
        </button>
      </div>

      {!isPortfolio && (
        <label className="flex items-center gap-2 cursor-pointer p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80">
          <input
            type="checkbox"
            checked={!!branding.reservation_enabled}
            onChange={(e) => onBrandingChange('reservation_enabled', e.target.checked)}
            className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
          />
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {txt('Mağazadan Teslimat (Rezervasyon / Gel-Al) Özelliği Aktif', 'Enable In-Store Pickup (Reservation)', 'Ενεργοποίηση Παραλαβής από το Κατάστημα')}
          </span>
        </label>
      )}

      <div className="space-y-2">
        {(branding.locations || []).map((loc: any, idx: number) => (
          <div key={idx} className="p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input
                value={loc.name}
                onChange={(e) => {
                  const l = [...(branding.locations || [])];
                  l[idx] = { ...l[idx], name: e.target.value };
                  onBrandingChange('locations', l);
                }}
                placeholder={isPortfolio ? (lang === 'tr' ? "Satış Ofisi Adı" : "Office Name") : "Mağaza / Şube Adı"}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              />
              <input
                value={loc.address}
                onChange={(e) => {
                  const l = [...(branding.locations || [])];
                  l[idx] = { ...l[idx], address: e.target.value };
                  onBrandingChange('locations', l);
                }}
                placeholder={isPortfolio ? (lang === 'tr' ? "Satış Ofisi Adresi" : "Office Address") : "Şube Adresi"}
                className="md:col-span-3 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-center">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400">LAT</span>
                <input
                  type="text"
                  value={loc.lat || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    const l = [...(branding.locations || [])];
                    if (val.includes(',')) {
                      const [latStr, lngStr] = val.split(',').map(s => s.trim());
                      const lat = parseFloat(latStr);
                      const lng = parseFloat(lngStr);
                      l[idx] = { ...l[idx], lat: isNaN(lat) ? 0 : lat, lng: isNaN(lng) ? 0 : lng };
                    } else {
                      const lat = parseFloat(val);
                      l[idx] = { ...l[idx], lat: isNaN(lat) ? 0 : lat };
                    }
                    onBrandingChange('locations', l);
                  }}
                  placeholder="Latitude"
                  className="w-full pl-8 pr-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
              </div>

              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400">LNG</span>
                <input
                  type="text"
                  value={loc.lng || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    const l = [...(branding.locations || [])];
                    if (val.includes(',')) {
                      const [latStr, lngStr] = val.split(',').map(s => s.trim());
                      const lat = parseFloat(latStr);
                      const lng = parseFloat(lngStr);
                      l[idx] = { ...l[idx], lat: isNaN(lat) ? 0 : lat, lng: isNaN(lng) ? 0 : lng };
                    } else {
                      const lng = parseFloat(val);
                      l[idx] = { ...l[idx], lng: isNaN(lng) ? 0 : lng };
                    }
                    onBrandingChange('locations', l);
                  }}
                  placeholder="Longitude"
                  className="w-full pl-8 pr-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
              </div>

              <div className="col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const l = [...(branding.locations || [])];
                    l.splice(idx, 1);
                    onBrandingChange('locations', l);
                  }}
                  className="text-rose-500 hover:text-rose-700 text-xs font-bold cursor-pointer"
                >
                  Sil
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};
