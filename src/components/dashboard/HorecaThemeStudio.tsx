import React, { useState, useMemo } from "react";
import {
  QrCode,
  UtensilsCrossed,
  Sparkles,
  Wifi,
  Bell,
  Clock,
  Save,
  RefreshCw,
  ChefHat,
  Building2,
  Instagram,
} from "lucide-react";
import {
  HorecaConfig,
  THEME_PRIMARY_COLORS,
  getBannerList,
} from "./horecaTheme/horecaThemePresets";
import { HorecaVisualSubTab } from "./horecaTheme/HorecaVisualSubTab";
import { HorecaOperationsSubTabs } from "./horecaTheme/HorecaOperationsSubTabs";

interface HorecaThemeStudioProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  onSave?: () => Promise<void> | void;
  saving?: boolean;
  storeId?: number | string;
}

export const HorecaThemeStudio: React.FC<HorecaThemeStudioProps> = ({
  branding,
  onBrandingChange,
  lang,
  onSave,
  saving = false,
  storeId,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    "visual" | "facilities" | "table_order" | "hours" | "wifi" | "tables_qr" | "instagram"
  >("visual");
  const [newAmenityInput, setNewAmenityInput] = useState("");
  const [wifiModalOpen, setWifiModalOpen] = useState(false);
  const [newRestaurantBannerUrl, setNewRestaurantBannerUrl] = useState("");
  const [newHotelBannerUrl, setNewHotelBannerUrl] = useState("");

  const txt = (tr: string, en: string, el: string) => {
    if (lang === "tr") return tr;
    if (lang === "el") return el;
    return en;
  };

  const restaurantBanners = useMemo(() => {
    return getBannerList(branding?.restaurant_banners || branding?.horeca_banners);
  }, [branding?.restaurant_banners, branding?.horeca_banners]);

  const hotelBanners = useMemo(() => {
    return getBannerList(branding?.hotel_banners);
  }, [branding?.hotel_banners]);

  const handleAddRestaurantBanner = (url: string) => {
    if (!url.trim()) return;
    const updated = [...restaurantBanners, { id: `rb-${Date.now()}`, image_url: url.trim() }];
    onBrandingChange("restaurant_banners", updated);
    onBrandingChange("hero_image_url", url.trim());
    setNewRestaurantBannerUrl("");
  };

  const handleRemoveRestaurantBanner = (idx: number) => {
    const updated = restaurantBanners.filter((_, i) => i !== idx);
    onBrandingChange("restaurant_banners", updated);
  };

  const handleAddHotelBanner = (url: string) => {
    if (!url.trim()) return;
    const updated = [...hotelBanners, { id: `hb-${Date.now()}`, image_url: url.trim() }];
    onBrandingChange("hotel_banners", updated);
    setNewHotelBannerUrl("");
  };

  const handleRemoveHotelBanner = (idx: number) => {
    const updated = hotelBanners.filter((_, i) => i !== idx);
    onBrandingChange("hotel_banners", updated);
  };

  const horecaConfig: HorecaConfig = useMemo(() => {
    const raw = branding?.digital_menu_settings || branding?.page_layout_settings?.digital_menu_settings || {};
    return {
      theme: raw.theme || branding?.theme || "modern_light",
      font_family: raw.font_family || branding?.font_family || "Plus Jakarta Sans",
      primary_color: raw.primary_color || branding?.primary_color || "#4f46e5",
      accent_color: raw.accent_color || branding?.accent_color || "#f59e0b",
      card_style: raw.card_style || "grid",
      corner_radius: raw.corner_radius || "xl",
      header_style: raw.header_style || "banner",
      menu_title:
        raw.menu_title ||
        branding?.hero_title ||
        (lang === "tr" ? "Lezzet Dolu Bir Deneyim" : "A Tasteful Experience"),
      menu_subtitle:
        raw.menu_subtitle ||
        branding?.hero_subtitle ||
        (lang === "tr"
          ? "Özenle seçilmiş taze malzemelerle hazırlanan lezzetlerimizi keşfedin."
          : "Explore our culinary delights crafted with the finest ingredients."),
      allow_table_orders: raw.allow_table_orders !== false,
      allow_waiter_call: raw.allow_waiter_call !== false,
      allow_bill_request: raw.allow_bill_request !== false,
      show_allergens: raw.show_allergens !== false,
      show_calories: raw.show_calories !== false,
      estimated_prep_time: raw.estimated_prep_time || "15-20",
      wifi_ssid: raw.wifi_ssid || branding?.wifi_ssid || "",
      wifi_password: raw.wifi_password || branding?.wifi_password || "",
      table_count: branding?.page_layout_settings?.table_count || raw.table_count || 12,
      cover_image:
        raw.cover_image ||
        branding?.hero_image_url ||
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80",
    };
  }, [
    branding?.digital_menu_settings,
    branding?.page_layout_settings,
    branding?.hero_title,
    branding?.hero_subtitle,
    branding?.hero_image_url,
    branding?.wifi_ssid,
    branding?.wifi_password,
    branding?.theme,
    branding?.font_family,
    branding?.primary_color,
    lang,
  ]);

  const updateHorecaConfig = (updates: Partial<HorecaConfig>) => {
    const updated = { ...horecaConfig, ...updates };
    onBrandingChange("digital_menu_settings", updated);

    if (updates.theme !== undefined) {
      onBrandingChange("theme", updates.theme);
      onBrandingChange("primary_color", THEME_PRIMARY_COLORS[updates.theme] || "#4f46e5");
    }
    if (updates.font_family !== undefined) onBrandingChange("font_family", updates.font_family);
    if (updates.primary_color !== undefined) onBrandingChange("primary_color", updates.primary_color);
    if (updates.menu_title !== undefined) onBrandingChange("hero_title", updates.menu_title);
    if (updates.menu_subtitle !== undefined) onBrandingChange("hero_subtitle", updates.menu_subtitle);
    if (updates.cover_image !== undefined) onBrandingChange("hero_image_url", updates.cover_image);
    if (updates.wifi_ssid !== undefined) onBrandingChange("wifi_ssid", updates.wifi_ssid);
    if (updates.wifi_password !== undefined) onBrandingChange("wifi_password", updates.wifi_password);
    if (updates.table_count !== undefined) {
      onBrandingChange("page_layout_settings", {
        ...(branding?.page_layout_settings || {}),
        table_count: updates.table_count,
        sector: "cafe_restaurant",
      });
    }
  };

  const currentStoreTargetId = storeId || branding?.id || branding?.slug || "";
  const waiterUrl = `${window.location.origin}/digital-menu/${currentStoreTargetId}/garson`;
  const wh = typeof branding?.working_hours === "object" ? branding.working_hours : {};

  return (
    <div className="space-y-3.5 text-slate-800">
      {/* Bright & Clean Minimalist Header Banner */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-50 border border-emerald-200/80 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  HoReCaLP
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  {txt("QR Menü Stüdyosu", "QR Menu Studio", "Στούντιο Μενού")}
                </span>
              </div>
              <h2 className="text-sm md:text-base font-extrabold tracking-tight text-slate-900 uppercase mt-0.5">
                {branding?.store_name ||
                  branding?.name ||
                  txt("Restoran & Kafe Menüsü", "Restaurant & Cafe Menu", "Μενού Еστιατορίου")}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <a
              href={waiterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-slate-500" />
              <span>{txt("Garson Paneli", "Waiter Screen", "Οθόνη Σερβιτόρου")}</span>
            </a>

            {onSave && (
              <button
                type="button"
                onClick={onSave}
                disabled={saving}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg text-[11px] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{saving ? txt("Kaydediliyor...", "Saving...", "Αποθήκευση...") : txt("Kaydet", "Save", "Αποθήκευση")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Minimalist Light Sub Navigation Bar */}
        <div className="flex items-center gap-1 mt-3 pt-3 border-t border-slate-100 overflow-x-auto no-scrollbar">
          {[
            { id: "visual", label: txt("Tema & Fotoğraflar", "Theme & Photos", "Θέμα & Φωτογραφίες"), icon: Sparkles },
            { id: "facilities", label: txt("Tesis & Konsept", "Facilities & Concept", "Εγκαταστάσεις"), icon: Building2 },
            { id: "hours", label: txt("Çalışma Saatleri", "Opening Hours", "Ώρες Λειτουργίας"), icon: Clock },
            { id: "table_order", label: txt("Sipariş & Servis", "Ordering & Service", "Παραγγελίες"), icon: UtensilsCrossed },
            { id: "wifi", label: txt("Müşteri Wi-Fi", "Guest Wi-Fi", "Wi-Fi"), icon: Wifi },
            { id: "tables_qr", label: txt("Masa QR", "Table QR", "QR Τραπεζιών"), icon: QrCode },
            { id: "instagram", label: txt("Instagram", "Instagram", "Instagram"), icon: Instagram },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-emerald-400" : "text-slate-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeSubTab === "visual" ? (
        <HorecaVisualSubTab
          branding={branding}
          onBrandingChange={onBrandingChange}
          horecaConfig={horecaConfig}
          updateHorecaConfig={updateHorecaConfig}
          txt={txt}
          restaurantBanners={restaurantBanners}
          hotelBanners={hotelBanners}
          newRestaurantBannerUrl={newRestaurantBannerUrl}
          setNewRestaurantBannerUrl={setNewRestaurantBannerUrl}
          newHotelBannerUrl={newHotelBannerUrl}
          setNewHotelBannerUrl={setNewHotelBannerUrl}
          handleAddRestaurantBanner={handleAddRestaurantBanner}
          handleRemoveRestaurantBanner={handleRemoveRestaurantBanner}
          handleAddHotelBanner={handleAddHotelBanner}
          handleRemoveHotelBanner={handleRemoveHotelBanner}
        />
      ) : (
        <HorecaOperationsSubTabs
          activeSubTab={activeSubTab}
          branding={branding}
          onBrandingChange={onBrandingChange}
          horecaConfig={horecaConfig}
          updateHorecaConfig={updateHorecaConfig}
          lang={lang}
          txt={txt}
          currentStoreTargetId={currentStoreTargetId}
          wh={wh}
          newAmenityInput={newAmenityInput}
          setNewAmenityInput={setNewAmenityInput}
          wifiModalOpen={wifiModalOpen}
          setWifiModalOpen={setWifiModalOpen}
        />
      )}
    </div>
  );
};

export default HorecaThemeStudio;
