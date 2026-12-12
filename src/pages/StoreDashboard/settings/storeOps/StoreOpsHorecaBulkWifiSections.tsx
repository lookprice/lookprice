import React from "react";
import {
  Trash2,
  RefreshCw,
  Utensils,
  Send,
  Smartphone,
  UserPlus,
  Wifi,
  Printer,
} from "lucide-react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { WifiQrPrintModal } from "../../modals/WifiQrPrintModal";
import { getStoreWaiters, generateWaiterWhatsappInviteUrl } from "../../../../utils/staffHelpers";

interface StoreOpsHorecaSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  setIsHotelUpgradeModalOpen: (open: boolean) => void;
}

export const StoreOpsHorecaSection: React.FC<StoreOpsHorecaSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  setIsHotelUpgradeModalOpen,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="horeca"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-3 text-xs"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Utensils className="w-4 h-4 text-amber-500" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {txt('Kafe / Restoran / Horeca Yapılandırması', 'Cafe / Restaurant Settings', 'Ρυθμίσεις Καφέ / Εστιατορίου')}
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Table Count */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1">
          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider block">
            {txt('Masa Sayısı', 'Number of Tables', 'Αριθμός Τραπεζιών')}
          </label>
          <input
            type="number"
            min="1"
            max="200"
            value={branding?.page_layout_settings?.table_count || 12}
            onChange={(e) => onBrandingChange('page_layout_settings', { ...branding?.page_layout_settings, table_count: parseInt(e.target.value) || 12 })}
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
          />
          <p className="text-[10.5px] text-slate-500 mt-1">
            Fast POS & Masalar ekranında oluşturulacak aktif masaların dikey/yatay görünüm adedi.
          </p>
        </div>

        {/* Hotel & Room Module */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 dark:text-slate-100">Otel & Konaklama Modülü</span>
            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${branding.hotel_module_enabled ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'}`}>
              {branding.hotel_module_enabled ? 'Aktif' : 'Pasif'}
            </span>
          </div>

          <div
            onClick={() => {
              if (!branding.hotel_license_enabled && !branding.hotel_module_enabled) {
                setIsHotelUpgradeModalOpen(true);
              }
            }}
            className={`flex items-center gap-2 p-2 rounded-lg border transition-all ${branding.hotel_module_enabled ? 'bg-amber-500/10 border-amber-500/30' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'}`}
          >
            <input
              type="checkbox"
              id="chk_hotel_module_sub"
              className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
              checked={!!branding.hotel_module_enabled}
              onChange={(e) => {
                if (e.target.checked && !branding.hotel_license_enabled) {
                  setIsHotelUpgradeModalOpen(true);
                  return;
                }
                onBrandingChange('hotel_module_enabled', e.target.checked);
              }}
            />
            <label htmlFor="chk_hotel_module_sub" className="text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer flex-1">
              {lang === 'tr' ? 'Oda Yönetimi & Restorandan Odaya Adisyon Entegrasyonu' : 'Enable Hotel & Room Billing'}
            </label>
          </div>
        </div>

        {/* Dinamik Garson & Saha Personeli Kadrosu */}
        <div className="col-span-1 md:col-span-2 p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
                {txt('Garson & Saha Personeli Kadrosu (Dinamik/Sezonluk & WhatsApp Giriş)', 'Waiter Roster & WhatsApp Invites', 'Προσωπικό Σερβιτόρων & WhatsApp')}
              </h4>
              <p className="text-[10.5px] text-slate-500 mt-0.5">
                {txt('Havuz başı, şezlong, teras ve salon garsonlarını tanımlayın; tek tıkla WhatsApp üzerinden menü linki ve PIN şifresini gönderin.', 'Configure waiters for pool, beach, terrace; send direct terminal links & PIN via WhatsApp.', 'Ρυθμίστε σερβιτόρους και στείλτε συνδέσμους μέσω WhatsApp.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const current = getStoreWaiters(branding);
                const newId = `w_${Date.now()}`;
                const updated = [
                  ...current,
                  { id: newId, name: `Garson ${current.length + 1}`, pin: `${1000 + current.length + 1}`, section: 'Havuz / Şezlong', phone: '', active: true }
                ];
                onBrandingChange('waiter_list', updated);
              }}
              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all shadow-xs"
            >
              <UserPlus className="w-3 h-3" />
              <span>{txt('+ Yeni Garson Ekle', '+ Add Waiter', '+ Προσθήκη')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {getStoreWaiters(branding).map((w, idx) => (
              <div key={w.id} className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <input
                    type="text"
                    value={w.name}
                    placeholder="Garson Adı"
                    onChange={(e) => {
                      const current = getStoreWaiters(branding);
                      const updated = current.map((item, i) => i === idx ? { ...item, name: e.target.value } : item);
                      onBrandingChange('waiter_list', updated);
                    }}
                    className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-bold flex-1"
                  />
                  <input
                    type="text"
                    maxLength={4}
                    value={w.pin}
                    placeholder="PIN"
                    onChange={(e) => {
                      const current = getStoreWaiters(branding);
                      const updated = current.map((item, i) => i === idx ? { ...item, pin: e.target.value.replace(/\D/g, '') } : item);
                      onBrandingChange('waiter_list', updated);
                    }}
                    className="w-14 px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-mono font-bold text-amber-500 text-center"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const current = getStoreWaiters(branding);
                      const updated = current.filter((_, i) => i !== idx);
                      onBrandingChange('waiter_list', updated);
                    }}
                    className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={w.section || ''}
                    placeholder="Bölüm (Havuz, Salon...)"
                    onChange={(e) => {
                      const current = getStoreWaiters(branding);
                      const updated = current.map((item, i) => i === idx ? { ...item, section: e.target.value } : item);
                      onBrandingChange('waiter_list', updated);
                    }}
                    className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[11px]"
                  />
                  <input
                    type="tel"
                    value={w.phone || ''}
                    placeholder="WhatsApp (905...)"
                    onChange={(e) => {
                      const current = getStoreWaiters(branding);
                      const updated = current.map((item, i) => i === idx ? { ...item, phone: e.target.value } : item);
                      onBrandingChange('waiter_list', updated);
                    }}
                    className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[11px] font-mono"
                  />
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                  <label className="flex items-center gap-1 cursor-pointer font-bold text-slate-500">
                    <input
                      type="checkbox"
                      checked={w.active}
                      onChange={(e) => {
                        const current = getStoreWaiters(branding);
                        const updated = current.map((item, i) => i === idx ? { ...item, active: e.target.checked } : item);
                        onBrandingChange('waiter_list', updated);
                      }}
                      className="w-3.5 h-3.5 rounded text-indigo-600"
                    />
                    <span>{w.active ? 'Aktif' : 'Pasif'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      const effectiveSlug = branding.parent_slug || branding.slug;
                      const menuUrl = `${window.location.origin}/s/${effectiveSlug}`;
                      const inviteUrl = generateWaiterWhatsappInviteUrl(
                        w,
                        branding?.store_name || branding?.name || 'Seçkin Mağaza',
                        menuUrl
                      );
                      window.open(inviteUrl, '_blank');
                    }}
                    className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold flex items-center gap-1"
                  >
                    <Send className="w-2.5 h-2.5" />
                    <span>WhatsApp Davet</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface StoreOpsBulkPriceSectionProps {
  lang: string;
  bulkPriceForm: any;
  setBulkPriceForm: (val: any) => void;
  handleBulkPriceSubmit: (e: React.FormEvent) => void;
  storeCategoryStats: { name: string; count: number }[];
  manualCategoryInput: boolean;
  setManualCategoryInput: (val: boolean) => void;
}

export const StoreOpsBulkPriceSection: React.FC<StoreOpsBulkPriceSectionProps> = ({
  lang,
  bulkPriceForm,
  setBulkPriceForm,
  handleBulkPriceSubmit,
  storeCategoryStats,
  manualCategoryInput,
  setManualCategoryInput,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="bulk_price"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="space-y-3 text-xs"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-indigo-500" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {txt('Toplu Fiyat Güncelleme', 'Bulk Price Update', 'Μαζική Ενημέρωση Τιμών')}
          </h3>
        </div>
      </div>

      <form onSubmit={handleBulkPriceSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/80">
          <div className="space-y-1">
            <label className="text-[10.5px] font-semibold text-slate-500">Hedef</label>
            <select
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs cursor-pointer"
              value={bulkPriceForm.target}
              onChange={(e) => setBulkPriceForm({ ...bulkPriceForm, target: e.target.value })}
            >
              <option value="all">{txt('Tüm Ürünler', 'All Products', 'Όλα τα Προϊόντα')}</option>
              <option value="category">{txt('Kategori Bazlı', 'Category Based', 'Βάσει Κατηγορίας')}</option>
            </select>
          </div>

          {bulkPriceForm.target === 'category' && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-semibold text-slate-500">Kategori</label>
                {storeCategoryStats.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setManualCategoryInput(!manualCategoryInput)}
                    className="text-[9.5px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    {manualCategoryInput ? txt('Listeden Seç', 'From List', 'Από Λίστα') : txt('Manuel Yaz', 'Type Custom', 'Χειροκίνητα')}
                  </button>
                )}
              </div>
              {!manualCategoryInput && storeCategoryStats.length > 0 ? (
                <select
                  required
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs cursor-pointer text-slate-800 dark:text-slate-100"
                  value={bulkPriceForm.category || ''}
                  onChange={(e) => setBulkPriceForm({ ...bulkPriceForm, category: e.target.value })}
                >
                  <option value="">{txt('-- Kategori Seçiniz --', '-- Select Category --', '-- Επιλέξτε Κατηγορία --')}</option>
                  {storeCategoryStats.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.count} {txt('ürün', 'products', 'προϊόντα')})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  placeholder={txt("Kategori adı...", "Category name...", "Όνομα κατηγορίας...")}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs"
                  value={bulkPriceForm.category || ''}
                  onChange={(e) => setBulkPriceForm({ ...bulkPriceForm, category: e.target.value })}
                />
              )}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10.5px] font-semibold text-slate-500">{txt('İşlem Tipi', 'Operation Type', 'Τύπος')}</label>
            <select
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs cursor-pointer"
              value={bulkPriceForm.type}
              onChange={(e) => setBulkPriceForm({ ...bulkPriceForm, type: e.target.value })}
            >
              <option value="percentage">{txt('Yüzde (%)', 'Percentage (%)', 'Ποσοστό (%)')}</option>
              <option value="fixed">Sabit Tutar</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10.5px] font-semibold text-slate-500">{txt('Yön', 'Direction', 'Κατεύθυνση')}</label>
            <select
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs cursor-pointer"
              value={bulkPriceForm.direction}
              onChange={(e) => setBulkPriceForm({ ...bulkPriceForm, direction: e.target.value })}
            >
              <option value="increase">{txt('Artır (+)', 'Increase (+)', 'Αύξηση (+)')}</option>
              <option value="decrease">Azalt (-)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10.5px] font-semibold text-slate-500">{txt('Değer', 'Value', 'Αξία')}</label>
            <input
              type="number"
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs"
              value={bulkPriceForm.value}
              onChange={(e) => setBulkPriceForm({ ...bulkPriceForm, value: e.target.value })}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Fiyatları Güncelle</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
};

interface StoreOpsWifiSectionProps {
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  lang: string;
  wifiModalOpen: boolean;
  setWifiModalOpen: (open: boolean) => void;
}

export const StoreOpsWifiSection: React.FC<StoreOpsWifiSectionProps> = ({
  branding,
  onBrandingChange,
  lang,
  wifiModalOpen,
  setWifiModalOpen,
}) => {
  const txt = (tr: string, en: string, el: string) =>
    lang === "tr" ? tr : lang === "el" ? el : en;

  return (
    <motion.div
      key="wifi"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Wifi className="w-4 h-4 text-emerald-500" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            {txt('Müşteri Wi-Fi Paylaşım & Masa Standı Ayarları', 'Guest Wi-Fi & Table Stand Settings', 'Ρυθμίσεις Wi-Fi')}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setWifiModalOpen(true)}
          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{txt('Şık Masa Standı / A5-A4 Çıktı Al', 'Print Wi-Fi Stand / Card', 'Εκτύπωση Wi-Fi Stand')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-3 bg-slate-50/70 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10.5px] font-semibold text-slate-500">Wi-Fi Ağ Adı (SSID) *</label>
              <input
                type="text"
                autoComplete="off"
                data-lpignore="true"
                placeholder="Örn: Guest_WiFi"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-xs"
                value={branding?.wifi_ssid || ''}
                onChange={(e) => onBrandingChange('wifi_ssid', e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] font-semibold text-slate-500">Wi-Fi Şifresi</label>
              <input
                type="text"
                autoComplete="new-password"
                data-lpignore="true"
                placeholder="Şifre (Boş = Şifresiz)..."
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-xs"
                value={branding?.wifi_password || ''}
                onChange={(e) => onBrandingChange('wifi_password', e.target.value)}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 space-y-1">
            <p className="text-[10.5px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
              {txt('Kameradan Otomatik Bağlantı', 'Camera Auto-Connect', 'Αυτόματη Σύνδεση')}
            </p>
            <p className="text-[10px] leading-relaxed">
              {txt(
                'Standart Wi-Fi QR protokolü ile üretilen bu kod, müşterilerinizin telefon kameralarıyla okutulduğunda şifre yazma gereksinimi olmadan doğrudan ağa bağlanmalarını sağlar.',
                'Generated using standard Wi-Fi QR protocols so customers can connect directly with phone cameras without typing passwords.',
                'Σαρώστε με την κάμερα του κινητού για αυτόματη σύνδεση χωρίς κωδικό.'
              )}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-50/70 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col items-center text-center">
          <div className="inline-block bg-slate-900 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider mb-1">
            FREE WI-FI
          </div>
          <h5 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight">
            {branding?.store_name || branding?.name || 'Seçkin Mağaza'}
          </h5>
          <p className="text-[9px] text-slate-400 font-medium mb-2">Misafir Wi-Fi Ağı</p>

          <div className="p-2 bg-white rounded-xl shadow-2xs border border-slate-200 mb-2">
            <QRCodeSVG
              value={
                !branding?.wifi_password?.trim()
                  ? `WIFI:T:nopass;S:${(branding?.wifi_ssid || '').trim()};;`
                  : `WIFI:T:WPA;S:${(branding?.wifi_ssid || '').trim()};P:${(branding?.wifi_password || '').trim()};;`
              }
              size={95}
              level="M"
            />
          </div>

          <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-[9.5px] text-left space-y-0.5">
            <div className="flex justify-between">
              <span className="font-bold text-slate-400">SSID:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{branding?.wifi_ssid || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-slate-400">ŞİFRE:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{branding?.wifi_password || '(Şifresiz)'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setWifiModalOpen(true)}
            className="w-full mt-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{txt('Stand & Afiş Çıktısı Al', 'Print Stand & Poster', 'Εκτύπωση Stand')}</span>
          </button>
        </div>
      </div>

      {/* Wi-Fi QR Print Modal */}
      {wifiModalOpen && (
        <WifiQrPrintModal
          isOpen={wifiModalOpen}
          onClose={() => setWifiModalOpen(false)}
          branding={branding}
          lang={lang}
          initialSsid={branding?.wifi_ssid}
          initialPassword={branding?.wifi_password}
          onSaveCredentials={(ssid, password) => {
            onBrandingChange('wifi_ssid', ssid);
            onBrandingChange('wifi_password', password);
          }}
        />
      )}
    </motion.div>
  );
};
