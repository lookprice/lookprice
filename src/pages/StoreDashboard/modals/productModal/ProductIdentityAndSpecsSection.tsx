import React from "react";
import { Sparkles, Loader2, Languages, ChevronDown, ChevronUp } from "lucide-react";
import { BookstoreSectorSpecs } from "../../../../components/bookstore/BookstoreSectorSpecs";
import { parseJsonObjectField } from "./productModalHelpers";

interface ProductIdentityAndSpecsSectionProps {
  editingProduct: any;
  branding: any;
  isTr: boolean;
  isBookstore: boolean;
  isCafeRestaurant: boolean;
  isPortfolio: boolean;
  isMultilangEnabled: boolean;
  hasVariants: boolean;
  productType: string;
  setProductType: (val: string) => void;
  selectedCategory: string;
  setSelectedCategory: (val: string) => void;
  selectedSubCategory: string;
  setSelectedSubCategory: (val: string) => void;
  isNewCategoryMode: boolean;
  setIsNewCategoryMode: (val: boolean) => void;
  isNewSubCategoryMode: boolean;
  setIsNewSubCategoryMode: (val: boolean) => void;
  categoriesList: string[];
  subCategoriesMap: Map<string, Set<string>>;
  handleCategoryChange: (val: string) => void;
  handleCategoryTextChange: (val: string) => void;
  handleSubCategoryChange: (val: string) => void;
  lookupLoading: boolean;
  handleAutoLookup: () => void;
  selectedBookBadges: string[];
  setSelectedBookBadges: React.Dispatch<React.SetStateAction<string[]>>;
  generatingAiDesc: boolean;
  handleGenerateProductAiDesc: () => void;
  showEnTranslationPanel: boolean;
  setShowEnTranslationPanel: (val: boolean) => void;
  enName: string;
  setEnName: (val: string) => void;
  enDescription: string;
  setEnDescription: (val: string) => void;
  enCategory: string;
  enSubCategory: string;
  translatingSingleProduct: boolean;
  handleTranslateSingleProduct: () => void;
}

export const ProductIdentityAndSpecsSection: React.FC<ProductIdentityAndSpecsSectionProps> = ({
  editingProduct,
  branding,
  isTr,
  isBookstore,
  isCafeRestaurant,
  isPortfolio,
  isMultilangEnabled,
  hasVariants,
  productType,
  setProductType,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  isNewCategoryMode,
  setIsNewCategoryMode,
  isNewSubCategoryMode,
  setIsNewSubCategoryMode,
  categoriesList,
  subCategoriesMap,
  handleCategoryChange,
  handleCategoryTextChange,
  handleSubCategoryChange,
  lookupLoading,
  handleAutoLookup,
  selectedBookBadges,
  setSelectedBookBadges,
  generatingAiDesc,
  handleGenerateProductAiDesc,
  showEnTranslationPanel,
  setShowEnTranslationPanel,
  enName,
  setEnName,
  enDescription,
  setEnDescription,
  enCategory,
  enSubCategory,
  translatingSingleProduct,
  handleTranslateSingleProduct,
}) => {
  return (
    <>
      {/* 1. TEMEL KİMLİK & KODLAR */}
      <div className="order-1 lg:order-none p-2 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-1">
          <span className="text-[10px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
            <span>{isTr ? (isBookstore ? "Eser Kimliği & ISBN" : "Temel Kimlik & Barkod") : "Identity & Barcode"}</span>
          </span>
          <span className="text-[9px] font-medium text-slate-500">
            {isBookstore ? "ISBN Standart" : "EAN-13 Standart"}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 items-start">
          <div className="space-y-0.5 flex-1 w-full min-w-0">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? (isBookstore ? "Eser Adı *" : "Ürün Adı *") : "Product Name *"}
            </label>
            <input
              type="text"
              name="name"
              required
              placeholder={isTr ? (isBookstore ? "örn: Suç ve Ceza, İnce Memed" : "Ürün Adı") : "Product name"}
              className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
              defaultValue={editingProduct?.name || ""}
            />
          </div>

          <div className="space-y-0.5 w-full sm:w-44 sm:max-w-[170px] shrink-0">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr
                ? hasVariants
                  ? "Barkod"
                  : isBookstore
                  ? "Barkod / ISBN *"
                  : `Barkod${isCafeRestaurant ? " (İsteğe)" : " *"}`
                : hasVariants
                ? "Barcode"
                : isBookstore
                ? "Barcode / ISBN *"
                : `Barcode${isCafeRestaurant ? " (Opt)" : " *"}`}
            </label>
            <input
              type="text"
              name="barcode"
              required={!hasVariants && !isCafeRestaurant}
              disabled={hasVariants}
              placeholder={
                hasVariants
                  ? isTr
                    ? "Varyantta"
                    : "In variants"
                  : isTr
                  ? isCafeRestaurant
                    ? "Oto boş bırak..."
                    : isBookstore
                    ? "örn: 978-605-241-607-5"
                    : "Barkod"
                  : "Barcode"
              }
              className={`w-full px-2 py-1 border rounded-lg transition-all font-mono font-medium text-xs h-7.5 outline-none ${
                hasVariants
                  ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed opacity-80"
                  : "bg-white border-slate-200 text-slate-900 focus:border-indigo-600 shadow-2xs"
              }`}
              defaultValue={editingProduct?.barcode || (editingProduct as any)?.sector_data?.isbn || ""}
            />
            {isBookstore && (
              <button
                type="button"
                onClick={handleAutoLookup}
                disabled={lookupLoading}
                className="mt-1 w-full py-1 px-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-md text-[9px] font-medium flex items-center justify-center gap-1 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                title="Google Books ile ISBN sorgula ve bilgileri doldur"
              >
                {lookupLoading ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                )}
                <span>{isTr ? "ISBN İle Doldur" : "Auto-Fill ISBN"}</span>
              </button>
            )}
          </div>

          <div className="space-y-0.5 w-full sm:w-32 sm:max-w-[120px] shrink-0">
            <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
              {isTr ? "Kod / SKU" : "SKU / Code"}
            </label>
            <input
              type="text"
              name="product_code"
              placeholder={isTr ? "SKU-123" : "SKU-123"}
              className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-mono font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
              defaultValue={editingProduct?.product_code || editingProduct?.sku || ""}
            />
          </div>
        </div>

        {/* 2. SATIR: YAZAR / MARKA & KATEGORİLER */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-0.5">
          {/* Eser Sahibi / Yazar (Bookstore ise öncelikli) */}
          {isBookstore ? (
            <div className="space-y-0.5">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? "Yazar *" : "Author *"}
              </label>
              <input
                type="text"
                name="author"
                placeholder={isTr ? "örn: Dostoyevski" : "Author"}
                className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                defaultValue={editingProduct?.author || (editingProduct as any)?.sector_data?.author || ""}
              />
            </div>
          ) : (
            <div className="space-y-0.5">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? "Marka" : "Brand"}
              </label>
              <input
                type="text"
                name="brand"
                placeholder={isTr ? "örn: Apple, Nike" : "Brand"}
                className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                defaultValue={editingProduct?.brand || ""}
              />
            </div>
          )}

          {/* Yayınevi (Bookstore) / Ürün Tipi */}
          {isBookstore ? (
            <div className="space-y-0.5">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? "Yayınevi *" : "Publisher *"}
              </label>
              <input
                type="text"
                name="brand"
                placeholder={isTr ? "örn: Can Yayınları" : "Publisher"}
                className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                defaultValue={editingProduct?.brand || (editingProduct as any)?.sector_data?.publisher || ""}
              />
            </div>
          ) : (
            <div className="space-y-0.5">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? (isCafeRestaurant ? "Kayıt / Stok Tipi" : "Ürün Tipi") : "Type"}
              </label>
              <select
                name="product_type"
                className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-0 transition-all font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
              >
                {isCafeRestaurant ? (
                  <>
                    <option value="menu_item">
                      {isTr ? "Menü / Kendi Üretimi (Stoksuz)" : "Menu Item (No Stock)"}
                    </option>
                    <option value="product">
                      {isTr ? "Hazır / Ticari Ürün (Stoklu)" : "Ready Product (Tracked)"}
                    </option>
                    <option value="raw_material">
                      {isTr ? "Hammadde / Malzeme (Menü Dışı)" : "Raw Material (Hidden)"}
                    </option>
                    <option value="service">
                      {isTr ? "Hizmet / Ekstra" : "Service / Extra"}
                    </option>
                  </>
                ) : (
                  <>
                    <option value="product">{isTr ? "Fiziksel Ürün" : "Physical"}</option>
                    <option value="service">{isTr ? "Hizmet" : "Service"}</option>
                  </>
                )}
              </select>
              {isCafeRestaurant && (
                <p className="text-[9px] leading-tight text-slate-500 pt-0.5">
                  {productType === "menu_item"
                    ? isTr
                      ? "Stok aranmaz, 0 stok süzgecine takılmaz (reçete varsa hammaddeden düşer)."
                      : "No self-stock tracking; bypasses 0-stock filter."
                    : productType === "raw_material"
                    ? isTr
                      ? "Alış faturasıyla stoğu tutulur; QR Menü ve POS satışında gizlenir."
                      : "Stock tracked; hidden from QR Menu and POS."
                    : productType === "service"
                    ? isTr
                      ? "Stoksuz hizmet, kuver veya ek ücret kalemi."
                      : "Non-stock service or extra fee."
                    : isTr
                    ? "Dışarıdan alınan stok takipli ürün (örn: Pepsi 330cc); isterse menüde gösterilir."
                    : "Purchased stock-tracked item; optionally shown on menu."}
                </p>
              )}
            </div>
          )}

          {/* Kategori */}
          <div className="space-y-0.5">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? "Kategori" : "Category"}
              </label>
              {categoriesList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const prevMode = isNewCategoryMode;
                    setIsNewCategoryMode(!prevMode);
                    if (!prevMode) {
                      setIsNewSubCategoryMode(true);
                    } else {
                      setSelectedCategory("");
                      setSelectedSubCategory("");
                      setIsNewSubCategoryMode(false);
                    }
                  }}
                  className="text-[9px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer border-0 outline-none"
                >
                  {isNewCategoryMode ? (isTr ? "Listeden" : "List") : isTr ? "+ Yeni" : "+ New"}
                </button>
              )}
            </div>
            {isNewCategoryMode || categoriesList.length === 0 ? (
              <input
                type="text"
                name="category"
                placeholder={isTr ? (isBookstore ? "örn: Edebiyat" : "Kategori") : "Category"}
                className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                value={selectedCategory}
                onChange={(e) => handleCategoryTextChange(e.target.value)}
              />
            ) : (
              <select
                name="category"
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
              >
                <option value="">{isTr ? "-- Kategorisiz --" : "-- Uncategorized --"}</option>
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Alt Kategori */}
          <div className="space-y-0.5">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                {isTr ? "Alt Kategori" : "Sub Category"}
              </label>
              {!isNewCategoryMode &&
                selectedCategory &&
                (subCategoriesMap.get(selectedCategory)?.size || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewSubCategoryMode(!isNewSubCategoryMode);
                      if (isNewSubCategoryMode) setSelectedSubCategory("");
                    }}
                    className="text-[9px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer border-0 outline-none"
                  >
                    {isNewSubCategoryMode ? (isTr ? "Listeden" : "List") : isTr ? "+ Yeni" : "+ New"}
                  </button>
                )}
            </div>
            {isNewSubCategoryMode ||
            isNewCategoryMode ||
            !selectedCategory ||
            (subCategoriesMap.get(selectedCategory)?.size || 0) === 0 ? (
              <input
                type="text"
                name="sub_category"
                placeholder={isTr ? (isBookstore ? "örn: Dünya Klasikleri" : "Alt Kategori") : "Sub Category"}
                className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                value={selectedSubCategory}
                onChange={(e) => handleSubCategoryChange(e.target.value)}
              />
            ) : (
              <select
                name="sub_category"
                value={selectedSubCategory}
                onChange={(e) => handleSubCategoryChange(e.target.value)}
                className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
              >
                <option value="">{isTr ? "-- Alt Kategori --" : "-- Select --"}</option>
                {Array.from(subCategoriesMap.get(selectedCategory) || []).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* ORTAK ÜRÜN & PAZARYERİ NİTELİKLERİ (Renk, Garanti Süresi, Garanti Tipi, Menşei, Materyal) - Sadece shopLP Fiziksel Ürünler */}
        {!isCafeRestaurant &&
          !isPortfolio &&
          !isBookstore &&
          productType !== "service" &&
          (() => {
            const mpObj = parseJsonObjectField(editingProduct?.marketplace_data);
            const mpAttrs = mpObj?.attributes || mpObj?.hepsiburada?.attributes || {};
            const initColor = editingProduct?.color || mpAttrs?.Renk || mpAttrs?.color || "";
            const initWarrantyMonths =
              String(editingProduct?.warranty_months || mpAttrs?.GarantiSuresi || mpAttrs?.warranty_months || "24").replace(
                /[^0-9]/g,
                ""
              ) || "24";
            const initWarrantyType =
              editingProduct?.warranty_type ||
              mpAttrs?.GarantiTipi ||
              mpAttrs?.warranty_type ||
              "Resmi Distribütör Garantili";
            const initOrigin =
              editingProduct?.origin_country || mpAttrs?.Mensei || mpAttrs?.origin_country || "TR";
            const initMaterial = editingProduct?.material || mpAttrs?.Materyal || mpAttrs?.material || "";

            return (
              <div className="pt-1.5 mt-1 border-t border-slate-200/80">
                <div className="flex flex-wrap items-end gap-2">
                  {/* Renk */}
                  <div className="space-y-0.5 w-32 sm:w-36">
                    <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <span>{isTr ? "Renk" : "Color"}</span>
                    </label>
                    <input
                      type="text"
                      name="color"
                      list="common-product-colors"
                      placeholder={isTr ? "örn: Siyah, Beyaz" : "e.g. Black"}
                      defaultValue={initColor}
                      className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                    />
                    <datalist id="common-product-colors">
                      <option value="Siyah" />
                      <option value="Beyaz" />
                      <option value="Gri" />
                      <option value="Gümüş" />
                      <option value="Lacivert" />
                      <option value="Mavi" />
                      <option value="Kırmızı" />
                      <option value="Yeşil" />
                      <option value="Sarı" />
                      <option value="Pembe" />
                      <option value="Mor" />
                      <option value="Kahverengi" />
                      <option value="Bej" />
                      <option value="Altın" />
                      <option value="Antrasit" />
                      <option value="Şeffaf" />
                      <option value="Çok Renkli" />
                    </datalist>
                  </div>

                  {/* Garanti Süresi (Ay) */}
                  <div className="space-y-0.5 w-28 sm:w-32">
                    <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                      {isTr ? "Garanti (Ay)" : "Warranty"}
                    </label>
                    <select
                      name="warranty_months"
                      defaultValue={initWarrantyMonths}
                      className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                    >
                      <option value="24">{isTr ? "24 Ay (2 Yıl)" : "24 Months"}</option>
                      <option value="12">{isTr ? "12 Ay (1 Yıl)" : "12 Months"}</option>
                      <option value="36">{isTr ? "36 Ay (3 Yıl)" : "36 Months"}</option>
                      <option value="48">{isTr ? "48 Ay (4 Yıl)" : "48 Months"}</option>
                      <option value="60">{isTr ? "60 Ay (5 Yıl)" : "60 Months"}</option>
                      <option value="6">{isTr ? "6 Ay" : "6 Months"}</option>
                      <option value="0">{isTr ? "Garantisiz (0)" : "No Warranty"}</option>
                    </select>
                  </div>

                  {/* Garanti Tipi */}
                  <div className="space-y-0.5 w-44 sm:w-48">
                    <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                      {isTr ? "Garanti Tipi" : "Warranty Type"}
                    </label>
                    <select
                      name="warranty_type"
                      defaultValue={initWarrantyType}
                      className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                    >
                      <option value="Resmi Distribütör Garantili">
                        {isTr ? "Resmi Distribütör Garantili" : "Official Distributor"}
                      </option>
                      <option value="İthalatçı Garantili">
                        {isTr ? "İthalatçı Garantili" : "Importer Warranty"}
                      </option>
                      <option value="Üretici Garantili">
                        {isTr ? "Üretici Garantili" : "Manufacturer Warranty"}
                      </option>
                      <option value="Garantisiz">{isTr ? "Garantisiz" : "No Warranty"}</option>
                    </select>
                  </div>

                  {/* Menşei Ülke */}
                  <div className="space-y-0.5 w-28 sm:w-32">
                    <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                      {isTr ? "Menşei" : "Origin"}
                    </label>
                    <select
                      name="origin_country"
                      defaultValue={initOrigin}
                      className="w-full px-2 py-0.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none cursor-pointer"
                    >
                      <option value="TR">{isTr ? "TR (Türkiye)" : "TR (Turkey)"}</option>
                      <option value="CN">{isTr ? "CN (Çin)" : "CN (China)"}</option>
                      <option value="DE">{isTr ? "DE (Almanya)" : "DE (Germany)"}</option>
                      <option value="US">{isTr ? "US (ABD)" : "US (USA)"}</option>
                      <option value="KR">{isTr ? "KR (G. Kore)" : "KR (S. Korea)"}</option>
                      <option value="JP">{isTr ? "JP (Japonya)" : "JP (Japan)"}</option>
                      <option value="TW">{isTr ? "TW (Tayvan)" : "TW (Taiwan)"}</option>
                      <option value="VN">{isTr ? "VN (Vietnam)" : "VN (Vietnam)"}</option>
                      <option value="IT">{isTr ? "IT (İtalya)" : "IT (Italy)"}</option>
                      <option value="FR">{isTr ? "FR (Fransa)" : "FR (France)"}</option>
                      <option value="GB">{isTr ? "GB (İngiltere)" : "GB (UK)"}</option>
                    </select>
                  </div>

                  {/* Materyal / Malzeme */}
                  <div className="space-y-0.5 flex-1 min-w-[130px] max-w-[200px]">
                    <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                      {isTr ? "Materyal" : "Material"}
                    </label>
                    <input
                      type="text"
                      name="material"
                      list="common-product-materials"
                      placeholder={isTr ? "örn: Metal, Plastik" : "e.g. Metal"}
                      defaultValue={initMaterial}
                      className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                    />
                    <datalist id="common-product-materials">
                      <option value="Plastik" />
                      <option value="Metal" />
                      <option value="Alüminyum" />
                      <option value="Çelik" />
                      <option value="Paslanmaz Çelik" />
                      <option value="Ahşap" />
                      <option value="Cam" />
                      <option value="Silikon" />
                      <option value="Deri" />
                      <option value="Suni Deri" />
                      <option value="Pamuk" />
                      <option value="Polyester" />
                      <option value="Seramik" />
                    </datalist>
                  </div>
                </div>
              </div>
            );
          })()}
      </div>

      {/* 2. BOOKSTORE ÖZEL NİTELİKLERİ (HAFTANIN ESERİ + 4x2 SPECS + SPOT/ÖDÜLLER) */}
      {isBookstore && (
        <div className="order-6 lg:order-none">
          <BookstoreSectorSpecs
            editingProduct={editingProduct}
            isTr={isTr}
            branding={branding}
            selectedBookBadges={selectedBookBadges}
            setSelectedBookBadges={setSelectedBookBadges}
          />
        </div>
      )}

      {/* 3. AÇIKLAMA / ARKA KAPAK YAZISI */}
      <div className="order-7 lg:order-none p-2.5 bg-slate-50/90 rounded-xl border border-slate-200 space-y-1.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-1 gap-2 flex-wrap">
          <label className="text-[10px] font-medium text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
            <span>
              {isBookstore
                ? isTr
                  ? "Arka Kapak Tanıtım Yazısı"
                  : "Book Synopsis"
                : isTr
                ? "Ürün Açıklaması"
                : "Product Description"}
            </span>
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={generatingAiDesc}
              onClick={handleGenerateProductAiDesc}
              className="text-[10px] font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white flex items-center gap-1 px-2 py-0.5 rounded-md shadow-2xs transition-all cursor-pointer disabled:opacity-60"
              title={
                isCafeRestaurant
                  ? isTr
                    ? "Gemini ile menü açıklaması ve kalori/besin değerlerini otomatik tahmin et"
                    : "Auto-generate menu description & nutrition"
                  : isTr
                  ? "Gemini ile SEO ve Pazaryeri uyumlu profesyonel ürün açıklaması üret"
                  : "Auto-generate SEO & marketplace description"
              }
            >
              {generatingAiDesc ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>
                {generatingAiDesc
                  ? isTr
                    ? "Üretiliyor..."
                    : "Generating..."
                  : isCafeRestaurant
                  ? isTr
                    ? "✨ Menü & Besin Değeri Üret (AI)"
                    : "✨ Menu & Nutrition (AI)"
                  : isTr
                  ? "✨ Gemini ile Otomatik Yaz"
                  : "✨ Auto-Write with AI"}
              </span>
            </button>
          </div>
        </div>
        <textarea
          name="description"
          rows={5}
          placeholder={
            isBookstore
              ? isTr
                ? "Arka kapak tanıtım yazısı veya eser özeti..."
                : "Book synopsis..."
              : isTr
              ? "Ürün özellikleri, teknik detaylar ve vitrin açıklaması..."
              : "Detailed product specifications and description..."
          }
          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/10 transition-all font-normal text-slate-900 text-xs sm:text-sm shadow-2xs resize-y outline-none leading-relaxed min-h-[110px] max-h-[520px]"
          defaultValue={editingProduct?.description || ""}
        />
      </div>

      {/* 3b. [EN] İNGİLİZCE VİTRİN ÇEVİRİSİ (Sadece çoklu dil aktif mağazalarda görünür) */}
      {isMultilangEnabled && (
        <div className="order-7 lg:order-none p-2.5 bg-indigo-50/40 rounded-xl border border-indigo-200/80 space-y-2">
          <input type="hidden" name="translation_en_name" value={enName} />
          <input type="hidden" name="translation_en_description" value={enDescription} />
          <input type="hidden" name="translation_en_category" value={enCategory} />
          <input type="hidden" name="translation_en_sub_category" value={enSubCategory} />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowEnTranslationPanel(!showEnTranslationPanel)}
              className="text-[10px] font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                {isTr
                  ? "[EN] İngilizce Vitrin Çevirisi (Opsiyonel)"
                  : "[EN] English Storefront Translation"}
              </span>
              {(enName || enDescription) && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold normal-case">
                  {isTr ? "Hazır" : "Ready"}
                </span>
              )}
              {showEnTranslationPanel ? (
                <ChevronUp className="w-3 h-3 text-slate-500" />
              ) : (
                <ChevronDown className="w-3 h-3 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              disabled={translatingSingleProduct}
              onClick={handleTranslateSingleProduct}
              className="text-[10px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1 px-2 py-0.5 rounded-md shadow-2xs transition-all cursor-pointer disabled:opacity-60"
            >
              {translatingSingleProduct ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>
                {translatingSingleProduct
                  ? isTr
                    ? "Çevriliyor..."
                    : "Translating..."
                  : isTr
                  ? "✨ 1 Tıkla İngilizceye Çevir"
                  : "✨ Translate to English"}
              </span>
            </button>
          </div>

          {showEnTranslationPanel && (
            <div className="space-y-2 pt-1.5 border-t border-indigo-200/70">
              <div className="space-y-0.5">
                <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                  {isTr ? "İngilizce Ürün Adı (Name EN)" : "English Product Name"}
                </label>
                <input
                  type="text"
                  value={enName}
                  onChange={(e) => setEnName(e.target.value)}
                  placeholder={isTr ? "örn: Handmade Genuine Leather Shoulder Bag" : "English product title..."}
                  className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-medium text-slate-900 text-xs h-7.5 shadow-2xs outline-none"
                />
              </div>
              <div className="space-y-0.5">
                <label className="text-[10px] font-medium text-slate-700 uppercase tracking-wider">
                  {isTr ? "İngilizce Açıklama (Description EN)" : "English Description"}
                </label>
                <textarea
                  rows={3}
                  value={enDescription}
                  onChange={(e) => setEnDescription(e.target.value)}
                  placeholder={
                    isTr ? "İngilizce vitrinde gösterilecek ürün açıklaması..." : "English product description..."
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:border-indigo-600 font-normal text-slate-900 text-xs shadow-2xs resize-y outline-none leading-relaxed"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
