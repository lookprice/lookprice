import React from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import {
  ARCHITECTURAL_LORA_MODELS,
  resolveArchitecturalAssetUrl,
  sanitizeArchitecturalGalleryRecord
} from "../UiverseAndLoraWebStudio";
import {
  DeveloperThemeMeta,
  LeadFormState,
  marinaLifestyleAsset,
  resortHeroSunlitAsset
} from "./developerThemesAndHelpers";

interface DeveloperLifestyleAndConciergeProps {
  companyName: string;
  phoneContact: string;
  theme: DeveloperThemeMeta;
  cardInteractiveClass: string;
  showLifestyleSection: boolean;
  savedDevConfig: Record<string, any>;
  activeProject: any;
  projects: any[];
  leadForm: LeadFormState;
  onChangeLeadForm: React.Dispatch<React.SetStateAction<LeadFormState>>;
  leadSubmitted: boolean;
  onSetLeadSubmitted: (val: boolean) => void;
  onLeadSubmit: (e: React.FormEvent) => void;
  onSelectProject: (proj: any, shouldScrollToDossier?: boolean) => void;
  onOpenMediaModal: (payload: any, galleryIndex?: number) => void;
}

export const DeveloperLifestyleAndConcierge: React.FC<DeveloperLifestyleAndConciergeProps> = ({
  companyName,
  phoneContact,
  theme,
  cardInteractiveClass,
  showLifestyleSection,
  savedDevConfig,
  activeProject,
  projects,
  leadForm,
  onChangeLeadForm,
  leadSubmitted,
  onSetLeadSubmitted,
  onLeadSubmit,
  onSelectProject,
  onOpenMediaModal
}) => {
  return (
    <>
      {/* =================================================================== */}
      {/* 5. DESTINATION & LIFESTYLE SELLING + TRUST & PROOF OF DELIVERY      */}
      {/* =================================================================== */}
      {showLifestyleSection && activeProject && (
        <section id="coastal-lifestyle" className="max-w-7xl mx-auto px-6 lg:px-12 py-16 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left 6 Cols: Sunlit Coastal Beach Club Photography */}
            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-stone-200 min-h-[340px]">
              <img
                src={marinaLifestyleAsset}
                alt="Akdeniz Özel Marina, Sahil Plajı & Beach Club Yaşamı"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                <div className="text-xs font-medium text-amber-200">
                  Bölge & Yaşam Tarzı · {activeProject.sub_region}
                </div>
                <h3 className={`text-2xl font-semibold ${theme.headingFontClass}`}>
                  Dört Mevsim Akdeniz Resort Ayrıcalığı
                </h3>
              </div>
            </div>

            {/* Right 6 Cols: Structured Social Facilities & Architectural Specs */}
            <div className={`lg:col-span-6 rounded-2xl border p-6 lg:p-8 flex flex-col justify-between space-y-5 ${theme.cardBg} ${theme.borderClass}`}>
              <div className="space-y-2">
                <div className={`text-xs font-medium ${theme.accentText}`}>
                  03. Bölgeyi & Yaşam Tarzını Deneyimleyin
                </div>
                <h2 className={`text-2xl lg:text-3xl font-semibold ${theme.headingFontClass}`}>
                  {activeProject.name} — Sosyal Tesisler & Mimari Standartlar
                </h2>
                <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                  Özel kum plajlar, ısıtmalı kapalı havuzlar, spa & wellness merkezleri ve açık hava sinemasıyla yüksek kira doluluğu sağlayan entegre yaşam konsepti.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ...(activeProject.lifestyle_facilities?.beach_marina || []),
                  ...(activeProject.lifestyle_facilities?.wellness_spa || []),
                  ...(activeProject.lifestyle_facilities?.gastronomy || []),
                  ...(activeProject.lifestyle_facilities?.entertainment || []),
                  ...(activeProject.architectural_specs || [])
                ]
                  .slice(0, 8)
                  .map((facility: string, fIdx: number) => (
                    <div
                      key={fIdx}
                      className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${theme.surfaceBg} ${theme.borderClass}`}
                    >
                      <span className={`font-mono text-xs font-semibold ${theme.accentText}`}>
                        0{fIdx + 1}.
                      </span>
                      <div className="text-xs font-medium leading-snug">{facility}</div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Trust & Proof of Delivery Strip Across Projects */}
          <div className={`rounded-2xl border p-6 lg:p-8 space-y-5 ${theme.cardBg} ${theme.borderClass}`}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className={`text-xs font-medium ${theme.accentText}`}>
                  04. Kurumsal Güven & Teslimat Kanıtı
                </div>
                <h3 className={`text-2xl font-semibold mt-0.5 ${theme.headingFontClass}`}>
                  Tamamlanmış Projeler & Şeffaf Şantiye İlerleme Raporu
                </h3>
              </div>
              <div className={`text-xs ${theme.textMuted}`}>
                1. Sınıf Müteahhitlik Lisansı · Onaylı İnşaat İzinleri & Tapu Güvencesi
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {projects.slice(0, 5).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p, true)}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-all space-y-2 ${theme.surfaceBg} ${theme.borderClass} hover:border-[#C5A059]`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold truncate pr-2">{p.name}</span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      %{p.construction_progress}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${Math.min(100, Number(p.construction_progress) || 0)}%` }}
                    />
                  </div>
                  <div className={`text-[11px] ${theme.textMuted}`}>{p.completion_date}</div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* 6. ARCHITECTURAL VISUALIZATION & INTERIOR DESIGN GALLERY            */}
      {/* =================================================================== */}
      {savedDevConfig?.show_lora_showcase !== false && (
        <section
          id="architectural-lora-gallery"
          className={`border-y py-14 ${theme.surfaceBg} ${theme.borderClass}`}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-6">
            <div>
              <div className={`text-xs font-medium ${theme.accentText}`}>
                05. Mimari Görsel, Kat Kesiti & İç Mekan Tasarım Galerisi
              </div>
              <h2 className={`text-2xl lg:text-3xl font-semibold mt-1 ${theme.headingFontClass}`}>
                Dış Cephe Konsepti, Kat Kesiti & İç Mekan Tasarımı
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(Array.isArray(savedDevConfig?.lora_generated_gallery) &&
              savedDevConfig.lora_generated_gallery.length > 0
                ? savedDevConfig.lora_generated_gallery
                    .slice(0, 6)
                    .map((item: any, idx: number) => sanitizeArchitecturalGalleryRecord(item, idx))
                : ARCHITECTURAL_LORA_MODELS.map((m, idx) =>
                    sanitizeArchitecturalGalleryRecord(
                      {
                        id: m.id,
                        title: m.defaultTitle,
                        loraUsed: m.category,
                        category: m.category,
                        promptCommand: m.description,
                        imageUrl: m.previewImage
                      },
                      idx
                    )
                  )
              ).map((vis: any, vIdx: number) => {
                const resolvedImgUrl = resolveArchitecturalAssetUrl(vis.imageUrl);
                return (
                  <div
                    key={vis.id || vIdx}
                    onClick={() =>
                      onOpenMediaModal({
                        name: vis.title,
                        category: vis.category || vis.loraUsed || "Mimari Görsel",
                        type: "photos",
                        url: resolvedImgUrl,
                        cover: resolvedImgUrl,
                        projectName: activeProject?.name || companyName
                      })
                    }
                    className={`group border overflow-hidden cursor-pointer flex flex-col justify-between ${theme.cardBg} ${theme.borderClass} ${cardInteractiveClass}`}
                  >
                    <div>
                      <div className="relative aspect-video w-full overflow-hidden bg-stone-200">
                        <img
                          src={resolvedImgUrl}
                          alt={vis.title}
                          referrerPolicy="no-referrer"
                          onError={e => {
                            (e.currentTarget as HTMLImageElement).src = resortHeroSunlitAsset;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                          <span className="font-medium text-amber-200">
                            0{vIdx + 1}. {vis.category || vis.loraUsed || "Mimari Görsel"}
                          </span>
                          <span className="font-mono text-[11px] opacity-90">Tam Ekran İncele</span>
                        </div>
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h4 className={`text-base font-semibold ${theme.headingFontClass}`}>
                          {vis.title}
                        </h4>
                        <p className={`text-xs line-clamp-2 leading-relaxed ${theme.textSecondary}`}>
                          {vis.promptCommand}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`px-4 py-3 border-t ${theme.borderClass} flex items-center justify-between text-xs font-medium`}
                    >
                      <span className={theme.accentText}>Yüksek Çözünürlüklü Görseli Aç</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* 7. VIP INVESTOR CONCIERGE & PRIVATE PRESENTATION BOOKING            */}
      {/* =================================================================== */}
      <section id="investor-concierge" className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
        <div
          className={`rounded-3xl border p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 ${theme.cardBg} ${theme.borderClass} shadow-sm`}
        >
          <div className="lg:col-span-5 space-y-5">
            <div className={`text-xs font-medium ${theme.accentText}`}>
              06. VIP Yatırımcı İlişkileri & Mimari Sunum Merkezi
            </div>
            <h2 className={`text-2xl lg:text-4xl font-semibold ${theme.headingFontClass}`}>
              Özel Proje Sunumu & Yerinde İnceleme Randevusu
            </h2>
            <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
              {companyName} mimari ve yatırım danışmanlarımızla çevrimiçi 3D sunum planlayın veya Kuzey Kıbrıs Esentepe sahil satış ofisimizde projelerimizi yerinde deneyimleyin.
            </p>

            <div className="space-y-3 pt-2 text-sm">
              <div>
                <div className={`text-xs ${theme.textMuted}`}>Doğrudan Satış & Yatırımcı Hattı</div>
                <div className="font-mono font-semibold text-base mt-0.5">{phoneContact}</div>
              </div>
              <div>
                <div className={`text-xs ${theme.textMuted}`}>Merkez Satış Ofisi</div>
                <div className="font-medium mt-0.5">
                  Esentepe — Tatlısu Sahil Yolu, Girne, Kuzey Kıbrıs
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {leadSubmitted ? (
              <div className={`p-8 rounded-2xl border text-center space-y-3 ${theme.surfaceBg} ${theme.borderClass}`}>
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="text-xl font-semibold">Talebiniz Kaydedildi</h3>
                <p className={`text-sm ${theme.textSecondary}`}>
                  Sayın <strong>{leadForm.fullName}</strong>, <strong>{leadForm.preferredProject}</strong>{" "}
                  {leadForm.preferredUnit ? `(${leadForm.preferredUnit})` : ""} projesi için{" "}
                  {leadForm.presentationType} talebiniz alınmıştır. Yatırım ekibimiz en kısa sürede sizinle iletişime geçecektir.
                </p>
                <button
                  type="button"
                  onClick={() => onSetLeadSubmitted(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer ${theme.accentBg}`}
                >
                  Yeni Talep Oluştur
                </button>
              </div>
            ) : (
              <form onSubmit={onLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Adınız Soyadınız *</label>
                  <input
                    type="text"
                    required
                    value={leadForm.fullName}
                    onChange={e => onChangeLeadForm({ ...leadForm, fullName: e.target.value })}
                    placeholder="Örn: Ahmet Yılmaz"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${theme.surfaceBg} ${theme.borderClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Telefon / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={leadForm.phone}
                    onChange={e => onChangeLeadForm({ ...leadForm, phone: e.target.value })}
                    placeholder="+90 5XX XXX XX XX"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${theme.surfaceBg} ${theme.borderClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Kurumsal E-Posta</label>
                  <input
                    type="email"
                    value={leadForm.email}
                    onChange={e => onChangeLeadForm({ ...leadForm, email: e.target.value })}
                    placeholder="ornek@eposta.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${theme.surfaceBg} ${theme.borderClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">İlgilendiğiniz Masterplan Proje</label>
                  <select
                    value={leadForm.preferredProject}
                    onChange={e => onChangeLeadForm({ ...leadForm, preferredProject: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium ${theme.surfaceBg} ${theme.borderClass}`}
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.sub_region})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1.5">Sunum Tercihi</label>
                  <select
                    value={leadForm.presentationType}
                    onChange={e => onChangeLeadForm({ ...leadForm, presentationType: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium ${theme.surfaceBg} ${theme.borderClass}`}
                  >
                    <option value="Canlı 3D Mimari Sunum & Online Görüşme">
                      Canlı 3D Mimari Sunum & Online Görüşme
                    </option>
                    <option value="Kuzey Kıbrıs VIP Karşılama & Yerinde Proje Gezisi">
                      Kuzey Kıbrıs VIP Karşılama & Yerinde Proje Gezisi
                    </option>
                    <option value="PDF Masterplan Katalog & Fiyat Listesi Gönderimi">
                      PDF Masterplan Katalog & Fiyat Listesi Gönderimi
                    </option>
                  </select>
                </div>
                <div className="sm:col-span-2 pt-1">
                  <button
                    type="submit"
                    className={`w-full py-3.5 rounded-xl text-xs font-semibold tracking-wide cursor-pointer transition-all ${theme.accentBg}`}
                  >
                    VIP Sunum & Fiyat Dosyası Talep Et
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 8. QUIET ARCHITECTURAL FOOTER                                       */}
      {/* =================================================================== */}
      <footer className={`border-t py-10 px-6 lg:px-12 text-xs ${theme.surfaceBg} ${theme.borderClass} ${theme.textMuted}`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className={`font-semibold text-sm ${theme.textPrimary} ${theme.headingFontClass}`}>
            {companyName}
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#masterplan-portfolio" className="hover:underline">
              Masterplan Projeler
            </a>
            <a href="#unit-availability" className="hover:underline">
              Canlı Envanter & Mülkler
            </a>
            <a href="#financial-simulator" className="hover:underline">
              Ödeme & Vergi Motoru
            </a>
            <a href="#investor-concierge" className="hover:underline">
              İletişim
            </a>
          </div>
          <div>© {new Date().getFullYear()} {companyName}. Tüm hakları saklıdır.</div>
        </div>
      </footer>
    </>
  );
};
