import {
  Building2,
  Car,
  Utensils,
  ShoppingCart,
  BookOpen,
  Hotel,
  LucideIcon,
} from "lucide-react";

export type LandingLang = "tr" | "en" | "el";

export const createLandingTxt = (lang: LandingLang) => (
  trText: string,
  enText: string,
  elText: string
) => {
  if (lang === "tr") return trText;
  if (lang === "el") return elText;
  return enText;
};

export interface LandingVideoTab {
  id: string;
  title: string;
  tag: string;
  description: string;
  youtubeId: string | null;
  duration: string;
  isLive: boolean;
  coverImg: string;
}

export interface LandingProductItem {
  name: string;
  sector: string;
  description: string;
  icon: LucideIcon;
  link: string;
  bgImage: string;
  color: string;
  accent: string;
  btnBg: string;
  features: string[];
}

export interface LandingSlideItem {
  name: string;
  sector: string;
  title: string;
  description: string;
  bgImage: string;
  color: string;
  accent: string;
  accentBg: string;
  glowColor: string;
  features: string[];
  link: string;
}

export const getDefaultVideoTabs = (lang: LandingLang): LandingVideoTab[] => {
  const txt = createLandingTxt(lang);
  return [
    {
      id: "shoplp",
      title: txt(
        "ShopLP - Akıllı Perakende ve Hızlı POS",
        "ShopLP - Smart Retail & Fast POS",
        "ShopLP - Έξυπνο Λιανικό & Γρήγορο POS"
      ),
      tag: "SHOPLP",
      description: txt(
        "Perakende mağazaları, marketler ve bakkallar için barkodlu satış, stok takibi, e-fatura ve cari hesap otomasyonu.",
        "Barcode sales, stock tracking, e-invoice and current account automation for retail stores and markets.",
        "Πωλήσεις με barcode, παρακολούθηση αποθεμάτων, e-τιμολόγηση και αυτοματοποίηση τρεχούμενου λογαριασμού."
      ),
      youtubeId: "bdbXezbS35c",
      duration: "1:24",
      isLive: true,
      coverImg:
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
    },
    {
      id: "autolp",
      title: txt(
        "AutoLP - Bulut Tabanlı Oto Galeri Yönetimi",
        "AutoLP - Cloud Automotive Dealer Management",
        "AutoLP - Διαχείριση Αντιπροσωπείας Αυτοκινήτων στο Cloud"
      ),
      tag: "AUTOLP",
      description: txt(
        "Oto galeriler için araç portföy yönetimi, tramer sorguları, alıcı-satıcı sözleşmeleri ve dijital pazarlama entegrasyonları.",
        "Vehicle portfolio management, accident queries, buyer-seller contracts and digital marketing integrations for auto dealers.",
        "Διαχείριση χαρτοφυλακίου οχημάτων, ερωτήματα ατυχημάτων, συμβόλαια αγοραστή-πωλητή και ενσωματώσεις ψηφιακού μάρκετινγκ."
      ),
      youtubeId: "bdbXezbS35c",
      duration: "1:30",
      isLive: true,
      coverImg:
        "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80",
    },
    {
      id: "restatelp",
      title: txt(
        "RestateLP - Dijital Emlak Ofisi & Portföy",
        "RestateLP - Digital Real Estate & Portfolio",
        "RestateLP - Ψηφιακό Μεσιτικό & Χαρτοφυλάκιο"
      ),
      tag: "RESTATELP",
      description: txt(
        "Emlak ofisleri için ilan portföy yönetimi, akıllı eşleştirme motoru, otomatik sosyal medya paylaşımları ve müşteri takibi.",
        "Listing portfolio management, smart matching engine, automated social media sharing and customer tracking for real estate offices.",
        "Διαχείριση χαρτοφυλακίου καταχωρίσεων, έξυπνη μηχανή αντιστοίχισης, αυτοματοποιημένη κοινή χρήση στα μέσα κοινωνικής δικτύωσης."
      ),
      youtubeId: "bdbXezbS35c",
      duration: "1:45",
      isLive: true,
      coverImg:
        "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80",
    },
    {
      id: "horecalp",
      title: txt(
        "HoReCaLP - Restoran ve Cafe Adisyon Sistemi",
        "HoReCaLP - Restaurant & Cafe Bill System",
        "HoReCaLP - Σύστημα Λογαριασμών Εστιατορίου & Καφέ"
      ),
      tag: "HORECALP",
      description: txt(
        "Garson el terminalleri, temassız QR menü siparişi, dijital mutfak ekranı ve reçete bazlı milimetrik stok otomasyonu.",
        "Waiter handheld units, contactless QR menu ordering, digital kitchen screen and ingredient-precise inventory automation.",
        "Φορητές συσκευές σερβιτόρου, παραγγελία με μενού QR, ψηφιακή οθόνη κουζίνας και αυτοματοποίηση αποθεμάτων."
      ),
      youtubeId: "bdbXezbS35c",
      duration: "1:24",
      isLive: true,
      coverImg:
        "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80",
    },
    {
      id: "booklp",
      title: txt(
        "BookLP - Sinematik Kitap & Yayınevi Vitrini",
        "BookLP - Cinematic Bookstore & Publisher Showcase",
        "BookLP - Κινηματογραφική Βιτρίνα Βιβλιοπωλείου"
      ),
      tag: "BOOKLP",
      description: txt(
        "Kitapçılar ve yayınevleri için modern vitrin, ISBN/barkodlu arama, yazar/yayınevi filtreleri ve anlık eser keşfi.",
        "Modern showcase, ISBN search, author/publisher facets, and real-time book discovery for publishers.",
        "Μοντέρνα βιτρίνα, αναζήτηση ISBN, φίλτρα συγγραφέων και άμεση ανακάλυψη βιβλίων."
      ),
      youtubeId: "fAtoVImD_28",
      duration: "1:30",
      isLive: true,
      coverImg:
        "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80",
    },
    {
      id: "hotellp",
      title: txt(
        "HotelLP - Butik Otel, Folio & Resepsiyon Otomasyonu",
        "HotelLP - Boutique Hotel, Folio & Reception Suite",
        "HotelLP - Βιτρίνα Μπουτίκ Ξενοδοχείου & Κρατήσεων"
      ),
      tag: "HOTELLP",
      description: txt(
        "Yaş kategorili esnek çocuk politikaları, restoran POS adisyonlarını anında oda folyosuna aktaran birleşik hesap paneli, görsel doluluk takvimi ve biyometrik konuk CRM'i.",
        "Age-categorized child policies, room folio billing integrated with restaurant POS, visual booking calendar, and biometric guest CRM.",
        "Πολιτικές παιδιών ανά ηλικία, ενοποιημένος λογαριασμός δωματίου με POS εστιατορίου, ζωντανό ημερολόγιο και γρήγορο Check-in."
      ),
      youtubeId: null,
      duration: txt("Canlı Demo", "Live Demo", "Ζωντανή Επίδειξη"),
      isLive: true,
      coverImg:
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
    },
  ];
};

export const getLandingProducts = (lang: LandingLang): LandingProductItem[] => {
  const txt = createLandingTxt(lang);
  return [
    {
      name: "AutoLP",
      sector: txt("Otomotiv & Galeri", "Automotive & Gallery", "Αυτοκίνητα & Γκαλερί"),
      description: txt(
        "Yeni nesil galeri standartlarına özel araç tescil, gümrük takibi, GBP/Sterlin kur senkronizasyonu ve hızlı PDF broşür oluşturma sistemi.",
        "Automotive inventory management, vehicle registration, GBP currency sync, and instant PDF catalogue builder.",
        "Διαχείριση αποθέματος αυτοκινήτων, εγγραφή οχημάτων, συγχρονισμός GBP και άμεση δημιουργία καταλόγου PDF."
      ),
      icon: Car,
      link: "/auto-landing",
      bgImage:
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
      color: "from-blue-600/20 to-cyan-600/10",
      accent: "text-blue-500",
      btnBg: "bg-blue-600 hover:bg-blue-700",
      features: [
        txt(
          "Gelişmiş Filo & Bakım Yönetimi",
          "Advanced Fleet & Maintenance Management",
          "Προηγμένη Διαχείριση Στόλου & Συντήρησης"
        ),
        txt(
          "Dijital İmzalı Satış & Konsinye Sözleşmesi",
          "Digitally Signed Sales & Consignment Contracts",
          "Ψηφιακά Υπογεγραμμένα Συμβόλαια Πωλήσεων & Παρακαταθήκης"
        ),
        txt(
          "Instagram & enrakipsiz.com Otomatik Paylaşım",
          "Automatic Instagram & enrakipsiz.com Sync",
          "Αυτόματος Συγχρονισμός Instagram & enrakipsiz.com"
        ),
        txt(
          "Maliyet, Cari & Kâr/Zarar Takip Paneli",
          "Cost, Ledger & Profit Tracker Dashboard",
          "Πίνακας Ελέγχου Κόστους, Καθολικού & Παρακολούθησης Κερδών"
        ),
      ],
    },
    {
      name: "REstateLP",
      sector: txt("Gayrimenkul & Portföy", "Real Estate & Brokerage", "Ακίνητα & Κτηματομεσιτικά"),
      description: txt(
        "Modern emlak piyasası mülkiyet ve koçan türlerine uyumlu akıllı eşleştirme ve lüks konut sunum altyapısı.",
        "Smart matching real estate CRM with property deed management (Turkish Title, Equivalent) and luxury teasers.",
        "Έξυπνο CRM ακινήτων με διαχείριση τίτλων ιδιοκτησίας και παρουσιάσεις πολυτελείας."
      ),
      icon: Building2,
      link: "/restate-landing",
      bgImage:
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
      color: "from-rose-600/20 to-purple-600/10",
      accent: "text-rose-500",
      btnBg: "bg-rose-600 hover:bg-rose-700",
      features: [
        txt(
          "Gezi, Randevu & CRM Pipeline",
          "Tour, Appointment & CRM Pipeline",
          "Διαδρομή Ξενάγησης, Ραντεβού & CRM Pipeline"
        ),
        txt(
          "Biyometrik Dijital İmzalı Sözleşmeler",
          "Biometric Digitally Signed Contracts",
          "Ψηφιακά Υπογεγραμμένα Συμβόλαια με Βιομετρικά Στοιχεία"
        ),
        txt(
          "Vitrin Posterleri & Sosyal Medya Afişleri",
          "Show Window Posters & Social Media Banners",
          "Αφίσες Βιτρίνας & Διαφημιστικά Μέσων Κοινωνικής Δικτύωσης"
        ),
        txt(
          "Instagram & enrakipsiz.com Otomatik Paylaşım",
          "Automatic Instagram & enrakipsiz.com Sync",
          "Αυτόματος Συγχρονισμός Instagram & enrakipsiz.com"
        ),
      ],
    },
    {
      name: "ShopLP",
      sector: txt("Perakende & Akıllı POS", "Retail & Smart POS", "Λιανική Πώληση & Έξυπνο POS"),
      description: txt(
        "Butik, market ve genel mağazalar için hızlı barkodlu POS satış ekranı, varyasyonlu stok takibi, teknik servis, teklif yönetimi, dövizli cari hesaplar ve resmi e-Fatura.",
        "Cloud-based retail POS with barcode scanning, dynamic product variants, service and quotation management, ledger/debts and official e-Invoice integration.",
        "Λιανική POS στο cloud με σάρωση γραμμωτού κώδικα, παραλλαγές προϊόντων, διαχείριση υπηρεσιών/προσφορών και τιμολόγηση."
      ),
      icon: ShoppingCart,
      link: "/shop-landing",
      bgImage:
        "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
      color: "from-indigo-600/20 to-blue-600/10",
      accent: "text-indigo-500",
      btnBg: "bg-indigo-600 hover:bg-indigo-700",
      features: [
        txt(
          "Teknik Servis & Teklif Yönetimi",
          "Tech Service & Quotation Management",
          "Διαχείριση Τεχνικών Υπηρεσιών & Προσφορών"
        ),
        txt(
          "Çok Şubeli Eşgüdümlü Stok Transferi",
          "Multi-branch Stock Transfer Engine",
          "Διαχείριση Μεταφοράς Αποθεμάτων Πολλαπλών Καταστημάτων"
        ),
        txt(
          "Mağaza içi QR Fiyat Gör Sistemi",
          "In-store QR Price Checker System",
          "Σύστημα Ελέγχου Τιμών QR εντός Καταστήματος"
        ),
        txt(
          "Dövizli Cari & Dijital Mutabakat",
          "Multi-Currency Ledgers & Reconciliations",
          "Καθολικά σε Πολλαπλά Νομίσματα & Ψηφιακή Συμφωνία"
        ),
      ],
    },
    {
      name: "HoReCaLP",
      sector: txt("Cafe & Restoran", "Cafe & Restaurant", "Καφετέρια & Εστιατόριο"),
      description: txt(
        "Masaya QR sipariş, hızlı restoran POS ekranı, akıllı dijital mutfak paneli, kurye/paket servis ve anlık masa adisyon yönetimi.",
        "Interactive QR order-to-table, rapid restaurant POS, digital kitchen screens, courier dispatcher, and table accounts.",
        "Ανέπαφη παραγγελία QR, γρήγορο POS εστιατορίου, ψηφιακές οθόνες κουζίνας, αποστολή κούριερ και λογαριασμοί τραπεζιών."
      ),
      icon: Utensils,
      link: "/horeca-landing",
      bgImage:
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      color: "from-amber-600/20 to-orange-600/10",
      accent: "text-amber-500",
      btnBg: "bg-amber-600 hover:bg-amber-700",
      features: [
        txt(
          "Temassız QR Menü & Masadan Sipariş",
          "Contactless QR Menu & Ordering",
          "Ανέπαφο Μενού QR & Παραγγελία από το Τραπέζi"
        ),
        txt(
          "Hızlı Garson / Kasa POS Ekranı",
          "Rapid Waiter / Cashier POS",
          "Γρήγορο POS Σερβιτόρου / Ταμείου"
        ),
        txt(
          "Dijital Mutfak & Hazırlık Paneli",
          "Digital Kitchen display",
          "Ψηφιακή Οθόνη Κουζίνας & Προετοιμασίας"
        ),
        txt(
          "Adisyon & Masa Hesap Bölme",
          "Bill Splitting & Multi-Table Management",
          "Διαίρεση Λογαριασμού & Διαχείριση Πολλαπλών Τραπεζιών"
        ),
      ],
    },
    {
      name: "BookLP",
      sector: txt("Kitap & Yayınevi", "Books & Publishing", "Βιβλία & Εκδόσεις"),
      description: txt(
        "Kitapçılar ve yayınevleri için Netflix tarzı sinematik vitrin, ISBN/Barkodlu arama, yazar/yayınevi filtreleri, eserler arası kesintisiz gezinti ve çok şubeli stok takibi.",
        "Cinematic bookstore showcase, ISBN/Barcode search, author & publisher facets, seamless book-to-book browsing, and multi-branch inventory.",
        "Κινηματογραφική βιτρίνα βιβλιοπωλείου, αναζήτηση ISBN/Barcode, φίλτρα συγγραφέων & εκδοτών και απρόσκοπτη περιήγηση."
      ),
      icon: BookOpen,
      link: "/shop-landing",
      bgImage:
        "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80",
      color: "from-purple-600/20 to-pink-600/10",
      accent: "text-purple-400",
      btnBg: "bg-purple-600 hover:bg-purple-700",
      features: [
        txt(
          "Modern Kitap & Eser Vitrini",
          "Modern Book & Publication Showcase",
          "Μοντέρνα Βιτρίνα Βιβλίων"
        ),
        txt(
          "Yazar, Yayınevi, Çevirmen & ISBN Arama",
          "Author, Publisher, Translator & ISBN Search",
          "Αναζήτηση Συγγραφέα, Εκδότη, Μεταφραστή & ISBN"
        ),
        txt(
          "Anlık Eser & Fiyat Keşfi",
          "Real-Time Book & Price Discovery",
          "Άμεση Ανακάλυψη Βιβλίων & Τιμών"
        ),
        txt(
          "Şubeler Arası Barkodlu Stok & Fiyat",
          "Multi-Branch Barcode Stock & Price Engine",
          "Διαχείριση Αποθεμάτων Barcode & Τιμών"
        ),
      ],
    },
    {
      name: "HotelLP",
      sector: txt("Otel & Konaklama", "Hotel & Accommodation", "Ξενοδοχείο & Διαμονή"),
      description: txt(
        "Butik oteller, tatil köyleri ve otel-restoran kompleksleri için tasarlanmış uçtan uca konaklama yönetim ekosistemi. Yaş kategorili esnek çocuk politikalarından sürükle-bırak oda tahsis takvimine, restoran POS adisyonlarını tek tıkla oda folyosuna aktaran birleşik hesap yönetiminden hızlı Check-in/Check-out ve biyometrik konuk CRM'ine kadar otelinizin tüm operasyonlarını tek ekrandan yönetin.",
        "End-to-end hospitality management for boutique hotels, resorts, and hotel-restaurant complexes. Manage age-specific child policies, drag-and-drop room assignments, seamless restaurant POS-to-folio billing, fast Check-in/Check-out, and guest CRM.",
        "Ολοκληρωμένη διαχείριση φιλοξενίας για μπουτίκ ξενοδοχεία, θέρετρα και συγκροτήματα. Διαχειριστείτε πολιτικές παιδιών ανά ηλικία, ημερολόγιο δωματίων, χρέωση εστιατορίου στο δωμάτιο και γρήγορο Check-in."
      ),
      icon: Hotel,
      link: "/horeca-landing",
      bgImage:
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      color: "from-emerald-600/20 to-teal-600/10",
      accent: "text-emerald-400",
      btnBg: "bg-emerald-600 hover:bg-emerald-700",
      features: [
        txt(
          "Gelişmiş Oda Folyosu & Restoran POS Entegrasyonu",
          "Advanced Room Folio & Restaurant POS Billing",
          "Προηγμένος Λογαριασμός Δωματίου & Εστιατόριο POS"
        ),
        txt(
          "Yaş Kategorili Çocuk Politikası & Fiyatlandırma",
          "Age-Categorized Child Policy & Dynamic Pricing",
          "Πολιτική Παιδιών ανά Ηλικία & Δυναμική Τιμολόγηση"
        ),
        txt(
          "Görsel Oda Takvimi & Temizlik (Housekeeping) Takibi",
          "Visual Booking Matrix & Housekeeping Status",
          "Οπτικό Ημερολόγιο Δωματίων & Καθαριότητα"
        ),
        txt(
          "Biyometrik Resepsiyon Check-In & Konuk CRM",
          "Biometric Reception Check-In & Guest CRM",
          "Γρήγορο Check-In & CRM Επισκεπτών"
        ),
      ],
    },
  ];
};

export const getLandingSliderData = (lang: LandingLang): LandingSlideItem[] => {
  const txt = createLandingTxt(lang);
  return [
    {
      name: "AutoLP",
      sector: txt("Otomotiv & Galeri", "Automotive & Gallery", "Αυτοκίνητα & Γκαλερί"),
      title: txt(
        "Sektörünüze Özel\nOto Galeri & Filo Otomasyonu",
        "Industry-Specific\nAutomotive & Fleet Automation",
        "Εξειδικευμένος Αυτοματισμός\nΑυτοκινήτων & Στόλου"
      ),
      description: txt(
        "Uluslararası standartlarda araç tescil, gümrük takibi, GBP/Sterlin kur senkronizasyonu ve otomatik ilan entegrasyonu.",
        "Tailored for global vehicle registration, customs, GBP currency sync, and automatic listings.",
        "Προσαρμοσμένο για εγγραφή οχημάτων, τελωνείο, συγχρονισμό GBP και αυτόματες καταχωρίσεις."
      ),
      bgImage:
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
      color: "from-blue-600 to-cyan-500",
      accent: "text-blue-400",
      accentBg: "bg-blue-500/10 border-blue-500/20",
      glowColor: "rgba(59,130,246,0.15)",
      features: [
        txt(
          "Gelişmiş Filo & Bakım Yönetimi",
          "Advanced Fleet & Maintenance Management",
          "Προηγμένη Διαχείριση Στόλου & Συντήρησης"
        ),
        txt(
          "Biyometrik Dijital İmzalı Sözleşmeler",
          "Biometric Digitally Signed Contracts",
          "Ψηφιακά Υπογεγραμμένα Συμβόλαια με Βιομετρικά Στοιχεία"
        ),
        txt(
          "Instagram & enrakipsiz.com Otomatik Paylaşım",
          "Automatic Instagram & enrakipsiz.com Sync",
          "Αυτόματος Συγχρονισμός Instagram & enrakipsiz.com"
        ),
        txt(
          "Maliyet, Cari & Kâr/Zarar Takip Paneli",
          "Cost, Ledger & Profit Tracker Dashboard",
          "Πίνακας Ελέγχου Κόστους, Καθολικού & Παρακολούθησης Κερδών"
        ),
      ],
      link: "/auto-landing",
    },
    {
      name: "REstateLP",
      sector: txt("Emlak & Gayrimenkul", "Real Estate & Property", "Ακίνητα & Κτηματομεσιτικά"),
      title: txt(
        "Sektörünüze Özel\nAkıllı Portföy & Emlak CRM'i",
        "Industry-Specific\nSmart Real Estate CRM",
        "Εξειδικευμένο Smart\nReal Estate CRM"
      ),
      description: txt(
        "Çoklu tapu ve mülkiyet türlerine tam uyum, otomatik yer gösterme, randevu planlayıcı ve lüks konut sunum altyapısı.",
        "Fully compliant with multiple property and deed types, automatic showings, scheduler, and luxury teasers.",
        "Πλήρης συμμόρφωση με τύπους ακινήτων, αυτόματες υποδείξεις, προγραμματιστή και παρουσιάσεις πολυτελείας."
      ),
      bgImage:
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
      color: "from-rose-600 to-purple-500",
      accent: "text-rose-400",
      accentBg: "bg-rose-500/10 border-rose-500/20",
      glowColor: "rgba(244,63,94,0.15)",
      features: [
        txt(
          "Gezi, Randevu & CRM Pipeline",
          "Tour, Appointment & CRM Pipeline",
          "Διαδρομή Ξενάγησης, Ραντεβού & CRM Pipeline"
        ),
        txt(
          "Islak İmzaya Son Biyometrik Sözleşmeler",
          "Biometric Online Digital Contracts",
          "Τέλος στην υγρή υπογραφή με Βιομετρικά Συμβόλαια"
        ),
        txt(
          "Hazır Vitrin Posterleri & Broşürler",
          "Automatic Window Posters & Teasers",
          "Έτοιμες Αφίσες Βιτρίνας & Φυλλάδια"
        ),
        txt(
          "Mülk Sahibi Eşleştirme Motoru",
          "Smart Property Matching Engine",
          "Έξυπνη Μηχανή Αντιστοίχισης Ιδιοκτητών"
        ),
      ],
      link: "/restate-landing",
    },
    {
      name: "ShopLP",
      sector: txt("Perakende & POS", "Retail & POS Systems", "Λιανική Πώληση & Έξυπνο POS"),
      title: txt(
        "Sektörünüze Özel\nHızlı Barkodlu Satış & POS",
        "Industry-Specific\nFast Barcoded Sales & POS",
        "Εξειδικευμένο Γρήγορο\nBarcode Sales & POS"
      ),
      description: txt(
        "Butik, market ve genel mağazalar için entegre e-Fatura, varyasyonlu stok takibi, teknik servis ve QR fiyat sistemi.",
        "For boutiques, grocery stores and general shops with e-Invoice integration, variant stock alert, and QR checker.",
        "Για μπουτίκ, παντοπωλεία και γενικά καταστήματα με τιμολόγηση, ειδοποίηση αποθέματος και έλεγχο QR."
      ),
      bgImage:
        "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
      color: "from-indigo-600 to-blue-500",
      accent: "text-indigo-400",
      accentBg: "bg-indigo-500/10 border-indigo-500/20",
      glowColor: "rgba(99,102,241,0.15)",
      features: [
        txt(
          "Hızlı Barkodlu POS Satış Ekranı",
          "Fast Barcode Sales & POS Terminal",
          "Τερματικό Πωλήσεων POS με Γρήγορο Barcode"
        ),
        txt(
          "Teknik Servis & Teklif Yönetimi",
          "Tech Service & Quotation Engine",
          "Διαχείριση Τεχνικών Υπηρεσιών & Προσφορών"
        ),
        txt(
          "Mağaza içi QR Fiyat Gör Altyapısı",
          "In-store QR Price Checker Altyapısı",
          "Υποδομή Ελέγχου Τιμών QR εντός Καταστήματος"
        ),
        txt(
          "Dövizli Cari & Dijital Mutabakat",
          "Multi-Currency Ledgers & Ledger Statements",
          "Καθολικά σε Πολλαπλά Νομίσματα & Ψηφιακή Συμφωνία"
        ),
      ],
      link: "/shop-landing",
    },
    {
      name: "BookLP",
      sector: txt("Kitap & Yayınevi", "Books & Publishing", "Βιβλία & Εκδόσεις"),
      title: txt(
        "Sektörünüze Özel\nSinematik Kitap & Yayınevi Vitrini",
        "Industry-Specific\nCinematic Bookstore & Publisher Suite",
        "Εξειδικευμένη Κινηματογραφική\nΣουίτα Βιβλίων & Εκδόσεων"
      ),
      description: txt(
        "Modern görsel vitrin, ISBN barkodlu arama motoru, yazar/yayınevi filtreleri ve anlık eser keşfi.",
        "Modern visual showcase, ISBN barcode engine, author & publisher facets, and instant book discovery.",
        "Μοντέρνα οπτική βιτρίνα, μηχανή barcode ISBN, φίλτρα συγγραφέων και άμεση ανακάλυψη βιβλίων."
      ),
      bgImage:
        "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80",
      color: "from-purple-600 to-pink-500",
      accent: "text-purple-400",
      accentBg: "bg-purple-500/10 border-purple-500/20",
      glowColor: "rgba(168,85,247,0.15)",
      features: [
        txt(
          "Modern Kitap & Eser Vitrini",
          "Modern Book & Publication Showcase",
          "Μοντέρνα Βιτρίνα Βιβλίων"
        ),
        txt(
          "Yazar, Çevirmen & ISBN Entegrasyonu",
          "Author, Translator & ISBN Integration",
          "Ενσωμάτωση Συγγραφέα, Μεταφραστή & ISBN"
        ),
        txt(
          "Anlık Eser & Fiyat Keşfi",
          "Real-Time Book & Price Discovery",
          "Άμεση Ανακάλυψη Βιβλίων & Τιμών"
        ),
        txt(
          "Şubeler Arası Barkodlu Stok & POS",
          "Multi-Branch Barcode Stock & POS",
          "Απόθεμα Barcode & POS Πολλαπλών Καταστημάτων"
        ),
      ],
      link: "/shop-landing",
    },
    {
      name: "HoReCaLP",
      sector: txt("Cafe & Restoran", "Cafe & Restaurant", "Καφετέρια & Εστιατόριο"),
      title: txt(
        "Sektörünüze Özel\nQR Menü & Masa Otomasyonu",
        "Industry-Specific\nQR Menu & Table Automation",
        "Εξειδικευμένο Μενού QR\n& Αυτοματισμός Τραπεζιού"
      ),
      description: txt(
        "Temassız QR sipariş, hızlı garson el terminali, akıllı mutfak ekranı ve anlık masa adisyon hesap yönetimi.",
        "Contactless QR ordering, rapid waiter terminal, kitchen display, and table bill splitting management.",
        "Ανέπαφη παραγγελία QR, γρήγορο τερματικό σερβιτόρου, οθόνη κουζίνας και διαχείριση λογαριασμού τραπεζιού."
      ),
      bgImage:
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      color: "from-amber-600 to-orange-500",
      accent: "text-amber-400",
      accentBg: "bg-amber-500/10 border-amber-500/20",
      glowColor: "rgba(245,158,11,0.15)",
      features: [
        txt(
          "Masaya QR Menü & Hızlı Sipariş",
          "QR Menu & Rapid Table Ordering",
          "Μενού QR & Γρήγορη Παραγγελία Τραπεζιού"
        ),
        txt(
          "Pratik Garson Terminali & POS",
          "Handheld Waiter Terminal & POS",
          "Φορητό Τερματικό Σερβιτόρου & POS"
        ),
        txt(
          "Dijital Mutfak & Hazırlık Paneli",
          "Digital Kitchen Monitor Screen",
          "Ψηφιακή Οθόνη Κουζίνας & Προετοιμασίας"
        ),
        txt(
          "Adisyon & Masa Hesap Bölme",
          "Bill Splitting & Multi-Table Management",
          "Διαίρεση Λογαριασμού & Διαχείριση Πολλαπλών Τραπεζιών"
        ),
      ],
      link: "/horeca-landing",
    },
    {
      name: "HotelLP",
      sector: txt("Otel & Konaklama", "Hotel & Accommodation", "Ξενοδοχείο & Διαμονή"),
      title: txt(
        "Sektörünüze Özel\nButik Otel, Folio & Resepsiyon Otomasyonu",
        "Industry-Specific\nBoutique Hotel, Folio & Reception Suite",
        "Εξειδικευμένη Σουίτα\nΜπουτίκ Ξενοδοχείου, Λογαριασμών & Υποδοχής"
      ),
      description: txt(
        "Yaş kategorili esnek çocuk politikaları, restoran POS adisyonlarını doğrudan oda folyosuna aktaran birleşik hesap paneli, görsel doluluk takvimi ve hızlı Check-in/Check-out.",
        "Age-categorized child policies, unified room folio billing with restaurant POS integration, visual availability calendar, and rapid Check-in/Check-out.",
        "Πολιτικές παιδιών ανά ηλικία, ενοποιημένος λογαριασμός δωματίου με POS εστιατορίου, ζωντανό ημερολόγιο διαθεσιμότητας."
      ),
      bgImage:
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      color: "from-emerald-600 to-teal-500",
      accent: "text-emerald-400",
      accentBg: "bg-emerald-500/10 border-emerald-500/20",
      glowColor: "rgba(16,185,129,0.15)",
      features: [
        txt(
          "Gelişmiş Oda Folyosu & Restoran POS Entegrasyonu",
          "Advanced Room Folio & Restaurant POS Billing",
          "Προηγμένος Λογαριασμός Δωματίου & Εστιατόριο POS"
        ),
        txt(
          "Yaş Kategorili Çocuk Politikası & Fiyatlandırma",
          "Age-Categorized Child Policy & Dynamic Pricing",
          "Πολιτική Παιδιών ανά Ηλικία & Δυναμική Τιμολόγηση"
        ),
        txt(
          "Görsel Oda Takvimi & Temizlik (Housekeeping) Takibi",
          "Visual Booking Matrix & Housekeeping Status",
          "Οπτικό Ημερολόγιο Δωματίων & Καθαριότητα"
        ),
        txt(
          "Biyometrik Resepsiyon Check-In & Konuk CRM",
          "Biometric Reception Check-In & Guest CRM",
          "Γρήγορο Check-In & CRM Επισκεπτών"
        ),
      ],
      link: "/horeca-landing",
    },
  ];
};

export const getLandingSchemaData = (lang: LandingLang) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "LookPrice Suite",
  operatingSystem: "Web, iOS, Android",
  applicationCategory: "BusinessApplication",
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.9",
    ratingCount: "180",
  },
  offers: {
    "@type": "Offer",
    price: "0.00",
    priceCurrency: "USD",
  },
  description:
    lang === "tr"
      ? "İşletmenizin sektörüne özel yönetim sistemleri. AutoLP, REstateLP, ShopLP ve HoReCaLP çözümlerimizi keşfedin."
      : "Industry-focused business management suites. Explore our tailored solutions: AutoLP, REstateLP, ShopLP, and HoReCaLP.",
});
