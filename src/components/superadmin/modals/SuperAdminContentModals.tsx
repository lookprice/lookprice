import React from "react";
import { Phone, Mail, MessageCircle, User } from "lucide-react";
import { formatDateTR } from "../../../utils/formatUtils";
import { SuperAdminModalShell } from "./SuperAdminModalShell";

export const SlideModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  slide: any;
  setSlide: (slide: any) => void;
  onSave: (e: React.FormEvent) => void;
}> = ({ isOpen, onClose, slide, setSlide, onSave }) => (
  <SuperAdminModalShell isOpen={isOpen} onClose={onClose}>
    <h2 className="text-xl font-bold mb-5">Vitrin Slaytı Düzenle / Ekle</h2>
    <form onSubmit={onSave} className="space-y-4">
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Başlık (Title)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={slide.title || ""}
          onChange={e => setSlide({ ...slide, title: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Alt Başlık (Subtitle)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={slide.subtitle || ""}
          onChange={e => setSlide({ ...slide, subtitle: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Açıklama (Description)</label>
        <textarea
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs h-16"
          value={slide.description || ""}
          onChange={e => setSlide({ ...slide, description: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Görsel Adresi (Image URL)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={slide.image_url || ""}
          onChange={e => setSlide({ ...slide, image_url: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Sponsor/Yayınlayan Rozeti</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={slide.badge || ""}
          onChange={e => setSlide({ ...slide, badge: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Kategori Türü (Type)</label>
        <select
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs"
          value={slide.type || "vehicle"}
          onChange={e => setSlide({ ...slide, type: e.target.value })}
        >
          <option value="vehicle">Otomobil & Araç</option>
          <option value="real_estate">Emlak & Gayrimenkul</option>
          <option value="product">Diğer Özel Ürünler</option>
          <option value="all">Genel</option>
        </select>
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Tıklama Yönlendirme Linki (Link URL)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={slide.link_url || ""}
          onChange={e => setSlide({ ...slide, link_url: e.target.value })}
          placeholder="Eşleşen ilan veya dış link"
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Kart Renk Geçiş Grubu (Accent Gradient)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-mono"
          value={slide.accent || "from-indigo-500 to-purple-500"}
          onChange={e => setSlide({ ...slide, accent: e.target.value })}
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="slide-is-active"
          className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
          checked={slide.is_active !== false}
          onChange={e => setSlide({ ...slide, is_active: e.target.checked })}
        />
        <label htmlFor="slide-is-active" className="text-sm font-semibold text-gray-700">Bu slayt aktif vizyonda gösterilsin</label>
      </div>
      <div className="flex space-x-2 pt-3">
        <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg font-bold text-xs">Kaydet</button>
        <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-950 py-2 rounded-lg font-bold text-xs">İptal</button>
      </div>
    </form>
  </SuperAdminModalShell>
);

export const AdModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  ad: any;
  setAd: (ad: any) => void;
  onSave: (e: React.FormEvent) => void;
}> = ({ isOpen, onClose, ad, setAd, onSave }) => (
  <SuperAdminModalShell isOpen={isOpen} onClose={onClose}>
    <h2 className="text-xl font-bold mb-5">Sponsor Reklam Kampanyası Düzenle / Ekle</h2>
    <form onSubmit={onSave} className="space-y-4">
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Reklam Kampanya Başlığı</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={ad.title || ""}
          onChange={e => setAd({ ...ad, title: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Reklam Veren Broker (Yayınlayan)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={ad.broker || ""}
          onChange={e => setAd({ ...ad, broker: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Kampanya Açıklama Metni</label>
        <textarea
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs h-16"
          value={ad.description || ""}
          onChange={e => setAd({ ...ad, description: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Slogan Rozeti (e.g., %1.19 Tercihli Faiz)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={ad.profit_badge || ""}
          onChange={e => setAd({ ...ad, profit_badge: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Buton Aksiyon Yazısı</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={ad.action_text || "Hemen Keşfet"}
          onChange={e => setAd({ ...ad, action_text: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Reklam Tıklama Linki (Link URL)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={ad.link_url || ""}
          onChange={e => setAd({ ...ad, link_url: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Medya Türü</label>
        <select
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs"
          value={ad.media_type || "image"}
          onChange={e => setAd({ ...ad, media_type: e.target.value })}
        >
          <option value="image">Görsel (Image URL)</option>
          <option value="video">Promosyon Videosu (Youtube/Video Link)</option>
          <option value="html">Özel HTML Kod bloğu / Metin</option>
        </select>
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Medya URL Adresi (Görsel veya Video linki)</label>
        <input
          type="text"
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
          value={ad.media_url || ""}
          onChange={e => setAd({ ...ad, media_url: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Yerleşim Pozisyonu (Layout Position)</label>
        <select
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs"
          value={ad.position || "middle"}
          onChange={e => setAd({ ...ad, position: e.target.value })}
        >
          <option value="top">Üst Duyuru Altı Banner</option>
          <option value="middle">İlan Kartları Arası Büyük Sponsor Kartı</option>
          <option value="sidebar">Sağ/Sol Yan Sütun Reklamı</option>
        </select>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="ad-is-active"
          className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
          checked={ad.is_active !== false}
          onChange={e => setAd({ ...ad, is_active: e.target.checked })}
        />
        <label htmlFor="ad-is-active" className="text-sm font-semibold text-gray-700">Bu kampanya yayında ve aktif gösterilsin</label>
      </div>
      <div className="flex space-x-2 pt-3">
        <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg font-bold text-xs">Kaydet</button>
        <button type="button" onClick={onClose} className="flex-1 bg-gray-100 text-gray-950 py-2 rounded-lg font-bold text-xs">İptal</button>
      </div>
    </form>
  </SuperAdminModalShell>
);

export const LeadModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  lead: any;
  setLead: (lead: any) => void;
  onSave: (e: React.FormEvent) => void;
  st: any;
}> = ({ isOpen, onClose, lead, setLead, onSave, st }) => {
  const rawPhone = lead?.phone ? String(lead.phone).replace(/[^0-9]/g, '') : '';
  const waPhone = rawPhone.startsWith('0') ? '90' + rawPhone.substring(1) : (rawPhone.startsWith('90') ? rawPhone : (rawPhone ? '90' + rawPhone : ''));

  return (
    <SuperAdminModalShell isOpen={isOpen} onClose={onClose}>
      <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
        <h2 className="text-xl font-bold text-gray-900">{st.manageLead}</h2>
        {lead?.store_type && (
          <span className="text-[10px] font-black uppercase px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-200">
            {lead.store_type === 'motor_vehicle' ? 'AutoLP (Otomotiv)' : lead.store_type === 'real_estate' ? 'REstateLP (Emlak)' : lead.store_type === 'restaurant' ? 'HoReCaLP (Restoran)' : 'ShopLP (Perakende)'}
          </span>
        )}
      </div>

      {/* Lead Customer Info Card */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 mb-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-gray-900">{lead?.store_name || 'İşletme Belirtilmedi'}</p>
            {lead?.name && (
              <p className="text-xs text-indigo-700 font-semibold flex items-center gap-1 mt-0.5">
                <User className="h-3 w-3 text-indigo-500 shrink-0" />
                {lead.name}
              </p>
            )}
          </div>
          {lead?.created_at && (
            <span className="text-[10px] text-gray-400 font-mono">
              {formatDateTR(lead.created_at)}
            </span>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-2">
          {lead?.phone ? (
            <>
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:border-indigo-300 text-gray-900 text-xs font-bold rounded-lg transition-all shadow-xs"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                {lead.phone}
              </a>
              {waPhone && (
                <a
                  href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Merhaba ${lead.name ? `${lead.name} Bey/Hanım` : ''}, LookPrice demo ve sektörel paket başvurunuz için görüşmek isteriz.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black rounded-lg transition-all shadow-xs"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              )}
            </>
          ) : (
            <span className="text-xs text-gray-400 italic">Telefon bilgisi bulunmuyor</span>
          )}

          {lead?.email && (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:border-indigo-300 text-gray-600 text-xs font-medium rounded-lg transition-all"
            >
              <Mail className="h-3.5 w-3.5 text-gray-400" />
              {lead.email}
            </a>
          )}
        </div>
      </div>

      <form onSubmit={onSave} className="space-y-3">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.processStatus}</label>
          <select
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium"
            value={lead?.status || 'new'}
            onChange={e => setLead({ ...lead, status: e.target.value })}
          >
            <option value="new">Yeni</option>
            <option value="contacted">İletişime Geçildi</option>
            <option value="demo">Demo Yapıldı</option>
            <option value="sold">Satış Tamamlandı</option>
            <option value="lost">Kaybedildi</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.salesProbability} (%{lead?.probability ?? 0})</label>
          <input
            type="range"
            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            min="0" max="100"
            value={lead?.probability ?? 0}
            onChange={e => setLead({ ...lead, probability: parseInt(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{st.meetingNotes}</label>
          <textarea
            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            rows={3}
            value={lead?.notes || ""}
            onChange={e => setLead({ ...lead, notes: e.target.value })}
            placeholder={st.notesPlaceholder}
          />
        </div>
        <div className="flex space-x-2 pt-3">
          <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-bold text-sm transition-colors cursor-pointer">{st.update}</button>
          <button type="button" onClick={onClose} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 py-2.5 rounded-lg font-bold text-sm transition-colors cursor-pointer">{st.close}</button>
        </div>
      </form>
    </SuperAdminModalShell>
  );
};
