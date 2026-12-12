import React from "react";
import {
  UtensilsCrossed,
  Sparkles,
  Check,
  ChefHat,
  Building2,
  Trash2,
  Plus,
  MapPin,
} from "lucide-react";
import { motion } from "motion/react";
import {
  BannerItem,
  HorecaConfig,
  HORECA_FONT_FAMILIES,
  TxtFn,
  getHorecaThemes,
  getPresetHeroImages,
  getPresetHotelHeroImages,
} from "./horecaThemePresets";

interface HorecaVisualSubTabProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  horecaConfig: HorecaConfig;
  updateHorecaConfig: (updates: Partial<HorecaConfig>) => void;
  txt: TxtFn;
  restaurantBanners: BannerItem[];
  hotelBanners: BannerItem[];
  newRestaurantBannerUrl: string;
  setNewRestaurantBannerUrl: (v: string) => void;
  newHotelBannerUrl: string;
  setNewHotelBannerUrl: (v: string) => void;
  handleAddRestaurantBanner: (url: string) => void;
  handleRemoveRestaurantBanner: (idx: number) => void;
  handleAddHotelBanner: (url: string) => void;
  handleRemoveHotelBanner: (idx: number) => void;
}

export const HorecaVisualSubTab: React.FC<HorecaVisualSubTabProps> = ({
  branding,
  onBrandingChange,
  horecaConfig,
  updateHorecaConfig,
  txt,
  restaurantBanners,
  hotelBanners,
  newRestaurantBannerUrl,
  setNewRestaurantBannerUrl,
  newHotelBannerUrl,
  setNewHotelBannerUrl,
  handleAddRestaurantBanner,
  handleRemoveRestaurantBanner,
  handleAddHotelBanner,
  handleRemoveHotelBanner,
}) => {
  const THEMES = getHorecaThemes(txt);
  const PRESET_HERO_IMAGES = getPresetHeroImages(txt);
  const PRESET_HOTEL_HERO_IMAGES = getPresetHotelHeroImages(txt);

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      {/* Preset Theme Selection Cards (12 Professional Themes) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            {txt("QR Menü ve Web Sitesi Görsel Teması (12 Seçenek)", "Visual Theme (12 Options)", "Οπτικό Θέμα")}
          </span>
          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            {txt("Tam Sektörel Esneklik", "Full Flexibility", "Πλήρης Ευελιξία")}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {THEMES.map((theme) => {
            const isSelected = horecaConfig.theme === theme.id;
            return (
              <div
                key={theme.id}
                onClick={() => updateHorecaConfig({ theme: theme.id })}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500 shadow-2xs"
                    : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider bg-slate-200/80 text-slate-700 rounded">
                    {theme.tag}
                  </span>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="font-extrabold text-[11px] text-slate-900 truncate">{theme.name}</h4>
                  <p className="text-[9px] text-slate-500 line-clamp-1 mt-0.5">{theme.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ADVANCED CUSTOMIZATION PANEL (Font, Colors, Card Styles, Radius) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <ChefHat className="w-3.5 h-3.5 text-indigo-600" />
            {txt("Gelişmiş Tipografi, Renk ve Stil Yönetimi", "Advanced Typography, Color & Style Management", "Προηγμένη Διαχείριση Στυλ")}
          </span>
          <span className="text-[10px] text-slate-500 font-medium">
            {txt("Değişiklikler anında vitrine yansır", "Instant live preview", "Άμεση προεπισκόπηση")}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Font Family */}
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Yazı Tipi (Font)", "Font Family", "Γραμματοσειρά")}
            </label>
            <select
              value={horecaConfig.font_family}
              onChange={(e) => updateHorecaConfig({ font_family: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            >
              {HORECA_FONT_FAMILIES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {/* Primary Color Picker */}
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Ana Vurgu Rengi", "Primary Accent Color", "Χρώμα Έμφασης")}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={horecaConfig.primary_color}
                onChange={(e) => updateHorecaConfig({ primary_color: e.target.value })}
                className="w-9 h-9 rounded-xl border border-slate-200 cursor-pointer p-0.5 bg-slate-50"
              />
              <input
                type="text"
                value={horecaConfig.primary_color}
                onChange={(e) => updateHorecaConfig({ primary_color: e.target.value })}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Card Style */}
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Ürün Kart Stili", "Product Card Layout", "Στυλ Κάρτας")}
            </label>
            <select
              value={horecaConfig.card_style}
              onChange={(e) => updateHorecaConfig({ card_style: e.target.value } as any)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            >
              <option value="grid">{txt("2 Sütunlu Kartlar (Grid)", "2-Column Cards (Grid)", "Πλέγμα 2 στηλών")}</option>
              <option value="list">{txt("Yatay Liste (List)", "Horizontal List (List)", "Οριζόντια Λίστα")}</option>
              <option value="compact">{txt("Kompakt Liste", "Compact Minimalist", "Συμπαγής")}</option>
            </select>
          </div>

          {/* Corner Radius */}
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Köşe Yuvarlaklığı", "Corner Roundness", "Γωνίες")}
            </label>
            <select
              value={horecaConfig.corner_radius}
              onChange={(e) => updateHorecaConfig({ corner_radius: e.target.value } as any)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            >
              <option value="lg">{txt("Orta (LG)", "Medium (LG)", "Μεσαίο")}</option>
              <option value="xl">{txt("Yumuşak (XL)", "Smooth (XL)", "Ομαλό")}</option>
              <option value="2xl">{txt("Geniş (2XL)", "Rounded (2XL)", "Στρογγυλό")}</option>
              <option value="full">{txt("Tam Hap (Pill)", "Full Pill", "Χάπι")}</option>
            </select>
          </div>
        </div>
      </div>

      {/* 1. RESTORAN / KAFE KONSEPTİ BANNERLARI (ÇOKLU BANNER & SLIDER) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-600" />
            {txt("🍽️ Restoran / Kafe Konsepti Banner Görselleri", "🍽️ Restaurant / Cafe Banners", "🍽️ Banner Εστιατορίου")}
          </span>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            {restaurantBanners.length} {txt("Banner Aktif", "Active Banners", "Ενεργά")}
          </span>
        </div>

        <p className="text-[10px] text-slate-500">
          {txt(
            "Restoran & Menü görünümünde dönecek olan özel bannerlar. Eklediğiniz görseller varsayılan vitrin resimlerini ezerek gösterilir.",
            "Custom banners rotating in restaurant/menu view. Added images directly override default showcase photos.",
            "Εικόνες banner για το εστιατόριο."
          )}
        </p>

        {/* Presets Grid for Restaurant */}
        <div className="space-y-1.5">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
            {txt("Hazır Restoran Fotoğraflarından Seç & Ekle:", "Pick & Add from Curated Restaurant Photos:", "Επιλέξτε:")}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {PRESET_HERO_IMAGES.map((preset, idx) => (
              <div
                key={idx}
                onClick={() => handleAddRestaurantBanner(preset.url)}
                className="group relative rounded-xl overflow-hidden aspect-video border border-slate-200 hover:border-amber-400 cursor-pointer transition-all hover:scale-102 shadow-2xs"
                title={txt("Tıklayarak bannerlara ekleyin", "Click to add to banners", "Προσθήκη")}
              >
                <img src={preset.url} alt={preset.title} className="w-full h-full object-cover brightness-95" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end justify-between p-1.5">
                  <span className="text-[8px] font-bold text-white line-clamp-1">{preset.title}</span>
                  <Plus className="w-3 h-3 text-white shrink-0 group-hover:text-amber-400" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add Custom Restaurant Banner URL */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={newRestaurantBannerUrl}
            onChange={(e) => setNewRestaurantBannerUrl(e.target.value)}
            placeholder={txt("Özel Restoran Banner URL'si (https://...)", "Custom Restaurant Banner URL", "URL Banner...")}
            className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-amber-500"
          />
          <button
            type="button"
            onClick={() => handleAddRestaurantBanner(newRestaurantBannerUrl)}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{txt("Banner Ekle", "Add Banner", "Προσθήκη")}</span>
          </button>
        </div>

        {/* Active Restaurant Banners List */}
        {restaurantBanners.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
              {txt("Yüklü Restoran Bannerları:", "Configured Restaurant Banners:", "Ενεργά Banner:")}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {restaurantBanners.map((b, bIdx) => (
                <div key={b.id || bIdx} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-1.5 flex items-center gap-2 shadow-2xs">
                  <img src={b.image_url} alt={`Banner ${bIdx + 1}`} className="w-16 h-10 object-cover rounded-lg shrink-0 border border-slate-200" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">Restoran Banner #{bIdx + 1}</span>
                    <span className="text-[8px] text-slate-400 font-mono block truncate">{b.image_url}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveRestaurantBanner(bIdx)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer transition-colors"
                    title={txt("Bannerı Kaldır", "Remove Banner", "Διαγραφή")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. OTEL / KONAKLAMA KONSEPTİ BANNERLARI (ÇOKLU BANNER & SLIDER) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-indigo-600" />
            {txt("🏨 Otel / Konaklama Konsepti Banner Görselleri", "🏨 Hotel / Stay Banners", "🏨 Banner Ξενοδοχείου")}
          </span>
          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
            {hotelBanners.length} {txt("Banner Aktif", "Active Banners", "Ενεργά")}
          </span>
        </div>

        <p className="text-[10px] text-slate-500">
          {txt(
            "Otel & Oda Rezervasyon görünümünde dönecek olan özel bannerlar. Eklediğiniz görseller varsayılan vitrin resimlerini ezerek gösterilir.",
            "Custom banners rotating in hotel/booking view. Added images directly override default showcase photos.",
            "Εικόνες banner για το ξενοδοχείο."
          )}
        </p>

        {/* Presets Grid for Hotel */}
        <div className="space-y-1.5">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
            {txt("Hazır Otel Fotoğraflarından Seç & Ekle:", "Pick & Add from Curated Hotel Photos:", "Επιλέξτε:")}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {PRESET_HOTEL_HERO_IMAGES.map((preset, idx) => (
              <div
                key={idx}
                onClick={() => handleAddHotelBanner(preset.url)}
                className="group relative rounded-xl overflow-hidden aspect-video border border-slate-200 hover:border-indigo-400 cursor-pointer transition-all hover:scale-102 shadow-2xs"
                title={txt("Tıklayarak otel bannerlarına ekleyin", "Click to add to hotel banners", "Προσθήκη")}
              >
                <img src={preset.url} alt={preset.title} className="w-full h-full object-cover brightness-95" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end justify-between p-1.5">
                  <span className="text-[8px] font-bold text-white line-clamp-1">{preset.title}</span>
                  <Plus className="w-3 h-3 text-white shrink-0 group-hover:text-indigo-400" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add Custom Hotel Banner URL */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={newHotelBannerUrl}
            onChange={(e) => setNewHotelBannerUrl(e.target.value)}
            placeholder={txt("Özel Otel Banner URL'si (https://...)", "Custom Hotel Banner URL", "URL Banner...")}
            className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => handleAddHotelBanner(newHotelBannerUrl)}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{txt("Otel Bannerı Ekle", "Add Hotel Banner", "Προσθήκη")}</span>
          </button>
        </div>

        {/* Active Hotel Banners List */}
        {hotelBanners.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
              {txt("Yüklü Otel Bannerları:", "Configured Hotel Banners:", "Ενεργά Banner:")}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {hotelBanners.map((b, bIdx) => (
                <div key={b.id || bIdx} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-1.5 flex items-center gap-2 shadow-2xs">
                  <img src={b.image_url} alt={`Hotel Banner ${bIdx + 1}`} className="w-16 h-10 object-cover rounded-lg shrink-0 border border-slate-200" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">Otel Banner #{bIdx + 1}</span>
                    <span className="text-[8px] text-slate-400 font-mono block truncate">{b.image_url}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveHotelBanner(bIdx)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer transition-colors"
                    title={txt("Bannerı Kaldır", "Remove Banner", "Διαγραφή")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Menu Title, Slogan and Cover Image */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
          <ChefHat className="w-3.5 h-3.5 text-slate-500" />
          {txt("Karşılama Metinleri", "Welcome Texts", "Τίτλος Υποδοχής")}
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Menü Başlığı", "Menu Heading", "Επικεφαλίδα")}
            </label>
            <input
              type="text"
              value={horecaConfig.menu_title}
              onChange={(e) => updateHorecaConfig({ menu_title: e.target.value })}
              placeholder={txt("Örn: Gurme Lezzetler", "e.g. Gourmet Flavors", "π.χ. Γκουρμέ Γεύσεις")}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Alt Açıklama / Slogan", "Subtitle", "Υπότιτλος")}
            </label>
            <input
              type="text"
              value={horecaConfig.menu_subtitle}
              onChange={(e) => updateHorecaConfig({ menu_subtitle: e.target.value })}
              placeholder={txt("Taze lezzetler...", "Explore fresh dishes...", "Ανακαλύψτε γεύσεις...")}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Google Maps & Hotel Concept */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-500" /> Google Maps Pin URL
          </span>
          <input
            type="text"
            placeholder="https://maps.app.goo.gl/..."
            value={branding?.google_maps_url || ""}
            onChange={(e) => onBrandingChange("google_maps_url", e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-slate-500" /> Otel Konsept Modülü
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(branding?.hotel_module_enabled)}
                onChange={(e) => onBrandingChange("hotel_module_enabled", e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-slate-100 border-slate-300 text-emerald-600 accent-emerald-600"
              />
              <span className="text-[10px] font-bold text-slate-700">Aktif</span>
            </label>
          </div>
          {Boolean(branding?.hotel_module_enabled) && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <input
                type="text"
                placeholder="Check-In: 14:00"
                value={branding?.check_in_time || "14:00"}
                onChange={(e) => onBrandingChange("check_in_time", e.target.value)}
                className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md text-[10px] font-bold text-slate-900"
              />
              <input
                type="text"
                placeholder="Check-Out: 12:00"
                value={branding?.check_out_time || "12:00"}
                onChange={(e) => onBrandingChange("check_out_time", e.target.value)}
                className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md text-[10px] font-bold text-slate-900"
              />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
