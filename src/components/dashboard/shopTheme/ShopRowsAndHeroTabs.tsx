import React from "react";
import {
  Clock,
  Film,
  Flame,
  LayoutGrid,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";

interface ShopRowsTabProps {
  isTr: boolean;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
}

export const ShopRowsTab: React.FC<ShopRowsTabProps> = ({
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
              <Film className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{isTr ? "Netflix Yatay Karusel Sıraları" : "Netflix Horizontal Showcase Rows"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Ana sayfada alt alta dizilen Netflix tarzı yatay kaydırmalı ürün bantlarının başlıklarını ve görünürlüklerini özelleştirin."
                : "Customize the titles and visibility of Netflix-style horizontal product rows on your homepage."}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Row 1: Bestsellers */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-xl">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Çok Satanlar & Popüler Ürünler Sırası" : "Bestsellers & Popular Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "En çok satan ve talep gören ürünleri ilk sırada sergiler." : "Displays top-selling and trending products."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="🔥 Çok Satanlar & Popüler Ürünler"
                value={netflixConfig.bestsellers_title || ""}
                onChange={(e) => updateNetflixConfig({ bestsellers_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_bestsellers_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_bestsellers_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 2: Featured Collection */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
                <Star className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Öne Çıkan Koleksiyon Sırası" : "Featured Collection Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "Öne çıkan etiketi taşıyan veya vitrinde vurgulanan ürünler." : "Products marked as featured or spotlighted."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="⭐ Öne Çıkan Koleksiyon"
                value={netflixConfig.featured_title || ""}
                onChange={(e) => updateNetflixConfig({ featured_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_featured_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_featured_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 3: Deals & Discounts */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Fırsatlar & Kampanyalı Ürünler Sırası" : "Deals & Discounts Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "İndirimli veya eski fiyatı olan kampanyalı ürünler." : "Discounted items and special promotion offers."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="🏷️ Fırsatlar & Kampanyalı Ürünler"
                value={netflixConfig.discounted_title || ""}
                onChange={(e) => updateNetflixConfig({ discounted_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_discounted_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_discounted_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 4: New Arrivals */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Yeni Gelen Ürünler Sırası" : "New Arrivals Row"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "En son eklenen yeni ürünleri vitrinde sergiler." : "Displays recently added catalog items."}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="✨ Yeni Gelen Ürünler"
                value={netflixConfig.new_arrivals_title || ""}
                onChange={(e) => updateNetflixConfig({ new_arrivals_title: e.target.value })}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white w-56 outline-none focus:border-blue-500"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={netflixConfig.show_new_arrivals_row !== false}
                  onChange={(e) => updateNetflixConfig({ show_new_arrivals_row: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Aktif" : "Active"}</span>
              </label>
            </div>
          </div>

          {/* Row 5: Dynamic Category Rows */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-xl">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {isTr ? "Otomatik Kategori Sıraları" : "Automatic Category Rows"}
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isTr ? "Mağazanızdaki her ana kategori için ana sayfada otomatik yatay karusel bandı açar." : "Creates separate horizontal rows for each main product category."}
                </span>
              </div>
            </div>
            <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={netflixConfig.show_category_rows !== false}
                onChange={(e) => updateNetflixConfig({ show_category_rows: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isTr ? "Kategori Sıraları Aktif" : "Active"}</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShopHeroTabProps {
  isTr: boolean;
  branding: any;
  netflixConfig: any;
  updateNetflixConfig: (updates: any) => void;
}

export const ShopHeroTab: React.FC<ShopHeroTabProps> = ({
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
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{isTr ? "Vitrin Banner & Hero Metinlerini Kişiselleştirme" : "Hero & Banner Text Customization"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              {isTr
                ? "Tüm vitrin temalarındaki üst banner başlığını, etiketini ('Kapsül' vb. yerine kendi sloganınızı), alt açıklamasını ve buton yazısını yönetin."
                : "Customize top banner badge, headline, subtitle, and button labels across all themes."}
            </p>
          </div>
          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={netflixConfig.hero_enabled !== false}
              onChange={(e) => updateNetflixConfig({ hero_enabled: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <span className="text-xs font-black text-slate-800 dark:text-white">{isTr ? "Hero / Banner Aktif" : "Hero Active"}</span>
          </label>
        </div>

        {netflixConfig.hero_enabled !== false && (
          <div className="space-y-4">
            {/* Banner Custom Text Inputs for All Themes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Banner Üst Etiketi / Rozet Metni (Opsiyonel)" : "Banner Top Badge Text (Optional)"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_badge_text ?? branding?.hero_badge_text ?? ""}
                  onChange={(e) => updateNetflixConfig({ hero_badge_text: e.target.value })}
                  placeholder={isTr ? "Boş bırakılırsa üst etiket gösterilmez (Örn: Yeni Sezon / Özel Seçki)" : "Leave blank to hide top badge"}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
                <span className="text-[10px] text-slate-500 block">
                  {isTr ? "Boş bırakırsanız mağaza adı veya 'Kapsül Koleksiyon' gibi otomatik etiketler basılmaz." : "Leave empty to avoid automatic labels."}
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Banner Ana Başlığı (Opsiyonel)" : "Banner Main Headline (Optional)"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_title ?? branding?.hero_title ?? ""}
                  onChange={(e) => updateNetflixConfig({ hero_title: e.target.value })}
                  placeholder={isTr ? "Boş bırakılırsa öne çıkan ürün adı gösterilir (Mağaza adı tekrarlanmaz)" : "Leave blank to show featured product title"}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
                <span className="text-[10px] text-slate-500 block">
                  {isTr ? "Mağaza adınızın logonun altında tekrar yazılmasını önlemek için özel başlık yazabilir veya boş bırakabilirsiniz." : "Write a custom headline or leave empty."}
                </span>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Banner Alt Açıklama / Slogan Metni (Opsiyonel)" : "Banner Subtitle / Slogan (Optional)"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_subtitle ?? netflixConfig.hero_default_description ?? branding?.hero_subtitle ?? ""}
                  onChange={(e) =>
                    updateNetflixConfig({
                      hero_subtitle: e.target.value,
                      hero_default_description: e.target.value,
                    })
                  }
                  placeholder={isTr ? "Boş bırakılırsa sadece ürün açıklaması gösterilir (sabit şablon yazı çıkmaz)" : "Leave blank to hide default template subtitle"}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Banner Aksiyon Butonu Yazısı" : "Banner CTA Button Label"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.hero_cta_text ?? branding?.hero_cta_text ?? ""}
                  onChange={(e) => updateNetflixConfig({ hero_cta_text: e.target.value })}
                  placeholder={isTr ? "Ürünleri Keşfet" : "Explore Products"}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  <span>{isTr ? "Otomatik Slayt Geçiş Süresi" : "Autoplay Slide Interval"}</span>
                </label>
                <select
                  value={netflixConfig.hero_autoplay_interval || 6}
                  onChange={(e) => updateNetflixConfig({ hero_autoplay_interval: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                >
                  <option value={4}>{isTr ? "4 Saniyede Bir Otomatik Geç" : "4 Seconds (Fast)"}</option>
                  <option value={6}>{isTr ? "6 Saniyede Bir Otomatik Geç (Önerilen)" : "6 Seconds (Recommended)"}</option>
                  <option value={8}>{isTr ? "8 Saniyede Bir Otomatik Geç" : "8 Seconds (Relaxed)"}</option>
                  <option value={10}>{isTr ? "10 Saniyede Bir Otomatik Geç" : "10 Seconds"}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-amber-500" />
                  <span>{isTr ? "Hero Vurgu Rozetleri" : "Hero Highlight Badges"}</span>
                </label>
                <div className="flex items-center h-10 px-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={netflixConfig.show_hero_badges !== false}
                      onChange={(e) => updateNetflixConfig({ show_hero_badges: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 accent-blue-600"
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isTr ? "Öne Çıkan, Çok Satan rozetlerini göster" : "Show Featured & Bestseller badges"}
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Single-Page Editorial Story & Skincare Routine Texts (Kozmetik Atölye / Editoryal Vitrin) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-amber-50/40 dark:bg-amber-950/15 rounded-2xl border border-amber-200/70 dark:border-amber-800/40">
              <div className="sm:col-span-2 pb-1 border-b border-amber-200/60 dark:border-amber-800/30">
                <h4 className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  {isTr ? "Editoryal Hikâye & İnteraktif Rutin Alanları (Tek Plan Kozmetik Vitrini)" : "Editorial Story & Routine Sections"}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {isTr
                    ? "Markanızın laboratuvar / formülasyon hikâyesini ve danışan öneri rehberi başlıklarını buradan özelleştirin (Hero alanıyla mükerrer değildir)."
                    : "Customize brand story and routine advisor headlines for single-page editorial storefronts."}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye Üst Başlık (Eyebrow)" : "Story Eyebrow Label"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_story_eyebrow ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_eyebrow: e.target.value })}
                  placeholder="Örn: AMANOS · MANDARİN COMPLEX BİLİMİ"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye Ana Başlığı" : "Story Headline"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_story_title ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_title: e.target.value })}
                  placeholder="Örn: Her Şey Hatay’daki Bir Mandalina Bahçesinde Başladı"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye / Formülasyon Açıklaması" : "Story Body Text"}
                </label>
                <textarea
                  rows={2}
                  value={netflixConfig.editorial_story_body ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_body: e.target.value })}
                  placeholder="Markanızın içerik felsefesini ve aktif madde yaklaşımını yazın..."
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-blue-500 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Hikâye Görseli URL" : "Story Image URL"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_story_image_url ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_story_image_url: e.target.value })}
                  placeholder="/assets/coria/coria_cover_jar.webp"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  {isTr ? "Rutin Rehberi Başlığı" : "Routine Guide Headline"}
                </label>
                <input
                  type="text"
                  value={netflixConfig.editorial_routine_title ?? ""}
                  onChange={(e) => updateNetflixConfig({ editorial_routine_title: e.target.value })}
                  placeholder="Örn: Danışan Ne Diyor, Eczacı Ne Önerir?"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
