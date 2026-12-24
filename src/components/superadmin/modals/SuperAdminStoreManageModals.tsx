import React from "react";
import { AlertTriangle, Globe, LayoutDashboard } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Store } from "../../../types/superadmin";
import { DEVELOPED_COUNTRIES } from "../../../constants";
import { formatDateTR } from "../../../utils/formatUtils";
import { SuperAdminModalShell } from "./SuperAdminModalShell";

export const EditStoreModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  store: any;
  setStore: (store: any) => void;
  onSave: (e: React.FormEvent) => void;
  stores: Store[];
  st: any;
}> = ({ isOpen, onClose, store, setStore, onSave, stores, st }) => (
  <SuperAdminModalShell isOpen={isOpen} onClose={onClose}>
    <h2 className="text-xl font-bold mb-5">{st.editStore}</h2>
    <form onSubmit={onSave} className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="space-y-3">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.storeName}</label>
          <input
            type="text"
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.name}
            onChange={e => setStore({ ...store, name: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.slug}</label>
          <input
            type="text"
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.slug}
            onChange={e => setStore({ ...store, slug: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.authorizedPerson}</label>
          <input
            type="text"
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.contact_person}
            onChange={e => setStore({ ...store, contact_person: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.phone}</label>
          <input
            type="text"
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.phone}
            onChange={e => {
              let val = e.target.value;
              if (val && !val.startsWith('+')) val = '+' + val;
              setStore({ ...store, phone: val });
            }}
          />
        </div>
      </div>
      <div className="md:col-span-2">
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.address}</label>
        <textarea
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          rows={2}
          value={store.address || ""}
          onChange={e => setStore({ ...store, address: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 md:col-span-2">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.country}</label>
          <select
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.country || "TR"}
            onChange={e => {
              const country = DEVELOPED_COUNTRIES.find(c => c.code === e.target.value);
              setStore({
                ...store,
                country: e.target.value,
                phone: country && (!store.phone || store.phone.trim() === '') ? country.dialCode + " " : store.phone
              });
            }}
          >
            {DEVELOPED_COUNTRIES.map(c => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.email}</label>
          <input
            type="email"
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.email}
            onChange={e => setStore({ ...store, email: e.target.value })}
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 md:col-span-2">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.currency}</label>
          <select
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.default_currency || "TRY"}
            onChange={e => setStore({ ...store, default_currency: e.target.value })}
          >
            <option value="TRY">TRY</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.language}</label>
          <select
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.language || "tr"}
            onChange={e => setStore({ ...store, language: e.target.value })}
          >
            <option value="tr">Turkish</option>
            <option value="en">English</option>
            <option value="el">Greek (Rumca)</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Plan</label>
          <select
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.plan || "free"}
            onChange={e => setStore({ ...store, plan: e.target.value })}
          >
            <option value="free">Free</option>
            <option value="basic">Basic</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:col-span-2">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
            {st.adminLoginEmail || "Yönetici Giriş E-postası"}
          </label>
          <input
            type="text"
            readOnly
            className="w-full p-2 bg-gray-100 border border-gray-200 rounded-lg text-sm font-mono text-gray-700"
            value={store.admin_email || store.email || `admin@${store.slug || "store"}.com`}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.newAdminPassword}</label>
          <input
            type="text"
            name="new_store_admin_password"
            autoComplete="new-password"
            data-lpignore="true"
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono"
            value={store.admin_password || ""}
            onChange={e => setStore({ ...store, admin_password: e.target.value })}
            placeholder={st.passwordNote}
          />
        </div>
      </div>
      <div className="md:col-span-2 space-y-4">
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Mağaza Türü / Sektörü</label>
        <select
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={store.store_type || "product"}
          onChange={e => setStore({
            ...store,
            store_type: e.target.value as any,
            default_currency: e.target.value === 'developer_project' && (!store.default_currency || store.default_currency === 'TRY') ? 'GBP' : store.default_currency
          })}
        >
          <option value="product">Ürün & Perakende (Standart Satış — shopLP)</option>
          <option value="real_estate">Emlak & Gayrimenkul Ofisi (REstateLP)</option>
          <option value="developer_project">🏗️ İnşaat & Konut Projesi Üreticisi Firma (projectLP)</option>
          <option value="motor_vehicle">Motorlu Taşıtlar & Galeri (AutoLP)</option>
          <option value="cafe_restaurant">Cafe, Restoran & Otel (HorecaLP)</option>
          <option value="corporate_website">Kurumsal Web Sitesi (Tanıtım, Hizmet & İletişim — WebLP)</option>
        </select>

        {store.store_type === 'developer_project' && (
          <div className="p-3.5 bg-cyan-50/90 rounded-xl border border-cyan-300/80 mt-2">
            <div className="flex items-start gap-2.5">
              <span className="text-base leading-none mt-0.5">🏗️</span>
              <div>
                <span className="text-xs font-black text-cyan-950 block">projectLP — İzole İnşaat & Konut Projesi Üreticisi Hesabı</span>
                <span className="text-[10px] text-cyan-900 font-medium block mt-0.5 leading-relaxed">
                  İnşaat ve proje geliştirici firmalar için bağımsız komuta merkezi açar. Firma kendi 8-10 kişilik iç yönetim ekibiyle konut projelerini, canlı ünite/fiyat matrisini, Google Drive veri odasını, lansman/etkinliklerini ve <strong>Gözlemci-Paydaş (Observer-Stakeholder)</strong> emlakçı ağını yönetir. Anlaşmalı emlakçılar bu firmanın verilerini Gözlemci-Paydaş olarak izler ve <strong>REstateLP</strong> hesaplarıyla entegre olarak portföylerini çoğaltır.
                </span>
              </div>
            </div>
          </div>
        )}

        {store.store_type === 'corporate_website' && (
          <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-200/80 mt-2">
            <div className="flex items-start gap-2.5">
              <span className="text-base leading-none mt-0.5">🏢</span>
              <div>
                <span className="text-xs font-black text-indigo-950 block">Kurumsal Web Sitesi & Dijital Ajans Vitrini</span>
                <span className="text-[10px] text-indigo-800 font-medium block">
                  Hakkımızda, Hizmetler, Projeler/Referanslar, İletişim, İK/Kariyer ve Teklif Formu modüllerini aktif eder. POS, E-Fatura ve Pazaryeri modülleri izole edilir.
                </span>
              </div>
            </div>
          </div>
        )}

        {store.store_type === 'cafe_restaurant' && (
          <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/80 mt-2">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300"
                checked={Boolean(store.hotel_module_enabled !== undefined ? store.hotel_module_enabled : (store.branding?.hotel_module_enabled || store.branding?.hotel_license_enabled))}
                onChange={e => setStore({ ...store, hotel_module_enabled: e.target.checked })}
              />
              <div>
                <span className="text-xs font-black text-amber-950 block">🏨 Otel & Oda Yönetim Modülü (HorecaLP)</span>
                <span className="text-[10px] text-amber-800 font-medium block">Butik otel & restoran karma işletmeleri için oda adisyonu ve misafir takibini aktif eder.</span>
              </div>
            </label>
          </div>
        )}

        {(store.store_type === 'product' || !store.store_type) && (
          <div className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-200/80 mt-2 space-y-2.5">
            <div>
              <span className="text-xs font-black text-indigo-950 block">🛍️ E-Mağaza / Pazaryeri Kategori Eşleştirme Paketleri (Arka Plan Entegrasyonu)</span>
              <span className="text-[10px] text-indigo-800 font-medium block">
                Bu paketler yalnızca Hepsiburada/Trendyol pazaryeri kategori eşleştirme motoru için kullanılır. Mağazanın ana ürün kategorilerine veya Hızlı POS ekranına otomatik kategori olarak ASLA eklenmez.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { id: "tech_computer", label: "💻 Teknoloji & Bilgisayar", desc: "Depolama, Bileşen, Çevre Birimleri, Ağ, Yazıcı" },
                { id: "photography_camera", label: "📷 Fotoğraf & Kamera", desc: "Kamera, Aksiyon Kamera, Lens, Stüdyo & Işık" },
                { id: "small_appliances", label: "☕ Küçük Ev Aletleri", desc: "Mutfak, Süpürge, Ütü & Kişisel Bakım" },
                { id: "consumer_electronics", label: "📺 Elektronik & Akıllı Ev", desc: "TV, Ses Sistemleri, Güvenlik Kamerası" },
                { id: "pet_shop", label: "🐾 Pet Shop (Evcil Hayvan)", desc: "Kedi Maması, Kedi Kumu, Oyuncak & Bakım" },
              ].map((pkg) => {
                const currentList: string[] = Array.isArray(store.sector_taxonomy_packages)
                  ? store.sector_taxonomy_packages
                  : (Array.isArray(store.branding?.sector_taxonomy_packages)
                      ? store.branding.sector_taxonomy_packages
                      : []);
                const isChecked = currentList.includes(pkg.id);
                return (
                  <label
                    key={pkg.id}
                    className={`flex items-start gap-2 p-2 rounded-lg border text-left cursor-pointer transition-all ${
                      isChecked
                        ? "bg-white border-indigo-400 shadow-2xs"
                        : "bg-white/50 border-indigo-100 opacity-75"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 h-3.5 w-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-indigo-300"
                      checked={isChecked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? Array.from(new Set([...currentList, pkg.id]))
                          : currentList.filter((id) => id !== pkg.id);
                        setStore({ ...store, sector_taxonomy_packages: next });
                      }}
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-900 block leading-tight">{pkg.label}</span>
                      <span className="text-[9px] text-slate-500 block truncate">{pkg.desc}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {store.store_type === 'motor_vehicle' && (
          <select
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            value={store.sub_sector || ""}
            onChange={e => setStore({ ...store, sub_sector: e.target.value as any })}
          >
            <option value="">Kategori Seçiniz</option>
            <option value="car">Otomobil & Hafif Ticari</option>
            <option value="motorcycle">Motosiklet</option>
            <option value="marine">Deniz Taşıtları</option>
            <option value="construction">İş Makineleri</option>
            <option value="agricultural">Tarım Makineleri</option>
            <option value="other">Diğer Motorlu Taşıtlar</option>
          </select>
        )}
      </div>
      <div className="md:col-span-2">
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Üst Mağaza (Şube ise)</label>
        <select
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={store.parent_id || ""}
          onChange={e => setStore({ ...store, parent_id: e.target.value })}
        >
          <option value="">Bağımsız Mağaza</option>
          {stores.filter(s => s.id !== store.id && !s.parent_id).map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2 border-t border-gray-100 pt-4 mt-2">
        <h3 className="text-xs font-bold text-indigo-600 uppercase mb-3 flex items-center">
          🛡️ MAĞAZA ONAY, KOTA & LİMİT AYARLARI
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Mağaza Onay Durumu</label>
            <select
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold"
              value={store.status || "approved"}
              onChange={e => {
                const status = e.target.value;
                setStore({
                  ...store,
                  status,
                  is_approved: status === "approved"
                });
              }}
            >
              <option value="approved">✅ Onaylı & Aktif</option>
              <option value="pending">⏳ Onay Bekliyor</option>
              <option value="suspended">🚫 Askıya Alındı</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Maksimum Kullanıcı Kotası</label>
            <input
              type="number"
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
              value={store.max_users !== undefined ? store.max_users : 5}
              onChange={e => setStore({ ...store, max_users: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Maksimum Ürün Sınırı</label>
            <input
              type="number"
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
              value={store.max_products !== undefined ? store.max_products : 100}
              onChange={e => setStore({ ...store, max_products: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Gayrimenkul Portföy Sınırı</label>
            <input
              type="number"
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
              value={store.max_properties !== undefined ? store.max_properties : 20}
              onChange={e => setStore({ ...store, max_properties: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Vasıta / Araç İlan Sınırı</label>
            <input
              type="number"
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
              value={store.max_vehicles !== undefined ? store.max_vehicles : 20}
              onChange={e => setStore({ ...store, max_vehicles: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Cari Hesap / Müşteri Kotası</label>
            <input
              type="number"
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
              value={store.max_customers !== undefined ? store.max_customers : 5000}
              onChange={e => setStore({ ...store, max_customers: parseInt(e.target.value) || 0 })}
            />
          </div>
        </div>
      </div>

      <div className="md:col-span-2 flex space-x-2 mt-2">
        <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg font-bold text-sm">{st.update}</button>
        <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-900 py-2 rounded-lg font-bold text-sm">{st.close}</button>
      </div>
    </form>
  </SuperAdminModalShell>
);

export const StoreDetailsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  store: any;
  st: any;
}> = ({ isOpen, onClose, store, st }) => (
  <SuperAdminModalShell isOpen={isOpen} onClose={onClose}>
    <h2 className="text-xl font-bold mb-5">{store.name} {st.storeDetails}</h2>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="space-y-3">
        <h3 className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{st.companyInformation}</h3>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="text-[9px] text-gray-400 uppercase font-bold">{st.address}</p>
          <p className="text-xs text-gray-900">{store.address || 'N/A'}</p>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="text-[9px] text-gray-400 uppercase font-bold">{st.authorizedPerson}</p>
          <p className="text-xs text-gray-900">{store.contact_person || 'N/A'}</p>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="text-[9px] text-gray-400 uppercase font-bold">{st.phone}</p>
          <p className="text-xs text-gray-900">{store.phone || 'N/A'}</p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{st.systemAccess}</h3>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="text-[9px] text-gray-400 uppercase font-bold">{st.adminLoginEmail}</p>
          <p className="text-xs text-gray-900 font-mono">{store.admin_email || 'N/A'}</p>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="text-[9px] text-gray-400 uppercase font-bold">{st.subscriptionEndDate}</p>
          <p className="text-xs text-gray-900">{formatDateTR(store.subscription_end)}</p>
        </div>

        <div className="pt-2 space-y-2">
          <a
            href={`/s/${store.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-slate-900 text-white py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-sm"
          >
            <Globe className="h-3.5 w-3.5 text-indigo-400" /> Web Sitesi / Vitrini Aç (/s/{store.slug})
          </a>
          <a
            href={`/dashboard/${store.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-indigo-600 text-white py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-sm"
          >
            <LayoutDashboard className="h-3.5 w-3.5" /> {st.goToStorePanel} (/dashboard/{store.slug})
          </a>
        </div>
      </div>
    </div>

    <button
      onClick={onClose}
      className="w-full bg-gray-100 text-gray-900 py-2 rounded-lg font-bold text-sm mt-6"
    >
      {st.close}
    </button>
  </SuperAdminModalShell>
);

export const DeleteStoreModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  store: any;
  password: string;
  setPassword: (p: string) => void;
  onDelete: (e: React.FormEvent) => void;
  isDeleting?: boolean;
  errorMessage?: string | null;
}> = ({ isOpen, onClose, store, password, setPassword, onDelete, isDeleting = false, errorMessage = null }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white p-6 rounded-2xl max-w-sm w-full relative shadow-2xl"
        >
          <h2 className="text-lg font-bold mb-3 text-red-600 flex items-center">
            <AlertTriangle className="mr-2 h-5 w-5" /> Mağazayı Sil
          </h2>
          <p className="text-xs text-gray-600 mb-4 font-medium">
            <span className="font-bold text-gray-900">{store.name}</span> mağazasını ve tüm verilerini kalıcı olarak silmek istediğinize emin misiniz?
          </p>

          {errorMessage && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMessage}
            </div>
          )}

          <form onSubmit={onDelete} className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1.5">Admin Şifrenizi Girin</label>
              <input
                type="password"
                required
                disabled={isDeleting}
                className="w-full p-3 bg-gray-50 text-gray-900 border border-gray-200 rounded-lg focus:border-red-500 focus:ring-0 transition-all text-sm disabled:opacity-60"
                placeholder="Şifreniz"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoFocus
              />
            </div>

            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isDeleting}
                className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-bold text-sm hover:bg-gray-200 transition-all disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isDeleting}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-red-700 transition-all shadow-sm disabled:opacity-60"
              >
                {isDeleting ? "Siliniyor..." : "Sil"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);
