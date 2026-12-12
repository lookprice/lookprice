import React from "react";
import {
  QrCode,
  UtensilsCrossed,
  Wifi,
  Clock,
  ShieldAlert,
  Flame,
  Eye,
  Building2,
  CheckCircle2,
  Trash2,
  Instagram,
  Plus,
  Printer,
  Smartphone,
} from "lucide-react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { WifiQrPrintModal } from "../../../pages/StoreDashboard/modals/WifiQrPrintModal";
import {
  DEFAULT_HOTEL_AMENITIES,
  HorecaConfig,
  QUICK_HOTEL_AMENITIES,
  TxtFn,
} from "./horecaThemePresets";

interface HorecaOperationsSubTabsProps {
  activeSubTab: "facilities" | "table_order" | "hours" | "wifi" | "tables_qr" | "instagram";
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  horecaConfig: HorecaConfig;
  updateHorecaConfig: (updates: Partial<HorecaConfig>) => void;
  lang: string;
  txt: TxtFn;
  currentStoreTargetId: string | number;
  wh: Record<string, any>;
  newAmenityInput: string;
  setNewAmenityInput: (v: string) => void;
  wifiModalOpen: boolean;
  setWifiModalOpen: (v: boolean) => void;
}

export const HorecaOperationsSubTabs: React.FC<HorecaOperationsSubTabsProps> = ({
  activeSubTab,
  branding,
  onBrandingChange,
  horecaConfig,
  updateHorecaConfig,
  lang,
  txt,
  currentStoreTargetId,
  wh,
  newAmenityInput,
  setNewAmenityInput,
  wifiModalOpen,
  setWifiModalOpen,
}) => {
  const getCurrentAmenities = (): string[] =>
    Array.isArray(branding?.hotel_amenities) && branding.hotel_amenities.length > 0
      ? branding.hotel_amenities
      : DEFAULT_HOTEL_AMENITIES;

  if (activeSubTab === "facilities") {
    const amenities = getCurrentAmenities();
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                {txt("Tesis Olanakları & Otel Konsepti", "Hotel Facilities & Concept", "Εγκαταστάσεις & Concept")}
              </span>
            </div>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200/60">
              Otel & Konaklama
            </span>
          </div>

          {/* GİRİŞ VE ÇIKIŞ SAATLERİ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/80 rounded-xl border border-slate-200/80">
            <div>
              <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider block mb-1">
                Otele Giriş Saati (Check-In)
              </label>
              <input
                type="text"
                value={branding?.check_in_time || "14:00"}
                onChange={(e) => onBrandingChange("check_in_time", e.target.value)}
                placeholder="14:00"
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-black text-slate-900 focus:border-indigo-500 outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider block mb-1">
                Otelden Çıkış Saati (Check-Out)
              </label>
              <input
                type="text"
                value={branding?.check_out_time || "12:00"}
                onChange={(e) => onBrandingChange("check_out_time", e.target.value)}
                placeholder="12:00"
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-black text-slate-900 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>

          {/* TESİS OLANAKLARI VE KONSEPT HİZMETLER LİSTESİ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider block">
                Tesis Olanakları & Hizmet Etiketleri (Web Sitede Gösterilir)
              </label>
              <span className="text-[10px] font-bold text-slate-500">
                {(branding?.hotel_amenities || DEFAULT_HOTEL_AMENITIES).length} Özellik Tanımlı
              </span>
            </div>

            {/* AMENITIES CHIPS CONTAINER */}
            <div className="flex flex-wrap gap-2 p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 min-h-[60px] items-center">
              {amenities.map((item: string, idx: number) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs flex items-center gap-1.5 group"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const current = getCurrentAmenities();
                      const updated = current.filter((_: any, i: number) => i !== idx);
                      onBrandingChange("hotel_amenities", updated);
                    }}
                    className="text-slate-400 hover:text-rose-600 ml-1 p-0.5 rounded cursor-pointer"
                    title="Bu özelliği sil"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            {/* YENİ ÖZELLİK EKLEME INPUT & HIZLI ŞABLONLAR */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newAmenityInput}
                onChange={(e) => setNewAmenityInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newAmenityInput.trim()) {
                    e.preventDefault();
                    const current = getCurrentAmenities();
                    const val = newAmenityInput.trim();
                    if (!current.includes(val)) {
                      onBrandingChange("hotel_amenities", [...current, val]);
                    }
                    setNewAmenityInput("");
                  }
                }}
                placeholder="Yeni tesis özelliği yazıp Ekle'ye basın (Örn: Çocuk Kulübü, Fitness)..."
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newAmenityInput.trim()) return;
                  const current = getCurrentAmenities();
                  const val = newAmenityInput.trim();
                  if (!current.includes(val)) {
                    onBrandingChange("hotel_amenities", [...current, val]);
                  }
                  setNewAmenityInput("");
                }}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-extrabold transition-all flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ekle</span>
              </button>
            </div>

            {/* HIZLI ÖNERİLER */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Hızlı Ekle:</span>
              {QUICK_HOTEL_AMENITIES.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    const current = getCurrentAmenities();
                    if (!current.includes(sug)) {
                      onBrandingChange("hotel_amenities", [...current, sug]);
                    }
                  }}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 rounded text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                >
                  + {sug}
                </button>
              ))}
            </div>
          </div>

          {/* İPTAL VE İADE POLİTİKASI */}
          <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1">
            <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider block">
              İptal & İade Politikası Bilgisi (Web Sitede Rozet Olarak Gösterilir)
            </label>
            <input
              type="text"
              value={branding?.cancellation_policy || ""}
              onChange={(e) => onBrandingChange("cancellation_policy", e.target.value)}
              placeholder="Örn: Giriş tarihine 24 saat kalaya kadar ücretsiz iptal imkanı."
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </motion.div>
    );
  }

  if (activeSubTab === "hours") {
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              {txt("Restoran & Kafe Çalışma Saatleri", "Restaurant & Cafe Operating Hours", "Ώρες Λειτουργίας")}
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              {txt("Web sitesi ve QR menüde anlık canlı açık/kapalı durumu hesaplanır", "Live open/closed status displayed on website & QR menu", "Ζωντανή κατάσταση")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Weekdays */}
            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1.5">
              <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider block">
                {txt("Hafta İçi (Pzt - Cuma)", "Weekdays (Mon - Fri)", "Καθημερινές")}
              </label>
              <input
                type="text"
                value={wh.weekdays || "08:30 - 23:00"}
                onChange={(e) => onBrandingChange("working_hours", { ...wh, weekdays: e.target.value })}
                placeholder="08:30 - 23:00"
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            {/* Saturday */}
            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider">
                  {txt("Cumartesi", "Saturday", "Σάββατο")}
                </label>
                <label className="flex items-center gap-1 text-[9px] font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(wh.is_saturday_closed)}
                    onChange={(e) => onBrandingChange("working_hours", { ...wh, is_saturday_closed: e.target.checked })}
                    className="w-3 h-3 accent-rose-600 rounded"
                  />
                  <span>Kapalı</span>
                </label>
              </div>
              {!wh.is_saturday_closed ? (
                <input
                  type="text"
                  value={wh.saturday || "09:00 - 23:30"}
                  onChange={(e) => onBrandingChange("working_hours", { ...wh, saturday: e.target.value })}
                  placeholder="09:00 - 23:30"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:border-indigo-500"
                />
              ) : (
                <div className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold border border-rose-200">
                  Kapalı
                </div>
              )}
            </div>

            {/* Sunday */}
            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider">
                  {txt("Pazar", "Sunday", "Κυριακή")}
                </label>
                <label className="flex items-center gap-1 text-[9px] font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(wh.is_sunday_closed)}
                    onChange={(e) => onBrandingChange("working_hours", { ...wh, is_sunday_closed: e.target.checked })}
                    className="w-3 h-3 accent-rose-600 rounded"
                  />
                  <span>Kapalı</span>
                </label>
              </div>
              {!wh.is_sunday_closed ? (
                <input
                  type="text"
                  value={wh.sunday || "09:00 - 22:30"}
                  onChange={(e) => onBrandingChange("working_hours", { ...wh, sunday: e.target.value })}
                  placeholder="09:00 - 22:30"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:border-indigo-500"
                />
              ) : (
                <div className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold border border-rose-200">
                  Kapalı
                </div>
              )}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {txt("Özel Çalışma Saati Notu (İsteğe Bağlı)", "Special Hours Note (Optional)", "Σημείωση")}
            </label>
            <input
              type="text"
              value={wh.note || ""}
              onChange={(e) => onBrandingChange("working_hours", { ...wh, note: e.target.value })}
              placeholder={txt("Örn: Mutfak kapanış saatimiz 22:30'dur. Pazar günleri brunch servisimiz vardır.", "e.g. Kitchen closes at 22:30. Sunday brunch available.", "π.χ. Η κουζίνα κλείνει στις 22:30.")}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
        </div>
      </motion.div>
    );
  }

  if (activeSubTab === "table_order") {
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-600" />
            {txt("Masadan Sipariş & Servis Modları", "Table Ordering & Service Modes", "Λειτουργίες Παραγγελίας")}
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Table Ordering */}
            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{txt("Masadan Sipariş", "Table Order", "Παραγγελία")}</span>
                <input
                  type="checkbox"
                  checked={horecaConfig.allow_table_orders}
                  onChange={(e) => updateHorecaConfig({ allow_table_orders: e.target.checked })}
                  className="w-4 h-4 cursor-pointer accent-emerald-600"
                />
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                Müşteri sepete ekleyip sipariş gönderebilir.
              </p>
            </div>

            {/* Waiter Call */}
            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{txt("Garson Çağırma", "Call Waiter", "Κλήση")}</span>
                <input
                  type="checkbox"
                  checked={horecaConfig.allow_waiter_call}
                  onChange={(e) => updateHorecaConfig({ allow_waiter_call: e.target.checked })}
                  className="w-4 h-4 cursor-pointer accent-emerald-600"
                />
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                Tek tıkla garson ve hesap bildirimleri.
              </p>
            </div>

            {/* Prep Time */}
            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-2">
              <span className="text-xs font-bold text-slate-900 block">{txt("Hazırlık Süresi", "Prep Time", "Χρόνος")}</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={horecaConfig.estimated_prep_time}
                  onChange={(e) => updateHorecaConfig({ estimated_prep_time: e.target.value })}
                  placeholder="15-20"
                  className="w-16 px-2 py-1 bg-white border border-slate-200 rounded text-xs font-extrabold text-slate-900 text-center"
                />
                <span className="text-[10px] text-slate-500 font-bold">dakika</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="flex items-center justify-between p-2.5 bg-slate-50/80 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-slate-500" /> Alerjen Gösterimi
              </span>
              <input
                type="checkbox"
                checked={horecaConfig.show_allergens}
                onChange={(e) => updateHorecaConfig({ show_allergens: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50/80 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-slate-500" /> Kalori Bilgisi
              </span>
              <input
                type="checkbox"
                checked={horecaConfig.show_calories}
                onChange={(e) => updateHorecaConfig({ show_calories: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (activeSubTab === "wifi") {
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                {txt("Müşteri Wi-Fi Paylaşım & Masa Standı Ayarları", "Guest Wi-Fi & Table Stand Settings", "Ρυθμίσεις Wi-Fi")}
              </span>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                {txt(
                  "Müşterilerinizin telefon kamerasıyla şifre girmeden bağlanabileceği akıllı Wi-Fi QR kodları oluşturun ve yazdırın.",
                  "Create and print smart Wi-Fi QR codes so guests can connect instantly with their phone cameras without typing passwords.",
                  "Δημιουργήστε έξυπνους κωδικούς Wi-Fi QR για άμεση σύνδεση των πελατών σας."
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setWifiModalOpen(true)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{txt("Şık Masa Standı / A5-A4 Çıktı Al", "Print Wi-Fi Stand / Card", "Εκτύπωση Wi-Fi Stand")}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Column: Credentials Form */}
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Wi-Fi Ağ Adı (SSID) *
                  </label>
                  <input
                    type="text"
                    value={horecaConfig.wifi_ssid}
                    onChange={(e) => updateHorecaConfig({ wifi_ssid: e.target.value })}
                    placeholder="Bistro_Wifi"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                    Wi-Fi Şifresi
                  </label>
                  <input
                    type="text"
                    value={horecaConfig.wifi_password}
                    onChange={(e) => updateHorecaConfig({ wifi_password: e.target.value })}
                    placeholder="Şifre..."
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-[10px] text-slate-600 space-y-1">
                  <p className="font-bold text-slate-800">
                    {txt("Otomatik Bağlantı Protokolü", "Instant Auto-Connect Protocol", "Αυτόματη Σύνδεση")}
                  </p>
                  <p className="leading-relaxed">
                    {txt(
                      "iPhone ve Android telefonlar QR koda tutulduğunda şifre yazma gereksinimi olmadan 'Ağa Katıl' uyarısı verir. Masa standı ve kartvizit çıktıları alarak masalarınıza yerleştirebilirsiniz.",
                      "When iPhone and Android cameras are pointed at the QR code, they automatically prompt 'Join Network' without typing passwords. Print as table tents, A5 cards or A4 posters.",
                      "Σαρώστε με την κάμερα του κινητού για αυτόματη σύνδεση χωρίς πληκτρολόγηση κωδικού."
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Mini Live Stand Preview */}
            <div className="lg:col-span-5 bg-slate-50/80 border border-slate-200 rounded-2xl p-3.5 flex flex-col items-center text-center">
              <div className="inline-block bg-slate-900 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider mb-1">
                FREE WI-FI
              </div>
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-tight">
                {branding?.store_name || branding?.name || "Restoran & Cafe"}
              </h5>
              <p className="text-[9px] text-slate-400 font-medium mb-2">Misafir Wi-Fi Ağı</p>

              <div className="p-2 bg-white border border-slate-200 rounded-xl shadow-2xs mb-2">
                <QRCodeSVG
                  value={
                    !horecaConfig.wifi_password?.trim()
                      ? `WIFI:T:nopass;S:${(horecaConfig.wifi_ssid || "").trim()};;`
                      : `WIFI:T:WPA;S:${(horecaConfig.wifi_ssid || "").trim()};P:${(horecaConfig.wifi_password || "").trim()};;`
                  }
                  size={90}
                  level="M"
                />
              </div>

              <div className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-[9px] text-left space-y-0.5">
                <div className="flex justify-between">
                  <span className="font-bold text-slate-400">SSID:</span>
                  <span className="font-mono font-bold text-slate-800">{horecaConfig.wifi_ssid || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-slate-400">ŞİFRE:</span>
                  <span className="font-mono font-bold text-slate-800">{horecaConfig.wifi_password || "(Şifresiz)"}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWifiModalOpen(true)}
                className="w-full mt-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
              >
                <Printer className="w-3 h-3" />
                <span>{txt("Yazdır / PDF Olarak Kaydet", "Print / Save PDF", "Εκτύπωση")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Wi-Fi QR Print Modal */}
        {wifiModalOpen && (
          <WifiQrPrintModal
            isOpen={wifiModalOpen}
            onClose={() => setWifiModalOpen(false)}
            branding={branding}
            lang={lang}
            initialSsid={horecaConfig.wifi_ssid}
            initialPassword={horecaConfig.wifi_password}
            onSaveCredentials={(ssid, password) => {
              updateHorecaConfig({ wifi_ssid: ssid, wifi_password: password });
            }}
          />
        )}
      </motion.div>
    );
  }

  if (activeSubTab === "tables_qr") {
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
              {txt("Masa QR Bağlantıları", "Table QR Links", "Κωδικοί QR")}
            </span>

            <div className="flex items-center gap-2">
              <label className="text-[10px] font-bold text-slate-500">Toplam Masa:</label>
              <input
                type="number"
                min="1"
                max="150"
                value={horecaConfig.table_count}
                onChange={(e) => updateHorecaConfig({ table_count: parseInt(e.target.value) || 12 })}
                className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-center text-slate-900 focus:bg-white focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {Array.from({ length: horecaConfig.table_count || 12 }, (_, i) => i + 1).map((tableNum) => {
              const tableUrl = `${window.location.origin}/digital-menu/${currentStoreTargetId}/${tableNum}`;
              return (
                <a
                  key={tableNum}
                  href={tableUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300 hover:shadow-2xs transition-all flex flex-col items-center justify-center text-center gap-1"
                >
                  <span className="text-xs font-black text-slate-900">M{tableNum}</span>
                  <span className="text-[9px] text-slate-500 font-bold flex items-center gap-0.5 hover:text-emerald-600">
                    <Eye className="w-2.5 h-2.5" /> Test
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 md:p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Instagram className="w-3.5 h-3.5 text-rose-500" />
            Instagram Profil & Akış
          </span>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={branding?.instagram_feed_enabled !== false}
              onChange={(e) => onBrandingChange("instagram_feed_enabled", e.target.checked)}
              className="w-3.5 h-3.5 rounded bg-slate-100 border-slate-300 text-rose-500 accent-rose-500"
            />
            <span className="text-[10px] font-bold text-slate-700">Web Sitemde Göster</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              Kullanıcı Adı (@)
            </label>
            <input
              type="text"
              placeholder="kullaniciadi"
              value={(branding?.instagram_username || "").replace(/^@/, "")}
              onChange={(e) => onBrandingChange("instagram_username", e.target.value.trim().replace(/^@/, ""))}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              Instagram Profil Linki
            </label>
            <input
              type="text"
              placeholder="https://instagram.com/..."
              value={branding?.instagram_url || ""}
              onChange={(e) => onBrandingChange("instagram_url", e.target.value.trim())}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
