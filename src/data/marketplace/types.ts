export type MarketplaceSectorType = 'computer' | 'phone' | 'electronics' | 'fashion' | 'home' | 'auto' | 'all' | string;

export interface MarketplaceCategory {
  id: string | number;
  name: string;
  displayName?: string;
  paths?: string[];
  parentName?: string;
  leaf?: boolean;
  available?: boolean;
  status?: string;
  sector?: MarketplaceSectorType;
}

export interface MarketplaceSectorOption {
  id: string;
  name: string;
  iconName: string;
  description: string;
  keywords: string[];
}

export const MARKETPLACE_SECTORS: MarketplaceSectorOption[] = [
  {
    id: 'all',
    name: 'Tüm Sektörler',
    iconName: 'LayoutGrid',
    description: 'Tüm pazar yeri kategorileri',
    keywords: []
  },
  {
    id: 'computer',
    name: 'Bilgisayar & Bilişim',
    iconName: 'Laptop',
    description: 'USB Bellek, Kart Okuyucu, SSD, RAM, PC Donanım, Ağ ve Çevre Birimleri',
    keywords: ['bilgisayar', 'bellek', 'usb', 'ram', 'hafıza', 'kart okuyucu', 'ssd', 'harddisk', 'laptop', 'dizüstü', 'monitör', 'klavye', 'mouse', 'yazıcı', 'toner', 'kartuş', 'modem', 'router', 'anakart', 'işlemci', 'ekran kartı', 'gaming', 'çevre birimleri', 'kasa', 'güç kaynağı', 'barkod']
  },
  {
    id: 'phone',
    name: 'Telefon & Aksesuar',
    iconName: 'Smartphone',
    description: 'Akıllı Telefon, Şarj, Kılıf, Ekran Koruyucu, Powerbank, Bluetooth Kulaklık, Akıllı Saat',
    keywords: ['telefon', 'cep', 'akıllı telefon', 'kılıf', 'şarj', 'kablo', 'powerbank', 'kulaklık', 'tws', 'bluetooth', 'akıllı saat', 'bileklik', 'ekran koruyucu', 'cam', 'tutucu', 'tablet', 'ipad']
  },
  {
    id: 'electronics',
    name: 'Elektronik & TV',
    iconName: 'Tv',
    description: 'Televizyon, Soundbar, Ses Sistemleri, Güvenlik Kameraları, Projeksiyon',
    keywords: ['elektronik', 'televizyon', 'tv', 'soundbar', 'ses sistemi', 'kamera', 'ip kamera', 'güvenlik', 'projeksiyon', 'hoparlör', 'amfi']
  },
  {
    id: 'fashion',
    name: 'Moda & Tekstil',
    iconName: 'Shirt',
    description: 'Kadın & Erkek Giyim, Ayakkabı, Çanta ve Aksesuar',
    keywords: ['giyim', 'ayakkabı', 'sneaker', 'tişört', 'elbise', 'pantolon', 'jean', 'kadın', 'erkek', 'çanta', 'mont', 'ceket', 'çorap', 'iç giyim']
  },
  {
    id: 'home',
    name: 'Ev, Yaşam & Mutfak',
    iconName: 'Home',
    description: 'Ev Dekorasyon, Ev Tekstili, Saklama & Organizerler, Mutfak ve Küçük Ev Aletleri',
    keywords: ['ev', 'yaşam', 'mutfak', 'dekorasyon', 'ev dekorasyon', 'ev tekstili', 'saklama', 'organizer', 'düzenleyici', 'duzenleyici', 'hurç', 'hurc', 'nevresim', 'çarşaf', 'yastık', 'yorgan', 'battaniye', 'havlu', 'perde', 'kırlent', 'yatak örtüsü', 'pike', 'halı', 'kilim', 'tablo', 'duvar saati', 'vazo', 'saksı', 'biblo', 'mumluk', 'şamdan', 'oda kokusu', 'çekmece organizeri', 'saklama kutusu', 'kahve makinesi', 'çay', 'banyo', 'batarya', 'musluk', 'süpürge', 'robot süpürge', 'tencere', 'tava']
  },
  {
    id: 'auto',
    name: 'Oto & Yapı Market',
    iconName: 'Wrench',
    description: 'Otomotiv Aksesuarları, El Aletleri, Hırdavat & Yapı',
    keywords: ['oto', 'araba', 'motosiklet', 'aksesuar', 'paspas', 'koltuk kılıfı', 'matkap', 'hırdavat', 'el aletleri', 'vidalama', 'yapı market']
  },
  {
    id: 'petshop',
    name: 'Pet Shop & Evcil Hayvan',
    iconName: 'Dog',
    description: 'Kedi & Köpek Mamaları, Kedi Kumu, Tuvalet, Tırmalama, Oyuncak ve Pet Aksesuarları',
    keywords: ['pet shop', 'petshop', 'evcil hayvan', 'kedi', 'kediler', 'köpek', 'mama', 'kuru mama', 'yaş mama', 'kedi kumu', 'kedi tuvaleti', 'tırmalama', 'catnip', 'bentonit', 'tasma', 'kedi yatağı', 'taşıma çantası']
  }
];

export function detectCategorySector(catName: string, paths: string[] = []): string {
  const text = (catName + ' ' + (paths || []).join(' ')).toLowerCase();
  for (const s of MARKETPLACE_SECTORS) {
    if (s.id === 'all') continue;
    for (const kw of s.keywords) {
      if (text.includes(kw)) return s.id;
    }
  }
  return 'all';
}

export interface MarketplaceAttribute {
  id: string;
  name: string;
  description?: string;
  mandatory: boolean;
  type: 'text' | 'number' | 'select' | 'boolean';
  values?: string[];
  placeholder?: string;
  defaultValue?: string;
}


// Country list for Origin / Menşei
export const MARKETPLACE_ORIGIN_COUNTRIES = [
  "Çin",
  "Türkiye",
  "Almanya",
  "ABD",
  "Japonya",
  "Güney Kore",
  "Vietnam",
  "Tayvan",
  "İtalya",
  "Fransa",
  "İngiltere",
  "Diğer"
];

// Normalizes Turkish characters and punctuation for clean matching
export function normalizeCategoryText(str: string): string {
  if (!str) return "";
  return str
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
