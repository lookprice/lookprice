import React from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Store } from "../../../types/superadmin";
import { DEVELOPED_COUNTRIES } from "../../../constants";

export const AddStoreModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  newStore: any;
  setNewStore: (s: any) => void;
  onSave: (e: React.FormEvent) => void;
  stores: Store[];
  st: any;
}> = ({ isOpen, onClose, newStore, setNewStore, onSave, stores, st }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-6 rounded-2xl max-w-3xl w-full relative my-4 max-h-[90vh] overflow-y-auto flex flex-col"
        >
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"><X className="h-5 w-5" /></button>
          <h2 className="text-xl font-bold mb-5 sticky top-0 bg-white z-0">{st.registerNewStore}</h2>
          <form onSubmit={onSave} className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{st.storeInformation}</h3>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Mağaza Türü / Sektörü</label>
                  <select
                    className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                    value={newStore.store_type || "product"}
                    onChange={e => setNewStore({
                      ...newStore,
                      store_type: e.target.value as any,
                      default_currency: e.target.value === 'developer_project' ? 'GBP' : newStore.default_currency,
                      max_users: e.target.value === 'developer_project' ? 10 : newStore.max_users
                    })}
                  >
                    <option value="product">Ürün & Perakende (Standart Satış — shopLP)</option>
                    <option value="real_estate">Emlak & Gayrimenkul Ofisi (REstateLP)</option>
                    <option value="developer_project">🏗️ İnşaat & Konut Projesi Üreticisi Firma (projectLP)</option>
                    <option value="motor_vehicle">Motorlu Taşıtlar & Galeri (AutoLP)</option>
                    <option value="cafe_restaurant">Cafe, Restoran & Otel (HorecaLP)</option>
                    <option value="corporate_website">Kurumsal Web Sitesi (Tanıtım, Hizmet & İletişim — WebLP)</option>
                  </select>
                  {newStore.store_type === 'developer_project' && (
                    <div className="p-3.5 bg-cyan-50/90 rounded-xl border border-cyan-300/80 mt-2">
                      <div className="flex items-start gap-2.5">
                        <span className="text-base leading-none mt-0.5">🏗️</span>
                        <div>
                          <span className="text-xs font-black text-cyan-950 block">projectLP — İzole İnşaat & Proje Üreticisi Hesabı</span>
                          <span className="text-[10px] text-cyan-900 font-medium block mt-0.5 leading-relaxed">
                            İnşaat proje firması için bağımsız hesap açılır. Firma 8-10 kişilik iç yönetim ekibiyle projelerini, canlı ünite/fiyat matrisini, Google Drive veri havuzunu ve <strong>Gözlemci-Paydaş (Observer-Stakeholder)</strong> emlakçı ağını yönetir. Emlakçılar bu verileri Gözlemci-Paydaş olarak görür ve isterlerse <strong>REstateLP</strong> hesaplarıyla birçok proje firmasına tek tıkla entegre olur.
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  {newStore.store_type === 'corporate_website' && (
                    <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-200/80 mt-2">
                      <div className="flex items-start gap-2.5">
                        <span className="text-base leading-none mt-0.5">🏢</span>
                        <div>
                          <span className="text-xs font-black text-indigo-950 block">Kurumsal Web Sitesi & Dijital Ajans Vitrini</span>
                          <span className="text-[10px] text-indigo-800 font-medium block">
                            Kurumsal tanıtım, hizmetler, projeler, referanslar ve iletişim odaklı web sitesi şablonuyla başlatılır. POS ve pazaryeri modülleri kapalıdır.
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  {newStore.store_type === 'cafe_restaurant' && (
                    <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/80 mt-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300"
                          checked={!!newStore.hotel_module_enabled}
                          onChange={e => setNewStore({ ...newStore, hotel_module_enabled: e.target.checked })}
                        />
                        <div>
                          <span className="text-xs font-black text-amber-950 block">🏨 Otel & Oda Yönetim Modülü (HorecaLP)</span>
                          <span className="text-[10px] text-amber-800 font-medium block">Otel / Konaklama konsepti için oda adisyonu ve oda takibini aktif eder (Seçilmezse: Sadece Restoran / Kafe).</span>
                        </div>
                      </label>
                    </div>
                  )}
                  {(newStore.store_type === 'product' || !newStore.store_type) && (
                    <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-200/80 mt-2 space-y-2">
                      <div>
                        <span className="text-xs font-black text-indigo-950 block">🛍️ E-Mağaza / Pazaryeri Kategori Eşleştirme Paketleri (İsteğe Bağlı)</span>
                        <span className="text-[10px] text-indigo-800 font-medium block">
                          Bu paketler yalnızca arka plandaki e-mağaza kategori eşleştirme motoru içindir. Mağaza ana kategorilerine veya Hızlı POS ekranına otomatik kategori eklenmez; ürün ana kategorileri tamamen operatör tarafından belirlenir.
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {[
                          { id: "tech_computer", label: "💻 Teknoloji & Bilgisayar (Depolama, Bileşen, Çevre Birimleri, Ağ)" },
                          { id: "photography_camera", label: "📷 Fotoğraf & Kamera (Kamera, Lens, Aksesuar & Stüdyo)" },
                          { id: "small_appliances", label: "☕ Küçük Ev Aletleri (Mutfak, Süpürge, Ütü & Kişisel Bakım)" },
                          { id: "consumer_electronics", label: "📺 Elektronik, TV, Ses & Akıllı Ev Güvenlik Sistemleri" },
                          { id: "bookstore", label: "📚 Kitap, Kırtasiye & Yayınevi (BookLP Konsepti & Sinematik Vitrin)" },
                        ].map((pkg) => {
                          const currentList: string[] = Array.isArray(newStore.sector_taxonomy_packages)
                            ? newStore.sector_taxonomy_packages
                            : [];
                          const isChecked = currentList.includes(pkg.id);
                          return (
                            <label
                              key={pkg.id}
                              className={`flex items-center gap-2 p-1.5 rounded-lg border cursor-pointer transition-all ${
                                isChecked
                                  ? "bg-white border-indigo-400 shadow-2xs ring-1 ring-indigo-200"
                                  : "bg-white/50 border-indigo-100 opacity-75"
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="h-3.5 w-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-indigo-300"
                                checked={isChecked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? Array.from(new Set([...currentList, pkg.id]))
                                    : currentList.filter((id) => id !== pkg.id);
                                  setNewStore({
                                    ...newStore,
                                    sector_taxonomy_packages: next,
                                    store_concept: next.includes('bookstore') ? 'bookstore' : (newStore.store_concept === 'bookstore' ? 'product' : newStore.store_concept)
                                  });
                                }}
                              />
                              <span className="text-[11px] font-bold text-slate-900 leading-tight">{pkg.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.storeName}</label>
                  <input required className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.name} onChange={e => setNewStore({ ...newStore, name: e.target.value })} placeholder="e.g. Migros" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.slugIdentifier}</label>
                  <input required className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.slug} onChange={e => setNewStore({ ...newStore, slug: e.target.value })} placeholder="e.g. migros" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.address}</label>
                  <textarea className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" rows={2} value={newStore.address} onChange={e => setNewStore({ ...newStore, address: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700">{st.authorizedPerson}</label>
                    <input className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.contact_person} onChange={e => setNewStore({ ...newStore, contact_person: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700">{st.country}</label>
                    <select
                      className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                      value={newStore.country}
                      onChange={e => {
                        const country = DEVELOPED_COUNTRIES.find(c => c.code === e.target.value);
                        setNewStore({
                          ...newStore,
                          country: e.target.value,
                          phone: country ? country.dialCode + " " : newStore.phone
                        });
                      }}
                    >
                      {DEVELOPED_COUNTRIES.map(c => (
                        <option key={c.code} value={c.code}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.phone}</label>
                  <input className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.phone} onChange={e => setNewStore({ ...newStore, phone: e.target.value })} placeholder="+90 5XX XXX XX XX" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.email}</label>
                  <input type="email" className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.email} onChange={e => setNewStore({ ...newStore, email: e.target.value })} />
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{st.adminAccount}</h3>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.adminEmail}</label>
                  <input required type="email" className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.admin_email} onChange={e => setNewStore({ ...newStore, admin_email: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.adminPassword}</label>
                  <input required type="text" className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono" value={newStore.admin_password} onChange={e => setNewStore({ ...newStore, admin_password: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">{st.subscriptionEnd}</label>
                  <input required type="date" className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.subscription_end} onChange={e => setNewStore({ ...newStore, subscription_end: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700">{st.currency}</label>
                    <select className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.default_currency} onChange={e => setNewStore({ ...newStore, default_currency: e.target.value })}>
                      <option value="TRY">TRY</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700">{st.language}</label>
                    <select className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.language} onChange={e => setNewStore({ ...newStore, language: e.target.value })}>
                      <option value="tr">Turkish</option>
                      <option value="en">English</option>
                      <option value="el">Greek (Rumca)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Plan</label>
                  <select className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.plan} onChange={e => setNewStore({ ...newStore, plan: e.target.value as any })}>
                    <option value="free">Free</option>
                    <option value="basic">Basic</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Üst Mağaza (Şube ise)</label>
                  <select className="mt-1 block w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" value={newStore.parent_id} onChange={e => setNewStore({ ...newStore, parent_id: e.target.value })}>
                    <option value="">Bağımsız Mağaza</option>
                    {stores.filter(s => !s.parent_id).map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-6 flex space-x-3 sticky bottom-0 bg-white pt-4 border-t">
              <button type="submit" className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl font-bold shadow-sm hover:bg-indigo-700 transition-all">{st.register}</button>
              <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-900 py-2.5 rounded-xl font-bold hover:bg-gray-200 transition-all">{st.cancel}</button>
            </div>
          </form>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);
