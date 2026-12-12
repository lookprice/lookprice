import { MarketplaceAttribute, MARKETPLACE_ORIGIN_COUNTRIES, normalizeCategoryText } from "./types";
import { HEPSIBURADA_DEFAULT_CATEGORIES } from "./hepsiburadaCategories";
import {
  TRENDYOL_DEFAULT_CATEGORIES,
  AMAZON_DEFAULT_CATEGORIES,
  N11_DEFAULT_CATEGORIES,
  PAZARAMA_DEFAULT_CATEGORIES,
} from "./otherCategories";

// Common Category Attribute Definitions (by sector & product category keywords)
export const COMMON_MARKETPLACE_ATTRIBUTES: Record<string, MarketplaceAttribute[]> = {
  laptop_bags: [
    { id: "Marka", name: "Marka (Brand)", description: "Çanta veya kılıf üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "EkranBoyutu", name: "Uyumlu Ekran Boyutu (İnç)", description: "Laptop / tablet ekran boyutu desteği", mandatory: true, type: "select", values: ["15.6 inç", "16 inç", "13.3 inç", "14 inç", "17.3 inç", "11 - 12.9 inç", "Evrensel / Tüm Boyutlar"], defaultValue: "15.6 inç" },
    { id: "CantaTipi", name: "Çanta & Kılıf Türü", description: "Taşıma tipi veya form faktörü", mandatory: true, type: "select", values: ["Sırt Çantası", "Omuz / El Çantası", "Evrak Çantası", "Kılıf / Sleeve", "Sert Kapak / Hardcase"], defaultValue: "Sırt Çantası" },
    { id: "Renk", name: "Renk (Color)", description: "Çanta ana rengi", mandatory: true, type: "select", values: ["Siyah", "Gri", "Koyu Gri / Antrasit", "Lacivert", "Mavi", "Haki / Yeşil", "Kahverengi", "Kırmızı", "Pembe"], defaultValue: "Siyah" },
    { id: "Malzeme", name: "Malzeme & Su Geçirmezlik", description: "Dış yüzey materyali", mandatory: false, type: "select", values: ["Su Geçirmez Polyester", "Su İtici Kumaş", "Deri / Suni Deri", "Neopren", "Kanvas / Keten"], defaultValue: "Su Geçirmez Polyester" },
    { id: "BolmeSayisi", name: "Bölme Sayısı", description: "Göz ve cep sayısı", mandatory: false, type: "select", values: ["1 Bölmeli", "2 Bölmeli", "3 Bölmeli", "4+ Bölmeli"], defaultValue: "2 Bölmeli" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  presenter_remote: [
    { id: "Marka", name: "Marka (Brand)", description: "Presenter markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "BaglantiTipi", name: "Bağlantı Tipi / Alıcı", description: "Kablosuz bağlantı türü", mandatory: true, type: "select", values: ["2.4 GHz USB Alıcı", "Bluetooth", "2.4 GHz + Bluetooth (Çift Mod)"], defaultValue: "2.4 GHz USB Alıcı" },
    { id: "LazerRengi", name: "Lazer Işık Rengi", description: "Lazer işaretçi rengi", mandatory: false, type: "select", values: ["Kırmızı Lazer", "Yeşil Lazer", "Sanal / Ekran Üstü Lazer", "Lazer Yok"], defaultValue: "Kırmızı Lazer" },
    { id: "Menzil", name: "Kablosuz Kullanım Menzili", description: "Maksimum kapsama alanı", mandatory: false, type: "select", values: ["10 Metre", "15 Metre", "20 Metre", "30 Metre", "50+ Metre"], defaultValue: "15 Metre" },
    { id: "PilTipi", name: "Pil Türü / Güç Kaynağı", description: "Çalışma gücü", mandatory: false, type: "select", values: ["AAA İnce Pil", "Şarj Edilebilir Dahili Batarya (Type-C)", "AA Kalem Pil"], defaultValue: "AAA İnce Pil" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Gri", "Gümüş", "Beyaz"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  photography_camera: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün veya aksesuar markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UrunTipi", name: "Aksesuar & Ürün Türü", description: "Kategori tipi", mandatory: true, type: "select", values: ["Tripod & Monopod", "Kamera Çantası & Kılıfı", "Lens & Filtre", "Tepe Flaş & Stüdyo Işığı", "Gimbal & Sabitleyici", "Aksiyon Kamera Aksesuarı", "Fotoğraf Makinesi"], defaultValue: "Tripod & Monopod" },
    { id: "UyumluMarkaModel", name: "Uyumlu Kamera / Cihaz Markası", description: "Uyumlu cihaz türü veya markası", mandatory: false, type: "select", values: ["Evrensel (Tüm Kameralar)", "Canon", "Nikon", "Sony", "Fujifilm", "Panasonic", "GoPro / Aksiyon Kamera", "Akıllı Telefon"], defaultValue: "Evrensel (Tüm Kameralar)" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Gümüş", "Gri", "Kırmızı"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  usb_storage: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası veya üretici", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Kapasite", name: "Kapasite / Hafıza", description: "Depolama kapasitesi", mandatory: true, type: "select", values: ["8 GB", "16 GB", "32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB"], defaultValue: "64 GB" },
    { id: "UsbVersiyonu", name: "USB Versiyonu / Bağlantı", description: "Arayüz standardı", mandatory: true, type: "select", values: ["USB 3.2 Gen 1", "USB 3.1", "USB 3.0", "USB 2.0", "Type-C", "Lightning / OTG"], defaultValue: "USB 3.0" },
    { id: "Mensei", name: "Menşei Ülke (Origin Country)", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Yasal garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36", "60"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  memory_cards: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Kapasite", name: "Kapasite", description: "Kart depolama boyutu", mandatory: true, type: "select", values: ["16 GB", "32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB"], defaultValue: "64 GB" },
    { id: "KartTipi", name: "Kart / Okuyucu Tipi", description: "Hafıza kartı veya okuyucu formatı", mandatory: true, type: "select", values: ["MicroSDXC", "MicroSDHC", "SDHC / SDXC", "CompactFlash", "Type-C Çoklu Okuyucu", "USB 3.0 Okuyucu"], defaultValue: "MicroSDXC" },
    { id: "HizSinifi", name: "Hız Sınıfı", description: "Okuma/Yazma hız standardı", mandatory: false, type: "select", values: ["UHS-I U3 (V30)", "UHS-I U1 (Class 10)", "Class 10", "A1 / A2"], defaultValue: "UHS-I U3 (V30)" },
    { id: "Mensei", name: "Menşei Ülke (Origin Country)", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36", "60"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  ssd_hardware: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Kapasite", name: "Disk Kapasitesi", description: "SSD / Sabit Disk boyutu", mandatory: true, type: "select", values: ["120 GB", "240 GB", "250 GB", "480 GB", "500 GB", "512 GB", "1 TB", "2 TB", "4 TB"], defaultValue: "500 GB" },
    { id: "FormFaktoru", name: "Form Faktörü / Arayüz", description: "Bağlantı arayüzü", mandatory: true, type: "select", values: ["M.2 NVMe (PCIe 4.0)", "M.2 NVMe (PCIe 3.0)", "2.5 inç SATA 3", "Harici Taşınabilir Type-C"], defaultValue: "M.2 NVMe (PCIe 4.0)" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36", "60"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  ram_memory: [
    { id: "Marka", name: "Marka (Brand)", description: "Bellek markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Kapasite", name: "Bellek Kapasitesi (GB)", description: "RAM boyutu", mandatory: true, type: "select", values: ["4 GB", "8 GB", "16 GB", "32 GB", "64 GB (2x32GB)", "128 GB"], defaultValue: "16 GB" },
    { id: "BellekTipi", name: "Bellek Tipi", description: "RAM jenerasyonu", mandatory: true, type: "select", values: ["DDR5", "DDR4", "DDR3", "LPDDR5"], defaultValue: "DDR5" },
    { id: "BellekHizi", name: "Bellek Hızı (MHz)", description: "Çalışma frekansı", mandatory: true, type: "select", values: ["3200 MHz", "3600 MHz", "4800 MHz", "5200 MHz", "5600 MHz", "6000 MHz", "6400 MHz", "7200 MHz"], defaultValue: "6000 MHz" },
    { id: "FormFaktoru", name: "Form Faktörü / Kullanım Alanı", description: "Masaüstü (UDIMM) veya Laptop (SO-DIMM)", mandatory: true, type: "select", values: ["Masaüstü (UDIMM)", "Laptop / Notebook (SO-DIMM)"], defaultValue: "Masaüstü (UDIMM)" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Tayvan" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36", "60", "Ömür Boyu"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  motherboard: [
    { id: "Marka", name: "Marka (Brand)", description: "Anakart markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "SoketTipi", name: "İşlemci Soket Tipi", description: "Uyumlu işlemci soketi", mandatory: true, type: "select", values: ["AMD AM5", "AMD AM4", "Intel LGA1700", "Intel LGA1200", "Intel LGA1851"], defaultValue: "AMD AM5" },
    { id: "YongaSeti", name: "Yonga Seti (Chipset)", description: "Anakart çipseti", mandatory: true, type: "select", values: ["AMD B650", "AMD X670 / X870", "AMD A620", "AMD B550", "Intel Z790", "Intel B760", "Intel H610"], defaultValue: "AMD B650" },
    { id: "FormFaktoru", name: "Form Faktörü", description: "Fiziksel anakart boyutu", mandatory: true, type: "select", values: ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX"], defaultValue: "Micro-ATX" },
    { id: "RamDesteği", name: "RAM Tipi & Kanalı", description: "Desteklenen bellek teknolojisi", mandatory: false, type: "select", values: ["DDR5 (Çift Kanal)", "DDR4 (Çift Kanal)"], defaultValue: "DDR5 (Çift Kanal)" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Tayvan" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "36" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  cpu_processor: [
    { id: "Marka", name: "Marka (Brand)", description: "İşlemci üreticisi", mandatory: true, type: "select", values: ["Intel", "AMD"], defaultValue: "AMD" },
    { id: "IslemciAilesi", name: "İşlemci Ailesi / Serisi", description: "Seri adı", mandatory: true, type: "select", values: ["AMD Ryzen 7", "AMD Ryzen 5", "AMD Ryzen 9", "Intel Core i7", "Intel Core i5", "Intel Core i9", "Intel Core Ultra 7", "Intel Core Ultra 5"], defaultValue: "AMD Ryzen 7" },
    { id: "SoketTipi", name: "Soket Tipi", description: "Anakart bağlantı soketi", mandatory: true, type: "select", values: ["Socket AM5", "Socket AM4", "LGA1700", "LGA1851", "LGA1200"], defaultValue: "Socket AM5" },
    { id: "CekirdekSayisi", name: "Çekirdek Sayısı", description: "Fiziksel çekirdek adedi", mandatory: false, type: "select", values: ["6 Çekirdek", "8 Çekirdek", "12 Çekirdek", "16 Çekirdek", "20 Çekirdek", "24 Çekirdek"], defaultValue: "8 Çekirdek" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Malezya" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "36" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  gpu_graphics_card: [
    { id: "Marka", name: "Marka (Brand)", description: "Ekran kartı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "GpuUreticisi", name: "GPU Chipset Üreticisi", description: "Grafik çip üreticisi", mandatory: true, type: "select", values: ["NVIDIA", "AMD", "Intel"], defaultValue: "NVIDIA" },
    { id: "BellekKapasitesi", name: "VRAM Kapasitesi (GB)", description: "Grafik bellek miktarı", mandatory: true, type: "select", values: ["6 GB", "8 GB", "12 GB", "16 GB", "20 GB", "24 GB"], defaultValue: "12 GB" },
    { id: "BellekTipi", name: "Bellek Tipi", description: "VRAM teknolojisi", mandatory: false, type: "select", values: ["GDDR6X", "GDDR6", "GDDR7"], defaultValue: "GDDR6X" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  monitors_screens: [
    { id: "Marka", name: "Marka (Brand)", description: "Monitör markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "EkranBoyutu", name: "Ekran Boyutu (İnç)", description: "Panel boyutu", mandatory: true, type: "select", values: ["23.8 inç", "24 inç", "27 inç", "31.5 inç / 32 inç", "34 inç Ultrawide", "49 inç"], defaultValue: "27 inç" },
    { id: "YenilemeHizi", name: "Yenileme Hızı (Hz)", description: "Tazeleme frekansı", mandatory: true, type: "select", values: ["60 Hz / 75 Hz", "100 Hz", "144 Hz", "165 Hz / 180 Hz", "240 Hz", "360 Hz+"], defaultValue: "165 Hz / 180 Hz" },
    { id: "Cozunurluk", name: "Çözünürlük Standardı", description: "Ekran çözünürlüğü", mandatory: true, type: "select", values: ["Full HD (1920x1080)", "2K QHD (2560x1440)", "4K UHD (3840x2160)", "UWQHD (3440x1440)"], defaultValue: "2K QHD (2560x1440)" },
    { id: "PanelTipi", name: "Panel Teknolojisi", description: "Ekran paneli türü", mandatory: false, type: "select", values: ["Fast IPS", "OLED / QD-OLED", "VA Panel", "TN Panel"], defaultValue: "Fast IPS" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  keyboards_mice: [
    { id: "Marka", name: "Marka (Brand)", description: "Klavye / Mouse markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "BaglantiTipi", name: "Bağlantı Türü", description: "Kablosuz veya kablolu bağlantı", mandatory: true, type: "select", values: ["2.4 GHz Kablosuz + Bluetooth", "Kablolu USB", "Bluetooth", "Kablolu + Kablosuz (Çift Mod)"], defaultValue: "2.4 GHz Kablosuz + Bluetooth" },
    { id: "UrunTipi", name: "Ürün Türü", description: "Klavye, mouse veya set", mandatory: true, type: "select", values: ["Mouse / Fare", "Mekanik Klavye", "Membran Klavye", "Klavye + Mouse Seti", "Mousepad / Masa Pedi"], defaultValue: "Mouse / Fare" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gri", "Pembe", "Çok Renkli / RGB"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  power_supply_case: [
    { id: "Marka", name: "Marka (Brand)", description: "Kasa / Güç kaynağı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "GucKapasitesi", name: "Güç Kapasitesi (Watt)", description: "PSU watt değeri", mandatory: false, type: "select", values: ["500W", "600W / 650W", "750W", "850W", "1000W+", "Güç Kaynağı Yok (Yalnız Kasa)"], defaultValue: "750W" },
    { id: "Sertifika", name: "80 Plus Verimlilik Sertifikası", description: "Güç sertifikası", mandatory: false, type: "select", values: ["80 Plus Gold", "80 Plus Bronze", "80 Plus Platinum", "Sertifikasız / Standart"], defaultValue: "80 Plus Gold" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36", "60"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  pc_cooling: [
    { id: "Marka", name: "Marka (Brand)", description: "Soğutucu markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "SogutucuTipi", name: "Soğutucu Türü", description: "Sıvı veya hava soğutma", mandatory: true, type: "select", values: ["Sıvı Soğutma (AIO)", "Kule Tipi Hava Soğutma", "Kasa Fanı", "Laptop Soğutucu Stand"], defaultValue: "Sıvı Soğutma (AIO)" },
    { id: "RadyatorBoyutu", name: "Radyatör / Fan Boyutu", description: "Radyatör veya fan boyutu", mandatory: false, type: "select", values: ["240 mm", "360 mm", "120 mm", "140 mm", "280 mm"], defaultValue: "240 mm" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  printers_scanners: [
    { id: "Marka", name: "Marka (Brand)", description: "Yazıcı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "YaziciTipi", name: "Yazıcı Teknolojisi", description: "Baskı teknolojisi", mandatory: true, type: "select", values: ["Tanklı Mürekkep Sistemli", "Lazer (Siyah Beyaz)", "Lazer (Renkli)", "Mürekkep Püskürtmeli (Kartuşlu)", "Barkod & Etiket Yazıcı"], defaultValue: "Tanklı Mürekkep Sistemli" },
    { id: "Islev", name: "Fonksiyon / İşlev", description: "Yazıcı özellikleri", mandatory: true, type: "select", values: ["Çok Fonksiyonlu (Yazıcı+Tarayıcı+Fotokopi)", "Tek Fonksiyonlu (Yalnız Yazıcı)"], defaultValue: "Çok Fonksiyonlu (Yazıcı+Tarayıcı+Fotokopi)" },
    { id: "Baglanti", name: "Bağlantı Özelliği", description: "Kablosuz veya USB", mandatory: false, type: "select", values: ["Wi-Fi + USB", "Wi-Fi + Ethernet + USB", "Yalnızca USB"], defaultValue: "Wi-Fi + USB" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Filipinler" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  network_router: [
    { id: "Marka", name: "Marka (Brand)", description: "Ağ cihazı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "CihazTipi", name: "Ağ Cihazı Türü", description: "Ağ ekipmanı türü", mandatory: true, type: "select", values: ["Wi-Fi Router", "VDSL2 / ADSL2+ Modem", "Mesh Wi-Fi Sistemi", "Masaüstü / Gigabit Switch", "Menzil Genişletici (Range Extender)"], defaultValue: "Wi-Fi Router" },
    { id: "WifiStandardi", name: "Wi-Fi Standardı", description: "Kablosuz hız standardı", mandatory: false, type: "select", values: ["Wi-Fi 6 (802.11ax)", "Wi-Fi 6E / Wi-Fi 7", "Wi-Fi 5 (802.11ac)", "Wi-Fi 4 (802.11n)"], defaultValue: "Wi-Fi 6 (802.11ax)" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "36" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  network_wifi_adapter: [
    { id: "Marka", name: "Marka (Brand)", description: "Wi-Fi Adaptör / Ağ Kartı üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "CihazTipi", name: "Adaptör Türü", description: "Ağ adaptör tipi ve form faktörü", mandatory: true, type: "select", values: ["USB Wi-Fi Adaptör (Nano / Antensiz)", "USB Wi-Fi Adaptör (Yüksek Kazançlı Antenli)", "PCI-e Wi-Fi + Bluetooth Ağ Kartı", "USB Bluetooth Adaptör (Dongle)", "USB to RJ45 Ethernet Dönüştürücü Adaptör"], defaultValue: "USB Wi-Fi Adaptör (Yüksek Kazançlı Antenli)" },
    { id: "WifiStandardi", name: "Wi-Fi Standardı & Hız", description: "Kablosuz hız ve bağlantı standardı", mandatory: true, type: "select", values: ["Wi-Fi 6 (802.11ax) 1800/2400 Mbps", "Wi-Fi 5 (802.11ac) AC1200 / AC1300 Çift Bant", "Wi-Fi 5 (802.11ac) AC600 / AC650 Çift Bant", "Wi-Fi 4 (802.11n) N300 (300 Mbps)", "Wi-Fi 4 (802.11n) N150 (150 Mbps)", "Gigabit 1000 Mbps RJ45 Ethernet"], defaultValue: "Wi-Fi 5 (802.11ac) AC1200 / AC1300 Çift Bant" },
    { id: "FrekansBandi", name: "Frekans Bandı", description: "Kablosuz frekans desteği", mandatory: true, type: "select", values: ["Çift Bant (Dual Band 2.4 GHz & 5 GHz)", "Tek Bant (2.4 GHz)", "Üç Bant (Tri-Band 2.4 / 5 / 6 GHz)"], defaultValue: "Çift Bant (Dual Band 2.4 GHz & 5 GHz)" },
    { id: "BaglantiArabirimi", name: "Bağlantı Arayüzü", description: "Bilgisayara bağlantı portu", mandatory: true, type: "select", values: ["USB 3.0 / 3.2", "USB 2.0", "Type-C (USB-C)", "PCI Express x1"], defaultValue: "USB 3.0 / 3.2" },
    { id: "AntenYapisi", name: "Anten Yapısı", description: "Anten özellikleri", mandatory: false, type: "select", values: ["Harici Yüksek Kazançlı Anten (High Gain)", "Çift Harici Anten", "Dahili Entegre Nano Anten"], defaultValue: "Harici Yüksek Kazançlı Anten (High Gain)" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  phone_accessories: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UyumluMarka", name: "Uyumlu Telefon Markası", description: "Aksesuarın uyumlu olduğu telefon markası", mandatory: false, type: "select", values: ["Apple iPhone", "Samsung", "Xiaomi", "Huawei", "Oppo", "Evrensel (Tüm Markalar)"], defaultValue: "Apple iPhone" },
    { id: "UyumluModel", name: "Uyumlu Model", description: "Uyumlu telefon model adı (Örn: iPhone 15 Pro, S24)", mandatory: false, type: "text", placeholder: "Örn: iPhone 15 Pro / Galaxy S24" },
    { id: "BaglantiTipi", name: "Bağlantı / Şarj Tipi", description: "Kablo / adaptör çıkışı", mandatory: false, type: "select", values: ["Type-C", "Lightning", "Micro USB", "Kablosuz (MagSafe / Qi)", "Yok"], defaultValue: "Type-C" },
    { id: "GucWatt", name: "Güç Çıkışı (Watt)", description: "Şarj adaptörü veya kablo kapasitesi", mandatory: false, type: "select", values: ["20W", "25W", "30W", "45W", "65W", "100W", "Yok"], defaultValue: "20W" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Şeffaf", "Mavi", "Mor", "Yeşil", "Gri", "Gümüş", "Gold", "Pembe"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  tablet_devices: [
    { id: "Marka", name: "Marka (Brand)", description: "Tablet üretici markası", mandatory: true, type: "select", values: ["Apple", "Samsung", "Lenovo", "Xiaomi", "Huawei", "TCL", "Honor", "Casper", "Reeder", "Diğer"], defaultValue: "Apple" },
    { id: "EkranBoyutu", name: "Ekran Boyutu (İnç)", description: "Tablet ekran boyutu", mandatory: true, type: "select", values: ["10.1 inç", "10.9 inç / 11 inç", "12.9 inç / 13 inç", "8.7 inç / 8 inç", "12.4 inç"], defaultValue: "10.9 inç / 11 inç" },
    { id: "DahiliHafiza", name: "Dahili Hafıza / Depolama", description: "Tablet depolama kapasitesi", mandatory: true, type: "select", values: ["32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB"], defaultValue: "128 GB" },
    { id: "RamKapasitesi", name: "RAM Kapasitesi (GB)", description: "Bellek miktarı", mandatory: true, type: "select", values: ["3 GB", "4 GB", "6 GB", "8 GB", "12 GB", "16 GB"], defaultValue: "8 GB" },
    { id: "IsletimSistemi", name: "İşletim Sistemi", description: "Tablet yazılım altyapısı", mandatory: true, type: "select", values: ["iPadOS", "Android", "Windows 11", "HarmonyOS"], defaultValue: "iPadOS" },
    { id: "HagBaglanti", name: "Hücresel Bağlantı (SIM)", description: "SIM kart veya 4G/5G desteği", mandatory: false, type: "select", values: ["Yalnızca Wi-Fi", "Wi-Fi + Cellular (SIM Kartlı)"], defaultValue: "Yalnızca Wi-Fi" },
    { id: "Renk", name: "Renk (Color)", description: "Tablet rengi", mandatory: true, type: "select", values: ["Uzay Grisi", "Gümüş", "Siyah", "Koyu Gri", "Mavi", "Pembe", "Altın / Gold", "Yeşil"], defaultValue: "Uzay Grisi" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Yasal garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  notebook_adapters: [
    { id: "Marka", name: "Marka (Brand)", description: "Adaptör üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UyumluMarka", name: "Uyumlu Notebook Markası", description: "Adaptörün uyumlu olduğu bilgisayar markası", mandatory: true, type: "select", values: ["Dell", "Asus", "HP", "Lenovo", "Apple Macbook", "Acer", "Monster", "Casper", "Toshiba", "Samsung", "Evrensel / Tüm Markalar"], defaultValue: "Dell" },
    { id: "GucWatt", name: "Güç Çıkışı (Watt)", description: "Adaptör gücü", mandatory: true, type: "select", values: ["45W", "65W", "90W", "120W", "130W", "180W", "230W", "240W", "300W", "100W Type-C", "65W Type-C"], defaultValue: "65W" },
    { id: "VoltajV", name: "Çıkış Voltajı (V)", description: "Gerilim değeri", mandatory: true, type: "select", values: ["19.5V", "19V", "20V", "18.5V", "12V", "5V - 20V (Type-C PD)"], defaultValue: "19.5V" },
    { id: "AkımAmper", name: "Çıkış Akımı (Amper)", description: "Akım gücü", mandatory: false, type: "select", values: ["3.34A", "3.42A", "4.62A", "4.74A", "2.25A", "3.25A", "6.15A", "9.23A", "11.8A"], defaultValue: "3.34A" },
    { id: "Uckonnektor", name: "Konnektor / Uç Tipi", description: "Adaptör soket ucu", mandatory: false, type: "select", values: ["Dell 7.4x5.0mm İğneli Uç", "Dell 4.5x3.0mm Mavi Uç", "Type-C (USB-C PD)", "Lenovo Square (Dikdörtgen)", "Standart 5.5x2.5mm", "Asus 4.0x1.35mm", "HP 4.5x3.0mm Mavi Uç"], defaultValue: "Dell 4.5x3.0mm Mavi Uç" },
    { id: "Renk", name: "Renk (Color)", description: "Adaptör rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  usb_hub_adapters: [
    { id: "Marka", name: "Marka (Brand)", description: "USB Hub veya dönüştürücü üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "GirisArabirimi", name: "Giriş Arayüzü / Erkek Uç", description: "Cihaza takılan erkek uç", mandatory: true, type: "select", values: ["Type-C (USB-C)", "USB 3.0 (USB-A)", "Thunderbolt 3 / 4", "Lightning"], defaultValue: "Type-C (USB-C)" },
    { id: "PortSayisi", name: "Çıkış / Port Sayısı", description: "Çoklayıcı toplam port sayısı", mandatory: true, type: "select", values: ["4 Port", "5 in 1", "6 in 1", "7 in 1", "8 in 1", "10 in 1", "11+ in 1"], defaultValue: "4 Port" },
    { id: "CikisPortlari", name: "Desteklenen Çıkışlar", description: "Hub üzerindeki konnektör tipleri", mandatory: false, type: "select", values: ["4 x USB 3.0 / USB 2.0", "HDMI + USB 3.0 + Type-C PD", "HDMI + RJ45 Ethernet + USB 3.0 + SD/TF", "VGA + HDMI + USB 3.0", "USB 3.0 + Type-C"], defaultValue: "4 x USB 3.0 / USB 2.0" },
    { id: "HDMIDestegi", name: "Görüntü Çıkışı Desteği", description: "HDMI veya DisplayPort çözünürlüğü", mandatory: false, type: "select", values: ["4K @ 60Hz", "4K @ 30Hz", "1080p Full HD", "Görüntü Çıkışı Yok"], defaultValue: "Görüntü Çıkışı Yok" },
    { id: "GucPD", name: "USB Type-C PD Şarj Desteği", description: "Power Delivery şarj kapasitesi", mandatory: false, type: "select", values: ["100W PD Şarj", "87W PD Şarj", "60W PD Şarj", "Şarj Desteği Yok"], defaultValue: "Şarj Desteği Yok" },
    { id: "GovdeMalzemesi", name: "Gövde Malzemesi", description: "Kasa ve ısı dağıtım malzemesi", mandatory: false, type: "select", values: ["Alüminyum Alaşım", "ABS Isıya Dayanıklı Plastik"], defaultValue: "Alüminyum Alaşım" },
    { id: "Renk", name: "Renk (Color)", description: "Cihaz rengi", mandatory: true, type: "select", values: ["Uzay Grisi / Antrasit", "Gümüş", "Siyah"], defaultValue: "Uzay Grisi / Antrasit" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  cables_converters: [
    { id: "Marka", name: "Marka (Brand)", description: "Kablo / adaptör markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "KabloTipi", name: "Kablo / Bağlantı Türü", description: "Kablo fonksiyonu", mandatory: true, type: "select", values: ["HDMI Kablo", "DisplayPort Kablo", "Type-C - HDMI Dönüştürücü Kablo", "VGA Kablo", "Ethernet Cat6 / Cat7", "USB Extension / Uzatma", "Aux 3.5mm Ses Kablosu", "Güç / SATA Kablosu"], defaultValue: "HDMI Kablo" },
    { id: "Uzunluk", name: "Kablo Uzunluğu", description: "Kablo boyu", mandatory: true, type: "select", values: ["0.5 Metre", "1 Metre", "1.5 Metre", "2 Metre", "3 Metre", "5 Metre", "10 Metre"], defaultValue: "1.5 Metre" },
    { id: "KonnektorUclari", name: "Konnektör Uçları", description: "Giriş ve çıkış konnektörleri", mandatory: false, type: "select", values: ["Erkek - Erkek (Male to Male)", "Erkek - Dişi (Male to Female)", "Dişi - Dişi (Female to Female)"], defaultValue: "Erkek - Erkek (Male to Male)" },
    { id: "Kaplama", name: "Kablo Kaplaması / Örgü", description: "Dış koruma malzemesi", mandatory: false, type: "select", values: ["Örgülü Kumaş / Naylon", "PVC / Standart", "Altın Kaplama Uçlu (Gold Plated)"], defaultValue: "Örgülü Kumaş / Naylon" },
    { id: "Renk", name: "Renk (Color)", description: "Kablo rengi", mandatory: true, type: "select", values: ["Siyah", "Gri", "Gümüş", "Kırmızı", "Mavi", "Beyaz"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  audio_headphone: [
    { id: "Marka", name: "Marka (Brand)", description: "Kulaklık markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "KulaklikTipi", name: "Kulaklık Türü", description: "Form faktörü", mandatory: true, type: "select", values: ["TWS Tam Kablosuz Kulakiçi", "Kulaküstü Bluetooth (ANC)", "Kablolu Kulakiçi", "Gaming Oyuncu Kulaklığı"], defaultValue: "TWS Tam Kablosuz Kulakiçi" },
    { id: "BluetoothSurumu", name: "Bluetooth Versiyonu", description: "Kablosuz bağlantı sürümü", mandatory: false, type: "select", values: ["Bluetooth 5.4", "Bluetooth 5.3", "Bluetooth 5.2", "Bluetooth 5.0", "Kablolu"], defaultValue: "Bluetooth 5.3" },
    { id: "GurultuEngelleme", name: "Aktif Gürültü Engelleme (ANC)", description: "ANC özelliği", mandatory: false, type: "select", values: ["Var (ANC)", "Yok / Pasif Yalıtım"], defaultValue: "Yok / Pasif Yalıtım" },
    { id: "Renk", name: "Renk", description: "Kulaklık rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gri", "Mavi", "Bej", "Pembe"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  smartwatch: [
    { id: "Marka", name: "Marka (Brand)", description: "Akıllı saat markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "EkranBoyutu", name: "Ekran Boyutu / Tipi", description: "Ekran özellikleri", mandatory: false, type: "select", values: ["1.96 inç AMOLED", "1.75 inç AMOLED", "1.69 inç IPS", "1.4 inç Yuvarlak", "1.83 inç HD"], defaultValue: "1.96 inç AMOLED" },
    { id: "UyumluSistem", name: "Uyumlu İşletim Sistemi", description: "Bağlantı desteği", mandatory: true, type: "select", values: ["Android & iOS (Evrensel)", "Yalnızca iOS (Apple)", "Yalnızca Android"], defaultValue: "Android & iOS (Evrensel)" },
    { id: "KordonRengi", name: "Kordon / Kasa Rengi", description: "Renk", mandatory: true, type: "select", values: ["Siyah", "Gümüş", "Gri", "Turuncu", "Lacivert", "Gold", "Pembe"], defaultValue: "Siyah" },
    { id: "SuGecirmezlik", name: "Suya Dayanıklılık", description: "Su koruma sertifikası", mandatory: false, type: "select", values: ["IP68", "IP67", "5 ATM", "Suya Dayanıklı Değil"], defaultValue: "IP68" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  apparel: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürünün tescilli markası veya üretici", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Beden", name: "Beden / Numara (Size)", description: "Kıyafet veya ayakkabı bedeni", mandatory: true, type: "select", values: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "Standart", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45"], defaultValue: "M" },
    { id: "Renk", name: "Renk (Color)", description: "Ana ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gri", "Lacivert", "Mavi", "Kırmızı", "Yeşil", "Sarı", "Bej", "Kahverengi", "Çok Renkli"], defaultValue: "Siyah" },
    { id: "Cinsiyet", name: "Cinsiyet (Gender)", description: "Hedef kitle cinsiyeti", mandatory: true, type: "select", values: ["Erkek", "Kadın", "Unisex", "Kız Çocuk", "Erkek Çocuk", "Bebek"], defaultValue: "Unisex" },
    { id: "Materyal", name: "Materyal / Kumaş (Material)", description: "Kumaş veya malzeme türü", mandatory: false, type: "select", values: ["%100 Pamuk", "Pamuk & Polyester", "Keten", "Kot / Denim", "Deri / Suni Deri", "Polyester", "Triko / Yün"], defaultValue: "%100 Pamuk" },
    { id: "Mensei", name: "Menşei (Origin Country)", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Tüketici garanti süresi", mandatory: true, type: "select", values: ["6", "12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "10" }
  ],
  electronics: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürünün üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Model", name: "Model Kodu", description: "Cihaz veya parça model adı", mandatory: false, type: "text", defaultValue: "$product.model" },
    { id: "Renk", name: "Renk (Color)", description: "Cihaz veya kılıf rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gümüş", "Uzay Grisi", "Mavi", "Kırmızı", "Şeffaf"], defaultValue: "Siyah" },
    { id: "UyumluMarka", name: "Uyumlu Cihaz / Marka", description: "Aksesuarın uyumlu olduğu telefon/cihaz", mandatory: false, type: "text", defaultValue: "Evrensel" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Yasal garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36", "60"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  webcam_camera: [
    { id: "Marka", name: "Marka (Brand)", description: "Web kamerası üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Cozunurluk", name: "Video Çözünürlüğü", description: "Kamera görüntü kalitesi", mandatory: true, type: "select", values: ["1080p Full HD (1920x1080)", "2K QHD (2560x1440)", "4K Ultra HD", "720p HD"], defaultValue: "1080p Full HD (1920x1080)" },
    { id: "KareHizi", name: "Kare Hızı (FPS)", description: "Saniyedeki kare sayısı", mandatory: true, type: "select", values: ["60 FPS", "30 FPS"], defaultValue: "30 FPS" },
    { id: "Mikrofon", name: "Dahili Mikrofon", description: "Ses kaydı ve gürültü engelleme", mandatory: true, type: "select", values: ["Çift Gürültü Önleyici Mikrofon (Stereo)", "Dahili Mikrofonlu (Mono)", "Mikrofonsuz"], defaultValue: "Dahili Mikrofonlu (Mono)" },
    { id: "Odaklama", name: "Odaklama Tipi", description: "Netleme mekanizması", mandatory: false, type: "select", values: ["Otomatik Odaklama (Auto-Focus)", "Sabit Odak (Fixed Focus)"], defaultValue: "Otomatik Odaklama (Auto-Focus)" },
    { id: "Baglanti", name: "Bağlantı Arayüzü", description: "Bilgisayar bağlantı portu", mandatory: true, type: "select", values: ["USB 2.0 / 3.0 Tak-Çalıştır", "Type-C (USB-C)"], defaultValue: "USB 2.0 / 3.0 Tak-Çalıştır" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  power_strip_socket: [
    { id: "Marka", name: "Marka (Brand)", description: "Priz / elektrik ekipmanı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "PrizSayisi", name: "Priz / Yuva Sayısı", description: "Toplam AC priz çıkışı", mandatory: true, type: "select", values: ["Tekli (1 Priz)", "2'li Grup Priz", "3'lü Grup Priz", "4'lü Grup Priz", "5'li Grup Priz", "6'lı Grup Priz", "8+ Çoklu Priz"], defaultValue: "3'lü Grup Priz" },
    { id: "KabloUzunlugu", name: "Kablo Uzunluğu", description: "Hat kablo boyu", mandatory: true, type: "select", values: ["Kablosuz (Fiş Priz)", "1.5 Metre", "2 Metre", "3 Metre", "5 Metre", "10 Metre"], defaultValue: "2 Metre" },
    { id: "AkimKoruma", name: "Akım & Yıldırım Koruması", description: "Yüksek voltaj koruma özelliği", mandatory: true, type: "select", values: ["Akım Korumalı (Surge Protection)", "Standart Topraklı Çocuk Korumalı"], defaultValue: "Akım Korumalı (Surge Protection)" },
    { id: "UsbCikisi", name: "USB / Type-C Şarj Portu", description: "Dahili USB şarj çıkışı", mandatory: false, type: "select", values: ["USB-A + Type-C PD Girişli", "USB Şarj Girişli", "Yok (Yalnızca AC Priz)"], defaultValue: "Yok (Yalnızca AC Priz)" },
    { id: "Anahtar", name: "Açma / Kapama Anahtarı", description: "Güç kesme düğmesi", mandatory: false, type: "select", values: ["Anahtarlı (On/Off Butonlu)", "Anahtarsız"], defaultValue: "Anahtarlı (On/Off Butonlu)" },
    { id: "Renk", name: "Renk (Color)", description: "Gövde rengi", mandatory: true, type: "select", values: ["Beyaz", "Siyah", "Gri"], defaultValue: "Beyaz" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  stylus_pen: [
    { id: "Marka", name: "Marka (Brand)", description: "Dokunmatik kalem üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UyumluCihaz", name: "Uyumlu Cihaz / Ekosistem", description: "Çalıştığı tablet veya ekran teknolojisi", mandatory: true, type: "select", values: ["Apple iPad (Avuç İçi Reddetmeli / Palm Rejection)", "Tüm Dokunmatik Ekranlar (Üniversal Kapasitif)", "Samsung Galaxy Tab Serisi", "Grafik Çizim Tableti"], defaultValue: "Apple iPad (Avuç İçi Reddetmeli / Palm Rejection)" },
    { id: "BaglantiSarj", name: "Şarj & Çalışma Tipi", description: "Güç ve bağlantı yapısı", mandatory: true, type: "select", values: ["Type-C Şarjlı (Aktif Stylus)", "Manyetik Kablosuz Şarjlı", "Pilsiz / Pasif Kapasitif"], defaultValue: "Type-C Şarjlı (Aktif Stylus)" },
    { id: "Renk", name: "Renk (Color)", description: "Kalem rengi", mandatory: true, type: "select", values: ["Beyaz", "Siyah", "Gümüş", "Gri"], defaultValue: "Beyaz" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  dect_landline_phone: [
    { id: "Marka", name: "Marka (Brand)", description: "Telefon cihazı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "TelefonTipi", name: "Telefon Türü", description: "Telsiz veya masaüstü sabit telefon", mandatory: true, type: "select", values: ["Kablosuz DECT Telsiz Telefon", "Kablolu Masaüstü / Ofis Telefonu", "IP / VoIP Masaüstü Telefon"], defaultValue: "Kablosuz DECT Telsiz Telefon" },
    { id: "ArayanNumara", name: "Arayan Numara Gösterimi (Caller ID)", description: "Ekran ve numara gösterimi", mandatory: true, type: "select", values: ["Var (Aydınlatmalı Ekran)", "Yok"], defaultValue: "Var (Aydınlatmalı Ekran)" },
    { id: "Hoparlor", name: "Handsfree / Hoparlör", description: "Ahizesiz görüşme özelliği", mandatory: false, type: "select", values: ["Var (Eller Serbest Hoparlör)", "Yok"], defaultValue: "Var (Eller Serbest Hoparlör)" },
    { id: "Renk", name: "Renk (Color)", description: "Cihaz rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gümüş / Gri"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  tv_mount_remote: [
    { id: "Marka", name: "Marka (Brand)", description: "Askı aparatı veya kumanda markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UrunTipi", name: "Ürün Türü", description: "Askı aparatı veya kumanda tipi", mandatory: true, type: "select", values: ["Sabit TV Duvar Askı Aparatı", "Hareketli / Açılı TV Askı Aparatı", "Masaüstü / Tavan Monitör & TV Tutucu", "Akıllı / Üniversal TV Kumandası"], defaultValue: "Hareketli / Açılı TV Askı Aparatı" },
    { id: "DesteklenenEkran", name: "Uyumlu Ekran Boyutu", description: "Desteklenen TV / monitör inç aralığı", mandatory: true, type: "select", values: ["19\" - 43\" inç", "32\" - 55\" inç", "40\" - 65\" inç", "55\" - 85\" inç", "Tüm TV Modelleri (Kumanda)"], defaultValue: "32\" - 55\" inç" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gümüş"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  cosmetics: [
    { id: "Marka", name: "Marka (Brand)", description: "Kozmetik markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Hacim", name: "Hacim / Gramaj", description: "Ürün net ağırlığı veya hacmi (ml, gr)", mandatory: true, type: "text", defaultValue: "100 ml" },
    { id: "CiltTipi", name: "Cilt Tipi", description: "Uyumlu cilt türü", mandatory: false, type: "select", values: ["Tüm Cilt Tipleri", "Kuru", "Yağlı", "Karma", "Hassas"], defaultValue: "Tüm Cilt Tipleri" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti veya raf ömrü", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  auto: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UyumluAracMarkasi", name: "Uyumlu Araç Markası", description: "Uyumlu araç markası veya Evrensel", mandatory: true, type: "select", values: ["Evrensel (Tüm Araçlar)", "Volkswagen", "Ford", "Renault", "Fiat", "Toyota", "BMW", "Mercedes-Benz", "Hyundai", "Honda", "Peugeot", "Diğer"], defaultValue: "Evrensel (Tüm Araçlar)" },
    { id: "UrunTipi", name: "Ürün Tipi / Kategorisi", description: "Aksesuar türü", mandatory: false, type: "select", values: ["Telefon Tutucu / Şarj", "Oto Paspas", "Koltuk Kılıfı & Minder", "FM Transmitter & Bluetooth", "Araç İçi Kamera", "Bakım & Temizlik", "Aydınlatma / LED"], defaultValue: "Telefon Tutucu / Şarj" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  home_kitchen: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "GucWatt", name: "Güç (Watt)", description: "Elektrikli cihaz güç tüketimi", mandatory: false, type: "text", placeholder: "Örn: 1500W" },
    { id: "Materyal", name: "Materyal / Malzeme", description: "Gövde ve parça materyali", mandatory: false, type: "select", values: ["Paslanmaz Çelik", "Plastik", "Cam", "Döküm / Granit", "Seramik", "Ahşap / Bambu"], defaultValue: "Paslanmaz Çelik" },
    { id: "Renk", name: "Renk", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Inox / Gri", "Kırmızı", "Rose Gold", "Antrasit"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  security_camera: [
    { id: "Marka", name: "Marka (Brand)", description: "Güvenlik kamerası markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "KameraCozunurluk", name: "Kamera Çözünürlüğü (MP / HD)", description: "Görüntü kalitesi ve çözünürlük", mandatory: true, type: "select", values: ["1080p Full HD (2 MP)", "2K QHD (3 MP / 4 MP)", "4K Ultra HD (8 MP)", "720p HD (1 MP)"], defaultValue: "1080p Full HD (2 MP)" },
    { id: "KullanimAlani", name: "Kullanım Alanı & Tipi", description: "İç mekan / dış mekan / bebek kamerası", mandatory: true, type: "select", values: ["İç Mekan & Dış Mekan (IP66 Su Geçirmez)", "Yalnızca İç Mekan", "Kablosuz Bataryalı / Güneş Panelli", "Bebek & Evcil Hayvan Kamerası"], defaultValue: "İç Mekan & Dış Mekan (IP66 Su Geçirmez)" },
    { id: "GeceGorus", name: "Gece Görüş Özelliği", description: "Gece aydınlatma ve görüş teknolojisi", mandatory: true, type: "select", values: ["Renkli Gece Görüşü (Spot Işıklı)", "Kızılötesi (IR) Gece Görüşü", "Akıllı Çift Işık (Dual Light)"], defaultValue: "Kızılötesi (IR) Gece Görüşü" },
    { id: "BaglantiTipi", name: "Bağlantı Teknolojisi", description: "Wi-Fi, Ethernet veya SIM Kartlı", mandatory: true, type: "select", values: ["Wi-Fi (Kablosuz)", "Ethernet (PoE / Kablolu)", "4G / SIM Kartlı", "Wi-Fi + Ethernet"], defaultValue: "Wi-Fi (Kablosuz)" },
    { id: "HareketAlgilama", name: "Hareket Algılama & AI Takip", description: "Otomatik algılama ve bildirim", mandatory: false, type: "select", values: ["AI İnsan & Araç Algılama (360° Takip)", "PIR Hareket Sensörü", "Standart Hareket Algılama"], defaultValue: "AI İnsan & Araç Algılama (360° Takip)" },
    { id: "SesOzelligi", name: "Ses Desteği & Konuşma", description: "Mikrofon ve hoparlör desteği", mandatory: false, type: "select", values: ["Karşılıklı İki Yönlü Ses (Mikrofon + Hoparlör)", "Yalnızca Dahili Mikrofon (Ses Kayıt)", "Ses Desteği Yok"], defaultValue: "Karşılıklı İki Yönlü Ses (Mikrofon + Hoparlör)" },
    { id: "DepolamaDesteği", name: "Hafıza & Kayıt Desteği", description: "SD Kart veya NVR/DVR desteği", mandatory: false, type: "select", values: ["MicroSD Kart Desteği (Max 128GB/256GB)", "NVR / DVR Kayıt Cihazı Uyumlu", "Bulut Depolama (Cloud) + MicroSD"], defaultValue: "MicroSD Kart Desteği (Max 128GB/256GB)" },
    { id: "Renk", name: "Renk", description: "Kamera gövde rengi", mandatory: true, type: "select", values: ["Beyaz", "Siyah", "Gri"], defaultValue: "Beyaz" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  laptop_computer: [
    { id: "Marka", name: "Marka (Brand)", description: "Bilgisayar üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "IslemciTipi", name: "İşlemci Tipi / Serisi", description: "İşlemci modeli", mandatory: true, type: "select", values: ["Intel Core i5", "Intel Core i7", "Intel Core i3", "Intel Core i9", "Intel Core Ultra 7", "AMD Ryzen 5", "AMD Ryzen 7", "Apple M2 / M3", "Intel Celeron / N100"], defaultValue: "Intel Core i5" },
    { id: "RamSistema", name: "RAM (Sistem Belleği)", description: "Bellek kapasitesi", mandatory: true, type: "select", values: ["8 GB", "16 GB", "24 GB", "32 GB", "64 GB", "4 GB"], defaultValue: "16 GB" },
    { id: "SsdKapasitesi", name: "SSD Kapasitesi", description: "Dahili depolama boyutu", mandatory: true, type: "select", values: ["256 GB", "512 GB", "1 TB", "2 TB", "128 GB"], defaultValue: "512 GB" },
    { id: "EkranBoyutu", name: "Ekran Boyutu (İnç)", description: "Laptop ekran boyutu", mandatory: true, type: "select", values: ["15.6 inç", "14 inç", "16 inç", "13.3 inç", "17.3 inç", "Masaüstü / Ekran Yok"], defaultValue: "15.6 inç" },
    { id: "IsletimSistemi", name: "İşletim Sistemi", description: "Kurulu işletim sistemi", mandatory: true, type: "select", values: ["FreeDOS (İşletim Sistemsiz)", "Windows 11 Home", "Windows 11 Pro", "macOS", "Ubuntu / Linux"], defaultValue: "FreeDOS (İşletim Sistemsiz)" },
    { id: "EkranKarti", name: "Ekran Kartı Hafızası", description: "Paylaşımlı veya harici ekran kartı", mandatory: false, type: "select", values: ["Paylaşımlı (Dahili GPU)", "4 GB Harici", "6 GB Harici", "8 GB Harici", "12 GB+ Harici"], defaultValue: "Paylaşımlı (Dahili GPU)" },
    { id: "Renk", name: "Renk (Color)", description: "Cihaz rengi", mandatory: true, type: "select", values: ["Siyah", "Gri / Uzay Grisi", "Gümüş", "Lacivert", "Beyaz"], defaultValue: "Gri / Uzay Grisi" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  laptop_stand_cooler: [
    { id: "Marka", name: "Marka (Brand)", description: "Stand veya soğutucu markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UrunTipi", name: "Stand / Soğutucu Türü", description: "Ürün fonksiyonu", mandatory: true, type: "select", values: ["Ergonomik Yükseltici Laptop Standı", "Fanlı Notebook Soğutucu Stand", "Katlanabilir Taşınabilir Stand", "Monitör & Masaüstü Standı"], defaultValue: "Ergonomik Yükseltici Laptop Standı" },
    { id: "UyumluBoyut", name: "Uyumlu Ekran Boyutu", description: "Desteklenen cihaz boyutu", mandatory: true, type: "select", values: ["10 - 17.3 inç (Evrensel)", "13 - 15.6 inç", "15.6 - 17.3 inç"], defaultValue: "10 - 17.3 inç (Evrensel)" },
    { id: "Malzeme", name: "Gövde Materyali", description: "Üretim malzemesi", mandatory: false, type: "select", values: ["Alüminyum Alaşım", "Metal / Çelik Mesh", "ABS Plastik"], defaultValue: "Alüminyum Alaşım" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Gümüş", "Uzay Grisi", "Siyah", "Beyaz"], defaultValue: "Gümüş" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  mousepad: [
    { id: "Marka", name: "Marka (Brand)", description: "Mousepad markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Boyut", name: "Boyut / Ölçü Tipi", description: "Mouse pad ebatı", mandatory: true, type: "select", values: ["Standart (Small / Medium)", "Geniş (Large)", "XL / XXL Masa Boyu (90x40 cm)", "Jel / Bilek Destekli"], defaultValue: "Standart (Small / Medium)" },
    { id: "YuzeyTipi", name: "Yüzey & Özellik", description: "Kumaş veya aydınlatma", mandatory: false, type: "select", values: ["Kaymaz Taban Kumaş Yüzey", "Bilek Destekli Ergonomik", "RGB Aydınlatmalı Gaming", "Sert / Deri Yüzey"], defaultValue: "Kaymaz Taban Kumaş Yüzey" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Siyah", "Gri", "Desenli / Çok Renkli", "Lacivert", "Kırmızı"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  toner_cartridge: [
    { id: "Marka", name: "Marka (Brand)", description: "Toner veya kartuş markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "SarfTipi", name: "Sarf Malzeme Türü", description: "Toner, kartuş veya mürekkep", mandatory: true, type: "select", values: ["Orijinal Lazer Toner", "Muadil Lazer Toner", "Orijinal Mürekkep Kartuş / Şişe", "Muadil Kartuş / Mürekkep", "Yazıcı Şeridi / Drum Ünitesi"], defaultValue: "Muadil Lazer Toner" },
    { id: "BaskiRengi", name: "Baskı Rengi", description: "Toner / mürekkep rengi", mandatory: true, type: "select", values: ["Siyah (Black)", "Mavi (Cyan)", "Kırmızı (Magenta)", "Sarı (Yellow)", "4 Renk Set (CMYK)"], defaultValue: "Siyah (Black)" },
    { id: "UyumluYaziciMarkasi", name: "Uyumlu Yazıcı Markası", description: "Uyumlu olduğu yazıcı markası", mandatory: false, type: "select", values: ["HP", "Canon", "Brother", "Epson", "Samsung", "Xerox", "Lexmark", "Pantum", "Kyocera"], defaultValue: "HP" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  barcode_pos_scanner: [
    { id: "Marka", name: "Marka (Brand)", description: "Barkod cihazı markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "CihazTuru", name: "Barkod / POS Ekipman Türü", description: "Cihaz fonksiyonu", mandatory: true, type: "select", values: ["2D Karekod Barkod Okuyucu", "1D Lazer Barkod Okuyucu", "Masaüstü Barkod Okuyucu", "Termal Fiş & Etiket Yazıcı", "El Terminali (PDA / POS)", "Barkod Etiketi / Ribon Sarf"], defaultValue: "2D Karekod Barkod Okuyucu" },
    { id: "BaglantiTipi", name: "Bağlantı Türü", description: "İletişim arayüzü", mandatory: true, type: "select", values: ["Kablolu USB", "Kablosuz 2.4GHz + USB", "Bluetooth + Kablosuz", "USB + Ethernet (LAN)", "Wi-Fi + 4G (El Terminali)"], defaultValue: "Kablolu USB" },
    { id: "Renk", name: "Renk", description: "Cihaz rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Gri"], defaultValue: "Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  smartphone_devices: [
    { id: "Marka", name: "Marka (Brand)", description: "Telefon üretici markası", mandatory: true, type: "select", values: ["Apple", "Samsung", "Xiaomi", "Redmi", "POCO", "Huawei", "Honor", "Oppo", "Realme", "Nothing", "Tecno", "Infinix", "Reeder", "General Mobile"], defaultValue: "Apple" },
    { id: "DahiliHafiza", name: "Dahili Hafıza (Depolama)", description: "Telefon depolama kapasitesi", mandatory: true, type: "select", values: ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB"], defaultValue: "128 GB" },
    { id: "RamKapasitesi", name: "RAM Kapasitesi", description: "Telefon sistem belleği", mandatory: true, type: "select", values: ["4 GB", "6 GB", "8 GB", "12 GB", "16 GB"], defaultValue: "8 GB" },
    { id: "EkranBoyutu", name: "Ekran Boyutu (İnç)", description: "Ekran büyüklüğü", mandatory: true, type: "select", values: ["6.1 inç", "6.3 inç", "6.5 inç", "6.7 inç", "6.8 inç", "6.9 inç"], defaultValue: "6.1 inç" },
    { id: "GarantiTipi", name: "Garanti Tipi", description: "Resmi distribütör veya ithalatçı garantisi", mandatory: true, type: "select", values: ["Resmi Distribütör Garantili (Apple / Samsung TR)", "İthalatçı Garantili"], defaultValue: "Resmi Distribütör Garantili (Apple / Samsung TR)" },
    { id: "Renk", name: "Renk (Color)", description: "Telefon kasa rengi", mandatory: true, type: "select", values: ["Siyah / Titanyum Siyah", "Beyaz / Yıldız Işığı", "Natürel Titanyum / Gri", "Mavi", "Gece Yarısı", "Mor", "Pembe", "Yeşil", "Altın / Gold"], defaultValue: "Siyah / Titanyum Siyah" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Yasal garanti süresi", mandatory: true, type: "select", values: ["24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ],
  medical_healthcare: [
    { id: "Marka", name: "Marka (Brand)", description: "Medikal ürün veya cihaz markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "MedikalUrunTipi", name: "Medikal / Sağlık Ürün Türü", description: "Cihaz veya sarf türü", mandatory: true, type: "select", values: ["Koldan Ölçer Dijital Tansiyon Aleti", "Bilekten Ölçer Tansiyon Aleti", "Havalı Yatak (Boru Tipi / Baklava Tipi)", "Hasta Bakım Önlüğü & Sarf Malzeme", "Nebulizatör & Solunum Cihazı", "Temassız Ateş Ölçer / Termometre", "Oksimetre / Pulse Oksimetre"], defaultValue: "Koldan Ölçer Dijital Tansiyon Aleti" },
    { id: "KullanimTipi", name: "Kullanım Şekli", description: "Ev veya klinik kullanım", mandatory: false, type: "select", values: ["Ev & Klinik Tipi Otomatik", "Profesyonel Hastane Tipi", "Tek Kullanımlık / Steril"], defaultValue: "Ev & Klinik Tipi Otomatik" },
    { id: "Renk", name: "Renk", description: "Ürün rengi", mandatory: false, type: "select", values: ["Beyaz", "Mavi", "Gri", "Siyah"], defaultValue: "Beyaz" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Oranı (%10 veya %20)", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "10" }
  ],
  tech_chemicals: [
    { id: "Marka", name: "Marka (Brand)", description: "Kimyasal / bakım ürünü markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "KimyasalTipi", name: "Bakım / Kimyasal Türü", description: "Ürün fonksiyonu", mandatory: true, type: "select", values: ["Yağsız Kontak Sprey (Contact Cleaner)", "Yağlı Kontak Sprey", "Yag Çözücü (Degreaser) Sprey", "Termal Macun (CPU / GPU Soğutma)", "Basınçlı Hava & Toz Temizleyici Sprey", "Ekran & Elektronik Temizleme Köpüğü / Sıvısı"], defaultValue: "Yağsız Kontak Sprey (Contact Cleaner)" },
    { id: "HacimGramaj", name: "Hacim / Gramaj", description: "Sprey ml veya macun gr ölçüsü", mandatory: true, type: "select", values: ["200 ml", "250 ml", "400 ml", "500 ml", "4 gr / 8 gr (Termal Macun)"], defaultValue: "400 ml" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti / Raf Ömrü (Ay)", description: "Raf ömrü", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  home_decoration: [
    { id: "Marka", name: "Marka (Brand)", description: "Dekorasyon ürünü markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UrunTipi", name: "Dekorasyon Ürün Türü", description: "Tablo, saat, vazo, biblo veya dekoratif obje türü", mandatory: true, type: "select", values: ["Duvar Tablosu & Kanvas Tablo", "Duvar Saati", "Vazo & Saksı", "Biblo & Heykel", "Mumluk, Şamdan & Fener", "Dekoratif Duvar & Masa Aynası", "Dekoratif Fotoğraf Çerçevesi", "Oda Kokusu & Kokulu Mum", "Dekoratif Obje & Heykelcik", "Yapay Çiçek & Sukulent"], defaultValue: "Duvar Tablosu & Kanvas Tablo" },
    { id: "Materyal", name: "Materyal / Malzeme", description: "Gövde ve yüzey malzemesi", mandatory: true, type: "select", values: ["Ahşap / Masif Ahşap", "Metal / Ferforje", "Cam", "Seramik & Porselen", "Polyester / Reçine", "Mermer / Doğal Taş", "Pleksi / Akrilik", "Bambu / Doğal Hasır"], defaultValue: "Ahşap / Masif Ahşap" },
    { id: "Renk", name: "Renk (Color)", description: "Ana gövde rengi", mandatory: true, type: "select", values: ["Siyah", "Beyaz", "Altın / Gold", "Gümüş", "Gri / Antrasit", "Ceviz / Ahşap Tonu", "Bej / Krem", "Çok Renkli / Desenli", "Kahverengi"], defaultValue: "Siyah" },
    { id: "BoyutEbat", name: "Boyut / Ebat / Çap", description: "Ürün ebatları veya çapı (En x Boy)", mandatory: true, type: "text", placeholder: "Örn: 50x70 cm veya Çap: 35 cm" },
    { id: "Tema", name: "Stil & Tema", description: "Dekorasyon tarzı", mandatory: false, type: "select", values: ["Modern", "Minimalist", "Klasik", "İskandinav", "Rustik / Doğal", "Bohem", "Vintage / Retro"], defaultValue: "Modern" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  home_textile: [
    { id: "Marka", name: "Marka (Brand)", description: "Ev tekstili markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "TekstilTipi", name: "Ev Tekstili Ürün Türü", description: "Nevresim, yorgan, havlu, perde vb.", mandatory: true, type: "select", values: ["Nevresim Takımı", "Yatak Örtüsü & Pike", "Çarşaf & Yastık Kılıfı Seti", "Yorgan & Battaniye", "Havlu & Bornoz", "Tül & Fon Perde", "Halı, Kilim & Paspas", "Kırlent, Minder & Koltuk Örtüsü", "Masa Örtüsü & Runner"], defaultValue: "Nevresim Takımı" },
    { id: "KumasTuru", name: "Kumaş / Materyal Türü", description: "Kumaş dokusu ve materyali", mandatory: true, type: "select", values: ["%100 Pamuk (Ranforce)", "Pamuk Saten", "Keten Dokuma", "Mikrofiber", "Kadife", "Doğal Bambu", "Polar / Peluş", "Polyester Karışımlı"], defaultValue: "%100 Pamuk (Ranforce)" },
    { id: "EbatBoyut", name: "Ebat / Boyut", description: "Tekstil ölçüsü", mandatory: true, type: "select", values: ["Tek Kişilik (160x220 cm)", "Çift Kişilik (200x220 cm)", "King Size / Battal (220x240 cm)", "50x70 cm (Standart Yastık)", "50x90 cm (El & Yüz Havlusu)", "70x140 cm (Banyo Havlusu)", "43x43 cm (Kırlent)", "160x230 cm (Standart Halı)", "Standart Ebat"], defaultValue: "Çift Kişilik (200x220 cm)" },
    { id: "Renk", name: "Renk (Color)", description: "Ana renk veya desen", mandatory: true, type: "select", values: ["Beyaz", "Gri / Antrasit", "Bej / Krem", "Pudra / Gül Kurusu", "Mavi / Lacivert", "Yeşil / Haki", "Siyah", "Çok Renkli / Desenli"], defaultValue: "Beyaz" },
    { id: "PaketIcerigi", name: "Paket İçeriği", description: "Takım veya tek parça bilgisi", mandatory: false, type: "select", values: ["4 Parça Çift Kişilik Takım", "3 Parça Tek Kişilik Takım", "Tek Parça", "2'li Set", "6 Parça Aile Seti"], defaultValue: "4 Parça Çift Kişilik Takım" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Tekstil vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "10" }
  ],
  storage_products: [
    { id: "Marka", name: "Marka (Brand)", description: "Saklama ürünü markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "SaklamaTipi", name: "Saklama Ürün Türü", description: "Kutu, hurç, kap vb.", mandatory: true, type: "select", values: ["Kapaklı Saklama Kutusu", "Vakumlu Hurç & Saklama Poşeti", "Erzak & Kuru Gıda Saklama Kabı", "Kumaş / Tela Hurç", "Elbise Askısı & Giysi Kılıfı", "Çamaşır Sepeti & Çamaşır Torbası", "Çok Amaçlı Düzenleyici Kutu"], defaultValue: "Kapaklı Saklama Kutusu" },
    { id: "Materyal", name: "Materyal / Malzeme", description: "Üretim malzemesi", mandatory: true, type: "select", values: ["Plastik (BPA Free)", "Kumaş (Dokusuz Tela)", "Cam (Borosilikat / Dayanıklı)", "Ahşap / Doğal Bambu", "Metal / Tel Sepet", "Karton & Kumaş Kaplama"], defaultValue: "Plastik (BPA Free)" },
    { id: "HacimKapasite", name: "Hacim / Kapasite", description: "Litre veya boyut kapasitesi", mandatory: true, type: "select", values: ["500 ml - 1 Litre", "1.5 - 3 Litre", "5 - 10 Litre", "15 - 25 Litre", "30 - 50 Litre (Büyük Boy)", "60+ Litre (Mega Hurç / Kutu)", "Çoklu Set"], defaultValue: "15 - 25 Litre" },
    { id: "Renk", name: "Renk (Color)", description: "Gövde ve kapak rengi", mandatory: true, type: "select", values: ["Şeffaf / Saydam", "Beyaz", "Gri / Antrasit", "Bej / Krem", "Siyah", "Desenli / Çok Renkli"], defaultValue: "Şeffaf / Saydam" },
    { id: "KapakOzelligi", name: "Kapak / Kilit Türü", description: "Kapatma mekanizması", mandatory: false, type: "select", values: ["Kilitli / Klipsli Kapak", "Vakumlu Kapak", "Geçmeli Kapak", "Fermuarlı", "Kapaksız / Açık Kutu"], defaultValue: "Kilitli / Klipsli Kapak" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  organizers: [
    { id: "Marka", name: "Marka (Brand)", description: "Organizer markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "OrganizerTipi", name: "Organizer / Düzenleyici Türü", description: "Kullanım türü", mandatory: true, type: "select", values: ["Çekmece İçi Organizer", "Dolap İçi Düzenleyici & Raf", "Makyaj & Kozmetik Organizeri", "Ayakkabı Düzenleyici & Rampası", "Masaüstü & Ofis Organizeri", "Buzdolabı & Mutfak Dolap İçi Organizer", "Çorap & İç Giyim Organizeri", "Takı & Mücevher Organizeri", "Kapı Arkası & Askılı Organizer"], defaultValue: "Çekmece İçi Organizer" },
    { id: "BolmeSayisi", name: "Bölme / Göz Sayısı", description: "Göz veya kat adedi", mandatory: true, type: "select", values: ["Tek Gözlü / Açık Bölme", "2 - 3 Bölmeli", "4 - 6 Bölmeli", "8 - 12 Bölmeli", "16+ Bölmeli (Çorap/Aksesuar)", "Çekmeceli / Çok Katlı"], defaultValue: "4 - 6 Bölmeli" },
    { id: "Materyal", name: "Materyal / Malzeme", description: "Gövde materyali", mandatory: true, type: "select", values: ["Akrilik / Şeffaf Pleksi", "Plastik (BPA Free)", "Kumaş (Dokusuz Tela)", "Ahşap / Doğal Bambu", "Metal Tel / Ferforje"], defaultValue: "Akrilik / Şeffaf Pleksi" },
    { id: "Renk", name: "Renk (Color)", description: "Ürün rengi", mandatory: true, type: "select", values: ["Şeffaf / Saydam", "Beyaz", "Gri / Antrasit", "Siyah", "Krem / Bej", "Pudra / Pembe"], defaultValue: "Şeffaf / Saydam" },
    { id: "BoyutEbat", name: "Boyut / Ölçü", description: "En x Boy x Yükseklik cm", mandatory: true, type: "text", placeholder: "Örn: 30x15x10 cm" },
    { id: "KullanimAlani", name: "Kullanım Alanı", description: "Evdeki kullanım yeri", mandatory: false, type: "select", values: ["Dolap & Gardırop", "Çekmece İçi", "Makyaj Masası & Banyo", "Mutfak & Buzdolabı", "Çalışma Masası & Ofis"], defaultValue: "Dolap & Gardırop" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  pet_cat_food: [
    { id: "Marka", name: "Marka (Brand)", description: "Kedi maması üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "MamaTuru", name: "Mama / Besin Türü", description: "Kuru mama, yaş mama, ödül veya macun", mandatory: true, type: "select", values: ["Kuru Kedi Maması", "Yaş & Konserve Mama (Pouch / Konserve)", "Ödül Maması (Snack / Stick)", "Kedi Macunu (Malt / Vitamin Pasta)", "Sıvı Ödül Maması (Creamy Treat)"], defaultValue: "Kuru Kedi Maması" },
    { id: "YasEvresi", name: "Yaş Evresi", description: "Kedinin yaşam dönemi", mandatory: true, type: "select", values: ["Yetişkin (Adult 1+ Yaş)", "Yavru (Kitten 0-12 Ay)", "Kısırlaştırılmış (Sterilised)", "Yaşlı / Kıdemli (Senior 7+ Yaş)", "Tüm Yaşam Evreleri (All Life Stages)"], defaultValue: "Yetişkin (Adult 1+ Yaş)" },
    { id: "OzelIhtiyac", name: "Özel İhtiyaç / Diyet", description: "Sağlık ve diyet gereksinimi", mandatory: false, type: "select", values: ["Kısırlaştırılmış (Sterilised)", "Tüy Yumağı Önleyici (Hairball)", "Hassas Sindirim & Mide (Sensitive)", "Deri & Tüy Sağlığı (Skin & Coat)", "Üriner Sistem (Urinary)", "Kilo Kontrolü (Light / Weight)", "Tahılsız (Grain Free)", "Hipoalerjenik", "Standart / Genel"], defaultValue: "Kısırlaştırılmış (Sterilised)" },
    { id: "AromaLezzet", name: "Aroma / Lezzet", description: "Ana et veya aroma kaynağı", mandatory: true, type: "select", values: ["Somonlu & Balıklı", "Tavuklu & Hindi", "Kuzulu & Dana Etli", "Ördek & Tavşan", "Ton Balıklı", "Karışık Etli", "Peynirli & Sebzeli"], defaultValue: "Somonlu & Balıklı" },
    { id: "TahilDurumu", name: "Tahıl Durumu", description: "Tahıl içeriği", mandatory: false, type: "select", values: ["Tahıllı (Standart)", "Tahılsız (Grain Free)", "Düşük Tahıllı (Low Grain)"], defaultValue: "Tahıllı (Standart)" },
    { id: "PaketAgirligi", name: "Paket Ağırlığı / Gramaj", description: "Net ürün ağırlığı", mandatory: true, type: "select", values: ["85 gr", "100 gr", "300 gr", "400 gr", "1.5 kg", "2 kg", "3 kg", "7 kg", "10 kg", "15 kg", "Çoklu Paket (12x85gr / 24x85gr)"], defaultValue: "1.5 kg" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Son Kullanma / Raf Ömrü (Ay)", description: "Raf ömrü süresi", mandatory: true, type: "select", values: ["12", "18", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Mama vergi oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "10" }
  ],
  pet_cat_litter: [
    { id: "Marka", name: "Marka (Brand)", description: "Kedi kumu üretici markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "KumTuru", name: "Kum Türü / Materyali", description: "Bentonit, silika, pelet veya tofu", mandatory: true, type: "select", values: ["Bentonit Kedi Kumu (Doğal Kil)", "Silika / Kristal Kedi Kumu", "Pelet / Doğal Çam Kedi Kumu", "Tofu / Soya Kedi Kumu", "Aktif Karbonlu Bentonit Kumu"], defaultValue: "Bentonit Kedi Kumu (Doğal Kil)" },
    { id: "TaneYapisi", name: "Tane Yapısı", description: "Kum granül boyutu", mandatory: true, type: "select", values: ["İnce Taneli (0.5 - 2 mm / Compact)", "Kalın Taneli (2 - 5 mm)", "Karışık Tane", "Silindirik Pelet"], defaultValue: "İnce Taneli (0.5 - 2 mm / Compact)" },
    { id: "KokuParfum", name: "Koku / Parfüm Özelliği", description: "Kum esansı", mandatory: true, type: "select", values: ["Bebek Pudralı", "Marsilya Sabunlu", "Lavanta Kokulu", "Kokusuz / Doğal", "Aktif Karbon (Kokusuz Nötrleştirici)", "Portakal & Narenciye", "Çam Kokulu"], defaultValue: "Bebek Pudralı" },
    { id: "Topaklanma", name: "Topaklanma Özelliği", description: "Sıvı hapsedici topaklaşma gücü", mandatory: true, type: "select", values: ["Yüksek Topaklaşan (Ultra Clumping)", "Normal Topaklaşan", "Topaklaşmayan (Emici Kristal/Pelet)"], defaultValue: "Yüksek Topaklaşan (Ultra Clumping)" },
    { id: "PaketHacmi", name: "Paket Hacmi / Litre", description: "Net hacim veya ağırlık", mandatory: true, type: "select", values: ["5 Litre (yakl. 4.2 kg)", "10 Litre (yakl. 8.5 kg)", "20 Litre (Mega Paket)", "2 x 10 Litre Avantaj Seti", "3.8 Litre (Silika)"], defaultValue: "10 Litre (yakl. 8.5 kg)" },
    { id: "Tozsuzluk", name: "Tozsuzluk Oranı", description: "Tozdan arındırılma derecesi", mandatory: false, type: "select", values: ["%99.5 Tozsuz (Dust Free)", "Düşük Tozlu", "Standart"], defaultValue: "%99.5 Tozsuz (Dust Free)" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  pet_cat_accessories: [
    { id: "Marka", name: "Marka (Brand)", description: "Aksesuar markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "UrunTipi", name: "Aksesuar & Ekipman Türü", description: "Tırmalama, yatak, tuvalet, taşıma vb.", mandatory: true, type: "select", values: ["Kedi Tırmalaması & Kedi Ağacı", "Kedi Yatağı, Minder & Yuva", "Kedi Taşıma Çantası & Astronot Box", "Kapalı Kedi Tuvaleti", "Açık Kedi Tuvaleti & Elekli Kürek", "Otomatik Mama & Su Pınarı (Dispenser)", "Çelik / Seramik Mama & Su Kabı", "Kedi Tasması (Zilli / Emniyetli)", "Kedi Tarağı & Furminator Tüy Toplayıcı", "Kedi Oyuncağı (Catnip / Lazer / Tünel)"], defaultValue: "Kedi Tırmalaması & Kedi Ağacı" },
    { id: "Materyal", name: "Materyal / Malzeme", description: "Gövde ve kumaş malzemesi", mandatory: false, type: "select", values: ["Sisal İp & Peluş", "Ahşap / Masif Gövde", "Plastik (BPA Free)", "Paslanmaz Çelik & Seramik", "Kumaş / Pamuklu Polar", "Oxford Su Geçirmez Kumaş"], defaultValue: "Sisal İp & Peluş" },
    { id: "Renk", name: "Renk (Color)", description: "Ana renk", mandatory: true, type: "select", values: ["Gri / Antrasit", "Bej / Krem", "Siyah", "Mavi / Lacivert", "Pembe / Pudra", "Beyaz", "Kahverengi / Ahşap Tonu", "Çok Renkli"], defaultValue: "Gri / Antrasit" },
    { id: "BoyutEbat", name: "Boyut / Ebat", description: "Ürün ölçüleri (En x Boy x Yükseklik)", mandatory: false, type: "text", placeholder: "Örn: 40x40x60 cm veya Çap: 50 cm" },
    { id: "Mensei", name: "Menşei Ülke", description: "Üretim ülkesi", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Türkiye" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi", mandatory: true, type: "select", values: ["12", "24"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "Vergi oranı", mandatory: true, type: "select", values: ["10", "20"], defaultValue: "20" }
  ],
  general: [
    { id: "Marka", name: "Marka (Brand)", description: "Ürün markası", mandatory: true, type: "text", defaultValue: "$product.brand" },
    { id: "Mensei", name: "Menşei Ülke (Origin Country)", description: "Üretim yeri", mandatory: true, type: "select", values: MARKETPLACE_ORIGIN_COUNTRIES, defaultValue: "Çin" },
    { id: "GarantiSuresi", name: "Garanti Süresi (Ay)", description: "Garanti süresi (Ay cinsinden)", mandatory: true, type: "select", values: ["6", "12", "24", "36"], defaultValue: "24" },
    { id: "tax_vat_rate", name: "KDV Oranı (%)", description: "KDV Vergi Oranı", mandatory: true, type: "select", values: ["1", "10", "20"], defaultValue: "20" }
  ]
};

// Exact Category ID Schema Registry (CTO Deterministic Map)
export const CATEGORY_ID_ATTRIBUTE_MAP: Record<string, MarketplaceAttribute[]> = {
  // Security & IP Cameras
  "2000103": COMMON_MARKETPLACE_ATTRIBUTES.security_camera,
  "7000304": COMMON_MARKETPLACE_ATTRIBUTES.security_camera,
  "651": COMMON_MARKETPLACE_ATTRIBUTES.security_camera,

  // Mobile & Tablets
  "371972": COMMON_MARKETPLACE_ATTRIBUTES.tablet_devices,
  "1000276": COMMON_MARKETPLACE_ATTRIBUTES.tablet_devices,
  "103102": COMMON_MARKETPLACE_ATTRIBUTES.tablet_devices,
  "7000120": COMMON_MARKETPLACE_ATTRIBUTES.tablet_devices,
  "371960": COMMON_MARKETPLACE_ATTRIBUTES.smartphone_devices,
  "600": COMMON_MARKETPLACE_ATTRIBUTES.smartphone_devices,
  "7000201": COMMON_MARKETPLACE_ATTRIBUTES.smartphone_devices,
  "1000301": COMMON_MARKETPLACE_ATTRIBUTES.smartphone_devices,
  "371965": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "371966": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "16113": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "371969": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "29010123": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "371970": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "371971": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "371973": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "371967": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "371968": COMMON_MARKETPLACE_ATTRIBUTES.smartwatch,

  // Laptops & Desktops
  "98": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "103100": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "103101": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "7000119": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "1000114": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "1000115": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "1000116": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "111001": COMMON_MARKETPLACE_ATTRIBUTES.toner_cartridge,
  "1000275": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,

  // Trendyol Specific Leaf IDs (Live official taxonomy + legacy fallback)
  "1876": COMMON_MARKETPLACE_ATTRIBUTES.usb_storage,
  "108656": COMMON_MARKETPLACE_ATTRIBUTES.usb_storage,
  "1873": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "103108": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "1872": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "103109": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "2683": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "103668": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1875": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "103669": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1874": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "103670": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "5506": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "103671": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "2674": COMMON_MARKETPLACE_ATTRIBUTES.ram_memory,
  "103672": COMMON_MARKETPLACE_ATTRIBUTES.ram_memory,
  "2673": COMMON_MARKETPLACE_ATTRIBUTES.motherboard,
  "103673": COMMON_MARKETPLACE_ATTRIBUTES.motherboard,
  "2676": COMMON_MARKETPLACE_ATTRIBUTES.cpu_processor,
  "103674": COMMON_MARKETPLACE_ATTRIBUTES.cpu_processor,
  "2675": COMMON_MARKETPLACE_ATTRIBUTES.gpu_graphics_card,
  "103675": COMMON_MARKETPLACE_ATTRIBUTES.gpu_graphics_card,
  "2680": COMMON_MARKETPLACE_ATTRIBUTES.power_supply_case,
  "103676": COMMON_MARKETPLACE_ATTRIBUTES.power_supply_case,
  "1588": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "1587": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "5388": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "448": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "444": COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer,
  "103677": COMMON_MARKETPLACE_ATTRIBUTES.pc_cooling,
  "103665": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "103666": COMMON_MARKETPLACE_ATTRIBUTES.laptop_stand_cooler,
  "103667": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "103680": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "103681": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "103682": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "103683": COMMON_MARKETPLACE_ATTRIBUTES.mousepad,
  "103684": COMMON_MARKETPLACE_ATTRIBUTES.usb_hub_adapters,
  "103685": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "103686": COMMON_MARKETPLACE_ATTRIBUTES.network_router,
  "103687": COMMON_MARKETPLACE_ATTRIBUTES.printers_scanners,
  "103688": COMMON_MARKETPLACE_ATTRIBUTES.toner_cartridge,
  "103689": COMMON_MARKETPLACE_ATTRIBUTES.barcode_pos_scanner,
  "103690": COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote,
  "103691": COMMON_MARKETPLACE_ATTRIBUTES.electronics,
  "103692": COMMON_MARKETPLACE_ATTRIBUTES.tech_chemicals,
  "703": COMMON_MARKETPLACE_ATTRIBUTES.medical_healthcare,
  "652": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "653": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,

  // N11 Default Categories Mapping
  "1000268": COMMON_MARKETPLACE_ATTRIBUTES.usb_storage,
  "1000270": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "1000269": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1000271": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1000272": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "1000273": COMMON_MARKETPLACE_ATTRIBUTES.ram_memory,
  "1000274": COMMON_MARKETPLACE_ATTRIBUTES.motherboard,
  "1000278": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "1000280": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "1000281": COMMON_MARKETPLACE_ATTRIBUTES.mousepad,
  "1000282": COMMON_MARKETPLACE_ATTRIBUTES.network_router,
  "1000285": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "1000286": COMMON_MARKETPLACE_ATTRIBUTES.laptop_stand_cooler,
  "1000287": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000288": COMMON_MARKETPLACE_ATTRIBUTES.usb_hub_adapters,
  "1000289": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000290": COMMON_MARKETPLACE_ATTRIBUTES.printers_scanners,
  "1000291": COMMON_MARKETPLACE_ATTRIBUTES.toner_cartridge,
  "1000292": COMMON_MARKETPLACE_ATTRIBUTES.barcode_pos_scanner,
  "1000293": COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote,
  "1000305": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "1000308": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "1000312": COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories,
  "1000315": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "1000320": COMMON_MARKETPLACE_ATTRIBUTES.smartwatch,
  "1000401": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "1000410": COMMON_MARKETPLACE_ATTRIBUTES.security_camera,
  "1000415": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "1000501": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "1000505": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "1000510": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "1000601": COMMON_MARKETPLACE_ATTRIBUTES.home_kitchen,
  "1000610": COMMON_MARKETPLACE_ATTRIBUTES.home_kitchen,
  "1000620": COMMON_MARKETPLACE_ATTRIBUTES.medical_healthcare,
  "1000701": COMMON_MARKETPLACE_ATTRIBUTES.auto,

  // Amazon Additional Leaf IDs
  "7000118": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "7000121": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "7000122": COMMON_MARKETPLACE_ATTRIBUTES.toner_cartridge,
  "7000123": COMMON_MARKETPLACE_ATTRIBUTES.barcode_pos_scanner,
  "7000124": COMMON_MARKETPLACE_ATTRIBUTES.motherboard,
  "7000125": COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote,
  "7000305": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "7000404": COMMON_MARKETPLACE_ATTRIBUTES.medical_healthcare,

  // USB Hubs & Adapters
  "1000122": COMMON_MARKETPLACE_ATTRIBUTES.usb_hub_adapters,
  "7000114": COMMON_MARKETPLACE_ATTRIBUTES.usb_hub_adapters,

  // Notebook Adapters
  "1000190": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000191": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000192": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000193": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000194": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000195": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000196": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000197": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,
  "1000198": COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters,

  // USB Flash Storage & Memory Cards
  "970": COMMON_MARKETPLACE_ATTRIBUTES.usb_storage,
  "1000101": COMMON_MARKETPLACE_ATTRIBUTES.usb_storage,
  "7000101": COMMON_MARKETPLACE_ATTRIBUTES.usb_storage,
  "698": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "1000102": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "1100011": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "1000103": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "60003724": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "7000102": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,
  "7000103": COMMON_MARKETPLACE_ATTRIBUTES.memory_cards,

  // SSD & Hard Drives
  "1000104": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1000105": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1000106": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1000107": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "100225": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "100221": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "7000104": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "7000105": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,

  // PC Components
  "47": COMMON_MARKETPLACE_ATTRIBUTES.ram_memory,
  "1000108": COMMON_MARKETPLACE_ATTRIBUTES.ram_memory,
  "7000106": COMMON_MARKETPLACE_ATTRIBUTES.ram_memory,
  "1000109": COMMON_MARKETPLACE_ATTRIBUTES.motherboard,
  "1000110": COMMON_MARKETPLACE_ATTRIBUTES.cpu_processor,
  "1000111": COMMON_MARKETPLACE_ATTRIBUTES.gpu_graphics_card,
  "1000112": COMMON_MARKETPLACE_ATTRIBUTES.power_supply_case,
  "1000113": COMMON_MARKETPLACE_ATTRIBUTES.pc_cooling,
  "1000124": COMMON_MARKETPLACE_ATTRIBUTES.laptop_stand_cooler,
  "106861": COMMON_MARKETPLACE_ATTRIBUTES.laptop_stand_cooler,
  "7000113": COMMON_MARKETPLACE_ATTRIBUTES.laptop_stand_cooler,

  // Monitors & TV
  "57": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "1000117": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "2000101": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "7000110": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,
  "7000301": COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens,

  // Keyboards, Mice & Mousepads
  "51": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "52": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "3007055": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "29": COMMON_MARKETPLACE_ATTRIBUTES.mousepad,
  "1000118": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "1000119": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "7000107": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "7000108": COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice,
  "7000109": COMMON_MARKETPLACE_ATTRIBUTES.mousepad,

  // Audio & Soundbars
  "520": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "1000120": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "2000102": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "7000112": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "7000206": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "7000302": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "7000303": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,

  // Cables & Converters & Barcode POS
  "105307": COMMON_MARKETPLACE_ATTRIBUTES.barcode_pos_scanner,
  "1000181": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000182": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000183": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000184": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000185": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000186": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "1000187": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,
  "7000115": COMMON_MARKETPLACE_ATTRIBUTES.cables_converters,

  // Laptop Bags
  "676": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "1000123": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "1000135": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "1000136": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,
  "1000137": COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags,

  // Presenters & Office
  "1000138": COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote,
  "1000139": COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote,

  // Network & Routers & PC Components
  "410": COMMON_MARKETPLACE_ATTRIBUTES.network_router,
  "45": COMMON_MARKETPLACE_ATTRIBUTES.gpu_graphics_card,
  "121": COMMON_MARKETPLACE_ATTRIBUTES.motherboard,
  "103939": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "319": COMMON_MARKETPLACE_ATTRIBUTES.cpu_processor,
  "1000125": COMMON_MARKETPLACE_ATTRIBUTES.network_router,
  "1000126": COMMON_MARKETPLACE_ATTRIBUTES.network_router,
  "1000127": COMMON_MARKETPLACE_ATTRIBUTES.network_wifi_adapter,
  "1000128": COMMON_MARKETPLACE_ATTRIBUTES.network_router,
  "7000117": COMMON_MARKETPLACE_ATTRIBUTES.network_wifi_adapter,

  // Printers, Scanners, Toner & Barcode POS
  "4": COMMON_MARKETPLACE_ATTRIBUTES.printers_scanners,
  "1000129": COMMON_MARKETPLACE_ATTRIBUTES.printers_scanners,
  "1000130": COMMON_MARKETPLACE_ATTRIBUTES.toner_cartridge,
  "1000131": COMMON_MARKETPLACE_ATTRIBUTES.barcode_pos_scanner,
  "7000116": COMMON_MARKETPLACE_ATTRIBUTES.printers_scanners,

  // Photography Cameras & Accessories
  "2000201": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "2000202": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "2000203": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "2000204": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "2000205": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "2000206": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,
  "2000207": COMMON_MARKETPLACE_ATTRIBUTES.photography_camera,

  // Medical & Healthcare
  "26012174": COMMON_MARKETPLACE_ATTRIBUTES.medical_healthcare,

  // Apparel & Shoes
  "60003858": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "60003859": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "60003857": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "60003860": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101943": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101944": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101945": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101946": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101947": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101948": COMMON_MARKETPLACE_ATTRIBUTES.apparel,
  "12101949": COMMON_MARKETPLACE_ATTRIBUTES.apparel,

  // General Electronics & Specialized Child Accessories
  "1000121": COMMON_MARKETPLACE_ATTRIBUTES.webcam_camera,
  "7000111": COMMON_MARKETPLACE_ATTRIBUTES.webcam_camera,
  "1000294": COMMON_MARKETPLACE_ATTRIBUTES.webcam_camera,
  "1000132": COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware,
  "1000133": COMMON_MARKETPLACE_ATTRIBUTES.tech_chemicals,
  "1000134": COMMON_MARKETPLACE_ATTRIBUTES.power_strip_socket,
  "103693": COMMON_MARKETPLACE_ATTRIBUTES.power_strip_socket,
  "7000128": COMMON_MARKETPLACE_ATTRIBUTES.power_strip_socket,
  "1000296": COMMON_MARKETPLACE_ATTRIBUTES.power_strip_socket,
  "1000140": COMMON_MARKETPLACE_ATTRIBUTES.stylus_pen,
  "7000127": COMMON_MARKETPLACE_ATTRIBUTES.stylus_pen,
  "1000188": COMMON_MARKETPLACE_ATTRIBUTES.electronics,
  "1000189": COMMON_MARKETPLACE_ATTRIBUTES.electronics,
  "2000104": COMMON_MARKETPLACE_ATTRIBUTES.tv_mount_remote,
  "2000105": COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone,
  "371974": COMMON_MARKETPLACE_ATTRIBUTES.dect_landline_phone,
  "606": COMMON_MARKETPLACE_ATTRIBUTES.dect_landline_phone,
  "7000208": COMMON_MARKETPLACE_ATTRIBUTES.dect_landline_phone,
  "1000302": COMMON_MARKETPLACE_ATTRIBUTES.dect_landline_phone,
  "7000126": COMMON_MARKETPLACE_ATTRIBUTES.tech_chemicals,
  "1000295": COMMON_MARKETPLACE_ATTRIBUTES.tech_chemicals,

  // Home Decoration & Home Decoration Products
  "8000100": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000120": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000121": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000122": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000123": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000124": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000125": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000126": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000127": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "8000128": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "80101": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "80102": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "7000405": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "106": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "1000630": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,
  "1000632": COMMON_MARKETPLACE_ATTRIBUTES.home_decoration,

  // Home Textile
  "8000110": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000111": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000112": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000113": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000114": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000115": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000116": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "8000117": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "18021949": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "801": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "7000406": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "107": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,
  "1000631": COMMON_MARKETPLACE_ATTRIBUTES.home_textile,

  // Storage Products (Verified live HB leaf IDs + legacy virtual compatibility)
  "8000130": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "8000131": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "8000132": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "8000133": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "8000134": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "8000135": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "9010271": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "9010270": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "9010268": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "9010267": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "60004981": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "60004983": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "60004987": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "60003720": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "18021928": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "80383030": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "60003938": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "1300939": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "80103": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "7000407": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "113": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,
  "1000633": COMMON_MARKETPLACE_ATTRIBUTES.storage_products,

  // Organizers (Verified live HB leaf IDs + legacy virtual compatibility)
  "8000140": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000141": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000142": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000143": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000144": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000145": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000146": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000147": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "8000148": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "9010269": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "80485001": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "60004980": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "60004982": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "60003486": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "278747": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "80667015": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "80146018": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "80104": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "7000408": COMMON_MARKETPLACE_ATTRIBUTES.organizers,
  "1000634": COMMON_MARKETPLACE_ATTRIBUTES.organizers,

  // Pet Shop & Kediler (Hepsiburada, Trendyol, Amazon, Pazarama, N11)
  "9000100": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "9000110": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "9000111": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "9000112": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "9000113": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "9000114": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_litter,
  "9000115": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000116": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000117": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000118": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000119": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000120": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000121": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "9000122": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "90101": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "90102": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "90103": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_litter,
  "90104": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "90105": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "90106": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories,
  "7000801": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "7000802": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "7000803": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_litter,
  "114": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "115": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_litter,
  "1000801": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "1000802": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "1000803": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food,
  "1000804": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_litter,
  "1000805": COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories
};

// Returns relevant attributes based on Child Category Name/Path first, then Category ID
export function getAttributesForCategory(catName: string, paths: string[] = [], categoryId?: string | number): MarketplaceAttribute[] {
  const safePaths: string[] = Array.isArray(paths) ? [...paths] : (typeof paths === "string" ? [paths] : []);
  let resolvedCatId = categoryId !== undefined && categoryId !== null ? String(categoryId).trim() : "";
  let resolvedCatName = String(catName || "").trim();

  // If catName is purely numeric or is an ID and categoryId was not supplied, treat catName as categoryId
  if (!resolvedCatId && /^\d+$/.test(resolvedCatName)) {
    resolvedCatId = resolvedCatName;
    resolvedCatName = "";
  }

  // Always hydrate category name & paths from catalog when resolvedCatId is known and name/paths are missing
  if (resolvedCatId && (!resolvedCatName || /^\d+$/.test(resolvedCatName) || safePaths.length === 0)) {
    const allKnown = [
      ...HEPSIBURADA_DEFAULT_CATEGORIES,
      ...TRENDYOL_DEFAULT_CATEGORIES,
      ...AMAZON_DEFAULT_CATEGORIES,
      ...N11_DEFAULT_CATEGORIES,
      ...PAZARAMA_DEFAULT_CATEGORIES
    ];
    const foundCat = allKnown.find(c => String(c.id) === resolvedCatId);
    if (foundCat) {
      if (!resolvedCatName || /^\d+$/.test(resolvedCatName)) {
        resolvedCatName = foundCat.name || foundCat.displayName || "";
      }
      if (safePaths.length === 0 && Array.isArray(foundCat.paths)) {
        safePaths.push(...foundCat.paths);
      }
    }
  }

  // Direct O(1) Category ID Schema Resolution (when Category ID is valid and not the generic 2147483647 placeholder)
  if (resolvedCatId && resolvedCatId !== "2147483647" && resolvedCatId !== "0" && resolvedCatId !== "null" && resolvedCatId !== "undefined" && CATEGORY_ID_ATTRIBUTE_MAP[resolvedCatId]) {
    const isGenericLaptopParent = ["98", "3000500", "103165"].includes(resolvedCatId);
    if (!isGenericLaptopParent) {
      return CATEGORY_ID_ATTRIBUTE_MAP[resolvedCatId];
    }
  }

  const rawLeaf = String(resolvedCatName || (safePaths.length > 0 ? safePaths[safePaths.length - 1] : "") || "");
  const rawFull = `${resolvedCatName} ${safePaths.join(" ")}`;
  const leafText = `${rawLeaf.replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase()} ${normalizeCategoryText(rawLeaf)}`.trim();
  const text = `${rawFull.replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase()} ${normalizeCategoryText(rawFull)}`.trim();

  // Child Category Specific Override Checks (Ensures child categories like 'Notebook Çantası', 'Laptop Standı', 'Mouse Pad', 'Sunum Kumandası' NEVER inherit parent category fields!)
  if (
    text.includes("notebook çanta") ||
    text.includes("laptop çanta") ||
    text.includes("notebook canta") ||
    text.includes("laptop canta") ||
    text.includes("notebook kılıf") ||
    text.includes("laptop kılıf") ||
    text.includes("evrak çanta") ||
    text.includes("sırt çanta") ||
    text.includes("sirt canta") ||
    text.includes("çanta 13") ||
    text.includes("çanta 14") ||
    text.includes("çanta 15") ||
    text.includes("çanta 16") ||
    text.includes("çanta 17") ||
    text.includes("sleeve") ||
    (text.includes("notebook") && text.includes("çanta")) ||
    (text.includes("laptop") && text.includes("çanta"))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags;
  }

  if (
    text.includes("laptop stand") ||
    text.includes("notebook stand") ||
    text.includes("laptop soğutucu") ||
    text.includes("notebook soğutucu") ||
    text.includes("monitör stand")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.laptop_stand_cooler;
  }

  if (
    text.includes("mouse pad") ||
    text.includes("mousepad") ||
    text.includes("masa pedi")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.mousepad;
  }

  if (
    text.includes("sunum kumanda") ||
    text.includes("presenter") ||
    text.includes("lazer pointer") ||
    text.includes("laser pointer")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote;
  }

  if (
    text.includes("barkod okuyucu") ||
    text.includes("barkod yazıcı") ||
    text.includes("barkod sarf") ||
    text.includes("termal yazıcı") ||
    text.includes("el terminali") ||
    text.includes("el terminal") ||
    text.includes("pda terminal")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.barcode_pos_scanner;
  }

  if (
    text.includes("toner") ||
    text.includes("kartuş") ||
    text.includes("kartus") ||
    (text.includes("sarf malzeme") && !text.includes("barkod"))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.toner_cartridge;
  }

  // Child Category Override: Teknoloji Kimyasalları, Contact Cleaner, Degreaser, Termal Macun
  if (
    text.includes("contact cleaner") ||
    text.includes("kontak sprey") ||
    text.includes("degreaser") ||
    text.includes("yağ çözücü") ||
    text.includes("termal macun") ||
    text.includes("teknoloji kimyasal") ||
    (text.includes("kimyasal") && (text.includes("soğutma") || text.includes("temiz")))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.tech_chemicals;
  }

  // Child Category Override: Medikal Cihaz, Tansiyon Aleti, Hasta Bakım, Boru Tipi Yatak, Hasta Önlüğü
  if (
    text.includes("tansiyon alet") ||
    text.includes("medikal cihaz") ||
    text.includes("hasta bakım") ||
    text.includes("hasta bakim") ||
    text.includes("boru tipi yatak") ||
    text.includes("havalı yatak") ||
    text.includes("hasta önlüğü") ||
    text.includes("hasta onlugu") ||
    text.includes("nebulizatör") ||
    text.includes("oksimetre")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.medical_healthcare;
  }

  // Child Category Override: Web Kamerası (Webcam)
  if (
    text.includes("webcam") ||
    text.includes("web kamera") ||
    text.includes("yayıncı kamera") ||
    text.includes("yayinci kamera")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.webcam_camera;
  }

  // Child Category Override: Akım Korumalı Priz, Grup Priz & Uzatma Kablosu
  if (
    text.includes("akım korumalı priz") ||
    text.includes("akim korumali priz") ||
    text.includes("grup priz") ||
    text.includes("uzatma kablo") ||
    text.includes("çoklu priz") ||
    text.includes("coklu priz")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.power_strip_socket;
  }

  // Child Category Override: Dokunmatik Kalem (Stylus)
  if (
    text.includes("stylus") ||
    text.includes("dokunmatik kalem") ||
    text.includes("ipad kalem") ||
    text.includes("tablet kalem")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.stylus_pen;
  }

  // Child Category Override: Telsiz & Masaüstü DECT Telefon
  if (
    text.includes("telsiz telefon") ||
    text.includes("dect telefon") ||
    text.includes("masaüstü telefon") ||
    text.includes("masaustu telefon") ||
    text.includes("sabit telefon") ||
    text.includes("ip telefon")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.dect_landline_phone;
  }

  // Child Category Override: TV Askı Aparatları & Kumanda
  if (
    text.includes("tv askı") ||
    text.includes("tv aski") ||
    text.includes("duvar askı aparat") ||
    text.includes("tv kumanda") ||
    text.includes("uydu kumanda")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.tv_mount_remote;
  }

  // Wi-Fi Adaptörleri, USB Wi-Fi, Ağ Kartları & Bluetooth Dongle
  if (
    text.includes("1000127") ||
    text.includes("wi-fi adaptör") ||
    text.includes("wifi adaptör") ||
    text.includes("wifi adaptor") ||
    text.includes("wi-fi adaptor") ||
    text.includes("ağ adaptör") ||
    text.includes("ag adaptor") ||
    text.includes("kablosuz adaptör") ||
    text.includes("kablosuz adaptor") ||
    text.includes("kablosuz alıcı") ||
    text.includes("kablosuz alici") ||
    text.includes("usb wifi") ||
    text.includes("usb wi-fi") ||
    text.includes("wifi alıcı") ||
    text.includes("wifi alici") ||
    text.includes("ağ kartı") ||
    text.includes("ag karti") ||
    text.includes("bluetooth adaptör") ||
    text.includes("bluetooth adaptor") ||
    text.includes("dongle")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.network_wifi_adapter;
  }

  // 0a. Tablet Bilgisayarlar & iPad (Device itself) - MUST match before phone accessories!
  if (
    (
      text.includes("371972") ||
      text.includes("1000276") ||
      text.includes("tablet bilgisayar") ||
      text.includes("ipad") ||
      (text.includes("tablet") && !text.includes("kılıf") && !text.includes("kilif") && !text.includes("cam") && !text.includes("koruyucu") && !text.includes("kalem") && !text.includes("tutucu") && !text.includes("çanta") && !text.includes("canta") && !text.includes("şarj") && !text.includes("sarj") && !text.includes("stant") && !text.includes("stand"))
    ) && !text.includes("servis")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.tablet_devices;
  }

  // 0b. Notebook Adaptörleri, Bataryaları & Güç Kabloları (Dell, Asus, HP, Lenovo vb.) - MUST match before phone chargers!
  if (
    text.includes("notebook adaptör") ||
    text.includes("laptop adaptör") ||
    text.includes("notebook adaptor") ||
    text.includes("laptop adaptor") ||
    text.includes("laptop batarya") ||
    text.includes("notebook batarya") ||
    text.includes("güç kablosu-laptop") ||
    text.includes("guc kablosu-laptop") ||
    text.includes("dell notebook adaptör") ||
    text.includes("asus notebook adaptör") ||
    text.includes("hp notebook adaptör") ||
    text.includes("lenovo notebook adaptör") ||
    text.includes("macbook şarj") ||
    text.includes("macbook adaptor") ||
    text.includes("notebook şarj") ||
    (text.includes("adaptör") && (text.includes("notebook") || text.includes("laptop") || text.includes("dell") || text.includes("asus") || text.includes("hp") || text.includes("lenovo") || text.includes("bilgisayar"))) ||
    (text.includes("batarya") && (text.includes("notebook") || text.includes("laptop")))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.notebook_adapters;
  }

  // 0b-2. Dizüstü Bilgisayar (Laptop / Notebook), Masaüstü PC & Mini PC (Device itself)
  if (
    (
      leafText === "notebook" ||
      leafText === "laptop" ||
      leafText.includes("dizüstü bilgisayar") ||
      leafText.includes("dizustu bilgisayar") ||
      leafText.includes("masaüstü bilgisayar") ||
      leafText.includes("masaustu bilgisayar") ||
      leafText.includes("mini pc") ||
      leafText.includes("all-in-one") ||
      text.includes("dizüstü bilgisayar") ||
      text.includes("masaüstü bilgisayar") ||
      text.includes("mini pc") ||
      ((text.includes("notebook") || text.includes("laptop")) && !text.includes("çanta") && !text.includes("canta") && !text.includes("kılıf") && !text.includes("kilif") && !text.includes("stand") && !text.includes("soğutucu") && !text.includes("sogutucu") && !text.includes("adaptör") && !text.includes("adaptor") && !text.includes("batarya") && !text.includes("ram") && !text.includes("kablo") && !text.includes("şarj") && !text.includes("sarj"))
    ) && !text.includes("servis")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.laptop_computer;
  }

  // 0c. USB Hub, Type-C Çoklayıcı & Çoğaltıcılar (#1000122) - MUST match BEFORE USB Flash Storage and Cables!
  if (
    text.includes("1000122") ||
    text.includes("usb hub") ||
    text.includes("usb-c hub") ||
    text.includes("type-c hub") ||
    text.includes("type c hub") ||
    text.includes("multihub") ||
    text.includes("hub&çoğaltıcı") ||
    text.includes("hub & çoğaltıcı") ||
    text.includes("hub çoğaltıcı") ||
    text.includes("çoğaltıcı") ||
    text.includes("cogaltici") ||
    text.includes("type-c çoklayıcı") ||
    text.includes("type c çoklayıcı") ||
    text.includes("type-c coklayici") ||
    text.includes("çoklayıcı adaptör") ||
    text.includes("coklayici adaptor") ||
    text.includes("multiport") ||
    text.includes("docking station") ||
    ((text.includes("usb") || text.includes("kablo")) && (text.includes("hub") || text.includes("çoklayıcı") || text.includes("coklayici") || text.includes("çoğaltıcı") || text.includes("cogaltici")))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.usb_hub_adapters;
  }

  // 0d. Kablo & Görüntü/Ağ/Ses Kablo ve Dönüştürücüleri (#1000181 - #1000187)
  if (
    text.includes("1000181") ||
    text.includes("1000182") ||
    text.includes("1000183") ||
    text.includes("1000184") ||
    text.includes("1000185") ||
    text.includes("1000186") ||
    text.includes("1000187") ||
    text.includes("hdmi kablo") ||
    text.includes("displayport kablo") ||
    text.includes("ethernet kablo") ||
    text.includes("ses&görüntü kablosu") ||
    text.includes("ses & görüntü kablosu") ||
    text.includes("görüntü kablo") ||
    text.includes("ses kablo") ||
    text.includes("cat6") ||
    text.includes("cat7") ||
    text.includes("aux kablo") ||
    (text.includes("kablo") && text.includes("dönüştürücü") && !text.includes("şarj") && !text.includes("sarj") && !text.includes("data") && !text.includes("apple") && !text.includes("iphone") && !text.includes("telefon"))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.cables_converters;
  }

  // 0e. Kulaklık & Hoparlör / Speaker (MUST match BEFORE generic 'kablo' in phone_accessories so 'Kablolu Kulaklık' and 'Kablolu Speaker' get audio_headphone!)
  if (
    text.includes("kulaklık") ||
    text.includes("kulaklik") ||
    text.includes("headphone") ||
    text.includes("earphone") ||
    text.includes("tws") ||
    text.includes("soundbar") ||
    text.includes("hoparlör") ||
    text.includes("hoparlor") ||
    text.includes("speaker") ||
    text.includes("ses sistemi") ||
    text.includes("ses sistemleri")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone;
  }

  // 0f. Ağ, Modem, Router, Switch & USB Bluetooth/Wi-Fi Adaptörler (MUST match before generic 'usb' in usb_storage!)
  if (
    text.includes("modem") ||
    text.includes("router") ||
    text.includes("switch") ||
    text.includes("ağ ekipman") ||
    text.includes("kablolama ekipman") ||
    text.includes("access point") ||
    text.includes("powerline") ||
    text.includes("usb bluetooth") ||
    text.includes("bluetooth adaptör") ||
    text.includes("wi-fi") ||
    text.includes("network")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.network_router;
  }

  // 0g. RAM & Sistem Belleği (Laptop RAM / PC RAM) - MUST match BEFORE generic 'bellek' in usb_storage!
  if (
    text.includes("laptop ram") ||
    text.includes("pc ram") ||
    text.includes("ram (bellek") ||
    text.includes("ram bellek") ||
    text.includes("ddr4") ||
    text.includes("ddr5") ||
    text.includes("so-dimm") ||
    /\bram\b/.test(text)
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.ram_memory;
  }

  // 1. Laptop & Notebook Çantaları, Kılıfları, Sleeveler (MUST match BEFORE phone accessories!)
  if (
    text.includes("notebook çanta") ||
    text.includes("laptop çanta") ||
    text.includes("notebook kılıf") ||
    text.includes("laptop kılıf") ||
    text.includes("evrak çanta") ||
    text.includes("sırt çanta") ||
    text.includes("sleeve") ||
    text.includes("laptop çantaları") ||
    text.includes("notebook çantaları") ||
    (text.includes("laptop") && (text.includes("çanta") || text.includes("kılıf"))) ||
    (text.includes("notebook") && (text.includes("çanta") || text.includes("kılıf")))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.laptop_bags;
  }

  // 2. Sunum Kumandaları, Presenter, Lazer Pointer
  if (
    text.includes("sunum kumanda") ||
    text.includes("presenter") ||
    text.includes("lazer pointer") ||
    text.includes("laser pointer") ||
    text.includes("sunum kumandasi") ||
    text.includes("sunum ekipman")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.presenter_remote;
  }

  // 3. USB Flash Bellek & Veri Depolama (MUST match BEFORE photography/camera to avoid false positives on 'flas'/'flash')
  if (
    text.includes("usb flash") ||
    text.includes("flash bellek") ||
    text.includes("flash drive") ||
    text.includes("usb drive") ||
    text.includes("usb bellek") ||
    (text.includes("usb") && text.includes("bellek")) ||
    (text.includes("veri depolama") && (text.includes("usb") || text.includes("flash") || text.includes("bellek")))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.usb_storage;
  }

  // 3.5. Güvenlik & IP Kameraları (#2000103) - MUST match BEFORE photography_camera!
  if (
    text.includes("2000103") ||
    text.includes("7000304") ||
    text.includes("güvenlik kamera") ||
    text.includes("guvenlik kamera") ||
    text.includes("ip kamera") ||
    text.includes("ip güvenlik") ||
    text.includes("güvenlik sistemleri") ||
    (text.includes("güvenlik") && text.includes("kamera"))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.security_camera;
  }

  // 4. Fotoğrafçılık, Kameralar, Tripod, Lens, Aksiyon Kamera, Kamera Çantası
  if (
    text.includes("fotoğraf") ||
    text.includes("fotograf") ||
    text.includes("tripod") ||
    text.includes("monopod") ||
    text.includes("gimbal") ||
    text.includes("lens") ||
    text.includes("tepe flaş") ||
    text.includes("stüdyo flaş") ||
    (text.includes("flaş") && !text.includes("flash") && !text.includes("bellek")) ||
    (text.includes("kamera") && !text.includes("webcam") && !text.includes("web kamerası"))
  ) {
    if (text.includes("webcam") || text.includes("web kamerası")) {
      return COMMON_MARKETPLACE_ATTRIBUTES.electronics;
    }
    return COMMON_MARKETPLACE_ATTRIBUTES.photography_camera;
  }

  // 5. Diğer USB Bellek & Veri Depolama Fallback
  if (
    (text.includes("usb") && !text.includes("kablo") && !text.includes("şarj")) ||
    text.includes("flash") ||
    text.includes("bellekler")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.usb_storage;
  }

  // 5. Kart Okuyucu & Hafıza Kartları
  if (
    text.includes("kart okuyucu") ||
    text.includes("hafıza kart") ||
    text.includes("hafiza kart") ||
    text.includes("microsd") ||
    text.includes("sd kart") ||
    (text.includes("depolama") && text.includes("kartlar"))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.memory_cards;
  }

  // 6a. RAM & Bellek
  if (
    text.includes("ram") ||
    text.includes("bellek") ||
    text.includes("ddr4") ||
    text.includes("ddr5") ||
    text.includes("so-dimm")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.ram_memory;
  }

  // 6b. Anakart / Motherboard
  if (
    text.includes("anakart") ||
    text.includes("motherboard") ||
    text.includes("chipset") ||
    text.includes("yonga seti")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.motherboard;
  }

  // 6c. İşlemci / CPU
  if (
    text.includes("işlemci") ||
    text.includes("islemci") ||
    text.includes("processor") ||
    text.includes("ryzen") ||
    text.includes("intel core")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.cpu_processor;
  }

  // 6d. Ekran Kartı / GPU
  if (
    text.includes("ekran kartı") ||
    text.includes("ekran karti") ||
    text.includes("graphics card") ||
    text.includes("vram") ||
    text.includes("rtx") ||
    text.includes("gtx") ||
    text.includes("radeon")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.gpu_graphics_card;
  }

  // 6e. Monitör & Ekran & Televizyon
  if (
    text.includes("monitör") ||
    text.includes("monitor") ||
    text.includes("ekranlar") ||
    text.includes("televizyon") ||
    text.includes("smart tv") ||
    text.includes("oled tv") ||
    text.includes("qled tv")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.monitors_screens;
  }

  // 6f. Klavye & Mouse / Fare
  if (
    text.includes("klavye") ||
    text.includes("mouse") ||
    text.includes("fare") ||
    text.includes("mousepad")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.keyboards_mice;
  }

  // 6g. Güç Kaynağı (PSU) & Bilgisayar Kasası
  if (
    text.includes("güç kaynağı") ||
    text.includes("guc kaynagi") ||
    text.includes("psu") ||
    text.includes("bilgisayar kasası") ||
    text.includes("kasa")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.power_supply_case;
  }

  // 6h. Soğutucu & Fan
  if (
    text.includes("soğutucu") ||
    text.includes("sogutucu") ||
    text.includes("sıvı soğutma") ||
    text.includes("fan") ||
    text.includes("radyatör")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.pc_cooling;
  }

  // 6i. Yazıcı & Tarayıcı
  if (
    text.includes("yazıcı") ||
    text.includes("yazici") ||
    text.includes("tarayıcı") ||
    text.includes("toner") ||
    text.includes("kartuş")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.printers_scanners;
  }

  // 6j. Ağ & Router & Modem
  if (
    text.includes("modem") ||
    text.includes("router") ||
    text.includes("ağ ekipman") ||
    text.includes("access point") ||
    text.includes("wi-fi")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.network_router;
  }

  // 6k. SSD & Sabit Disk & Harddisk Kutusu
  if (
    text.includes("ssd") ||
    text.includes("harddisk") ||
    text.includes("hard disk") ||
    text.includes("sabit disk") ||
    text.includes("harici disk") ||
    text.includes("taşınabilir disk") ||
    text.includes("m.2") ||
    text.includes("nvme")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.ssd_hardware;
  }

  // 6l. Akıllı Cep Telefonu Cihazı (CEP TELEFONU > IPHONE, Akıllı Telefonlar - Cihazın kendisi)
  if (
    (
      leafText === "iphone" ||
      leafText === "cep telefonu" ||
      leafText === "akıllı telefon" ||
      leafText === "akilli telefon" ||
      text.includes("akıllı cep telefon") ||
      text.includes("cep telefonu > iphone") ||
      (text.includes("cep telefonu") && !text.includes("aksesuar") && !text.includes("kılıf") && !text.includes("kilif") && !text.includes("şarj") && !text.includes("sarj") && !text.includes("kablo") && !text.includes("cam") && !text.includes("koruyucu") && !text.includes("tutucu") && !text.includes("powerbank"))
    ) && !text.includes("dect") && !text.includes("telsiz")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.smartphone_devices;
  }

  // 7. Telefon Aksesuar / Telefon Kılıfı / Şarj (Ensure laptop/notebook/bags/camera are excluded!)
  if (
    text.includes("telefon") ||
    text.includes("cep telefonu") ||
    text.includes("powerbank") ||
    text.includes("ekran koruyucu") ||
    (text.includes("kılıf") && !text.includes("laptop") && !text.includes("notebook") && !text.includes("kamera") && !text.includes("fotoğraf")) ||
    (text.includes("şarj") && !text.includes("pil") && !text.includes("laptop")) ||
    text.includes("kablo")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.phone_accessories;
  }

  // 8. Kulaklık & Ses
  if (
    text.includes("kulaklık") ||
    text.includes("headphone") ||
    text.includes("earphone") ||
    text.includes("tws") ||
    text.includes("soundbar") ||
    text.includes("hoparlör")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.audio_headphone;
  }

  // 9. Akıllı Saat & Bileklik
  if (
    text.includes("akıllı saat") ||
    text.includes("smart watch") ||
    text.includes("bileklik") ||
    text.includes("smartband")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.smartwatch;
  }

  // 9a. Organizerler & Düzenleyiciler
  if (
    text.includes("organizer") ||
    text.includes("organizerler") ||
    text.includes("düzenleyici") ||
    text.includes("duzenleyici") ||
    text.includes("çekmece içi") ||
    text.includes("cekmece ici") ||
    text.includes("dolap içi düzenleyici") ||
    text.includes("banyo organizer") ||
    text.includes("makyaj organizer") ||
    text.includes("ayakkabı organizer") ||
    text.includes("masaüstü organizer") ||
    text.includes("buzdolabı organizer") ||
    text.includes("takı organizer")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.organizers;
  }

  // 9b. Saklama Ürünleri & Hurçlar
  if (
    text.includes("saklama") ||
    text.includes("saklama ürünleri") ||
    text.includes("saklama urunleri") ||
    text.includes("saklama kutu") ||
    text.includes("hurç") ||
    text.includes("hurc") ||
    text.includes("vakumlu poşet") ||
    text.includes("vakumlu poset") ||
    text.includes("erzak kabı") ||
    text.includes("erzak kabi") ||
    text.includes("kuru gıda saklama") ||
    text.includes("giysi kılıf") ||
    text.includes("elbise kılıf") ||
    text.includes("elbise askısı") ||
    text.includes("çamaşır sepeti") ||
    text.includes("camasir sepeti") ||
    text.includes("çamaşır yıkama torba") ||
    text.includes("çamaşır yıkama file") ||
    text.includes("valiz kılıf") ||
    text.includes("ayakkabı kutusu") ||
    text.includes("takı kutusu") ||
    text.includes("dekoratif kutu")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.storage_products;
  }

  // 9c. Ev Tekstili
  if (
    text.includes("ev tekstil") ||
    text.includes("nevresim") ||
    text.includes("çarşaf") ||
    text.includes("carsaf") ||
    text.includes("yorgan") ||
    text.includes("battaniye") ||
    text.includes("havlu") ||
    text.includes("bornoz") ||
    text.includes("perde") ||
    text.includes("tül") ||
    text.includes("tul") ||
    text.includes("kırlent") ||
    text.includes("kirlent") ||
    text.includes("yatak örtü") ||
    text.includes("yatak ortu") ||
    text.includes("pike") ||
    text.includes("halı") ||
    text.includes("hali") ||
    text.includes("kilim") ||
    text.includes("koltuk örtü") ||
    text.includes("masa örtü")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.home_textile;
  }

  // 9d. Ev Dekorasyon & Ev Dekorasyon Ürünleri
  if (
    text.includes("dekorasyon") ||
    text.includes("dekoratif") ||
    text.includes("tablo") ||
    text.includes("duvar saati") ||
    text.includes("vazo") ||
    text.includes("saksı") ||
    text.includes("saksi") ||
    text.includes("biblo") ||
    text.includes("heykel") ||
    text.includes("mumluk") ||
    text.includes("şamdan") ||
    text.includes("samdan") ||
    text.includes("oda koku") ||
    text.includes("difüzör") ||
    text.includes("difuzor") ||
    text.includes("yapay çiçek") ||
    text.includes("yapay cicek") ||
    (text.includes("ayna") && !text.includes("araba") && !text.includes("oto")) ||
    (text.includes("çerçeve") && !text.includes("gözlük"))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.home_decoration;
  }

  // 10. Giyim & Ayakkabı
  if (
    text.includes("ayakkabı") ||
    text.includes("giyim") ||
    text.includes("tişört") ||
    text.includes("pantolon") ||
    text.includes("elbise") ||
    text.includes("kaban") ||
    text.includes("mont") ||
    text.includes("apparel") ||
    text.includes("shoes")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.apparel;
  }

  // 11. Oto Aksesuar
  if (
    text.includes("oto") ||
    text.includes("araba") ||
    text.includes("motosiklet") ||
    text.includes("automotive")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.auto;
  }

  // 12. Ev & Mutfak
  if (
    text.includes("mutfak") ||
    text.includes("kahve") ||
    text.includes("süpürge") ||
    text.includes("tencere") ||
    text.includes("küçük ev aletleri")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.home_kitchen;
  }

  // 13. Kozmetik
  if (
    text.includes("kozmetik") ||
    text.includes("parfüm") ||
    text.includes("krem") ||
    text.includes("cilt") ||
    text.includes("sağlık") ||
    text.includes("beauty")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.cosmetics;
  }

  // 13b. Pet Shop & Kediler: Kedi Kumu (Must match before general pet/accessories)
  if (
    text.includes("kedi kumu") ||
    text.includes("kedi kum") ||
    text.includes("bentonit") ||
    text.includes("tofu kum") ||
    text.includes("silika kum") ||
    text.includes("kristal kum") ||
    (text.includes("kum") && (text.includes("kedi") || text.includes("pet")))
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_litter;
  }

  // 13c. Pet Shop & Kediler: Aksesuarlar, Tırmalama, Tuvalet, Yatak & Taşıma
  if (
    text.includes("tırmalama") ||
    text.includes("tirmalama") ||
    text.includes("kedi tuvalet") ||
    text.includes("tuvalet kabı") ||
    text.includes("kum küreği") ||
    text.includes("kedi yatak") ||
    text.includes("kedi yuva") ||
    text.includes("kedi çadır") ||
    text.includes("kedi cadir") ||
    text.includes("kedi taşıma") ||
    text.includes("kedi tasima") ||
    text.includes("kedi tasma") ||
    text.includes("kedi oyuncak") ||
    text.includes("kedi su pınarı") ||
    text.includes("su pınarı") ||
    text.includes("kedi mama kabı") ||
    text.includes("furminator") ||
    text.includes("kedi tarağı") ||
    text.includes("kedi tarak")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_accessories;
  }

  // 13d. Pet Shop & Kediler: Kuru/Yaş Mama, Ödül & Macunlar
  if (
    text.includes("kuru kedi") ||
    text.includes("yaş kedi") ||
    text.includes("yas kedi") ||
    text.includes("kedi mama") ||
    text.includes("konserve kedi") ||
    text.includes("kedi ödül") ||
    text.includes("kedi odul") ||
    text.includes("kedi macun") ||
    text.includes("malt macun") ||
    text.includes("malt pasta") ||
    text.includes("catnip") ||
    text.includes("kedi püre") ||
    text.includes("kedi çorba") ||
    text.includes("kediler") ||
    text.includes("pet shop") ||
    text.includes("petshop") ||
    text.includes("evcil hayvan")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.pet_cat_food;
  }

  // 14. Genel Elektronik & Çevre Birimleri
  if (
    text.includes("elektronik") ||
    text.includes("çevre birimleri") ||
    text.includes("cevre birimleri") ||
    text.includes("tv") ||
    text.includes("televizyon") ||
    text.includes("monitör") ||
    text.includes("klavye") ||
    text.includes("mouse") ||
    text.includes("electronics")
  ) {
    return COMMON_MARKETPLACE_ATTRIBUTES.electronics;
  }

  return COMMON_MARKETPLACE_ATTRIBUTES.general;
}

/**
 * Builds an isolated per-local-category attribute storage key so two different store subcategories
 * mapped to the same marketplace category ID NEVER overwrite each other's mandatory attributes
 * (e.g., "Düzenleyiciler > Yastık Hurcu::60004981" vs "Düzenleyiciler > Çekmece Düzenleyici::60004981").
 */
export function buildScopedCategoryAttrKey(localCat: string, marketCatId: string | number): string {
  const cleanLocal = String(localCat || "").trim();
  const cleanId = String(marketCatId ?? "").trim();
  if (cleanLocal && cleanId) return `${cleanLocal}::${cleanId}`;
  return cleanLocal || cleanId;
}

/**
 * Resolves configured marketplace attributes for a specific local category / subcategory
 * with strict per-subcategory isolation and backward-compatible legacy fallback.
 */
export function resolveScopedCategoryAttributes(
  attrMap: Record<string, Record<string, any>> | undefined | null,
  localCat: string | undefined | null,
  marketCatId: string | number | undefined | null,
  options?: {
    allowLegacyFallback?: boolean;
    mainCategory?: string;
    subCategory?: string;
    includeMainFallback?: boolean;
  }
): Record<string, any> {
  if (!attrMap || typeof attrMap !== "object") return {};
  const cleanId = String(marketCatId ?? "").trim();
  const cleanLocal = String(localCat || "").trim();
  const allowLegacy = options?.allowLegacyFallback !== false;

  const hasSeparator = cleanLocal.includes(">");
  const subCat = String(
    options?.subCategory || (hasSeparator ? cleanLocal.split(">").pop() : "")
  ).trim();
  const mainCat = String(
    options?.mainCategory || (hasSeparator ? cleanLocal.split(">")[0] : cleanLocal)
  ).trim();

  // 1. Exact scoped local category + marketCatId (highest priority — 100% isolated per subcategory)
  if (cleanLocal && cleanId) {
    const exactScoped = `${cleanLocal}::${cleanId}`;
    if (attrMap[exactScoped] && typeof attrMap[exactScoped] === "object") {
      return attrMap[exactScoped];
    }
    if (hasSeparator && mainCat && subCat) {
      const spacedScoped = `${mainCat} > ${subCat}::${cleanId}`;
      if (attrMap[spacedScoped] && typeof attrMap[spacedScoped] === "object") {
        return attrMap[spacedScoped];
      }
      const compactScoped = `${mainCat}>${subCat}::${cleanId}`;
      if (attrMap[compactScoped] && typeof attrMap[compactScoped] === "object") {
        return attrMap[compactScoped];
      }
    }
  }

  // 2. Scoped leaf subcategory + marketCatId (when resolved from product sub_category alone)
  if (subCat && cleanId) {
    const subScoped = `${subCat}::${cleanId}`;
    if (attrMap[subScoped] && typeof attrMap[subScoped] === "object") {
      return attrMap[subScoped];
    }
  }

  // 3. Exact localCat key without ::id suffix (if stored without marketplace ID suffix)
  if (cleanLocal && attrMap[cleanLocal] && typeof attrMap[cleanLocal] === "object") {
    return attrMap[cleanLocal];
  }

  // 4. Optional parent main-category fallback (ONLY used during product publishing/editing, NEVER in category mapping modal)
  if (options?.includeMainFallback && mainCat && subCat && cleanId) {
    const mainScoped = `${mainCat}::${cleanId}`;
    if (attrMap[mainScoped] && typeof attrMap[mainScoped] === "object") {
      return attrMap[mainScoped];
    }
  }

  // 5. Legacy shared bucket fallback (read-only for pre-existing stores; never mutated by new edits)
  if (allowLegacy && cleanId && attrMap[cleanId] && typeof attrMap[cleanId] === "object") {
    return attrMap[cleanId];
  }

  return {};
}
