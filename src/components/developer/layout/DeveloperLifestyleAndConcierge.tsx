import React from "react";
import { ArrowUpRight, CheckCircle2, Maximize2, RotateCcw, Send } from "lucide-react";
import {
  ARCHITECTURAL_LORA_MODELS,
  resolveArchitecturalAssetUrl,
  sanitizeArchitecturalGalleryRecord
} from "../UiverseAndLoraWebStudio";
import {
  DeveloperCustomColors,
  DeveloperCustomCopy,
  DeveloperThemeMeta,
  LeadFormState,
  marinaLifestyleAsset,
  resortHeroSunlitAsset
} from "./developerThemesAndHelpers";
import { normalizeSocialHref, SocialPlatformKey } from "./developerMapHelpers";
import {
  DEVELOPER_WEBSITE_COPY_I18N,
  translateLoraCard,
  WebLang
} from "./developerWebsiteI18n";

export interface DeveloperSocialLinks {
  instagram?: string;
  facebook?: string;
  youtube?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
}

interface DeveloperLifestyleAndConciergeProps {
  companyName: string;
  phoneContact: string;
  theme: DeveloperThemeMeta;
  webLang?: WebLang;
  customColors?: DeveloperCustomColors;
  customCopy?: DeveloperCustomCopy;
  socialLinks?: DeveloperSocialLinks;
  officeTitle?: string;
  officeAddress?: string;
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
  webLang = "tr",
  customColors,
  customCopy,
  socialLinks,
  officeTitle,
  officeAddress,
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
  const I18N = DEVELOPER_WEBSITE_COPY_I18N[webLang] || DEVELOPER_WEBSITE_COPY_I18N.tr;
  const L = I18N.lifestyle;
  const resolvedOfficeTitle = officeTitle || customCopy?.office_title || I18N.defaults.office_title;
  const resolvedOfficeAddress = officeAddress || customCopy?.office_address || I18N.defaults.office_address;

  const socialItems: Array<{ key: SocialPlatformKey; label: string; href: string }> = (
    [
      { key: "instagram", label: "Instagram", raw: socialLinks?.instagram },
      { key: "facebook", label: "Facebook", raw: socialLinks?.facebook },
      { key: "youtube", label: "YouTube", raw: socialLinks?.youtube },
      { key: "linkedin", label: "LinkedIn", raw: socialLinks?.linkedin },
      { key: "twitter", label: "X / Twitter", raw: socialLinks?.twitter },
      { key: "tiktok", label: "TikTok", raw: socialLinks?.tiktok }
    ] as const
  )
    .map((item) => ({
      key: item.key,
      label: item.label,
      href: normalizeSocialHref(item.raw, item.key)
    }))
    .filter((item) => Boolean(item.href));

  const activeFacilitiesList: string[] =
    Array.isArray(activeProject?._localizedFacilitiesAndSpecs) &&
    activeProject._localizedFacilitiesAndSpecs.length > 0
      ? activeProject._localizedFacilitiesAndSpecs
      : [
          ...(activeProject?.lifestyle_facilities?.beach_marina || []),
          ...(activeProject?.lifestyle_facilities?.wellness_spa || []),
          ...(activeProject?.lifestyle_facilities?.gastronomy || []),
          ...(activeProject?.lifestyle_facilities?.entertainment || []),
          ...(activeProject?.architectural_specs || [])
        ];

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
                alt={L.coastalHeadline}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                <div className="text-xs font-medium text-amber-200">
                  {L.coastalTag} · {activeProject.sub_region}
                </div>
                <h3 className={`text-2xl font-semibold ${theme.headingFontClass}`}>
                  {customCopy?.lifestyle_heading || L.coastalHeadline}
                </h3>
              </div>
            </div>

            {/* Right 6 Cols: Structured Social Facilities & Architectural Specs */}
            <div className={`lg:col-span-6 rounded-2xl border p-6 lg:p-8 flex flex-col justify-between space-y-5 ${theme.cardBg} ${theme.borderClass}`}>
              <div className="space-y-2">
                <div className={`text-xs font-medium ${theme.accentText}`}>
                  {L.eyebrow}
                </div>
                <h2 className={`text-2xl lg:text-3xl font-semibold ${theme.headingFontClass}`}>
                  {activeProject.name} — {L.facilitiesHeadingSuffix}
                </h2>
                <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                  {L.facilitiesDesc}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeFacilitiesList.slice(0, 8).map((facility: string, fIdx: number) => (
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
                  {L.trustEyebrow}
                </div>
                <h3 className={`text-2xl font-semibold mt-0.5 ${theme.headingFontClass}`}>
                  {L.trustHeading}
                </h3>
              </div>
              <div className={`text-xs ${theme.textMuted}`}>
                {L.trustBadges}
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
                {L.galleryEyebrow}
              </div>
              <h2 className={`text-2xl lg:text-3xl font-semibold mt-1 ${theme.headingFontClass}`}>
                {L.galleryHeading}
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
                const locVis = translateLoraCard(vis, webLang);
                return (
                  <div
                    key={vis.id || vIdx}
                    onClick={() =>
                      onOpenMediaModal({
                        name: locVis.title,
                        category: locVis.category,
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
                          alt={locVis.title}
                          referrerPolicy="no-referrer"
                          onError={e => {
                            (e.currentTarget as HTMLImageElement).src = resortHeroSunlitAsset;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                          <span className="font-medium text-amber-200">
                            0{vIdx + 1}. {locVis.category}
                          </span>
                          <span title={L.fullScreen} className="w-7 h-7 rounded-md bg-white/90 text-slate-900 flex items-center justify-center">
                            <Maximize2 className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h4 className={`text-base font-semibold ${theme.headingFontClass}`}>
                          {locVis.title}
                        </h4>
                        <p className={`text-xs line-clamp-2 leading-relaxed ${theme.textSecondary}`}>
                          {locVis.description}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`px-4 py-2.5 border-t ${theme.borderClass} flex items-center justify-end text-xs font-medium`}
                    >
                      <span title={L.openHighRes} className={theme.accentText}>
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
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
            <div className={`text-xs font-medium ${theme.accentText}`} style={customColors ? { color: customColors.accent_color } : undefined}>
              {L.conciergeEyebrow}
            </div>
            <h2 className={`text-2xl lg:text-4xl font-semibold ${theme.headingFontClass}`} style={customColors ? { color: customColors.heading_color } : undefined}>
              {customCopy?.contact_title || L.conciergeHeading}
            </h2>
            <p className={`text-sm leading-relaxed ${theme.textSecondary}`} style={customColors ? { color: customColors.body_color } : undefined}>
              {customCopy?.contact_subtitle || `${companyName} — ${L.conciergeDesc}`}
            </p>

            <div className="space-y-3 pt-2 text-sm">
              <div>
                <div className={`text-xs ${theme.textMuted}`}>{L.directLineLabel}</div>
                <div className="font-mono font-semibold text-base mt-0.5">{phoneContact}</div>
              </div>
              <div>
                <div className={`text-xs ${theme.textMuted}`}>{resolvedOfficeTitle}</div>
                <div className="font-medium mt-0.5">
                  {resolvedOfficeAddress}
                </div>
              </div>

              {socialItems.length > 0 && (
                <div className="pt-2">
                  <div className={`text-xs mb-2 ${theme.textMuted}`}>{L.followUsLabel}</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {socialItems.map((soc) => (
                      <a
                        key={soc.key}
                        href={soc.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors hover:border-[#C5A059] ${theme.surfaceBg} ${theme.borderClass}`}
                      >
                        <span>{soc.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {leadSubmitted ? (
              <div className={`p-8 rounded-2xl border text-center space-y-3 ${theme.surfaceBg} ${theme.borderClass}`}>
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="text-xl font-semibold">{L.leadSuccessTitle}</h3>
                <p className={`text-sm ${theme.textSecondary}`}>
                  {L.leadSuccessBody(
                    leadForm.fullName,
                    leadForm.preferredProject,
                    leadForm.preferredUnit,
                    leadForm.presentationType
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => onSetLeadSubmitted(false)}
                  title={L.newLeadBtn}
                  aria-label={L.newLeadBtn}
                  className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center cursor-pointer ${theme.accentBg}`}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={onLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">{L.fullNameLabel}</label>
                  <input
                    type="text"
                    required
                    value={leadForm.fullName}
                    onChange={e => onChangeLeadForm({ ...leadForm, fullName: e.target.value })}
                    placeholder={L.fullNamePh}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${theme.surfaceBg} ${theme.borderClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">{L.phoneLabel}</label>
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
                  <label className="block text-xs font-medium mb-1.5">{L.emailLabel}</label>
                  <input
                    type="email"
                    value={leadForm.email}
                    onChange={e => onChangeLeadForm({ ...leadForm, email: e.target.value })}
                    placeholder={L.emailPh}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${theme.surfaceBg} ${theme.borderClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">{L.preferredProjectLabel}</label>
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
                  <label className="block text-xs font-medium mb-1.5">{L.presentationTypeLabel}</label>
                  <select
                    value={leadForm.presentationType}
                    onChange={e => onChangeLeadForm({ ...leadForm, presentationType: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium ${theme.surfaceBg} ${theme.borderClass}`}
                  >
                    <option value={L.presOnline}>{L.presOnline}</option>
                    <option value={L.presSite}>{L.presSite}</option>
                    <option value={L.presPdf}>{L.presPdf}</option>
                  </select>
                </div>
                <div className="sm:col-span-2 pt-1 flex justify-end">
                  <button
                    type="submit"
                    title={L.submitBtn}
                    aria-label={L.submitBtn}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90 ${theme.accentBg}`}
                  >
                    <Send className="w-4 h-4" />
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
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <div className={`font-semibold text-sm ${theme.textPrimary} ${theme.headingFontClass}`}>
                {companyName}
              </div>
              {customCopy?.footer_tagline && (
                <div className={`text-[11px] mt-0.5 ${theme.textMuted}`}>
                  {customCopy.footer_tagline}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <a href="#masterplan-portfolio" className="hover:underline">
                {L.footerProjects}
              </a>
              <a href="#unit-availability" className="hover:underline">
                {L.footerInventory}
              </a>
              <a href="#financial-simulator" className="hover:underline">
                {L.footerPayment}
              </a>
              <a href="#investor-concierge" className="hover:underline">
                {L.footerContact}
              </a>
            </div>
            <div>
              © {new Date().getFullYear()} {companyName}. {L.footerRights}
            </div>
          </div>

          {socialItems.length > 0 && (
            <div className={`pt-4 border-t ${theme.borderClass} flex flex-wrap items-center justify-between gap-3`}>
              <span className="text-[11px]">{L.followUsLabel}:</span>
              <div className="flex flex-wrap items-center gap-2">
                {socialItems.map((soc) => (
                  <a
                    key={`footer_${soc.key}`}
                    href={soc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors hover:border-[#C5A059] ${theme.cardBg} ${theme.borderClass}`}
                  >
                    <span>{soc.label}</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </footer>
    </>
  );
};
