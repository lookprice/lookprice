import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  ArrowRight, 
  X, 
  Package, 
  Check, 
  Globe, 
  Sparkles, 
  Building2, 
  Car, 
  Utensils, 
  ShoppingCart, 
  TrendingUp, 
  FileText, 
  Layers, 
  Receipt,
  UserCheck,
  Shield,
  Clock,
  ArrowLeftRight,
  PenTool,
  Share2,
  Printer,
  QrCode,
  Wrench,
  Smartphone,
  Calendar,
  GitBranch,
  Play,
  Tv,
  Youtube,
  MessageCircle,
  BookOpen,
  Hotel,
  Store,
  MapPin,
  Phone,
  Mail
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useLanguage } from "../contexts/LanguageContext";
import { translations } from "../translations";
import { api } from "../services/api";
import SEO from "./SEO";
import { LandingReferencesAndPartners } from "./LandingReferencesAndPartners";

export const LandingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, setLang } = useLanguage();
  const t = translations[lang];

  const txt = (trText: string, enText: string, elText: string) => {
    if (lang === 'tr') return trText;
    if (lang === 'el') return elText;
    return enText;
  };

  const [showDemoModal, setShowDemoModal] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [demoForm, setDemoForm] = useState({ 
    name: "", 
    storeName: "", 
    phone: "", 
    email: "", 
    notes: "", 
    storeType: "real_estate" as "product" | "real_estate" | "motor_vehicle" | "restaurant" | "bookstore" | "hotel"
  });
  const [demoStatus, setDemoStatus] = useState({ type: "", text: "" });

  const [activeVideoTab, setActiveVideoTab] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [dbVideos, setDbVideos] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    api.getPublicVideos("lookprice_net")
      .then(res => {
        if (isMounted && res && Array.isArray(res) && res.length > 0) {
          setDbVideos(res);
        }
      })
      .catch(err => {
        console.warn("Could not load custom videos, using defaults:", err?.message || err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const videoTabs = React.useMemo(() => {
    if (dbVideos.length > 0) {
      return dbVideos.map(v => ({
        id: v.product_key,
        title: v.title,
        tag: v.product_key.toUpperCase(),
        description: v.description || "",
        youtubeId: v.youtube_id,
        duration: v.duration || "1:00",
        isLive: v.is_live,
        coverImg: v.cover_img || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80"
      }));
    }
    return [
      {
        id: "shoplp",
        title: txt("ShopLP - Akıllı Perakende ve Hızlı POS", "ShopLP - Smart Retail & Fast POS", "ShopLP - Έξυπνο Λιανικό & Γρήγορο POS"),
        tag: "SHOPLP",
        description: txt(
          "Perakende mağazaları, marketler ve bakkallar için barkodlu satış, stok takibi, e-fatura ve cari hesap otomasyonu.",
          "Barcode sales, stock tracking, e-invoice and current account automation for retail stores and markets.",
          "Πωλήσεις με barcode, παρακολούθηση αποθεμάτων, e-τιμολόγηση και αυτοματοποίηση τρεχούμενου λογαριασμού."
        ),
        youtubeId: "bdbXezbS35c",
        duration: "1:24",
        isLive: true,
        coverImg: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80"
      },
      {
        id: "autolp",
        title: txt("AutoLP - Bulut Tabanlı Oto Galeri Yönetimi", "AutoLP - Cloud Automotive Dealer Management", "AutoLP - Διαχείριση Αντιπροσωπείας Αυτοκινήτων στο Cloud"),
        tag: "AUTOLP",
        description: txt(
          "Oto galeriler için araç portföy yönetimi, tramer sorguları, alıcı-satıcı sözleşmeleri ve dijital pazarlama entegrasyonları.",
          "Vehicle portfolio management, accident queries, buyer-seller contracts and digital marketing integrations for auto dealers.",
          "Διαχείριση χαρτοφυλακίου οχημάτων, ερωτήματα ατυχημάτων, συμβόλαια αγοραστή-πωλητή και ενσωματώσεις ψηφιακού μάρκετινγκ."
        ),
        youtubeId: "bdbXezbS35c",
        duration: "1:30",
        isLive: true,
        coverImg: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80"
      },
      {
        id: "restatelp",
        title: txt("RestateLP - Dijital Emlak Ofisi & Portföy", "RestateLP - Digital Real Estate & Portfolio", "RestateLP - Ψηφιακό Μεσιτικό & Χαρτοφυλάκιο"),
        tag: "RESTATELP",
        description: txt(
          "Emlak ofisleri için ilan portföy yönetimi, akıllı eşleştirme motoru, otomatik sosyal medya paylaşımları ve müşteri takibi.",
          "Listing portfolio management, smart matching engine, automated social media sharing and customer tracking for real estate offices.",
          "Διαχείριση χαρτοφυλακίου καταχωρίσεων, έξυπνη μηχανή αντιστοίχισης, αυτοματοποιημένη κοινή χρήση στα μέσα κοινωνικής δικτύωσης."
        ),
        youtubeId: "bdbXezbS35c",
        duration: "1:45",
        isLive: true,
        coverImg: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80"
      },
      {
        id: "horecalp",
        title: txt("HoReCaLP - Restoran ve Cafe Adisyon Sistemi", "HoReCaLP - Restaurant & Cafe Bill System", "HoReCaLP - Σύστημα Λογαριασμών Εστιατορίου & Καφέ"),
        tag: "HORECALP",
        description: txt(
          "Garson el terminalleri, temassız QR menü siparişi, dijital mutfak ekranı ve reçete bazlı milimetrik stok otomasyonu.",
          "Waiter handheld units, contactless QR menu ordering, digital kitchen screen and ingredient-precise inventory automation.",
          "Φορητές συσκευές σερβιτόρου, παραγγελία με μενού QR, ψηφιακή οθόνη κουζίνας και αυτοματοποίηση αποθεμάτων."
        ),
        youtubeId: "bdbXezbS35c",
        duration: "1:24",
        isLive: true,
        coverImg: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80"
      },
      {
        id: "booklp",
        title: txt("BookLP - Sinematik Kitap & Yayınevi Vitrini", "BookLP - Cinematic Bookstore & Publisher Showcase", "BookLP - Κινηματογραφική Βιτρίνα Βιβλιοπωλείου"),
        tag: "BOOKLP",
        description: txt(
          "Kitapçılar ve yayınevleri için modern vitrin, ISBN/barkodlu arama, yazar/yayınevi filtreleri ve anlık eser keşfi.",
          "Modern showcase, ISBN search, author/publisher facets, and real-time book discovery for publishers.",
          "Μοντέρνα βιτρίνα, αναζήτηση ISBN, φίλτρα συγγραφέων και άμεση ανακάλυψη βιβλίων."
        ),
        youtubeId: "fAtoVImD_28",
        duration: "1:30",
        isLive: true,
        coverImg: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80"
      },
      {
        id: "hotellp",
        title: txt("HotelLP - Butik Otel, Folio & Resepsiyon Otomasyonu", "HotelLP - Boutique Hotel, Folio & Reception Suite", "HotelLP - Βιτρίνα Μπουτίκ Ξενοδοχείου & Κρατήσεων"),
        tag: "HOTELLP",
        description: txt(
          "Yaş kategorili esnek çocuk politikaları, restoran POS adisyonlarını anında oda folyosuna aktaran birleşik hesap paneli, görsel doluluk takvimi ve biyometrik konuk CRM'i.",
          "Age-categorized child policies, room folio billing integrated with restaurant POS, visual booking calendar, and biometric guest CRM.",
          "Πολιτικές παιδιών ανά ηλικία, ενοποιημένος λογαριασμός δωματίου με POS εστιατορίου, ζωντανό ημερολόγιο και γρήγορο Check-in."
        ),
        youtubeId: null,
        duration: txt("Canlı Demo", "Live Demo", "Ζωντανή Επίδειξη"),
        isLive: true,
        coverImg: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80"
      }
    ];
  }, [dbVideos, lang]);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (location.state?.openDemo || searchParams.get('openDemo') === 'true') {
      setShowDemoModal(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [location]);

  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 6);
    }, 4500);
    return () => clearInterval(interval);
  }, [isHovered]);

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoStatus({ type: "loading", text: txt("Gönderiliyor...", "Sending...", "Στέλνεται...") });
    
    try {
      const data = await api.requestDemo(demoForm);
      if (data.success) {
        setDemoStatus({ 
          type: "success", 
          text: txt(
            "Talebiniz alındı! En kısa sürede sizinle iletişime geçeceğiz.",
            "Request received! We will contact you shortly.",
            "Το αίτημά σας ελήφθη! Θα επικοινωνήσουμε μαζί σας σύντομα."
          ) 
        });
        setDemoForm({ name: "", storeName: "", phone: "", email: "", notes: "", storeType: "real_estate" });
        setTimeout(() => {
          setShowDemoModal(false);
          setDemoStatus({ type: "", text: "" });
        }, 3000);
      } else {
        setDemoStatus({ 
          type: "error", 
          text: txt(
            "Bir hata oluştu. Lütfen tekrar deneyin.",
            "An error occurred. Please try again.",
            "Παρουσιάστηκε σφάλμα. Παρακαλώ προσπαθήστε ξανά."
          ) 
        });
      }
    } catch (err) {
      setDemoStatus({ 
        type: "error", 
        text: txt("Bağlantı hatası.", "Connection error.", "Σφάλμα σύνδεσης.") 
      });
    }
  };

  const [demoLoginLoading, setDemoLoginLoading] = useState<string | null>(null);

  const handleQuickDemoLogin = async (email: string, pass: string, targetPath: string = '/store') => {
    try {
      setDemoLoginLoading(email);
      const res = await api.login({ email, password: pass });
      if (res && res.token) {
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        window.dispatchEvent(new Event('lookprice-auth-changed'));
        navigate(targetPath);
      }
    } catch (err: any) {
      console.error("Demo login error:", err);
      alert(err.response?.data?.error || err.message || "Giriş yapılamadı.");
    } finally {
      setDemoLoginLoading(null);
    }
  };

  const products = [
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
      bgImage: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
      color: "from-blue-600/20 to-cyan-600/10",
      accent: "text-blue-500",
      btnBg: "bg-blue-600 hover:bg-blue-700",
      features: [
        txt("Gelişmiş Filo & Bakım Yönetimi", "Advanced Fleet & Maintenance Management", "Προηγμένη Διαχείριση Στόλου & Συντήρησης"),
        txt("Dijital İmzalı Satış & Konsinye Sözleşmesi", "Digitally Signed Sales & Consignment Contracts", "Ψηφιακά Υπογεγραμμένα Συμβόλαια Πωλήσεων & Παρακαταθήκης"),
        txt("Instagram & enrakipsiz.com Otomatik Paylaşım", "Automatic Instagram & enrakipsiz.com Sync", "Αυτόματος Συγχρονισμός Instagram & enrakipsiz.com"),
        txt("Maliyet, Cari & Kâr/Zarar Takip Paneli", "Cost, Ledger & Profit Tracker Dashboard", "Πίνακας Ελέγχου Κόστους, Καθολικού & Παρακολούθησης Κερδών")
      ]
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
      bgImage: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
      color: "from-rose-600/20 to-purple-600/10",
      accent: "text-rose-500",
      btnBg: "bg-rose-600 hover:bg-rose-700",
      features: [
        txt("Gezi, Randevu & CRM Pipeline", "Tour, Appointment & CRM Pipeline", "Διαδρομή Ξενάγησης, Ραντεβού & CRM Pipeline"),
        txt("Biyometrik Dijital İmzalı Sözleşmeler", "Biometric Digitally Signed Contracts", "Ψηφιακά Υπογεγραμμένα Συμβόλαια με Βιομετρικά Στοιχεία"),
        txt("Vitrin Posterleri & Sosyal Medya Afişleri", "Show Window Posters & Social Media Banners", "Αφίσες Βιτρίνας & Διαφημιστικά Μέσων Κοινωνικής Δικτύωσης"),
        txt("Instagram & enrakipsiz.com Otomatik Paylaşım", "Automatic Instagram & enrakipsiz.com Sync", "Αυτόματος Συγχρονισμός Instagram & enrakipsiz.com")
      ]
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
      bgImage: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
      color: "from-indigo-600/20 to-blue-600/10",
      accent: "text-indigo-500",
      btnBg: "bg-indigo-600 hover:bg-indigo-700",
      features: [
        txt("Teknik Servis & Teklif Yönetimi", "Tech Service & Quotation Management", "Διαχείριση Τεχνικών Υπηρεσιών & Προσφορών"),
        txt("Çok Şubeli Eşgüdümlü Stok Transferi", "Multi-branch Stock Transfer Engine", "Διαχείριση Μεταφοράς Αποθεμάτων Πολλαπλών Καταστημάτων"),
        txt("Mağaza içi QR Fiyat Gör Sistemi", "In-store QR Price Checker System", "Σύστημα Ελέγχου Τιμών QR εντός Καταστήματος"),
        txt("Dövizli Cari & Dijital Mutabakat", "Multi-Currency Ledgers & Reconciliations", "Καθολικά σε Πολλαπλά Νομίσματα & Ψηφιακή Συμφωνία")
      ]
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
      bgImage: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      color: "from-amber-600/20 to-orange-600/10",
      accent: "text-amber-500",
      btnBg: "bg-amber-600 hover:bg-amber-700",
      features: [
        txt("Temassız QR Menü & Masadan Sipariş", "Contactless QR Menu & Ordering", "Ανέπαφο Μενού QR & Παραγγελία από το Τραπέζi"),
        txt("Hızlı Garson / Kasa POS Ekranı", "Rapid Waiter / Cashier POS", "Γρήγορο POS Σερβιτόρου / Ταμείου"),
        txt("Dijital Mutfak & Hazırlık Paneli", "Digital Kitchen display", "Ψηφιακή Οθόνη Κουζίνας & Προετοιμασίας"),
        txt("Adisyon & Masa Hesap Bölme", "Bill Splitting & Multi-Table Management", "Διαίρεση Λογαριασμού & Διαχείριση Πολλαπλών Τραπεζιών")
      ]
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
      bgImage: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80",
      color: "from-purple-600/20 to-pink-600/10",
      accent: "text-purple-400",
      btnBg: "bg-purple-600 hover:bg-purple-700",
      features: [
        txt("Modern Kitap & Eser Vitrini", "Modern Book & Publication Showcase", "Μοντέρνα Βιτρίνα Βιβλίων"),
        txt("Yazar, Yayınevi, Çevirmen & ISBN Arama", "Author, Publisher, Translator & ISBN Search", "Αναζήτηση Συγγραφέα, Εκδότη, Μεταφραστή & ISBN"),
        txt("Anlık Eser & Fiyat Keşfi", "Real-Time Book & Price Discovery", "Άμεση Ανακάλυψη Βιβλίων & Τιμών"),
        txt("Şubeler Arası Barkodlu Stok & Fiyat", "Multi-Branch Barcode Stock & Price Engine", "Διαχείριση Αποθεμάτων Barcode & Τιμών")
      ]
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
      bgImage: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      color: "from-emerald-600/20 to-teal-600/10",
      accent: "text-emerald-400",
      btnBg: "bg-emerald-600 hover:bg-emerald-700",
      features: [
        txt("Gelişmiş Oda Folyosu & Restoran POS Entegrasyonu", "Advanced Room Folio & Restaurant POS Billing", "Προηγμένος Λογαριασμός Δωματίου & Εστιατόριο POS"),
        txt("Yaş Kategorili Çocuk Politikası & Fiyatlandırma", "Age-Categorized Child Policy & Dynamic Pricing", "Πολιτική Παιδιών ανά Ηλικία & Δυναμική Τιμολόγηση"),
        txt("Görsel Oda Takvimi & Temizlik (Housekeeping) Takibi", "Visual Booking Matrix & Housekeeping Status", "Οπτικό Ημερολόγιο Δωματίων & Καθαριότητα"),
        txt("Biyometrik Resepsiyon Check-In & Konuk CRM", "Biometric Reception Check-In & Guest CRM", "Γρήγορο Check-In & CRM Επισκεπτών")
      ]
    }
  ];

  const sliderData = [
    {
      name: "AutoLP",
      sector: txt("Otomotiv & Galeri", "Automotive & Gallery", "Αυτοκίνητα & Γκαλερί"),
      title: txt("Sektörünüze Özel\nOto Galeri & Filo Otomasyonu", "Industry-Specific\nAutomotive & Fleet Automation", "Εξειδικευμένος Αυτοματισμός\nΑυτοκινήτων & Στόλου"),
      description: txt(
        "Uluslararası standartlarda araç tescil, gümrük takibi, GBP/Sterlin kur senkronizasyonu ve otomatik ilan entegrasyonu.",
        "Tailored for global vehicle registration, customs, GBP currency sync, and automatic listings.",
        "Προσαρμοσμένο για εγγραφή οχημάτων, τελωνείο, συγχρονισμό GBP και αυτόματες καταχωρίσεις."
      ),
      bgImage: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
      color: "from-blue-600 to-cyan-500",
      accent: "text-blue-400",
      accentBg: "bg-blue-500/10 border-blue-500/20",
      glowColor: "rgba(59,130,246,0.15)",
      features: [
        txt("Gelişmiş Filo & Bakım Yönetimi", "Advanced Fleet & Maintenance Management", "Προηγμένη Διαχείριση Στόλου & Συντήρησης"),
        txt("Biyometrik Dijital İmzalı Sözleşmeler", "Biometric Digitally Signed Contracts", "Ψηφιακά Υπογεγραμμένα Συμβόλαια με Βιομετρικά Στοιχεία"),
        txt("Instagram & enrakipsiz.com Otomatik Paylaşım", "Automatic Instagram & enrakipsiz.com Sync", "Αυτόματος Συγχρονισμός Instagram & enrakipsiz.com"),
        txt("Maliyet, Cari & Kâr/Zarar Takip Paneli", "Cost, Ledger & Profit Tracker Dashboard", "Πίνακας Ελέγχου Κόστους, Καθολικού & Παρακολούθησης Κερδών")
      ],
      link: "/auto-landing"
    },
    {
      name: "REstateLP",
      sector: txt("Emlak & Gayrimenkul", "Real Estate & Property", "Ακίνητα & Κτηματομεσιτικά"),
      title: txt("Sektörünüze Özel\nAkıllı Portföy & Emlak CRM'i", "Industry-Specific\nSmart Real Estate CRM", "Εξειδικευμένο Smart\nReal Estate CRM"),
      description: txt(
        "Çoklu tapu ve mülkiyet türlerine tam uyum, otomatik yer gösterme, randevu planlayıcı ve lüks konut sunum altyapısı.",
        "Fully compliant with multiple property and deed types, automatic showings, scheduler, and luxury teasers.",
        "Πλήρης συμμόρφωση με τύπους ακινήτων, αυτόματες υποδείξεις, προγραμματιστή και παρουσιάσεις πολυτελείας."
      ),
      bgImage: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
      color: "from-rose-600 to-purple-500",
      accent: "text-rose-400",
      accentBg: "bg-rose-500/10 border-rose-500/20",
      glowColor: "rgba(244,63,94,0.15)",
      features: [
        txt("Gezi, Randevu & CRM Pipeline", "Tour, Appointment & CRM Pipeline", "Διαδρομή Ξενάγησης, Ραντεβού & CRM Pipeline"),
        txt("Islak İmzaya Son Biyometrik Sözleşmeler", "Biometric Online Digital Contracts", "Τέλος στην υγρή υπογραφή με Βιομετρικά Συμβόλαια"),
        txt("Hazır Vitrin Posterleri & Broşürler", "Automatic Window Posters & Teasers", "Έτοιμες Αφίσες Βιτρίνας & Φυλλάδια"),
        txt("Mülk Sahibi Eşleştirme Motoru", "Smart Property Matching Engine", "Έξυπνη Μηχανή Αντιστοίχισης Ιδιοκτητών")
      ],
      link: "/restate-landing"
    },
    {
      name: "ShopLP",
      sector: txt("Perakende & POS", "Retail & POS Systems", "Λιανική Πώληση & Έξυπνο POS"),
      title: txt("Sektörünüze Özel\nHızlı Barkodlu Satış & POS", "Industry-Specific\nFast Barcoded Sales & POS", "Εξειδικευμένο Γρήγορο\nBarcode Sales & POS"),
      description: txt(
        "Butik, market ve genel mağazalar için entegre e-Fatura, varyasyonlu stok takibi, teknik servis ve QR fiyat sistemi.",
        "For boutiques, grocery stores and general shops with e-Invoice integration, variant stock alert, and QR checker.",
        "Για μπουτίκ, παντοπωλεία και γενικά καταστήματα με τιμολόγηση, ειδοποίηση αποθέματος και έλεγχο QR."
      ),
      bgImage: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
      color: "from-indigo-600 to-blue-500",
      accent: "text-indigo-400",
      accentBg: "bg-indigo-500/10 border-indigo-500/20",
      glowColor: "rgba(99,102,241,0.15)",
      features: [
        txt("Hızlı Barkodlu POS Satış Ekranı", "Fast Barcode Sales & POS Terminal", "Τερματικό Πωλήσεων POS με Γρήγορο Barcode"),
        txt("Teknik Servis & Teklif Yönetimi", "Tech Service & Quotation Engine", "Διαχείριση Τεχνικών Υπηρεσιών & Προσφορών"),
        txt("Mağaza içi QR Fiyat Gör Altyapısı", "In-store QR Price Checker Altyapısı", "Υποδομή Ελέγχου Τιμών QR εντός Καταστήματος"),
        txt("Dövizli Cari & Dijital Mutabakat", "Multi-Currency Ledgers & Ledger Statements", "Καθολικά σε Πολλαπλά Νομίσματα & Ψηφιακή Συμφωνία")
      ],
      link: "/shop-landing"
    },
    {
      name: "BookLP",
      sector: txt("Kitap & Yayınevi", "Books & Publishing", "Βιβλία & Εκδόσεις"),
      title: txt("Sektörünüze Özel\nSinematik Kitap & Yayınevi Vitrini", "Industry-Specific\nCinematic Bookstore & Publisher Suite", "Εξειδικευμένη Κινηματογραφική\nΣουίτα Βιβλίων & Εκδόσεων"),
      description: txt(
        "Modern görsel vitrin, ISBN barkodlu arama motoru, yazar/yayınevi filtreleri ve anlık eser keşfi.",
        "Modern visual showcase, ISBN barcode engine, author & publisher facets, and instant book discovery.",
        "Μοντέρνα οπτική βιτρίνα, μηχανή barcode ISBN, φίλτρα συγγραφέων και άμεση ανακάλυψη βιβλίων."
      ),
      bgImage: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80",
      color: "from-purple-600 to-pink-500",
      accent: "text-purple-400",
      accentBg: "bg-purple-500/10 border-purple-500/20",
      glowColor: "rgba(168,85,247,0.15)",
      features: [
        txt("Modern Kitap & Eser Vitrini", "Modern Book & Publication Showcase", "Μοντέρνα Βιτρίνα Βιβλίων"),
        txt("Yazar, Çevirmen & ISBN Entegrasyonu", "Author, Translator & ISBN Integration", "Ενσωμάτωση Συγγραφέα, Μεταφραστή & ISBN"),
        txt("Anlık Eser & Fiyat Keşfi", "Real-Time Book & Price Discovery", "Άμεση Ανακάλυψη Βιβλίων & Τιμών"),
        txt("Şubeler Arası Barkodlu Stok & POS", "Multi-Branch Barcode Stock & POS", "Απόθεμα Barcode & POS Πολλαπλών Καταστημάτων")
      ],
      link: "/shop-landing"
    },
    {
      name: "HoReCaLP",
      sector: txt("Cafe & Restoran", "Cafe & Restaurant", "Καφετέρια & Εστιατόριο"),
      title: txt("Sektörünüze Özel\nQR Menü & Masa Otomasyonu", "Industry-Specific\nQR Menu & Table Automation", "Εξειδικευμένο Μενού QR\n& Αυτοματισμός Τραπεζιού"),
      description: txt(
        "Temassız QR sipariş, hızlı garson el terminali, akıllı mutfak ekranı ve anlık masa adisyon hesap yönetimi.",
        "Contactless QR ordering, rapid waiter terminal, kitchen display, and table bill splitting management.",
        "Ανέπαφη παραγγελία QR, γρήγορο τερματικό σερβιτόρου, οθόνη κουζίνας και διαχείριση λογαριασμού τραπεζιού."
      ),
      bgImage: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      color: "from-amber-600 to-orange-500",
      accent: "text-amber-400",
      accentBg: "bg-amber-500/10 border-amber-500/20",
      glowColor: "rgba(245,158,11,0.15)",
      features: [
        txt("Masaya QR Menü & Hızlı Sipariş", "QR Menu & Rapid Table Ordering", "Μενού QR & Γρήγορη Παραγγελία Τραπεζιού"),
        txt("Pratik Garson Terminali & POS", "Handheld Waiter Terminal & POS", "Φορητό Τερματικό Σερβιτόρου & POS"),
        txt("Dijital Mutfak & Hazırlık Paneli", "Digital Kitchen Monitor Screen", "Ψηφιακή Οθόνη Κουζίνας & Προετοιμασίας"),
        txt("Adisyon & Masa Hesap Bölme", "Bill Splitting & Multi-Table Management", "Διαίρεση Λογαριασμού & Διαχείριση Πολλαπλών Τραπεζιών")
      ],
      link: "/horeca-landing"
    },
    {
      name: "HotelLP",
      sector: txt("Otel & Konaklama", "Hotel & Accommodation", "Ξενοδοχείο & Διαμονή"),
      title: txt("Sektörünüze Özel\nButik Otel, Folio & Resepsiyon Otomasyonu", "Industry-Specific\nBoutique Hotel, Folio & Reception Suite", "Εξειδικευμένη Σουίτα\nΜπουτίκ Ξενοδοχείου, Λογαριασμών & Υποδοχής"),
      description: txt(
        "Yaş kategorili esnek çocuk politikaları, restoran POS adisyonlarını doğrudan oda folyosuna aktaran birleşik hesap paneli, görsel doluluk takvimi ve hızlı Check-in/Check-out.",
        "Age-categorized child policies, unified room folio billing with restaurant POS integration, visual availability calendar, and rapid Check-in/Check-out.",
        "Πολιτικές παιδιών ανά ηλικία, ενοποιημένος λογαριασμός δωματίου με POS εστιατορίου, ζωντανό ημερολόγιο διαθεσιμότητας."
      ),
      bgImage: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
      color: "from-emerald-600 to-teal-500",
      accent: "text-emerald-400",
      accentBg: "bg-emerald-500/10 border-emerald-500/20",
      glowColor: "rgba(16,185,129,0.15)",
      features: [
        txt("Gelişmiş Oda Folyosu & Restoran POS Entegrasyonu", "Advanced Room Folio & Restaurant POS Billing", "Προηγμένος Λογαριασμός Δωματίου & Εστιατόριο POS"),
        txt("Yaş Kategorili Çocuk Politikası & Fiyatlandırma", "Age-Categorized Child Policy & Dynamic Pricing", "Πολιτική Παιδιών ανά Ηλικία & Δυναμική Τιμολόγηση"),
        txt("Görsel Oda Takvimi & Temizlik (Housekeeping) Takibi", "Visual Booking Matrix & Housekeeping Status", "Οπτικό Ημερολόγιο Δωματίων & Καθαριότητα"),
        txt("Biyometrik Resepsiyon Check-In & Konuk CRM", "Biometric Reception Check-In & Guest CRM", "Γρήγορο Check-In & CRM Επισκεπτών")
      ],
      link: "/horeca-landing"
    }
  ];

  const schemaData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "LookPrice Suite",
    "operatingSystem": "Web, iOS, Android",
    "applicationCategory": "BusinessApplication",
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.9",
      "ratingCount": "180"
    },
    "offers": {
      "@type": "Offer",
      "price": "0.00",
      "priceCurrency": "USD"
    },
    "description": lang === 'tr' 
      ? "İşletmenizin sektörüne özel yönetim sistemleri. AutoLP, REstateLP, ShopLP ve HoReCaLP çözümlerimizi keşfedin."
      : "Industry-focused business management suites. Explore our tailored solutions: AutoLP, REstateLP, ShopLP, and HoReCaLP."
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-indigo-500/30">
      <SEO 
        title={lang === 'tr' ? "LookPrice | Sektörünüze Özel Akıllı Yönetim Çözümleri" : "LookPrice | Industry-Specific Smart Business Suites"}
        description={lang === 'tr' 
          ? "LookPrice ile işletmenizin sektörüne özel tasarlanmış otomasyon sistemlerini keşfedin. Otomotiv, Emlak, Perakende, Kitap & Yayınevi, Cafe/Restoran ve Otel çözümleri." 
          : "Discover automation suites customized for your industry. Premium solutions for Automotive, Real Estate, Retail, Bookstores, Cafe/Restaurants, and Hotels."
        }
        keywords="pos, crm, emlak crm, oto galeri yazilimi, restorant pos, kktc pos, lookprice, otel programi, yayinevi sistemi"
        schemaData={schemaData}
      />

      {/* Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-[100] px-6 md:px-12 py-3.5 flex items-center justify-between bg-[#050505]/85 backdrop-blur-xl border-b border-white/5">
        <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => navigate("/")}>
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-blue-500 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-500"></div>
            <div className="relative w-11 h-11 bg-white rounded-xl p-1 flex items-center justify-center group-hover:scale-105 transition-transform shadow-lg overflow-hidden">
              <img
                src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                alt="LookPrice.net"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          <div className="flex items-baseline">
            <span className="text-xl font-black tracking-tighter text-white">Look<span className="text-indigo-500">Price</span></span>
            <span className="text-xs font-bold text-slate-400 ml-0.5">.net</span>
          </div>
        </div>

        <div className="flex items-center space-x-3 md:space-x-5">
          {/* Quick Scroll Navigation Links */}
          <nav className="hidden md:flex items-center gap-5 mr-2">
            <a
              href="#referanslarimiz"
              className="text-xs font-black uppercase tracking-wider text-white/70 hover:text-indigo-400 transition-colors"
            >
              {txt('Referanslarımız', 'References', 'Πελάτες')}
            </a>
            <a
              href="#is-ortaklarimiz"
              className="text-xs font-black uppercase tracking-wider text-white/70 hover:text-amber-400 transition-colors"
            >
              {txt('İş Ortaklıklarımız', 'Partnerships', 'Συνεργασίες')}
            </a>
            <a
              href="#iletisim"
              className="text-xs font-black uppercase tracking-wider text-white/70 hover:text-emerald-400 transition-colors"
            >
              {txt('İletişim', 'Contact', 'Επικοινωνία')}
            </a>
          </nav>

          {/* Language Switcher */}
          <div className="flex items-center bg-white/5 p-1 rounded-full border border-white/10">
            {['tr', 'en', 'el'].map((l) => (
              <button 
                key={l}
                onClick={() => setLang(l as 'tr' | 'en' | 'el')}
                className={`w-8 h-8 flex items-center justify-center rounded-full text-[10px] font-black transition-all ${
                  lang === l 
                    ? 'bg-white text-black shadow-xl' 
                    : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                {l === 'el' ? 'GR' : l.toUpperCase()}
              </button>
            ))}
          </div>
          
          <button
            onClick={() => navigate('/login')}
            className="px-6 py-2.5 bg-white text-black hover:bg-indigo-600 hover:text-white rounded-full text-xs font-black uppercase tracking-widest transition-all"
          >
            {txt('Giriş', 'Login', 'Σύνδεση')}
          </button>
        </div>
      </header>

      {/* Hero Power Banner Slider Section */}
      <section 
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative min-h-[85vh] lg:min-h-[80vh] flex flex-col justify-center px-6 md:px-12 lg:px-24 pt-32 pb-16 overflow-hidden border-b border-white/5 bg-[#050505]"
      >
        {/* Cinematic Animated Backglow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-950/20 via-[#050505] to-[#050505] pointer-events-none z-0" />
        
        {/* Glowing visual atmosphere matching the active slide */}
        <div 
          className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full filter blur-[120px] opacity-10 pointer-events-none transition-all duration-1000 z-0"
          style={{ 
            backgroundColor: sliderData[activeSlide].name === "AutoLP" 
              ? "#3b82f6" 
              : sliderData[activeSlide].name === "REstateLP" 
              ? "#f43f5e" 
              : sliderData[activeSlide].name === "ShopLP" 
              ? "#6366f1" 
              : sliderData[activeSlide].name === "BookLP"
              ? "#a855f7"
              : sliderData[activeSlide].name === "HoReCaLP"
              ? "#f59e0b" 
              : "#10b981" 
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto w-full">
          {/* Cyprus Launch Highlight Banner */}
          <div className="relative mb-10 overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-slate-900/90 via-indigo-950/80 to-slate-900/90 p-5 md:p-7 shadow-2xl backdrop-blur-xl">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-3">
                <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
                  {txt(
                    "Amazon ve Hepsiburada Entegratörü: LookPrice.net'ten, Yeni Nesil İşletme Yönetim Sistemleri.. Şimdi Kıbrıs'ta!",
                    "Amazon & Hepsiburada Integrator: Next-Gen Business Management Systems from LookPrice.net.. Now in Cyprus!",
                    "Amazon & Hepsiburada Integrator: Συστήματα Διαχείρισης Νέας Γενιάς από το LookPrice.net.. Τώρα στην Κύπρο!"
                  )}
                </h2>
                <p className="text-xs md:text-sm text-slate-300 font-medium leading-relaxed">
                  {txt(
                    "Perakende, e-ticaret, otel, restoran, oto galeri ve emlak sektörleri için Türkiye'nin pazar yeri entegrasyon gücü ile bulut tabanlı hibrit otomasyon ekosistemi KKTC'de yayında.",
                    "Cloud-based hybrid business automation powered by leading e-commerce marketplace integration engines for retail, hotels, restaurants, auto dealers, and real estate now live in Cyprus.",
                    "Υβριδικός αυτοματισμός επιχείρησης για λιανική, ξενοδοχεία, εστιατόρια, αυτοκίνητα και ακίνητα τώρα στην Κύπρο."
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                    <Car className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Auto<span className="text-indigo-400">LP</span></span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                    <Building2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span>REstate<span className="text-indigo-400">LP</span></span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                    <ShoppingCart className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>Shop<span className="text-indigo-400">LP</span></span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                    <Utensils className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>HoReCa<span className="text-indigo-400">LP</span></span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                    <BookOpen className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                    <span>Book<span className="text-indigo-400">LP</span></span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-lg text-[12px] font-black tracking-tight text-white border border-white/10 shadow-xs">
                    <Hotel className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Hotel<span className="text-indigo-400">LP</span></span>
                  </span>
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-3">
                <div className="relative group overflow-hidden rounded-xl border border-indigo-500/40 shadow-2xl w-full aspect-video bg-slate-950">
                  <img 
                    src="/images/cyprus_launch_banner.jpg" 
                    alt="LookPrice Kıbrıs Lansmanı" 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <button 
                  type="button"
                  onClick={() => setShowDemoModal(true)} 
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{txt("Lansmana Özel Demo İste", "Request Cyprus Launch Demo", "Αίτημα Επίδειξης")}</span>
                </button>
                <button 
                  type="button"
                  onClick={() => setShowDemoModal(true)} 
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Store className="w-4 h-4 text-white" />
                  <span>{txt("Canlı Demo Hesaplarını Test Et", "Test Live Demo Accounts", "Δοκιμή Live Demo Accounts")}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Display Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-[480px]">
            {/* Left Content Side */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="space-y-6"
                >
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 text-white/80 rounded-full text-xs font-black tracking-widest uppercase border border-white/10">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    {sliderData[activeSlide].sector}
                  </div>

                  <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter leading-[1.05] text-white whitespace-pre-line">
                    {sliderData[activeSlide].title}
                  </h1>

                  <p className="text-base sm:text-lg text-white/60 font-semibold leading-relaxed max-w-xl">
                    {sliderData[activeSlide].description}
                  </p>

                  {/* Top Features bullets inside the Hero */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    {sliderData[activeSlide].features.map((feat, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center gap-3 bg-white/[0.02] border border-white/5 hover:border-white/10 p-3 rounded-xl transition-all"
                      >
                        <div className={`p-1.5 rounded-lg ${sliderData[activeSlide].accentBg}`}>
                          <Check className={`w-4 h-4 ${sliderData[activeSlide].accent}`} />
                        </div>
                        <span className="text-xs sm:text-sm text-white/90 font-black tracking-tight">{feat}</span>
                      </div>
                    ))}
                  </div>

                   {/* Buttons */}
                  <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button
                      onClick={() => navigate(sliderData[activeSlide].link)}
                      className="group relative inline-flex items-center justify-center px-8 py-4 font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-full transition-all text-sm tracking-wide shadow-xl"
                    >
                      {txt(`${sliderData[activeSlide].name} Çözümünü İncele`, `Explore ${sliderData[activeSlide].name}`, `Εξερευνήστε το ${sliderData[activeSlide].name}`)}
                      <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button
                      onClick={() => setShowDemoModal(true)}
                      className="group inline-flex items-center justify-center px-8 py-4 font-black text-white/80 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-full transition-all text-sm tracking-wide"
                    >
                      {txt('Demo Randevusu Al', 'Request Demo', 'Ζητήστε Demo')}
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Interactive Image Side */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide}
                  initial={{ opacity: 0, scale: 0.95, rotateY: 10 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  exit={{ opacity: 0, scale: 0.95, rotateY: -10 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-white/10 shadow-2xl group"
                  style={{
                    boxShadow: `0 25px 50px -12px ${sliderData[activeSlide].glowColor}`
                  }}
                >
                  <img 
                    src={sliderData[activeSlide].bgImage} 
                    alt={sliderData[activeSlide].name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/95 via-black/30 to-transparent" />
                  
                  {/* Floating Telemetry Badge inside Image */}
                  <div className="absolute bottom-6 left-6 right-6 p-4 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
                        <img
                          src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                          alt="LookPrice.net"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">
                          LOOKPRICE AUTO-SYNC
                        </div>
                        <div className="text-xs font-bold text-white mt-0.5">
                          {txt("Aktif Bulut Entegrasyonu", "Active Cloud Synced", "Ενεργός Συγχρονισμός Cloud")}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">LIVE</span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Navigation Control Tabs at Bottom of Hero */}
          <div className="mt-16 border-t border-white/5 pt-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {sliderData.map((slide, idx) => {
                const isActive = activeSlide === idx;
                return (
                  <button
                    key={slide.name}
                    onClick={() => setActiveSlide(idx)}
                    className={`text-left p-4 rounded-2xl border transition-all relative overflow-hidden group ${
                      isActive 
                        ? 'bg-white/[0.03] border-white/10' 
                        : 'bg-transparent border-transparent hover:bg-white/[0.01]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-black uppercase tracking-wider ${isActive ? slide.accent : 'text-white/40 group-hover:text-white/60'}`}>
                        {slide.name}
                      </span>
                      <span className="text-[10px] font-black text-white/20">0{idx + 1}</span>
                    </div>
                    <p className={`text-xs sm:text-sm font-black mt-1 truncate ${isActive ? 'text-white' : 'text-white/40 group-hover:text-white/60'}`}>
                      {slide.sector}
                    </p>

                    {/* Progress Bar Animation */}
                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/5">
                      {isActive && (
                        <motion.div 
                          initial={{ width: "0%" }}
                          animate={{ width: "100%" }}
                          transition={{ 
                            duration: isHovered ? 0 : 8, 
                            ease: "linear"
                          }}
                          className="h-full bg-indigo-500" 
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Sector Selection Grid */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-[#050505] relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-4 text-white">
              {txt("Profesyonel Ürünlerimiz", "Our Professional Products", "Τα Επαγγελματικά Προϊόντα μας")}
            </h2>
            <p className="text-white/50 text-sm sm:text-base font-semibold leading-relaxed">
              {txt(
                "İşletmenizin sektörünü seçin ve tamamen size özel hazırlanan özellikleri, ekranları ve sıkça sorulan soruları anında inceleyin.",
                "Select your business sector to explore highly customized features, workflows, and FAQs designed specifically for you.",
                "Επιλέξτε τον τομέα της επιχείρησής σας για να εξερευνήσετε εξαιρετικά προσαρμοσμένες δυνατότητες, ροές εργασίας και συχνές ερωτήσεις σχεδιασμένες ειδικά για εσάς."
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((p, idx) => {
              const IconComp = p.icon;
              return (
                <motion.div
                  key={p.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  onClick={() => navigate(p.link)}
                  className={`bg-gradient-to-br ${p.color} rounded-[2.5rem] border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between overflow-hidden cursor-pointer group hover:scale-[1.01]`}
                >
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={p.bgImage} 
                      alt={p.name} 
                      referrerPolicy="no-referrer" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
                    <div className="absolute top-4 left-4 p-3 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 text-white">
                      <IconComp className={`h-6 w-6 ${p.accent}`} />
                    </div>
                    <div className="absolute top-4 right-4 text-[10px] font-black uppercase tracking-widest text-white bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                      {p.sector}
                    </div>
                    <div className="absolute bottom-4 left-6">
                      <h3 className="text-3xl font-black text-white group-hover:text-white/95">{p.name}</h3>
                    </div>
                  </div>

                  <div className="p-6 md:p-8 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-white/60 text-sm leading-relaxed mb-6 font-medium">{p.description}</p>

                      <div className="space-y-3 mb-8">
                        {p.features.map((feat, fIdx) => (
                          <div key={fIdx} className="flex items-center gap-2.5 text-xs font-semibold text-white/80">
                            <Check className={`h-4 w-4 shrink-0 ${p.accent}`} />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button className={`w-full py-4 text-white font-black rounded-2xl transition-all text-sm flex items-center justify-center gap-2 ${p.btnBg}`}>
                      {txt(`${p.name} Çözümünü İncele`, `Explore ${p.name}`, `Εξερευνήστε το ${p.name}`)}
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Video Showcase Section */}
      <section className="py-24 border-t border-white/5 bg-[#08080c] relative overflow-hidden z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,_rgba(245,158,11,0.05),_transparent_50%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-amber-500/10 text-amber-400 rounded-full text-xs font-black tracking-wider uppercase border border-amber-500/20">
              <Tv className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
              {txt('SİSTEMİ CANLI İZLEYİN', 'WATCH LIVE DEMO', 'ΠΑΡΑΚΟΛΟΥΘΗΣΤΕ LIVE')}
            </span>
            <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight mt-3 mb-4">
              {txt('Uygulamalı Sistem Özellikleri & Video Turu', 'Interactive System Tour & Live Demos', 'Διαδραστική Περιήγηση Συστήματος & Live Demos')}
            </h2>
            <p className="text-white/50 text-sm sm:text-base font-semibold leading-relaxed">
              {txt(
                'HoReCaLP programının tüm modüllerini ve ekran akışlarını gerçek kullanım senaryoları eşliğinde canlı olarak izleyin.',
                'Watch real usage scenarios and explore how the entire HoReCaLP suite functions in active environments.',
                'Παρακολουθήστε πραγματικά σενάρια χρήσης και εξερευνήστε πώς λειτουργεί ολόκληρη η σουίτα HoReCaLP σε ενεργά περιβάλλοντα.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Side: Video Selector Tabs (1/3 width = 4 columns) */}
            <div className="lg:col-span-4 flex flex-col justify-between space-y-3 order-2 lg:order-1">
              <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                {videoTabs.map((tab, idx) => {
                  const isActive = activeVideoTab === idx;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveVideoTab(idx);
                        setIsVideoPlaying(true);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all relative overflow-hidden flex items-start gap-3 cursor-pointer ${
                        isActive
                          ? 'bg-white/[0.06] border-amber-500/40 shadow-xl shadow-amber-500/5'
                          : 'bg-white/[0.015] border-white/5 hover:bg-white/[0.03] hover:border-white/10'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${
                        isActive ? 'bg-amber-600 text-white shadow-sm' : 'bg-white/5 text-white/40'
                      }`}>
                        <Tv className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className={`text-[9px] font-black uppercase tracking-wider ${
                            isActive ? 'text-amber-400' : 'text-white/40'
                          }`}>
                            {tab.tag}
                          </span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                            tab.isLive 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-white/5 text-white/40'
                          }`}>
                            {tab.duration}
                          </span>
                        </div>
                        <h3 className={`text-xs font-bold tracking-tight mt-0.5 leading-snug line-clamp-2 ${
                          isActive ? 'text-white' : 'text-white/80'
                        }`}>
                          {tab.title}
                        </h3>
                        {isActive && (
                          <p className="text-white/60 text-[11px] font-normal mt-1 leading-snug line-clamp-2">
                            {tab.description}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Video Player Info */}
              <div className="bg-red-500/5 rounded-xl p-3 border border-red-500/10 flex items-center gap-2.5">
                <Youtube className="h-4 w-4 text-red-500 shrink-0" />
                <p className="text-[11px] text-white/80 font-medium leading-tight">
                  {txt(
                    'Sistemimizin canlı ekran videoları YouTube kanalımızda düzenli olarak yayınlanmaktadır.',
                    'Our system screen recordings and demos are regularly published on our YouTube channel.',
                    'Τα αναλυτικά βίντεο παρουσίασης του συστήματός μας δημοσιεύονται τακτικά στο κανάλι μας στο YouTube.'
                  )}
                </p>
              </div>
            </div>

            {/* Right Side: Active Video Player Stage (2/3 width = 8 columns) */}
            <div className="lg:col-span-8 order-1 lg:order-2 flex flex-col gap-3">
              {/* Player Stage Canvas */}
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#050508] shadow-2xl w-full">
                {videoTabs[activeVideoTab]?.youtubeId ? (
                  <div className="aspect-video relative w-full flex flex-col justify-center">
                    {isVideoPlaying ? (
                      <div className="relative w-full h-full">
                        <iframe
                          src={`https://www.youtube.com/embed/${videoTabs[activeVideoTab].youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                          title={videoTabs[activeVideoTab].title}
                          className="w-full h-full border-0 absolute inset-0"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                        {/* Floating Fallback Button */}
                        <div className="absolute top-4 right-4 z-20 flex gap-2">
                          <a
                            href={`https://www.youtube.com/watch?v=${videoTabs[activeVideoTab].youtubeId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-black/85 hover:bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/15 shadow-xl transition-all"
                          >
                            <Youtube className="w-4 h-4 text-red-500" />
                            {txt("YouTube'da Aç", "Open in YouTube", "YouTube'da Aç")}
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="absolute inset-0 group cursor-pointer animate-fade-in" onClick={() => setIsVideoPlaying(true)}>
                        <img
                          src={videoTabs[activeVideoTab].coverImg}
                          alt={videoTabs[activeVideoTab].title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-75"
                        />
                        <div className="absolute inset-0 bg-black/45 group-hover:bg-black/35 transition-colors duration-300 flex items-center justify-center -translate-y-6 sm:-translate-y-8">
                          <div className="relative">
                            <div className="absolute -inset-4 bg-amber-500/20 rounded-full blur-xl group-hover:scale-125 transition-transform duration-300" />
                            <button className="relative h-14 w-14 sm:h-16 sm:w-16 bg-amber-600 hover:bg-amber-500 hover:scale-105 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300">
                              <Play className="h-6 w-6 sm:h-7 sm:w-7 fill-current ml-1" />
                            </button>
                          </div>
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 p-3 sm:p-4 bg-black/80 backdrop-blur-md rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                          <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase text-amber-400 tracking-wider">YOUTUBE VIDEO</p>
                            <p className="text-xs font-black text-white mt-0.5 truncate">{videoTabs[activeVideoTab].title}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsVideoPlaying(true);
                              }}
                              className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 hover:bg-emerald-500/20 transition-all cursor-pointer whitespace-nowrap"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              {txt('İZLE', 'WATCH', 'İZLE')}
                            </button>
                            <a
                              href={`https://www.youtube.com/watch?v=${videoTabs[activeVideoTab].youtubeId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20 hover:bg-amber-500/20 transition-all whitespace-nowrap"
                            >
                              <Youtube className="w-3.5 h-3.5 text-red-500" />
                              {txt('YOUTUBE\'DA AÇ', 'YOUTUBE', 'YOUTUBE')}
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-video p-8 flex flex-col items-center justify-center text-center bg-[#050508] text-white relative overflow-hidden">
                    <div className="absolute inset-0 bg-cover bg-center opacity-5 pointer-events-none" style={{ backgroundImage: `url(${videoTabs[activeVideoTab].coverImg})` }} />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050508] via-[#050508]/90 to-[#050508] pointer-events-none" />
                    <div className="relative z-10 max-w-sm space-y-4 flex flex-col items-center">
                      <div className="h-16 w-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                        <Tv className="h-8 w-8 text-amber-500 animate-pulse" />
                      </div>
                      <h3 className="text-xl font-black">{txt('Hazırlanıyor', 'Coming Soon', 'Σύντομα')}</h3>
                      <p className="text-white/60 text-xs font-semibold leading-relaxed">
                        {txt(
                          `"${videoTabs[activeVideoTab].title}" özelliğinin detaylı ekran videosu şu an hazırlanma aşamasındadır. Çok yakında YouTube kanalımıza yüklenecektir!`,
                          `Detailed screen video for "${videoTabs[activeVideoTab].title}" is being prepared. It will be uploaded to our YouTube channel very soon!`,
                          `Το αναλυτικό βίντεο της οθόνης για τη δυνατότητα "${videoTabs[activeVideoTab].title}" προετοιμάζεται. Θα ανέβει στο κανάλι μας στο YouTube πολύ σύντομα!`
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reference Websites & Official Partners / Integrations Showcase */}
      <LandingReferencesAndPartners lang={lang} />

      {/* Trust & Stability Badges */}
      <section className="py-16 border-t border-white/5 bg-[#030304]">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          {[
            { 
              title: txt("GİB e-Belge & Pazaryeri Uyumu", "GİB e-Invoice & Marketplace Ready", "Συμβατότητα e-Invoice & Marketplace"), 
              desc: txt("e-Fatura, e-Arşiv, e-İrsaliye ve ulusal e-pazaryerleri ile doğrudan entegre bulut mimarisi.", "Cloud architecture directly integrated with official e-invoice and national e-marketplaces.", "Αρχιτεκτονική cloud ενσωματωμένη με επίσημα συστήματα τιμολόγησης.") 
            },
            { 
              title: txt("1996 Yılından Beri Kurumsal Teknoloji", "Enterprise Tech Since 1996", "Εταιρική Τεχνολογία από το 1996"), 
              desc: txt("smartFatura ve Gap Bilişim Hizmetleri Kurucuları ve Sektör Profesyonelleri ile birlikte Geliştirilmiştir.", "Developed together with founders of smartFatura & Gap Bilişim and industry professionals.", "Αναπτύχθηκε σε συνεργασία με τους ιδρυτές των smartFatura & Gap Bilişim και επαγγελματίες του κλάδου.") 
            },
            { 
              title: txt("Tam Yerel Uyum", "Local Compliance", "Πλήρης Τοπική Συμμόρφωση"), 
              desc: txt("Sektörün kur yönetimi, sözleşmeleri ve fatura kurallarıyla %100 uyumludur.", "100% compliant with industry custom documents and currencies.", "100% συμβατό με τα έγγραφα του κλάδου και τα νομίσματα.") 
            }
          ].map((item, idx) => (
            <div key={idx} className="space-y-2">
              <h4 className="text-lg font-black text-white">{item.title}</h4>
              <p className="text-white/40 text-xs sm:text-sm font-semibold max-w-xs mx-auto">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo Modal */}
      <AnimatePresence>
        {showDemoModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDemoModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0A0A0E] rounded-[2rem] border border-white/10 p-6 md:p-8 shadow-2xl z-10 scrollbar-thin scrollbar-thumb-white/10"
            >
              <button 
                onClick={() => setShowDemoModal(false)}
                className="absolute top-6 right-6 text-white/50 hover:text-white p-1 hover:bg-white/5 rounded-full"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-5">
                <div className="inline-flex items-center gap-2 bg-indigo-500/10 px-3 py-1.5 rounded-full border border-indigo-500/20">
                  <div className="w-5 h-5 rounded bg-white p-0.5 flex items-center justify-center shrink-0">
                    <img
                      src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                      alt="LookPrice.net"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                    LOOKPRICE DEMO
                  </span>
                </div>
                <h3 className="text-2xl font-black mt-3">
                  {txt('Canlı Demo & İnceleme', 'Live Demo & Showcase', 'Ζωντανό Demo & Εξερεύνηση')}
                </h3>
                <p className="text-white/50 text-xs mt-1 font-semibold">
                  {txt(
                    'Hazır demo hesaplarımızla sektörel ERP sistemimizi anında canlı test edin.', 
                    'Instantly explore our sectoral ERP suite with pre-loaded demo accounts.',
                    'Εξερευνήστε άμεσα το τομεακό ERP μας με έτοιμους λογαριασμούς demo.'
                  )}
                </p>
              </div>

              {/* Quick Demo Access Cards */}
              <div className="mb-6 space-y-2.5">
                <span className="block text-[10px] font-black uppercase tracking-wider text-white/40">
                  {txt('CANLI DEMO HESAPLARI (TEK TIKLA GİRİŞ)', 'LIVE DEMO ACCOUNTS (1-CLICK ACCESS)', 'ΛΟΓΑΡΙΑΣΜΟΙ DEMO')}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* autoLP Demo Card */}
                  <div className="p-3 bg-gradient-to-br from-blue-950/40 to-slate-900/80 border border-blue-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-black text-blue-400">
                        <Car className="w-3.5 h-3.5" />
                        <span className="truncate">autoLP (Oto Galeri & Filo)</span>
                      </div>
                      <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                        demo@autolp.com
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(demoLoginLoading)}
                      onClick={() => handleQuickDemoLogin('demo@autolp.com', 'autolp1234', '/dashboard/autolp-demo?tab=fleet')}
                      className="w-full py-2 px-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                    >
                      {demoLoginLoading === 'demo@autolp.com' ? (
                        <span>{txt('Giriş Yapılıyor...', 'Logging In...', 'Σύνδεση...')}</span>
                      ) : (
                        <>
                          <span className="truncate">{txt('Oto Demoya Gir', 'Open Auto Demo', 'Είσοδος')}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* restateLP Demo Card */}
                  <div className="p-3 bg-gradient-to-br from-sky-950/40 to-slate-900/80 border border-sky-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-black text-sky-400">
                        <Building2 className="w-3.5 h-3.5" />
                        <span className="truncate">restateLP (Emlak & Portföy)</span>
                      </div>
                      <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                        demo@restatelp.com
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(demoLoginLoading)}
                      onClick={() => handleQuickDemoLogin('demo@restatelp.com', 'restatelp1234', '/dashboard/restatelp-demo?tab=real_estate')}
                      className="w-full py-2 px-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                    >
                      {demoLoginLoading === 'demo@restatelp.com' ? (
                        <span>{txt('Giriş Yapılıyor...', 'Logging In...', 'Σύνδεση...')}</span>
                      ) : (
                        <>
                          <span className="truncate">{txt('Emlak Demoya Gir', 'Open RE Demo', 'Είσοδος')}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* horecaLP Demo Card */}
                  <div className="p-3 bg-gradient-to-br from-emerald-950/40 to-slate-900/80 border border-emerald-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-black text-emerald-400">
                        <Hotel className="w-3.5 h-3.5" />
                        <span className="truncate">horecaLP (Otel & Restoran)</span>
                      </div>
                      <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                        demo@horecalp.com
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(demoLoginLoading)}
                      onClick={() => handleQuickDemoLogin('demo@horecalp.com', 'horecalp1234', '/dashboard/horecalp-demo?tab=hotel-rooms')}
                      className="w-full py-2 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                    >
                      {demoLoginLoading === 'demo@horecalp.com' ? (
                        <span>{txt('Giriş Yapılıyor...', 'Logging In...', 'Σύνδεση...')}</span>
                      ) : (
                        <>
                          <span className="truncate">{txt('Otel & POS Demoya Gir', 'Open Hotel & POS Demo', 'Είσοδος')}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* bookLP Demo Card */}
                  <div className="p-3 bg-gradient-to-br from-amber-950/40 to-slate-900/80 border border-amber-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-black text-amber-400">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="truncate">bookLP (Kitabevi & Yayınevi)</span>
                      </div>
                      <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                        demo@booklp.com
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(demoLoginLoading)}
                      onClick={() => handleQuickDemoLogin('demo@booklp.com', 'booklp1234', '/dashboard/booklp-demo?tab=products')}
                      className="w-full py-2 px-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                    >
                      {demoLoginLoading === 'demo@booklp.com' ? (
                        <span>{txt('Giriş Yapılıyor...', 'Logging In...', 'Σύνδεση...')}</span>
                      ) : (
                        <>
                          <span className="truncate">{txt('Kitap Demoya Gir', 'Open Book Demo', 'Είσοδος')}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* shopLP Demo Card */}
                  <div className="p-3 bg-gradient-to-br from-indigo-950/40 to-slate-900/80 border border-indigo-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm sm:col-span-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-black text-indigo-400">
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span className="truncate">shopLP (Perakende, E-Ticaret & Pazaryeri POS)</span>
                      </div>
                      <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                        demo@shoplp.com
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(demoLoginLoading)}
                      onClick={() => handleQuickDemoLogin('demo@shoplp.com', 'shoplp1234', '/dashboard/shoplp-demo?tab=products')}
                      className="w-full py-2 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                    >
                      {demoLoginLoading === 'demo@shoplp.com' ? (
                        <span>{txt('Giriş Yapılıyor...', 'Logging In...', 'Σύνδεση...')}</span>
                      ) : (
                        <>
                          <span className="truncate">{txt('Perakende Demoya Gir', 'Open Shop Demo', 'Είσοδος')}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="relative flex py-2 items-center mb-2">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="flex-shrink mx-3 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                  {txt('Veya Özel Demo Randevusu Alın', 'Or Request Custom Meeting', 'Ή Κλείστε Ραντεβού')}
                </span>
                <div className="flex-grow border-t border-white/10"></div>
              </div>

              {demoStatus.type === 'success' ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-6 rounded-2xl text-center text-sm font-semibold">
                  {demoStatus.text}
                </div>
              ) : (
                <form onSubmit={handleDemoSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                      {txt('Adınız Soyadınız', 'Your Name', 'Ονοματεπώνυμο')}
                    </label>
                    <input
                      type="text"
                      required
                      value={demoForm.name}
                      onChange={(e) => setDemoForm({...demoForm, name: e.target.value})}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                      {txt('İşletme / Mağaza Adı', 'Business / Store Name', 'Όνομα Επιχείρησης / Καταστήματος')}
                    </label>
                    <input
                      type="text"
                      required
                      value={demoForm.storeName}
                      onChange={(e) => setDemoForm({...demoForm, storeName: e.target.value})}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                      {txt('Sektör', 'Sector', 'Τομέας')}
                    </label>
                    <select
                      value={demoForm.storeType}
                      onChange={(e) => setDemoForm({...demoForm, storeType: e.target.value as any})}
                      className="w-full px-4 py-3 bg-[#0A0A0E] border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                    >
                      <option value="motor_vehicle">{txt('Otomotiv (AutoLP)', 'Automotive (AutoLP)', 'Αυτοκίνητα (AutoLP)')}</option>
                      <option value="real_estate">{txt('Gayrimenkul (REstateLP)', 'Real Estate (REstateLP)', 'Ακίνητα (REstateLP)')}</option>
                      <option value="product">{txt('Perakende & Mağaza (ShopLP)', 'Retail (ShopLP)', 'Λιανική (ShopLP)')}</option>
                      <option value="bookstore">{txt('Kitap & Yayınevi (BookLP)', 'Books & Publishing (BookLP)', 'Βιβλιοπωλείο & Εκδόσεις (BookLP)')}</option>
                      <option value="restaurant">{txt('Cafe & Restoran (HoReCaLP)', 'Cafe & Restaurant (HoReCaLP)', 'Καφετέρια & Εστιατόριο (HoReCaLP)')}</option>
                      <option value="hotel">{txt('Otel & Konaklama (HotelLP)', 'Hotel & Accommodation (HotelLP)', 'Ξενοδοχείο & Διαμονή (HotelLP)')}</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                        {txt('Telefon', 'Phone', 'Τηλέφωνο')}
                      </label>
                      <input
                        type="tel"
                        required
                        value={demoForm.phone}
                        onChange={(e) => setDemoForm({...demoForm, phone: e.target.value})}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                        {txt('E-posta', 'Email', 'E-mail')}
                      </label>
                      <input
                        type="email"
                        required
                        value={demoForm.email}
                        onChange={(e) => setDemoForm({...demoForm, email: e.target.value})}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                      {txt('Ek Notlar', 'Additional Notes', 'Επιπλέον Σημειώσεις')}
                    </label>
                    <textarea
                      rows={2}
                      value={demoForm.notes}
                      onChange={(e) => setDemoForm({...demoForm, notes: e.target.value})}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all resize-none"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={demoStatus.type === 'loading'}
                      className="flex-1 py-4 bg-white hover:bg-indigo-600 hover:text-white text-black rounded-xl font-black text-xs uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                    >
                      {demoStatus.type === 'loading' ? txt('Gönderiliyor...', 'Sending...', 'Στέλνεται...') : txt('Talebi Gönder', 'Send Request', 'Υποβολή Αιτήματος')}
                    </button>

                    <a
                      href={`https://wa.me/905488902309?text=${encodeURIComponent(
                        `Merhaba, LookPrice demo randevusu ve bilgi almak istiyorum.${demoForm.name ? `\nAd Soyad: ${demoForm.name}` : ''}${demoForm.storeName ? `\nİşletme: ${demoForm.storeName}` : ''}${demoForm.storeType ? `\nSektör: ${demoForm.storeType}` : ''}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-4 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-emerald-500/20 cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {txt('WhatsApp', 'WhatsApp', 'WhatsApp')}
                    </a>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Corporate Contact & Offices Section (TURKIYE & K.K.T.C.) */}
      <section id="iletisim" className="py-20 border-t border-white/5 bg-[#050508] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-indigo-500/10 text-indigo-400 rounded-full text-xs font-black tracking-wider uppercase border border-indigo-500/20">
              <MapPin className="h-3.5 w-3.5 text-indigo-400" />
              {txt('KURUMSAL İLETİŞİM & OFİSLERİMİZ', 'CORPORATE CONTACT & OFFICES', 'ΕΤΑΙΡΙΚΗ ΕΠΙΚΟΙΝΩΝΙΑ & ΓΡΑΦΕΙΑ')}
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight mt-3">
              {txt('Türkiye ve K.K.T.C. Bölge Müdürlüklerimiz', 'Turkey & Cyprus Regional Offices', 'Γραφεία Τουρκίας & Κύπρου')}
            </h2>
            <p className="text-white/50 text-xs sm:text-sm font-semibold mt-2">
              {txt(
                'Satış, e-Ticaret / Amazon SP-API entegrasyonları ve teknik destek talepleriniz için kurumsal iletişim kanallarımız.',
                'Official corporate contact channels for sales, Amazon SP-API integrations, and technical support.',
                'Επίσημα κανάλια επικοινωνίας για πωλήσεις, ενσωματώσεις Amazon SP-API και τεχνική υποστήριξη.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            {/* TURKIYE Office Card */}
            <div className="p-6 md:p-8 rounded-3xl bg-white/[0.03] border border-white/10 hover:border-indigo-500/40 transition-all flex flex-col justify-between gap-5 shadow-xl">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-black uppercase tracking-wider">
                  <span>🇹🇷 TURKIYE</span>
                  <span>•</span>
                  <span>{txt('İSTANBUL MERKEZ OFİS', 'ISTANBUL HEADQUARTERS', 'ΚΕΝΤΡΙΚΑ ΓΡΑΦΕΙΑ ΚΩΝΣΤΑΝΤΙΝΟΥΠΟΛΗΣ')}</span>
                </div>
                <h3 className="text-xl font-black text-white">LookPrice Türkiye</h3>
                <div className="flex items-start gap-3 text-sm text-white/80 font-semibold pt-1">
                  <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>Dizdariye Mah. Belediye Cad. No:10/2 Büyükçekmece - İSTANBUL</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                <a
                  href="tel:+902128812442"
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 hover:bg-indigo-600/20 border border-white/10 hover:border-indigo-500/40 transition-all group"
                >
                  <Phone className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-white/40">TEL</div>
                    <div className="text-xs font-black text-white group-hover:text-indigo-300 truncate">+90 212 881 24 42</div>
                  </div>
                </a>
                <a
                  href="mailto:sales@lookprice.net"
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 hover:bg-indigo-600/20 border border-white/10 hover:border-indigo-500/40 transition-all group"
                >
                  <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-white/40">E-MAIL</div>
                    <div className="text-xs font-black text-white group-hover:text-indigo-300 truncate">sales@lookprice.net</div>
                  </div>
                </a>
              </div>
            </div>

            {/* K.K.T.C. Office Card */}
            <div className="p-6 md:p-8 rounded-3xl bg-white/[0.03] border border-white/10 hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-5 shadow-xl">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
                  <span>K.K.T.C.</span>
                  <span>•</span>
                  <span>{txt('GİRNE BÖLGE OFİSİ', 'KYRENIA REGIONAL OFFICE', 'ΓΡΑΦΕΙΟ ΚΕΡΥΝΕΙΑΣ')}</span>
                </div>
                <h3 className="text-xl font-black text-white">LookPrice K.K.T.C. (Cyprus)</h3>
                <div className="flex items-start gap-3 text-sm text-white/80 font-semibold pt-1">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>30 Ağustos Sok. Kyrenia Court 10 / 11 GİRNE (KYRENIA)</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                <a
                  href="tel:+905488902309"
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 hover:bg-emerald-600/20 border border-white/10 hover:border-emerald-500/40 transition-all group"
                >
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-white/40">TEL</div>
                    <div className="text-xs font-black text-white group-hover:text-emerald-300 truncate">+90 548 890 23 09</div>
                  </div>
                </a>
                <a
                  href="mailto:info@lookprice.net"
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 hover:bg-emerald-600/20 border border-white/10 hover:border-emerald-500/40 transition-all group"
                >
                  <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-white/40">E-MAIL</div>
                    <div className="text-xs font-black text-white group-hover:text-emerald-300 truncate">info@lookprice.net</div>
                  </div>
                </a>
              </div>
            </div>
          </div>

          {/* Amazon SP-API & Data Protection Policy Compliance Banner */}
          <div className="p-5 md:p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-white/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">
                  {txt(
                    'Amazon SP-API Veri Koruma Politikası (DPP) & KVKK / GDPR Uyumluluğu',
                    'Amazon SP-API Data Protection Policy (DPP) & KVKK / GDPR Compliance',
                    'Πολιτική Προστασίας Δεδομένων Amazon SP-API (DPP) & GDPR'
                  )}
                </h4>
                <p className="text-xs text-white/60 font-medium mt-0.5">
                  {txt(
                    'LookPrice SaaS ERP; OAuth 2.0, AES-256 ve TLS 1.3 şifreleme standartlarında çalışır. Kurumsal iletişim: sales@lookprice.net & info@lookprice.net',
                    'LookPrice operates under OAuth 2.0, AES-256 at rest, and TLS 1.3 in transit security controls. Official contact: sales@lookprice.net & info@lookprice.net',
                    'Το LookPrice λειτουργεί με πρότυπα ασφαλείας OAuth 2.0, AES-256 και TLS 1.3. Επικοινωνία: sales@lookprice.net & info@lookprice.net'
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="/privacy"
                onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer"
              >
                {txt('Gizlilik & Amazon DPP Politikası', 'Privacy & Amazon DPP Policy', 'Πολιτική Απορρήτου')}
              </a>
              <a
                href="/terms"
                onClick={(e) => { e.preventDefault(); navigate('/terms'); }}
                className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white border border-white/15 rounded-xl text-xs font-black transition-all cursor-pointer"
              >
                {txt('Kullanım Koşulları', 'Terms of Service', 'Όροι Χρήσης')}
              </a>
              <a
                href="/data-deletion"
                onClick={(e) => { e.preventDefault(); navigate('/data-deletion'); }}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                {txt('Veri Silme Politikası', 'Data Deletion', 'Διαγραφή Δεδομένων')}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 md:px-12 py-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 bg-[#050505]">
        <div className="flex flex-col items-center md:items-start space-y-2.5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white rounded-xl p-1 flex items-center justify-center shadow-md shrink-0">
              <img
                src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                alt="LookPrice.net"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-baseline">
              <span className="text-lg font-black tracking-tight text-white">Look<span className="text-indigo-500">Price</span></span>
              <span className="text-xs font-bold text-slate-400 ml-0.5">.net</span>
            </div>
          </div>
          <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
            {txt('BULUT TABANLI SEKTÖREL YÖNETİM SUITE', 'CLOUD-BASED SECTORAL SUITE', 'ΣΟΥΙΤΑ ΔΙΑΧΕΙΡΙΣΗΣ ΤΟΜΕΩΝ CLOUD')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-white/60">
          <a href="mailto:sales@lookprice.net" className="hover:text-white transition-colors">sales@lookprice.net</a>
          <span className="text-white/20">•</span>
          <a href="mailto:info@lookprice.net" className="hover:text-white transition-colors">info@lookprice.net</a>
          <span className="text-white/20">•</span>
          <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }} className="hover:text-indigo-400 transition-colors">
            {txt('Gizlilik Politikası (DPP)', 'Privacy Policy (DPP)', 'Πολιτική Απορρήτου')}
          </a>
          <span className="text-white/20">•</span>
          <a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }} className="hover:text-indigo-400 transition-colors">
            {txt('Kullanım Koşulları', 'Terms', 'Όροι')}
          </a>
        </div>

        <p className="text-xs text-white/40 font-semibold">
          {txt('© 2026 LookPrice. Tüm Hakları Saklıdır.', '© 2026 LookPrice. All Rights Reserved.', '© 2026 LookPrice. Με επιφύλαξη παντός δικαιώματος.')}
        </p>
      </footer>
    </div>
  );
};
