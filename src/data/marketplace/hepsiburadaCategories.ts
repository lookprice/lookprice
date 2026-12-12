import { MarketplaceCategory } from "./types";

// 1. Standard Hepsiburada Leaf Categories & Attributes
export const HEPSIBURADA_DEFAULT_CATEGORIES: MarketplaceCategory[] = [
  // --- BİLGİSAYAR & VERİ DEPOLAMA (USB BELLEK, KART OKUYUCU, HAFIZA KARTLARI, SSD, RAM) ---
  {
    id: 970, // Hepsiburada Live Category ID: 970 (Usb Bellek)
    name: "USB Flash Bellekler",
    displayName: "Bilgisayar > Veri Depolama > Usb Bellek",
    paths: ["Bilgisayar", "Veri Depolama", "Usb Bellek"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 698, // Hepsiburada Live Category ID: 698 (Kart Okuyucular)
    name: "Kart Okuyucular",
    displayName: "Foto / Kamera > Aksesuarlar > Hafıza Kartı ve Kart Okuyucuları > Kart Okuyucular",
    paths: ["Foto / Kamera", "Aksesuarlar", "Hafıza Kartı ve Kart Okuyucuları", "Kart Okuyucular"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1100011, // Hepsiburada Live Category ID: 1100011 (Sd Kartlar)
    name: "Sd Kartlar",
    displayName: "Foto / Kamera > Aksesuarlar > Hafıza Kartı ve Kart Okuyucuları > Sd Kartlar",
    paths: ["Foto / Kamera", "Aksesuarlar", "Hafıza Kartı ve Kart Okuyucuları", "Sd Kartlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 60003724, // Hepsiburada Live Category ID: 60003724 (Micro Sd Kartlar)
    name: "Hafıza Kartları (MicroSD / SD)",
    displayName: "Foto / Kamera > Aksesuarlar > Hafıza Kartı ve Kart Okuyucuları > Micro Sd Kartlar",
    paths: ["Foto / Kamera", "Aksesuarlar", "Hafıza Kartı ve Kart Okuyucuları", "Micro Sd Kartlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000104,
    name: "Taşınabilir / Harici SSD",
    displayName: "Bilgisayar > Veri Depolama > Taşınabilir Harici SSD",
    paths: ["Bilgisayar", "Veri Depolama", "Taşınabilir SSD"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000105,
    name: "Harici Sabit Diskler (External HDD)",
    displayName: "Bilgisayar > Veri Depolama > Harici Harddiskler",
    paths: ["Bilgisayar", "Veri Depolama", "Harici Harddiskler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000106,
    name: "Dahili SSD Diskler (M.2 NVMe & SATA)",
    displayName: "Bilgisayar > Bileşenler > Dahili SSD Diskler",
    paths: ["Bilgisayar", "Bileşenler", "Dahili SSD"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000107,
    name: "Dahili Sabit Diskler (HDD)",
    displayName: "Bilgisayar > Bileşenler > Dahili Harddiskler (HDD)",
    paths: ["Bilgisayar", "Bileşenler", "Dahili Harddisk"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000108,
    name: "RAM / Bellek (DDR4 & DDR5)",
    displayName: "Bilgisayar > Bileşenler > RAM / Bellek (Masaüstü & Notebook)",
    paths: ["Bilgisayar", "Bileşenler", "RAM (Bellek)"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000109,
    name: "Anakartlar",
    displayName: "Bilgisayar > Bileşenler > Anakartlar",
    paths: ["Bilgisayar", "Bileşenler", "Anakartlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000110,
    name: "İşlemciler (CPU)",
    displayName: "Bilgisayar > Bileşenler > İşlemciler (Intel / AMD)",
    paths: ["Bilgisayar", "Bileşenler", "İşlemciler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000111,
    name: "Ekran Kartları (GPU)",
    displayName: "Bilgisayar > Bileşenler > Ekran Kartları",
    paths: ["Bilgisayar", "Bileşenler", "Ekran Kartları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000112,
    name: "Bilgisayar Kasaları & Güç Kaynakları (PSU)",
    displayName: "Bilgisayar > Bileşenler > Kasa & Güç Kaynakları",
    paths: ["Bilgisayar", "Bileşenler", "Kasa & Güç Kaynağı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000113,
    name: "İşlemci Soğutucuları & Sıvı Soğutma",
    displayName: "Bilgisayar > Bileşenler > Soğutma Sistemleri & Fanlar",
    paths: ["Bilgisayar", "Bileşenler", "Soğutma Sistemleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000114,
    name: "Dizüstü Bilgisayar (Laptop / Notebook)",
    displayName: "Bilgisayar > Bilgisayarlar > Dizüstü Bilgisayar (Laptop)",
    paths: ["Bilgisayar", "Bilgisayarlar", "Dizüstü Bilgisayar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000115,
    name: "Masaüstü Bilgisayar & All-in-One",
    displayName: "Bilgisayar > Bilgisayarlar > Masaüstü Bilgisayarlar",
    paths: ["Bilgisayar", "Bilgisayarlar", "Masaüstü Bilgisayar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000116,
    name: "Gaming Oyuncu Bilgisayarları",
    displayName: "Bilgisayar > Gaming > Hazır Oyuncu Sistemleri",
    paths: ["Bilgisayar", "Bilgisayarlar", "Oyuncu Bilgisayarı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000117,
    name: "Monitörler",
    displayName: "Bilgisayar > Çevre Birimleri > Monitörler & Gaming Ekranlar",
    paths: ["Bilgisayar", "Çevre Birimleri", "Monitörler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000118,
    name: "Klavye & Mouse Setleri",
    displayName: "Bilgisayar > Çevre Birimleri > Klavye & Mouse Setleri",
    paths: ["Bilgisayar", "Çevre Birimleri", "Klavye & Mouse"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000119,
    name: "Oyuncu Klavye, Mouse & Kulaklık",
    displayName: "Bilgisayar > Gaming > Oyuncu Ekipmanları",
    paths: ["Bilgisayar", "Çevre Birimleri", "Oyuncu Ekipmanları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000120,
    name: "PC Kulaklık & Mikrofon",
    displayName: "Bilgisayar > Çevre Birimleri > PC Kulaklık & Mikrofon",
    paths: ["Bilgisayar", "Çevre Birimleri", "Kulaklık"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000121,
    name: "Web Kameraları (Webcam)",
    displayName: "Bilgisayar > Çevre Birimleri > Web Kameraları",
    paths: ["Bilgisayar", "Çevre Birimleri", "Webcam"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000122,
    name: "USB Hub & Type-C Çoklayıcılar",
    displayName: "Bilgisayar > Aksesuarlar > USB Hub & Type-C Dönüştürücüler",
    paths: ["Bilgisayar", "Aksesuarlar", "USB Hub & Çoklayıcı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000181,
    name: "Kablo Switch Çoklayıcılar",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Kablo Switch Çoklayıcılar",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Kablo Switch Çoklayıcılar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000182,
    name: "Kablo ve Dönüştürücüler",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Kablo ve Dönüştürücüler",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Kablo ve Dönüştürücüler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000183,
    name: "HDMI, DisplayPort & VGA Görüntü Kabloları",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > HDMI, DisplayPort & VGA Kablolar",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Görüntü Kabloları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000184,
    name: "Ağ & Ethernet Kabloları (Patch & Cat6 / Cat7 / Cat8)",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Ağ & Ethernet Kabloları",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Ethernet Kabloları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000185,
    name: "USB Şarj, Data Kablo & Adaptörler",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > USB Kablo & Adaptörler",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "USB Kabloları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000186,
    name: "Güç, Kasa & SATA Adaptör Kabloları",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Güç & Adaptör Kabloları",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Güç Kabloları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000187,
    name: "Ses & Müzik Bağlantı Kabloları (3.5mm Aux / RCA / Optik)",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Ses & Müzik Kabloları",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Ses Kabloları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000188,
    name: "Bilgisayar Aksesuarları (Genel)",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Bilgisayar Aksesuarları",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000189,
    name: "Bilgisayar Donanım & Çevre Birimi Aksesuarları",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Çevre Birimleri > Aksesuarlar",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Çevre Birimleri", "Aksesuarlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000190,
    name: "Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000191,
    name: "Dell Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > Dell Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "Dell Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000192,
    name: "Asus Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > Asus Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "Asus Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000193,
    name: "HP Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > HP Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "HP Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000194,
    name: "Lenovo Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > Lenovo Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "Lenovo Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000195,
    name: "Acer Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > Acer Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "Acer Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000196,
    name: "Apple Macbook Adaptör & Şarj Cihazları",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > Apple Macbook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "Apple Macbook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000197,
    name: "Muadil & Evrensel Notebook Adaptörleri",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Adaptörleri > Muadil Notebook Adaptörleri",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Adaptörleri", "Muadil Notebook Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000198,
    name: "Notebook Bataryaları & Piller",
    displayName: "Bilgisayar Sistemleri ve Ekipmanları > Bilgisayar Aksesuarları > Notebook Aksesuarları > Notebook Bataryaları",
    paths: ["Bilgisayar Sistemleri ve Ekipmanları", "Bilgisayar Aksesuarları", "Notebook Aksesuarları", "Notebook Bataryaları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 676,
    name: "Notebook Çantaları",
    displayName: "Bilgisayar > Aksesuarlar > Notebook Çantaları",
    paths: ["Bilgisayar", "Aksesuarlar", "Notebook Çantaları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 98,
    name: "Dizüstü Bilgisayar (Laptop / Notebook)",
    displayName: "Bilgisayar > Bilgisayarlar > Dizüstü Bilgisayar (Laptop)",
    paths: ["Bilgisayar", "Bilgisayarlar", "Dizüstü Bilgisayar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 111001,
    name: "Mini Masaüstü & All-in-One Bilgisayarlar",
    displayName: "Bilgisayar > Bilgisayarlar > Mini Masaüstü & All-in-One",
    paths: ["Bilgisayar", "Bilgisayarlar", "Mini Masaüstü"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 106861,
    name: "Notebook Standları & Soğutucular",
    displayName: "Bilgisayar > Aksesuarlar > Notebook Standları & Soğutucular",
    paths: ["Bilgisayar", "Aksesuarlar", "Notebook Standları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 47,
    name: "Bellek (RAM - DDR4 & DDR5)",
    displayName: "Bilgisayar > Bileşenler > Bellek (RAM)",
    paths: ["Bilgisayar", "Bileşenler", "Bellek (RAM)"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 51,
    name: "Klavyeler (Kablolu & Kablosuz)",
    displayName: "Bilgisayar > Çevre Birimleri > Klavye",
    paths: ["Bilgisayar", "Çevre Birimleri", "Klavye"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 52,
    name: "Mouse / Fare (Kablolu & Kablosuz)",
    displayName: "Bilgisayar > Çevre Birimleri > Mouse",
    paths: ["Bilgisayar", "Çevre Birimleri", "Mouse"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 29,
    name: "Mouse Pad & Masa Pedleri",
    displayName: "Bilgisayar > Aksesuarlar > Mouse Pad",
    paths: ["Bilgisayar", "Aksesuarlar", "Mouse Pad"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 3007055,
    name: "Klavye & Mouse Setler",
    displayName: "Bilgisayar > Çevre Birimleri > Klavye & Mouse Setler",
    paths: ["Bilgisayar", "Çevre Birimleri", "Klavye & Mouse Setler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 57,
    name: "Monitörler (LED / IPS / Gaming)",
    displayName: "Bilgisayar > Çevre Birimleri > Monitörler",
    paths: ["Bilgisayar", "Çevre Birimleri", "Monitörler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 100225,
    name: "Taşınabilir Harici Harddiskler",
    displayName: "Bilgisayar > Veri Depolama > Taşınabilir Diskler",
    paths: ["Bilgisayar", "Veri Depolama", "Taşınabilir Diskler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 100221,
    name: "Dahili Sabit Diskler (HDD)",
    displayName: "Bilgisayar > Bileşenler > Sabit Diskler",
    paths: ["Bilgisayar", "Bileşenler", "Sabit Diskler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 105307,
    name: "Bilgisayar Kablo & Dönüştürücüler",
    displayName: "Bilgisayar > Aksesuarlar > Kablo & Dönüştürücüler",
    paths: ["Bilgisayar", "Aksesuarlar", "Kablo & Dönüştürücüler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 16113,
    name: "Şarj Cihazları & Hızlı Şarj Adaptörleri",
    displayName: "Telefon > Aksesuarlar > Şarj Cihazları",
    paths: ["Telefon", "Telefon Aksesuarları", "Şarj Cihazları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 29010123,
    name: "Telefon Şarj & Data Kabloları",
    displayName: "Telefon > Aksesuarlar > Şarj Kabloları",
    paths: ["Telefon", "Telefon Aksesuarları", "Şarj Kabloları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 1000123,
    name: "Laptop Çantaları & Kılıfları",
    displayName: "Bilgisayar > Aksesuarlar > Notebook Çantaları & Kılıflar > Laptop Çantaları & Kılıfları",
    paths: ["Bilgisayar", "Aksesuarlar", "Notebook Çantaları & Kılıflar", "Laptop Çantaları & Kılıfları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000135,
    name: "Notebook Sırt Çantaları (15-16 inç / 17 inç)",
    displayName: "Bilgisayar > Aksesuarlar > Notebook Çantaları & Kılıflar > Notebook Sırt Çantaları",
    paths: ["Bilgisayar", "Aksesuarlar", "Notebook Çantaları & Kılıflar", "Notebook Sırt Çantaları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000136,
    name: "Notebook El & Evrak Çantaları",
    displayName: "Bilgisayar > Aksesuarlar > Notebook Çantaları & Kılıflar > Notebook Evrak Çantaları",
    paths: ["Bilgisayar", "Aksesuarlar", "Notebook Çantaları & Kılıflar", "Notebook Evrak Çantaları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000137,
    name: "Laptop Kılıf & Sleeve",
    displayName: "Bilgisayar > Aksesuarlar > Notebook Çantaları & Kılıflar > Laptop Kılıf & Sleeve",
    paths: ["Bilgisayar", "Aksesuarlar", "Notebook Çantaları & Kılıflar", "Laptop Kılıf & Sleeve"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000138,
    name: "Sunum Kumandaları & Lazer Pointer (Presenter)",
    displayName: "Bilgisayar > Aksesuarlar > Sunum Kumandaları & Lazer Pointer (Presenter)",
    paths: ["Bilgisayar", "Aksesuarlar", "Sunum Kumandaları & Lazer Pointer"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000139,
    name: "Projeksiyon Cihazları & Sunum Ekipmanları",
    displayName: "Bilgisayar > Çevre Birimleri > Projeksiyon Cihazları & Sunum Ekipmanları",
    paths: ["Bilgisayar", "Çevre Birimleri", "Projeksiyon Cihazları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 2000201,
    name: "Dijital Fotoğraf Makineleri & Kameralar (DSLR / Aynasız)",
    displayName: "Fotoğraf & Kamera > Fotoğraf Makineleri > Dijital Fotoğraf Makineleri",
    paths: ["Fotoğraf & Kamera", "Fotoğraf Makineleri", "Dijital Fotoğraf Makineleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000202,
    name: "Tripod & Monopodlar",
    displayName: "Fotoğraf & Kamera > Fotoğrafçılık Aksesuarları > Tripod & Monopodlar",
    paths: ["Fotoğraf & Kamera", "Fotoğrafçılık Aksesuarları", "Tripod & Monopodlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000203,
    name: "Fotoğraf Makinesi & Kamera Çantaları",
    displayName: "Fotoğraf & Kamera > Fotoğrafçılık Aksesuarları > Kamera Çantaları & Kılıflar",
    paths: ["Fotoğraf & Kamera", "Fotoğrafçılık Aksesuarları", "Kamera Çantaları & Kılıflar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000204,
    name: "Lens & Kamera Filtreleri",
    displayName: "Fotoğraf & Kamera > Fotoğrafçılık Aksesuarları > Lens & Filtreler",
    paths: ["Fotoğraf & Kamera", "Fotoğrafçılık Aksesuarları", "Lens & Filtreler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000205,
    name: "Tepe Flaş, Stüdyo Işık & Ring Light",
    displayName: "Fotoğraf & Kamera > Fotoğrafçılık Aksesuarları > Stüdyo & Flaş Aydınlatma",
    paths: ["Fotoğraf & Kamera", "Fotoğrafçılık Aksesuarları", "Stüdyo & Flaş Aydınlatma"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000206,
    name: "Gimbal & Kamera Sabitleyiciler",
    displayName: "Fotoğraf & Kamera > Fotoğrafçılık Aksesuarları > Gimbal & Sabitleyiciler",
    paths: ["Fotoğraf & Kamera", "Fotoğrafçılık Aksesuarları", "Gimbal & Sabitleyiciler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000207,
    name: "Aksiyon Kameralar & Aksesuarları",
    displayName: "Fotoğraf & Kamera > Kameralar > Aksiyon Kameralar",
    paths: ["Fotoğraf & Kamera", "Kameralar", "Aksiyon Kameralar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 1000124,
    name: "Laptop Soğutucuları & Standlar",
    displayName: "Bilgisayar > Aksesuarlar > Laptop Soğutucu & Standlar",
    paths: ["Bilgisayar", "Aksesuarlar", "Soğutucu & Stand"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000125,
    name: "Modem & Wi-Fi Router",
    displayName: "Bilgisayar > Ağ & Modem > Wi-Fi Router & Modemler",
    paths: ["Bilgisayar", "Ağ & Modem", "Router & Modem"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000126,
    name: "Wi-Fi Menzil Genişleticiler (Range Extender)",
    displayName: "Bilgisayar > Ağ & Modem > Wi-Fi Menzil Genişleticiler",
    paths: ["Bilgisayar", "Ağ & Modem", "Menzil Genişletici"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000127,
    name: "USB Wi-Fi Adaptörler & Ağ Kartları",
    displayName: "Bilgisayar > Ağ & Modem > USB Wi-Fi Adaptörler",
    paths: ["Bilgisayar", "Ağ & Modem", "Ağ Adaptörleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000128,
    name: "Ethernet Ağ Anahtarları (Switch)",
    displayName: "Bilgisayar > Ağ & Modem > Ethernet Switch & Hub",
    paths: ["Bilgisayar", "Ağ & Modem", "Switch"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000129,
    name: "Yazıcılar & Tarayıcılar",
    displayName: "Bilgisayar > Ofis Donanımları > Çok Fonksiyonlu Yazıcılar",
    paths: ["Bilgisayar", "Yazıcı & Tarayıcı", "Yazıcılar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000130,
    name: "Toner, Kartuş & Mürekkep",
    displayName: "Bilgisayar > Tüketim Malzemeleri > Toner & Kartuş",
    paths: ["Bilgisayar", "Yazıcı Tüketim", "Toner & Kartuş"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000131,
    name: "Barkod Okuyucular, Termal Yazıcı, El Terminali & Barkod Sarf",
    displayName: "Ofis & Pos > Barkod Okuyucu, El Terminali & Termal Yazıcılar",
    paths: ["Ofis & Kırtasiye", "Barkod Sistemleri", "Barkod Okuyucu", "El Terminali", "Barkod Sarf"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000132,
    name: "Harddisk Kutusu & Disk Kızağı (HDD Caddy)",
    displayName: "Bilgisayar > Veri Depolama > Harddisk Kutusu & Disk Kızağı",
    paths: ["Bilgisayar", "Veri Depolama", "Harddisk Kutusu", "HDD Caddy"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000133,
    name: "Teknoloji Kimyasalları, Contact Cleaner, Degreaser & Termal Macun",
    displayName: "Bilgisayar > Bakım & Temizlik > Teknoloji Kimyasalları & Termal Macun",
    paths: ["Bilgisayar", "Bakım & Temizlik", "Teknoloji Kimyasalları", "Contact Cleaner", "Degreaser", "Soğutma"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 1000134,
    name: "Akım Korumalı Priz, Grup Priz & Uzatma Kablosu",
    displayName: "Elektronik > Elektrik & Aydınlatma > Akım Korumalı Priz & Grup Priz",
    paths: ["Elektronik", "Elektrik", "Priz", "Akım Korumalı Priz"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 1000140,
    name: "Dokunmatik Kalem (Stylus) & Grafik Tablet Kalemi",
    displayName: "Bilgisayar & Tablet > Aksesuarlar > Dokunmatik Kalem (Stylus)",
    paths: ["Bilgisayar", "Tablet Aksesuarları", "Dokunmatik Kalem", "Stylus"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "computer"
  },
  {
    id: 371974,
    name: "Telsiz & Masaüstü DECT Telefonlar",
    displayName: "Telefon > Sabit & Telsiz Telefonlar > DECT Telefon",
    paths: ["Telefon", "Telsiz Telefon", "Dect Telefon"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 2000105,
    name: "Taşınabilir Bluetooth Hoparlör & Kablolu/Kablosuz Speaker",
    displayName: "Elektronik > Ses Sistemleri > Bluetooth Hoparlör & Speaker",
    paths: ["Elektronik", "Ses Sistemleri", "Hoparlör", "Speaker", "Bluetooth Hoparlör"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },

  // --- TELEFON & AKSESUAR ---
  {
    id: 371960,
    name: "Akıllı Cep Telefonları",
    displayName: "Telefon > Cep Telefonları & Akıllı Telefonlar",
    paths: ["Telefon", "Cep Telefonu", "Akıllı Telefonlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371965,
    name: "Cep Telefonu Kılıfları",
    displayName: "Telefon > Aksesuarlar > Telefon Kılıfı & Kapaklar",
    paths: ["Telefon", "Telefon Aksesuarları", "Kılıflar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371966,
    name: "Şarj Cihazı & Adaptörler",
    displayName: "Telefon > Aksesuarlar > Hızlı Şarj Adaptörleri",
    paths: ["Telefon", "Telefon Aksesuarları", "Şarj Aletleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371969,
    name: "Şarj & Data Kabloları (Type-C / Lightning)",
    displayName: "Telefon > Aksesuarlar > Type-C, Lightning Kablolar",
    paths: ["Telefon", "Telefon Aksesuarları", "Kablolar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371970,
    name: "Powerbank Taşınabilir Şarj",
    displayName: "Telefon > Aksesuarlar > Powerbank Taşınabilir Şarj Cihazları",
    paths: ["Telefon", "Telefon Aksesuarları", "Powerbank"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371971,
    name: "Ekran Koruyucu Kırılmaz Cam",
    displayName: "Telefon > Aksesuarlar > Ekran Koruyucu Camlar",
    paths: ["Telefon", "Telefon Aksesuarları", "Ekran Koruyucu"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371967,
    name: "Bluetooth TWS Kulaklıklar",
    displayName: "Telefon > Aksesuarlar > Bluetooth TWS Kulaklık",
    paths: ["Telefon", "Ses Sistemleri", "Bluetooth Kulaklık"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371968,
    name: "Akıllı Saat & Akıllı Bileklik",
    displayName: "Telefon > Giyilebilir Teknoloji > Akıllı Saat & Bileklik",
    paths: ["Telefon", "Giyilebilir Teknoloji", "Akıllı Saat"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371972,
    name: "Tablet Bilgisayarlar & iPad",
    displayName: "Telefon & Mobil > Tablet Bilgisayarlar & iPad",
    paths: ["Telefon", "Tablet", "Tabletler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },
  {
    id: 371973,
    name: "Araç İçi Telefon Tutucular",
    displayName: "Telefon > Aksesuarlar > Araç İçi Telefon Tutucular & MagSafe",
    paths: ["Telefon", "Telefon Aksesuarları", "Araç Tutucu"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "phone"
  },

  // --- ELEKTRONİK & TV ---
  {
    id: 2000101,
    name: "LED, QLED & OLED Televizyonlar",
    displayName: "Elektronik > TV & Görüntü > LED, QLED & OLED TV",
    paths: ["Elektronik", "TV", "Televizyon"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000102,
    name: "Soundbar & Ev Sinema Sistemleri",
    displayName: "Elektronik > Ses Sistemleri > Soundbar & Ev Sinema",
    paths: ["Elektronik", "Ses Sistemleri", "Soundbar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000103,
    name: "Güvenlik & IP Kameralar",
    displayName: "Elektronik > Güvenlik Sistemleri > IP Güvenlik Kameraları",
    paths: ["Elektronik", "Güvenlik", "Kameralar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },
  {
    id: 2000104,
    name: "TV Askı Aparatları & Kumandalar",
    displayName: "Elektronik > TV Aksesuarları > Askı Aparatları & Akıllı Kumanda",
    paths: ["Elektronik", "TV Aksesuar", "Askı Aparatı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "electronics"
  },

  // --- MODA & TEKSTİL ---
  {
    id: 60003858,
    name: "Kadın Günlük Ayakkabı",
    displayName: "Kadın Günlük Ayakkabı",
    paths: ["Giyim / Ayakkabı", "Kadın", "Ayakkabı", "Günlük Ayakkabı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 60003859,
    name: "Erkek Günlük Ayakkabı",
    displayName: "Erkek Günlük Ayakkabı",
    paths: ["Giyim / Ayakkabı", "Erkek", "Ayakkabı", "Günlük Ayakkabı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 60003857,
    name: "Kadın Spor Ayakkabı",
    displayName: "Kadın Spor Ayakkabı & Sneaker",
    paths: ["Giyim / Ayakkabı", "Kadın", "Spor Ayakkabı", "Sneaker"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 60003860,
    name: "Erkek Spor Ayakkabı",
    displayName: "Erkek Spor Ayakkabı & Sneaker",
    paths: ["Giyim / Ayakkabı", "Erkek", "Spor Ayakkabı", "Sneaker"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101943,
    name: "Kadın Mont & Kaban",
    displayName: "Kadın Mont & Kaban",
    paths: ["Giyim / Ayakkabı", "Kadın", "Dış Giyim", "Mont & Kaban"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101944,
    name: "Erkek Mont & Kaban",
    displayName: "Erkek Mont & Kaban",
    paths: ["Giyim / Ayakkabı", "Erkek", "Dış Giyim", "Mont & Kaban"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101945,
    name: "Kadın Elbise",
    displayName: "Kadın Elbise",
    paths: ["Giyim / Ayakkabı", "Kadın", "Giyim", "Elbise"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101946,
    name: "Kadın Tişört & Bluz",
    displayName: "Kadın Tişört & Bluz",
    paths: ["Giyim / Ayakkabı", "Kadın", "Giyim", "Tişört"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101947,
    name: "Erkek Tişört",
    displayName: "Erkek Tişört & Polo",
    paths: ["Giyim / Ayakkabı", "Erkek", "Giyim", "Tişört"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101948,
    name: "Kadın Pantolon",
    displayName: "Kadın Pantolon & Jean",
    paths: ["Giyim / Ayakkabı", "Kadın", "Giyim", "Pantolon"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },
  {
    id: 12101949,
    name: "Erkek Pantolon",
    displayName: "Erkek Pantolon & Jean",
    paths: ["Giyim / Ayakkabı", "Erkek", "Giyim", "Pantolon"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "fashion"
  },

  // --- EV, YAŞAM & SAĞLIK ---
  {
    id: 26012174,
    name: "Tansiyon Aletleri, Medikal Cihazlar & Hasta Bakım (Boru Tipi Yatak / Hasta Önlüğü)",
    displayName: "Sağlık & Medikal > Tansiyon Aleti, Medikal Cihaz & Hasta Bakım",
    paths: ["Kozmetik & Kişisel Bakım", "Sağlık & Medikal", "Tansiyon Aletleri", "Hasta Bakım", "Boru Tipi Yatak", "Hasta Önlüğü"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 26012175,
    name: "Yüz & Cilt Bakım Kremleri",
    displayName: "Yüz & Cilt Bakım Kremleri",
    paths: ["Kozmetik & Kişisel Bakım", "Cilt Bakımı", "Yüz Kremleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 26012176,
    name: "Parfüm & Deodorant",
    displayName: "Parfüm & Deodorant",
    paths: ["Kozmetik & Kişisel Bakım", "Parfüm", "Kadın & Erkek"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 18021948,
    name: "Batarya & Musluklar",
    displayName: "Batarya & Musluk Sistemleri",
    paths: ["Ev & Yaşam", "Banyo & Mutfak", "Batarya & Musluk"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 18021949,
    name: "Yatak Örtüsü & Nevresim",
    displayName: "Yatak Örtüsü & Nevresim Takımları",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Nevresim"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 18021950,
    name: "Küçük Ev Aletleri, Blender, Kahve & Çay Makineleri",
    displayName: "Elektrikli Ev Aletleri > Küçük Ev Aletleri, Blender & Kahve Makineleri",
    paths: ["Elektrikli Ev Aletleri", "Küçük Ev Aletleri", "Mutfak Aletleri", "Blender", "Kahve Makineleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },

  // --- OTO & YAPI MARKET ---
  {
    id: 2147483647,
    name: "Oto Koltuk Kılıfı & Paspas",
    displayName: "Oto Koltuk Kılıfı & Paspas",
    paths: ["Oto & Motosiklet", "Oto Aksesuar", "Koltuk Kılıfları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "auto"
  },
  {
    id: 60002524,
    name: "Konsept Hediyelikler",
    displayName: "Konsept Hediyelikler & Aksesuar",
    paths: ["Hobi & Eğlence", "Hediyelik Eşya", "Konsept"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },

  // --- EV DEKORASYON, EV TEKSTİLİ, SAKLAMA & ORGANİZERLER ---
  {
    id: 8000100,
    name: "Ev Dekorasyon",
    displayName: "Ev & Yaşam > Ev Dekorasyon",
    paths: ["Ev & Yaşam", "Ev Dekorasyon"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000110,
    name: "Ev Tekstili",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Ev Tekstili",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Ev Tekstili"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000111,
    name: "Nevresim Takımları & Çarşaf",
    displayName: "Ev & Yaşam > Ev Tekstili > Nevresim Takımları & Çarşaf",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Nevresim"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000112,
    name: "Yastık, Yorgan & Battaniye",
    displayName: "Ev & Yaşam > Ev Tekstili > Yastık & Yorgan",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Yastık & Yorgan"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000113,
    name: "Havlu & Bornoz",
    displayName: "Ev & Yaşam > Ev Tekstili > Havlu & Bornoz",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Havlu"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000114,
    name: "Perde, Tül & Güneşlik",
    displayName: "Ev & Yaşam > Ev Tekstili > Perde & Tül",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Perde"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000115,
    name: "Halı, Kilim & Paspas",
    displayName: "Ev & Yaşam > Ev Tekstili > Halı & Kilim",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Halı & Kilim"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000116,
    name: "Yatak Örtüsü & Pike",
    displayName: "Ev & Yaşam > Ev Tekstili > Yatak Örtüsü & Pike",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Yatak Örtüsü"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000117,
    name: "Kırlent, Minder & Koltuk Örtüsü",
    displayName: "Ev & Yaşam > Ev Tekstili > Kırlent & Koltuk Örtüsü",
    paths: ["Ev & Yaşam", "Ev Tekstili", "Kırlent"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000120,
    name: "Ev Dekorasyon Ürünleri",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Ev Dekorasyon Ürünleri",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Ev Dekorasyon Ürünleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000121,
    name: "Tablo, Duvar Panosu & Poster",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Tablo & Duvar Panosu",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Tablo & Poster"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000122,
    name: "Duvar Saatleri",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Duvar Saatleri",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Duvar Saatleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000123,
    name: "Vazo, Saksı & Yapay Çiçek",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Vazo & Saksı",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Vazo & Saksı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000124,
    name: "Biblo, Heykel & Figür",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Biblo & Heykel",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Biblo"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000125,
    name: "Mumluk, Şamdan & Fener",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Mumluk & Şamdan",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Mumluk"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000126,
    name: "Oda Kokusu, Difüzör & Mum",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Oda Kokusu & Mum",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Oda Kokusu"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000127,
    name: "Dekoratif Ayna & Çerçeve",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Dekoratif Ayna & Çerçeve",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Ayna & Çerçeve"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 8000128,
    name: "Dekoratif Objeler & Aksesuarlar",
    displayName: "Ev & Yaşam > Ev Dekorasyon > Dekoratif Objeler",
    paths: ["Ev & Yaşam", "Ev Dekorasyon", "Dekoratif Objeler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60004981,
    name: "Saklama Kutusu",
    displayName: "Ev Dekorasyon > Dekorasyon > Ev Düzenleme & Saklama > Saklama Kutusu",
    paths: ["Ev Dekorasyon", "Dekorasyon", "Ev Düzenleme & Saklama"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 9010271,
    name: "Giyim Hurçları",
    displayName: "Ev Dekorasyon > Ev Tekstili > Saklama Ürünleri > Giyim Hurçları (Yastık & Yorgan Hurcu)",
    paths: ["Ev Dekorasyon", "Ev Tekstili", "Saklama Ürünleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 9010270,
    name: "Sandık-Baza Hurçları",
    displayName: "Ev Dekorasyon > Ev Tekstili > Saklama Ürünleri > Sandık-Baza Hurçları",
    paths: ["Ev Dekorasyon", "Ev Tekstili", "Saklama Ürünleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 9010268,
    name: "Halı Hurçları",
    displayName: "Ev Dekorasyon > Ev Tekstili > Saklama Ürünleri > Halı Hurçları",
    paths: ["Ev Dekorasyon", "Ev Tekstili", "Saklama Ürünleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 9010267,
    name: "Vakumlu Hurçlar",
    displayName: "Ev Dekorasyon > Ev Tekstili > Saklama Ürünleri > Vakumlu Hurçlar & Poşetler",
    paths: ["Ev Dekorasyon", "Ev Tekstili", "Saklama Ürünleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60003720,
    name: "Saklama Kapları",
    displayName: "Ev & Yaşam > Mutfak > Saklama & Düzenleme > Erzak & Saklama Kapları",
    paths: ["Ev & Yaşam", "Mutfak", "Saklama & Düzenleme"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60004987,
    name: "Elbise Askısı",
    displayName: "Ev Dekorasyon > Dekorasyon > Ev Düzenleme & Saklama > Elbise Askısı & Giysi Kılıfı",
    paths: ["Ev Dekorasyon", "Dekorasyon", "Ev Düzenleme & Saklama"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 18021928,
    name: "Çamaşır Sepeti",
    displayName: "Ev Dekorasyon > Banyo & Mutfak > Banyo Aksesuarları > Çamaşır Sepeti",
    paths: ["Ev Dekorasyon", "Banyo & Mutfak", "Banyo Aksesuarları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 80383030,
    name: "Çamaşır Yıkama Torbası",
    displayName: "Ev Dekorasyon > Banyo & Mutfak > Çamaşır Yıkama Torbası & Filesi",
    paths: ["Ev Dekorasyon", "Banyo & Mutfak", "Çamaşır Gereçleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 9010269,
    name: "Organizerler",
    displayName: "Ev Dekorasyon > Ev Tekstili > Saklama Ürünleri > Organizerler (Çekmece & Dolap İçi Düzenleyici)",
    paths: ["Ev Dekorasyon", "Ev Tekstili", "Saklama Ürünleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 80667015,
    name: "Organizer",
    displayName: "Ev & Yaşam > Mutfak > Saklama & Düzenleme > Mutfak & Buzdolabı Organizeri",
    paths: ["Ev & Yaşam", "Mutfak", "Saklama & Düzenleme"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60003486,
    name: "Banyo Organizeri",
    displayName: "Ev Dekorasyon > Banyo & Mutfak > Banyo Aksesuarları > Banyo Organizeri",
    paths: ["Ev Dekorasyon", "Banyo & Mutfak", "Banyo Aksesuarları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 80485001,
    name: "Makyaj Düzenleyici ve Organizerleri",
    displayName: "Ev & Yaşam > Organizerler > Makyaj Düzenleyici ve Kozmetik Organizerleri",
    paths: ["Ev & Yaşam", "Organizerler", "Makyaj Organizerleri"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60004980,
    name: "Ayakkabı Kutusu",
    displayName: "Ev Dekorasyon > Dekorasyon > Ev Düzenleme & Saklama > Ayakkabı Kutusu & Organizeri",
    paths: ["Ev Dekorasyon", "Dekorasyon", "Ev Düzenleme & Saklama"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 278747,
    name: "Masaüstü Organizer",
    displayName: "Ofis & Kırtasiye > Masaüstü Gereçleri > Masaüstü & Ofis Organizeri",
    paths: ["Ofis & Kırtasiye", "Masaüstü Gereçleri", "Masaüstü Organizer"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60004982,
    name: "Takı Kutusu",
    displayName: "Ev Dekorasyon > Dekorasyon > Ev Düzenleme & Saklama > Takı & Mücevher Kutusu",
    paths: ["Ev Dekorasyon", "Dekorasyon", "Ev Düzenleme & Saklama"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60004983,
    name: "Dekoratif Kutu",
    displayName: "Ev Dekorasyon > Dekorasyon > Ev Düzenleme & Saklama > Dekoratif Kutu",
    paths: ["Ev Dekorasyon", "Dekorasyon", "Ev Düzenleme & Saklama"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 60003938,
    name: "Valiz Kılıfı",
    displayName: "Çanta & Valiz > Seyahat Aksesuarları > Valiz Kılıfı & Seyahat Organizeri",
    paths: ["Çanta & Valiz", "Seyahat Aksesuarları", "Valiz Kılıfı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  {
    id: 1300939,
    name: "Bavul & Valiz",
    displayName: "Çanta & Valiz > Valizler > Bavul & Valiz",
    paths: ["Çanta & Valiz", "Valizler", "Bavul & Valiz"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "home"
  },
  // --- PET SHOP & KEDİLER (HEPSİBURADA KEDİ ÜRÜNLERİ, MAMALARI, KUMLARI & AKSESUARLARI) ---
  {
    id: 9000100,
    name: "Pet Shop",
    displayName: "Pet Shop",
    paths: ["Pet Shop"],
    leaf: false,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000110,
    name: "Kediler",
    displayName: "Pet Shop > Kediler",
    paths: ["Pet Shop", "Kediler"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000111,
    name: "Kuru Kedi Maması",
    displayName: "Pet Shop > Kediler > Kuru Kedi Maması",
    paths: ["Pet Shop", "Kediler", "Kuru Kedi Maması"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000112,
    name: "Yaş & Konserve Kedi Maması",
    displayName: "Pet Shop > Kediler > Yaş & Konserve Kedi Maması",
    paths: ["Pet Shop", "Kediler", "Yaş & Konserve Kedi Maması"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000113,
    name: "Kedi Ödül Maması & Macunlar",
    displayName: "Pet Shop > Kediler > Kedi Ödül Maması & Macunlar",
    paths: ["Pet Shop", "Kediler", "Kedi Ödül Maması & Macunlar"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000114,
    name: "Kedi Kumu",
    displayName: "Pet Shop > Kediler > Kedi Kumu",
    paths: ["Pet Shop", "Kediler", "Kedi Kumu"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000115,
    name: "Kedi Tuvaleti & Kürekleri",
    displayName: "Pet Shop > Kediler > Kedi Tuvaleti & Kürekleri",
    paths: ["Pet Shop", "Kediler", "Kedi Tuvaleti"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000116,
    name: "Kedi Yatakları, Yuva & Çadırlar",
    displayName: "Pet Shop > Kediler > Kedi Yatakları, Yuva & Çadırlar",
    paths: ["Pet Shop", "Kediler", "Kedi Yatağı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000117,
    name: "Kedi Tırmalamaları & Ağaçları",
    displayName: "Pet Shop > Kediler > Kedi Tırmalamaları & Ağaçları",
    paths: ["Pet Shop", "Kediler", "Kedi Tırmalaması"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000118,
    name: "Kedi Taşıma Çantaları & Box",
    displayName: "Pet Shop > Kediler > Kedi Taşıma Çantaları & Box",
    paths: ["Pet Shop", "Kediler", "Taşıma Çantası"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000119,
    name: "Kedi Oyuncakları",
    displayName: "Pet Shop > Kediler > Kedi Oyuncakları",
    paths: ["Pet Shop", "Kediler", "Kedi Oyuncakları"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000120,
    name: "Kedi Sağlık, Bakım & Hijyen",
    displayName: "Pet Shop > Kediler > Kedi Sağlık, Bakım & Hijyen",
    paths: ["Pet Shop", "Kediler", "Sağlık & Bakım"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000121,
    name: "Kedi Tasmaları & Gezdirme Kayışları",
    displayName: "Pet Shop > Kediler > Kedi Tasmaları & Gezdirme Kayışları",
    paths: ["Pet Shop", "Kediler", "Kedi Tasması"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  },
  {
    id: 9000122,
    name: "Kedi Mama & Su Kapları",
    displayName: "Pet Shop > Kediler > Kedi Mama & Su Kapları",
    paths: ["Pet Shop", "Kediler", "Mama & Su Kabı"],
    leaf: true,
    available: true,
    status: "ACTIVE",
    sector: "petshop"
  }
];

// 2. Standard Trendyol Leaf Categories (Full Multi-Sector Child Taxonomy)
