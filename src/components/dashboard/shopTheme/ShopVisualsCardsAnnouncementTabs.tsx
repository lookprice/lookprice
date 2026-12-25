import React from "react";
import {
  Check,
  Megaphone,
  Moon,
  Palette,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from "lucide-react";

interface ShopVisualsTabProps {
  isTr: boolean;
  branding: any;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
  onBrandingChange: (field: string, value: any) => void;
  onApplyNetflixPreset: (presetKey: string) => void;
}

export const ShopVisualsTab: React.FC<ShopVisualsTabProps> = ({
  isTr,
  branding,
  netflixConfig,
  updateNetflixConfig,
  onBrandingChange,
  onApplyNetflixPreset,
}) => {
  return (
    <div className="space-y-3">
      {/* Lighting Mode */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>{isTr ? "Aydınlatma & Tema Modu (Açık / Koyu Zemin)" : "Lighting & Theme Mode"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Gap Bilişim gibi beyaz ürün arka planına sahip teknoloji mağazaları için Açık Mod önerilir."
                : "Light Mode is recommended for stores with white background product photos."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Light Mode */}
          <button
            type="button"
            onClick={() => updateNetflixConfig({ theme_mode: "light" })}
            className={`p-3.5 rounded-2xl border text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
              netflixConfig.theme_mode === "light"
                ? "bg-amber-50/70 border-amber-400 ring-2 ring-amber-400/20 shadow-xs dark:bg-amber-950/40 dark:border-amber-500"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-500" />
                <span>{isTr ? "Açık Mod (Light)" : "Light Mode"}</span>
              </span>
              {netflixConfig.theme_mode === "light" && <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed whitespace-normal break-words">
              {isTr
                ? "Temiz beyaz zemin, yüksek kontrast. Beyaz arkaplanlı ürün fotoğraflarıyla kristal netliğinde uyum sağlar."
                : "Clean light background. Seamless fit for white-backdrop product catalogs."}
            </p>
          </button>

          {/* Dark Mode */}
          <button
            type="button"
            onClick={() => updateNetflixConfig({ theme_mode: "dark" })}
            className={`p-3.5 rounded-2xl border text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
              netflixConfig.theme_mode === "dark" || !netflixConfig.theme_mode
                ? "bg-slate-900 text-white border-blue-500 ring-2 ring-blue-500/20 shadow-xs dark:bg-slate-950"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-black flex items-center gap-1.5 ${
                  netflixConfig.theme_mode === "dark" || !netflixConfig.theme_mode
                    ? "text-white"
                    : "text-slate-900 dark:text-white"
                }`}
              >
                <Moon className="w-4 h-4 text-blue-400" />
                <span>{isTr ? "Koyu Mod (Dark Sinematik)" : "Dark Mode"}</span>
              </span>
              {(netflixConfig.theme_mode === "dark" || !netflixConfig.theme_mode) && (
                <Check className="w-4 h-4 text-blue-400" />
              )}
            </div>
            <p className="text-[10.5px] text-slate-400 leading-relaxed whitespace-normal break-words">
              {isTr
                ? "Netflix sinematik gece ambiyansı, antrasit zemin ve neon ışıltılı odak noktaları."
                : "Cinematic night ambiance with deep dark background and neon glows."}
            </p>
          </button>

          {/* Auto Mode */}
          <button
            type="button"
            onClick={() => updateNetflixConfig({ theme_mode: "auto" })}
            className={`p-3.5 rounded-2xl border text-left whitespace-normal overflow-hidden transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
              netflixConfig.theme_mode === "auto"
                ? "bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs dark:bg-indigo-950/40 dark:border-indigo-500"
                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 text-indigo-500" />
                <span>{isTr ? "Sistem / Otomatik (Auto)" : "System Auto"}</span>
              </span>
              {netflixConfig.theme_mode === "auto" && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed whitespace-normal break-words">
              {isTr
                ? "Müşterinin telefon veya bilgisayar işletim sistemi tema tercihiyle tam otomatik senkronize çalışır."
                : "Automatically syncs with visitor's operating system preferences."}
            </p>
          </button>
        </div>

        <div className="pt-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={netflixConfig.show_theme_toggle !== false}
                onChange={(e) => updateNetflixConfig({ show_theme_toggle: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isTr ? "Web Vitrininde Ziyaretçi Tema Değiştirme (Güneş / Ay) Butonunu Göster" : "Show Theme Toggle (Sun/Moon) on Storefront"}
              </span>
            </label>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {isTr ? "Ziyaretçiler tek tıkla açık/koyu mod geçişi yapabilir." : "Visitors can toggle dark/light mode with 1-click."}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(netflixConfig.show_header_store_name ?? branding?.show_header_store_name)}
                onChange={(e) => updateNetflixConfig({ show_header_store_name: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isTr
                  ? "Üst Çubukta Logonun Yanında Mağaza Adını Göster"
                  : "Show Store Name Next to Header Logo"}
              </span>
            </label>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {isTr
                ? "Logo yüklüyken kapalı olması daha temiz görünüm sağlar; logo yoksa ad otomatik gösterilir."
                : "Keeping this off avoids duplicate text next to wide logos."}
            </span>
          </div>
        </div>
      </div>

      {/* Curated Netflix Style Presets */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-indigo-500" />
              <span>{isTr ? "Hazır Netflix Stil & Renk Paketleri" : "Netflix Curated Color Presets"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr ? "Sektörünüze uygun sinematik paleti tek tıkla vitrininize uygulayın." : "Apply ready-to-use color schemes with 1-click."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: "netflix_cyber_blue", title: "Netflix Siber Mavi", desc: "Bilişim & Teknoloji", dot1: "#0f172a", dot2: "#3b82f6" },
            { id: "netflix_luxury_gold", title: "Netflix Asil Altın", desc: "Lüks & Premium Takı", dot1: "#0f172a", dot2: "#f59e0b" },
            { id: "netflix_original", title: "Netflix Orijinal Kırmızı", desc: "Moda, Trend & Dinamik", dot1: "#0f172a", dot2: "#e50914" },
            { id: "netflix_minimal_light", title: "Netflix Minimal Açık", desc: "Temiz Aydınlık Zemin", dot1: "#ffffff", dot2: "#4f46e5" },
          ].map((p) => {
            const isSelected = netflixConfig.preset_name === p.id || netflixConfig.accent_color === p.dot2;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onApplyNetflixPreset(p.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? "ring-2 ring-blue-500 border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: p.dot1 }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: p.dot2 }} />
                  </div>
                  {isSelected && (
                    <span className="px-1.5 py-0.5 bg-blue-600 text-white rounded text-[8.5px] font-black uppercase tracking-wider flex items-center gap-0.5">
                      <Check className="w-2.5 h-2.5" />
                      Aktif
                    </span>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">{p.title}</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-normal leading-tight mt-0.5">{p.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Brand & Button Color Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {/* 1. Vurgu (Aksan) Rengi */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isTr ? "Vurgu (Aksan) Rengi" : "Accent Color"}
            </label>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
              <input
                type="color"
                value={netflixConfig.accent_color || branding?.accent_color || "#3b82f6"}
                onChange={(e) => {
                  updateNetflixConfig({ accent_color: e.target.value });
                  onBrandingChange("accent_color", e.target.value);
                }}
                className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
              />
              <input
                type="text"
                value={netflixConfig.accent_color || branding?.accent_color || "#3b82f6"}
                onChange={(e) => {
                  updateNetflixConfig({ accent_color: e.target.value });
                  onBrandingChange("accent_color", e.target.value);
                }}
                className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* 2. Ana Marka Rengi */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isTr ? "Ana Marka & Atmosfer Rengi" : "Primary Brand Color"}
            </label>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
              <input
                type="color"
                value={netflixConfig.primary_color || branding?.primary_color || "#0f172a"}
                onChange={(e) => {
                  updateNetflixConfig({ primary_color: e.target.value });
                  onBrandingChange("primary_color", e.target.value);
                }}
                className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
              />
              <input
                type="text"
                value={netflixConfig.primary_color || branding?.primary_color || "#0f172a"}
                onChange={(e) => {
                  updateNetflixConfig({ primary_color: e.target.value });
                  onBrandingChange("primary_color", e.target.value);
                }}
                className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* 3. "Sepetim" Buton Rengi */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>{isTr ? "\"Sepetim\" Buton Rengi" : "\"Cart\" Button Color"}</span>
              {netflixConfig.cart_button_color && (
                <button
                  type="button"
                  onClick={() => updateNetflixConfig({ cart_button_color: "" })}
                  className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                >
                  {isTr ? "Varsayılan" : "Default"}
                </button>
              )}
            </label>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
              <input
                type="color"
                value={netflixConfig.cart_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                onChange={(e) => {
                  updateNetflixConfig({ cart_button_color: e.target.value });
                }}
                className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
              />
              <input
                type="text"
                value={netflixConfig.cart_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                onChange={(e) => {
                  updateNetflixConfig({ cart_button_color: e.target.value });
                }}
                className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* 4. "İncele" Buton Rengi */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>{isTr ? "\"İncele\" Buton Rengi" : "\"View\" Button Color"}</span>
              {netflixConfig.inspect_button_color && (
                <button
                  type="button"
                  onClick={() => updateNetflixConfig({ inspect_button_color: "" })}
                  className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                >
                  {isTr ? "Varsayılan" : "Default"}
                </button>
              )}
            </label>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
              <input
                type="color"
                value={netflixConfig.inspect_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                onChange={(e) => {
                  updateNetflixConfig({ inspect_button_color: e.target.value });
                }}
                className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
              />
              <input
                type="text"
                value={netflixConfig.inspect_button_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                onChange={(e) => {
                  updateNetflixConfig({ inspect_button_color: e.target.value });
                }}
                className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* 5. "Öne Çıkan" Rozet / Buton Rengi */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>{isTr ? "\"Öne Çıkan\" Buton / Rozet Rengi" : "\"Featured\" Badge Color"}</span>
              {netflixConfig.featured_badge_color && (
                <button
                  type="button"
                  onClick={() => updateNetflixConfig({ featured_badge_color: "" })}
                  className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                >
                  {isTr ? "Varsayılan" : "Default"}
                </button>
              )}
            </label>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5">
              <input
                type="color"
                value={netflixConfig.featured_badge_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                onChange={(e) => {
                  updateNetflixConfig({ featured_badge_color: e.target.value });
                }}
                className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0 shrink-0"
              />
              <input
                type="text"
                value={netflixConfig.featured_badge_color || netflixConfig.accent_color || branding?.accent_color || "#2563eb"}
                onChange={(e) => {
                  updateNetflixConfig({ featured_badge_color: e.target.value });
                }}
                className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* Live Mini Preview of Customized Storefront Buttons */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isTr ? "Canlı Buton Önizlemesi" : "Live Button Preview"}
            </label>
            <div
              className={`rounded-xl p-2 border flex items-center justify-around gap-1.5 min-h-[42px] ${
                netflixConfig.theme_mode === "light"
                  ? "bg-white border-slate-200 text-slate-900"
                  : "bg-slate-950 border-slate-800 text-white"
              }`}
            >
              <span
                className="px-2 py-0.5 text-white rounded-md font-black text-[9px] uppercase tracking-wider flex items-center gap-1 shadow-xs"
                style={{
                  backgroundColor:
                    netflixConfig.featured_badge_color ||
                    netflixConfig.accent_color ||
                    branding?.accent_color ||
                    "#2563eb",
                }}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {isTr ? "Öne Çıkan" : "Featured"}
              </span>

              <span
                className="px-2.5 py-1 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-xs"
                style={{
                  backgroundColor:
                    netflixConfig.inspect_button_color ||
                    netflixConfig.accent_color ||
                    branding?.accent_color ||
                    "#2563eb",
                }}
              >
                {isTr ? "İncele" : "View"}
              </span>

              <span
                className="px-2.5 py-1 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-xs"
                style={{
                  backgroundColor:
                    netflixConfig.cart_button_color ||
                    netflixConfig.accent_color ||
                    branding?.accent_color ||
                    "#2563eb",
                }}
              >
                <ShoppingBag className="w-3 h-3" />
                {isTr ? "Sepetim" : "Cart"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Generalized Dynamic Storefront Visual & Motion Effects (shopLP) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{isTr ? "Dinamik Vitrin & Işık Efekti (shopLP Tüm Temalar)" : "Dynamic Showcase & Light Effects (All shopLP Themes)"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Kozmetik, parfüm, moda ve teknoloji vitrinlerinize altın serum ışıltısı, prizma odak, ipek perde, 3B paralaks veya stüdyo spot efekti ekleyin."
                : "Add warm serum shimmer, prism soft-focus bloom, silk curtain wipe, 3D parallax, or studio spotlight to storefront visuals."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[
            {
              id: "none",
              title: isTr ? "Standart (Efektsiz)" : "Standard (None)",
              desc: isTr ? "Klasik sabit yüksek hızlı görsel sunumu" : "Classic static high-speed showcase",
            },
            {
              id: "editorial_shimmer_veil",
              title: isTr ? "Altın Serum Işıltısı (Kozmetik)" : "Golden Serum Shimmer",
              desc: isTr ? "Yavaş nefes alan zoom ve cam/cilt üzerinde sıcak amber gün ışığı yansıması" : "Gentle Ken Burns breath with warm amber light caustics",
            },
            {
              id: "prism_aura_bloom",
              title: isTr ? "Prizma Aura & Yumuşak Odak" : "Prism Aura & Soft Focus",
              desc: isTr ? "Yumuşak editoryal odaktan kristal netliğe geçiş ve nefes alan ışık halesi" : "Soft-focus crystallization with ambient luminous aura",
            },
            {
              id: "silk_reveal_wipe",
              title: isTr ? "İpek Perde Açılışı" : "Silk Curtain Reveal",
              desc: isTr ? "Moda ve kozmetik vitrinleri için zarif saten perde açılışı & ipek parıltı" : "Refined diagonal satin reveal and silk sheen sweep",
            },
            {
              id: "depth_parallax_bloom",
              title: isTr ? "3B Derinlik & İmleç Paralaksı" : "3D Depth Parallax",
              desc: isTr ? "Fare hareketine duyarlı 3 boyutlu perspektif eğimi ve canlı derinlik" : "Cursor-responsive 3D spatial tilt and depth parallax",
            },
            {
              id: "spotlight_vignette_focus",
              title: isTr ? "Atelier Spot Işığı" : "Atelier Studio Spotlight",
              desc: isTr ? "İmleci takip eden yumuşak stüdyo spot ışığı ve pozlama vurgusu" : "Cursor-following editorial studio spotlight beam",
            },
          ].map((eff) => {
            const rawEff =
              netflixConfig.visual_effect_preset ??
              branding?.visual_effect_preset ??
              (branding?.storefront_architecture === "cosmetic_atelier" ? "editorial_shimmer_veil" : "none");
            const activeEffect = rawEff === "botanical_contour_glow" ? "editorial_shimmer_veil" : rawEff;
            const isSelected = activeEffect === eff.id;
            return (
              <button
                key={eff.id}
                type="button"
                onClick={() => updateNetflixConfig({ visual_effect_preset: eff.id })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? "ring-2 ring-amber-500/40 border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">{eff.title}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">{eff.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isTr ? "Efekt Hızı (Saniye)" : "Effect Speed (Seconds)"}
            </label>
            <select
              value={Number(netflixConfig.visual_effect_speed_sec ?? branding?.visual_effect_speed_sec ?? 6)}
              onChange={(e) => updateNetflixConfig({ visual_effect_speed_sec: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value={3}>{isTr ? "3 sn (Hızlı & Enerjik)" : "3s (Fast)"}</option>
              <option value={4.5}>{isTr ? "4.5 sn (Dengeli)" : "4.5s (Balanced)"}</option>
              <option value={6}>{isTr ? "6 sn (Akıcı Editoryal — Önerilen)" : "6s (Editorial — Recommended)"}</option>
              <option value={8}>{isTr ? "8 sn (Sakin & Lüks)" : "8s (Luxury Slow)"}</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isTr ? "Tetikleme Modu" : "Trigger Mode"}
            </label>
            <select
              value={netflixConfig.visual_effect_trigger ?? branding?.visual_effect_trigger ?? "auto"}
              onChange={(e) => updateNetflixConfig({ visual_effect_trigger: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="auto">{isTr ? "Otomatik Nefes & Işık Akışı" : "Automatic Flow"}</option>
              <option value="hover">{isTr ? "İmleç Üzerine Gelince (Hover)" : "On Hover"}</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isTr ? "Ambiyans Sürekliliği" : "Ambient Continuity"}
            </label>
            <div className="flex items-center h-9 px-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={netflixConfig.visual_effect_interactive_toggle !== false}
                  onChange={(e) => updateNetflixConfig({ visual_effect_interactive_toggle: e.target.checked })}
                  className="w-4 h-4 rounded text-amber-600 accent-amber-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  {isTr ? "Sürekli Nefes & Işık Döngüsü" : "Continuous Light & Breath Loop"}
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShopCardsTabProps {
  isTr: boolean;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
}

export const ShopCardsTab: React.FC<ShopCardsTabProps> = ({
  isTr,
  netflixConfig,
  updateNetflixConfig,
}) => {
  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
              <span>{isTr ? "Ürün Kartları & Alışveriş Deneyimi" : "Product Cards & Shopping Experience"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Karusellerde ve ürün kataloğunda kartların buton, rozet ve animasyon davranışlarını yönetin."
                : "Configure button, badge, and hover animation behaviors across all product cards."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* Hover Zoom */}
          <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={netflixConfig.enable_hover_zoom !== false}
              onChange={(e) => updateNetflixConfig({ enable_hover_zoom: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                {isTr ? "Netflix Hover Zoom Animasyonu" : "Netflix Hover Zoom Animation"}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {isTr ? "Fare ile kart üzerine gelindiğinde akıcı büyüme ve sinematik gölge efekti." : "Smooth card expansion on hover."}
              </span>
            </div>
          </label>

          {/* Quick Add Cart */}
          <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={netflixConfig.show_quick_add_cart !== false}
              onChange={(e) => updateNetflixConfig({ show_quick_add_cart: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                {isTr ? "Hızlı 'Sepete Ekle' Butonu" : "Quick 'Add to Cart' Button"}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {isTr ? "Müşterilerin detay sayfasına girmeden tek tıkla sepete eklemesini sağlar." : "Allows 1-click cart addition directly on the card."}
              </span>
            </div>
          </label>

          {/* Stock Badge */}
          <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={netflixConfig.show_stock_badge !== false}
              onChange={(e) => updateNetflixConfig({ show_stock_badge: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                {isTr ? "Stok Durumu & Adet Rozeti" : "Stock Status & Badge"}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {isTr ? "Stokta kalan adet veya 'Tükendi' ibaresini kart üzerinde gösterir." : "Displays remaining stock counts or sold out badge."}
              </span>
            </div>
          </label>

          {/* Old Price Strikethrough */}
          <label className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={netflixConfig.show_old_price !== false}
              onChange={(e) => updateNetflixConfig({ show_old_price: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                {isTr ? "Eski Fiyat ve İndirim Vurgusu" : "Old Price Strikethrough"}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {isTr ? "İndirimli ürünlerde üstü çizili eski fiyatı ve kazancı sergiler." : "Displays original price with strikethrough."}
              </span>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
};

interface ShopAnnouncementTabProps {
  isTr: boolean;
  branding: any;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
}

export const ShopAnnouncementTab: React.FC<ShopAnnouncementTabProps> = ({
  isTr,
  branding,
  netflixConfig,
  updateNetflixConfig,
}) => {
  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-rose-500" />
              <span>{isTr ? "Üst Duyuru & Kampanya Bandı" : "Top Announcement Banner"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Web sitenizin en üstünde ziyaretçileri karşılayan duyuru metnini yönetin."
                : "Manage top banner message for special campaigns or free shipping notices."}
            </p>
          </div>
          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={netflixConfig.show_announcement_bar !== false}
              onChange={(e) => updateNetflixConfig({ show_announcement_bar: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <span className="text-xs font-black text-slate-800 dark:text-white">{isTr ? "Duyuru Bandı Aktif" : "Banner Active"}</span>
          </label>
        </div>

        {netflixConfig.show_announcement_bar !== false && (
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                {isTr ? "Duyuru / Kampanya Metni *" : "Announcement Text *"}
              </label>
              <input
                type="text"
                value={netflixConfig.announcement_text || branding?.announcement_text || ""}
                onChange={(e) => updateNetflixConfig({ announcement_text: e.target.value })}
                placeholder="Örn: 🚀 Tüm Türkiye'ye 1.000 TL Üzeri Ücretsiz Kargo & Hızlı Teslimat"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            {/* Live Preview of Announcement Bar */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">
                {isTr ? "Canlı Görünüm Önizlemesi:" : "Live Preview:"}
              </span>
              <div
                className="py-1.5 px-4 text-center text-xs font-bold text-white rounded-lg transition-all shadow-xs"
                style={{ backgroundColor: netflixConfig.accent_color || branding?.accent_color || "#3b82f6" }}
              >
                {netflixConfig.announcement_text || branding?.announcement_text || "🚀 Tüm Türkiye'ye 1.000 TL Üzeri Ücretsiz Kargo & Hızlı Teslimat"}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
