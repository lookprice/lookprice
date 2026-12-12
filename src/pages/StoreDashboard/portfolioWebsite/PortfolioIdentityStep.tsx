import React from "react";
import { Image as ImageIcon, Palette, Plus, Upload, Users } from "lucide-react";
import {
  getColorPresets,
  TeamMember,
  WebContent,
} from "./portfolioWebsiteTypes";

interface PortfolioIdentityStepProps {
  lang: string;
  selectedTemplate: string;
  setSelectedTemplate: (t: string) => void;
  content: WebContent;
  setContent: React.Dispatch<React.SetStateAction<WebContent>>;
  colorPreset: string;
  setColorPreset: (val: string) => void;
  bgColor: string;
  setBgColor: (val: string) => void;
  primaryColor: string;
  setPrimaryColor: (val: string) => void;
  accentColor: string;
  setAccentColor: (val: string) => void;
  footerColor: string;
  setFooterColor: (val: string) => void;
  textColor: string;
  setTextColor: (val: string) => void;
  secondaryAccentColor: string;
  setSecondaryAccentColor: (val: string) => void;
  logoUrl: string;
  setLogoUrl: (val: string) => void;
  faviconUrl: string;
  setFaviconUrl: (val: string) => void;
  team: TeamMember[];
  setTeam: React.Dispatch<React.SetStateAction<TeamMember[]>>;
  onRemoveMember: (id: string) => void;
}

export const PortfolioIdentityStep: React.FC<PortfolioIdentityStepProps> = ({
  lang,
  selectedTemplate,
  setSelectedTemplate,
  content,
  setContent,
  colorPreset,
  setColorPreset,
  bgColor,
  setBgColor,
  primaryColor,
  setPrimaryColor,
  accentColor,
  setAccentColor,
  footerColor,
  setFooterColor,
  textColor,
  setTextColor,
  secondaryAccentColor,
  setSecondaryAccentColor,
  logoUrl,
  setLogoUrl,
  faviconUrl,
  setFaviconUrl,
  team,
  setTeam,
  onRemoveMember,
}) => {
  const colorPresets = getColorPresets(lang);

  return (
    <>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
          <Palette className="h-4 w-4 text-indigo-500" />
          {lang === "tr" ? "MARKA KİMLİĞİ" : "BRAND IDENTITY"}
        </h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {["modern", "classic", "dark", "minimal"].map((t) => (
              <button
                key={t}
                onClick={() => setSelectedTemplate(t)}
                className={`p-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                  selectedTemplate === t
                    ? "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-200"
                    : "bg-slate-50 text-slate-400 border-slate-100"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={content.trustSlogan}
            onChange={(e) =>
              setContent({ ...content, trustSlogan: e.target.value })
            }
            placeholder={
              lang === "tr"
                ? 'Güven Sloganı (Örn: "10 Yıldır Güvenle")'
                : "Trust Slogan"
            }
            className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-indigo-800 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
          />
        </div>
      </div>

      {/* Color Preset & Combinations Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
          <Palette className="h-4 w-4 text-indigo-500" />
          {lang === "tr"
            ? "WEB SİTESİ RENK KOMBİNASYONLARI"
            : "WEBSITE COLOR PALETTES"}
        </h3>
        <p className="text-[10px] text-slate-500 leading-relaxed">
          {lang === "tr"
            ? "Sitenizin renk dağılımı 60-30-10 kuralına göre uygulanır: %60 Zemin rengi, %30 Menüler & Başlıklar (Birincil) ve %10 Harekete Geçirici Butonlar (Vurgu)."
            : "Your site colors follow the 60-30-10 rule: 60% Background, 30% Primary Menus & Headings, 10% Call-to-Action Buttons."}
        </p>

        {/* Predefined Presets */}
        <div className="space-y-2">
          {colorPresets.map((preset) => {
            const isSelected = colorPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setColorPreset(preset.id);
                  setBgColor(preset.bg);
                  setPrimaryColor(preset.primary);
                  setAccentColor(preset.accent);
                  setFooterColor(preset.footer);
                  setTextColor(preset.textColor);
                  setSecondaryAccentColor(preset.secondaryAccent);
                }}
                className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? "border-slate-900 bg-slate-50 ring-2 ring-slate-100"
                    : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-black text-slate-900">
                      {preset.name}
                    </p>
                    <p className="text-[9px] text-slate-400 font-bold">
                      {preset.desc}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100 shrink-0">
                    <span
                      className="h-3 w-3 rounded-full border border-slate-200"
                      style={{ backgroundColor: preset.bg }}
                      title="Zemin"
                    />
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.primary }}
                      title="Birincil"
                    />
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.accent }}
                      title="Vurgu"
                    />
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.footer }}
                      title="Footer"
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-slate-200"
                      style={{ backgroundColor: preset.textColor }}
                      title="Metin"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Fine-tuning - 6 Colors Palette */}
        <div className="border-t border-slate-100 pt-3.5 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
              {lang === "tr"
                ? "6 RENK PALETİ & ÖZEL AYARLAR"
                : "6-COLOR CUSTOM PALETTE"}
            </span>
            {colorPreset !== "custom" && (
              <span className="text-[8px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded">
                {lang === "tr" ? "Hazır Şablon" : "Preset Active"}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
              <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest truncate">
                {lang === "tr" ? "ZEMİN (%60)" : "BG (%60)"}
              </label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => {
                  setBgColor(e.target.value);
                  setColorPreset("custom");
                }}
                className="h-7 w-full rounded border border-slate-200 cursor-pointer p-0 bg-transparent"
              />
            </div>
            <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
              <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest truncate">
                {lang === "tr" ? "BİRİNCİL (%30)" : "PRIMARY (%30)"}
              </label>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => {
                  setPrimaryColor(e.target.value);
                  setColorPreset("custom");
                }}
                className="h-7 w-full rounded border border-slate-200 cursor-pointer p-0 bg-transparent"
              />
            </div>
            <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
              <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest truncate">
                {lang === "tr" ? "VURGU (%10)" : "ACCENT (%10)"}
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => {
                  setAccentColor(e.target.value);
                  setColorPreset("custom");
                }}
                className="h-7 w-full rounded border border-slate-200 cursor-pointer p-0 bg-transparent"
              />
            </div>
            <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
              <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest truncate">
                {lang === "tr" ? "FOOTER" : "FOOTER"}
              </label>
              <input
                type="color"
                value={footerColor}
                onChange={(e) => {
                  setFooterColor(e.target.value);
                  setColorPreset("custom");
                }}
                className="h-7 w-full rounded border border-slate-200 cursor-pointer p-0 bg-transparent"
              />
            </div>
            <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
              <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest truncate">
                {lang === "tr" ? "METİN" : "TEXT"}
              </label>
              <input
                type="color"
                value={textColor}
                onChange={(e) => {
                  setTextColor(e.target.value);
                  setColorPreset("custom");
                }}
                className="h-7 w-full rounded border border-slate-200 cursor-pointer p-0 bg-transparent"
              />
            </div>
            <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
              <label className="block text-[8px] font-black text-slate-500 uppercase tracking-widest truncate">
                {lang === "tr" ? "YARDIMCI" : "SECONDARY"}
              </label>
              <input
                type="color"
                value={secondaryAccentColor}
                onChange={(e) => {
                  setSecondaryAccentColor(e.target.value);
                  setColorPreset("custom");
                }}
                className="h-7 w-full rounded border border-slate-200 cursor-pointer p-0 bg-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Logo & Favicon Settings */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-indigo-500" />
          {lang === "tr" ? "LOGO & FAVICON" : "LOGO & FAVICON"}
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              {lang === "tr" ? "Firma Logosu (Navigasyon)" : "Company Logo"}
            </label>
            <div className="flex gap-4 items-center">
              <div className="h-16 w-32 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center overflow-hidden">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-slate-300" />
                )}
              </div>
              <label className="px-4 py-2 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer transition-colors border border-slate-200">
                {lang === "tr" ? "LOGO DEĞİŞTİR" : "CHANGE LOGO"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (uploadEvent) =>
                        setLogoUrl(uploadEvent.target?.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              {lang === "tr" ? "Seçme Simgesi (Favicon)" : "Favicon"}
            </label>
            <div className="flex gap-4 items-center">
              <div className="h-10 w-10 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center overflow-hidden">
                {faviconUrl ? (
                  <img
                    src={faviconUrl}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-4 w-4 text-slate-300" />
                )}
              </div>
              <label className="px-4 py-2 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer transition-colors border border-slate-200">
                {lang === "tr" ? "FAVICON SEÇ" : "SELECT FAVICON"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (uploadEvent) =>
                        setFaviconUrl(uploadEvent.target?.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Team Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
          <Users className="h-4 w-4 text-indigo-500" />
          {lang === "tr" ? "EKİP KADROSU & DANIŞMANLAR" : "TEAM & AGENTS"}
        </h3>
        <div className="space-y-4">
          {team.map((member) => (
            <div
              key={member.id}
              className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-4"
            >
              {/* Top Row: Preview & Delete Button */}
              <div className="flex items-center gap-3">
                <div className="relative group h-12 w-12 bg-slate-200 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-white shadow-md">
                  <img
                    src={member.image}
                    className="h-full w-full object-cover"
                    alt={member.name}
                  />
                  {/* Image Hover overlay */}
                  <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-all">
                    <Upload className="h-4 w-4 text-white" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (uploadEvent) => {
                            const base64 = uploadEvent.target
                              ?.result as string;
                            setTeam((prev) =>
                              prev.map((m) =>
                                m.id === member.id
                                  ? { ...m, image: base64 }
                                  : m,
                              ),
                            );
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-black text-slate-900 uppercase">
                    {member.name ||
                      (lang === "tr" ? "Yeni Üye" : "New Agent")}
                  </p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                    {member.role || "Unvan"}
                  </p>
                </div>
                <button
                  onClick={() => onRemoveMember(member.id)}
                  className="text-[10px] font-black text-red-500 hover:text-red-700 transition-colors uppercase tracking-widest bg-red-50 px-2 py-1 rounded-md"
                >
                  {lang === "tr" ? "SİL" : "DEL"}
                </button>
              </div>

              {/* Editing fields in panel */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-150-none">
                <div>
                  <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">
                    {lang === "tr" ? "AD SOYAD" : "FULL NAME"}
                  </label>
                  <input
                    type="text"
                    value={member.name}
                    onChange={(e) =>
                      setTeam((prev) =>
                        prev.map((m) =>
                          m.id === member.id
                            ? { ...m, name: e.target.value }
                            : m,
                        ),
                      )
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">
                    {lang === "tr" ? "UNVAN / ROL" : "POSITION / ROLE"}
                  </label>
                  <input
                    type="text"
                    value={member.role}
                    onChange={(e) =>
                      setTeam((prev) =>
                        prev.map((m) =>
                          m.id === member.id
                            ? { ...m, role: e.target.value }
                            : m,
                        ),
                      )
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Choose File Button */}
              <div>
                <label className="flex py-1.5 px-3 bg-white border border-slate-200 hover:border-indigo-300 hover:bg-slate-50/50 rounded-xl text-[9px] font-black text-slate-600 text-center cursor-pointer transition-all items-center justify-center gap-1">
                  <Upload className="h-3 w-3 text-slate-400" />
                  <span>
                    {lang === "tr" ? "FOTOĞRAF YÜKLE" : "UPLOAD PHOTO"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (uploadEvent) => {
                          const base64 = uploadEvent.target
                            ?.result as string;
                          setTeam((prev) =>
                            prev.map((m) =>
                              m.id === member.id
                                ? { ...m, image: base64 }
                                : m,
                            ),
                          );
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            onClick={() => {
              setTeam((prev) => [
                ...prev,
                {
                  id: Math.random().toString(36).substr(2, 9),
                  name: "Yeni Danışman",
                  role: "Satış Temsilcisi",
                  image:
                    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400",
                },
              ]);
            }}
            className="w-full py-2.5 border-2 border-dashed border-slate-200 rounded-xl text-[10px] font-black text-slate-400 flex items-center justify-center gap-2 hover:border-indigo-300 hover:text-indigo-500 transition-all uppercase tracking-widest"
          >
            <Plus className="h-3 w-3" />
            {lang === "tr" ? "YÖNETİCİ EKLE" : "ADD LEADER"}
          </button>
        </div>
      </div>
    </>
  );
};
