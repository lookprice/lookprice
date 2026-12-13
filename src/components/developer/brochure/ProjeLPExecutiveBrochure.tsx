import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Eye,
  FileSignature,
  FolderLock,
  Globe,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  Maximize2,
  Minimize2,
  Palette,
  Printer,
  Receipt,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  XCircle
} from "lucide-react";

interface BrandThemePreset {
  id: string;
  label: string;
  darkBg: string;
  lightBg: string;
  accent: string;
  accentSoft: string;
  inkDark: string;
  inkLight: string;
}

const BROCHURE_THEMES: BrandThemePreset[] = [
  {
    id: "atoll_signature",
    label: "Atoll Signature",
    darkBg: "#0D1520",
    lightBg: "#F7F5F0",
    accent: "#C49B5F",
    accentSoft: "#E6D5B8",
    inkDark: "#141D28",
    inkLight: "#F7F5F0"
  },
  {
    id: "mediterranean_emerald",
    label: "Kyrenia Emerald",
    darkBg: "#0A1D1B",
    lightBg: "#F4F7F5",
    accent: "#C8A464",
    accentSoft: "#DCECE8",
    inkDark: "#102321",
    inkLight: "#F4F7F5"
  },
  {
    id: "obsidian_bronze",
    label: "Obsidian Bronze",
    darkBg: "#121110",
    lightBg: "#FAF8F4",
    accent: "#B88454",
    accentSoft: "#EFE1D1",
    inkDark: "#1B1917",
    inkLight: "#FAF8F4"
  },
  {
    id: "royal_slate",
    label: "Executive Slate",
    darkBg: "#0F172A",
    lightBg: "#F8FAFC",
    accent: "#D97706",
    accentSoft: "#FDE68A",
    inkDark: "#0F172A",
    inkLight: "#F8FAFC"
  }
];

const ATOLL_PROJECTS_SHOWCASE = [
  {
    name: "Atoll Rain",
    region: "Alsancak · Girne",
    price: "£185,000+",
    delivery: "Q4 2026",
    type: "Lüks Rezidans & Teras",
    image: "/assets/images/atoll_hero_render.jpg"
  },
  {
    name: "Atoll Park",
    region: "Alsancak · Girne",
    price: "£149,000+",
    delivery: "Q2 2027",
    type: "Botanik Peyzaj & Havuz",
    image: "/assets/images/atoll_project_park.jpg"
  },
  {
    name: "Mountain Hill 2",
    region: "Lapta · Girne",
    price: "£295,000+",
    delivery: "Q3 2026",
    type: "Panoramik Dağ & Deniz",
    image: "/assets/images/atoll_project_villas.jpg"
  },
  {
    name: "Olivia Court",
    region: "Karaoğlanoğlu · Girne",
    price: "£138,000+",
    delivery: "Q1 2027",
    type: "Şehir & Üniversite Aksı",
    image: "/assets/images/atoll_project_park.jpg"
  },
  {
    name: "Plan B Residences",
    region: "Girne Merkez",
    price: "£162,000+",
    delivery: "Q4 2026",
    type: "Yüksek Kira Getirili",
    image: "/assets/images/atoll_hero_render.jpg"
  },
  {
    name: "Jalisu Olive Garden",
    region: "Alsancak · Zeytinlik",
    price: "£210,000+",
    delivery: "Q2 2026",
    type: "Zeytin Bahçeli Butik",
    image: "/assets/images/atoll_project_villas.jpg"
  },
  {
    name: "Monde Life Villas",
    region: "Lapta Sahil",
    price: "£420,000+",
    delivery: "Teslime Hazır",
    type: "Müstakil Özel Havuzlu",
    image: "/assets/images/atoll_project_villas.jpg"
  },
  {
    name: "Alpino Island",
    region: "Alsancak · Girne",
    price: "£174,000+",
    delivery: "Q3 2027",
    type: "Ada Konseptli Yaşam",
    image: "/assets/images/atoll_project_park.jpg"
  }
];

interface DemoSeedInfo {
  slug: string;
  webUrl: string;
  b2bPortalUrl: string;
  dashboardUrl: string;
  contractSignUrl: string;
  panelEmail: string;
  panelPassword: string;
  demoAgencyCode: string;
  demoAgencyPin: string;
}

const DEFAULT_DEMO_INFO: DemoSeedInfo = {
  slug: "atoll-construction",
  webUrl: "/s/atoll-construction",
  b2bPortalUrl: "/b2b-portal/atoll-construction",
  dashboardUrl: "/dashboard/atoll-construction",
  contractSignUrl: "/b2b-contract/atoll-demo-bilingual-2026",
  panelEmail: "b2b@atolldevelopment.com",
  panelPassword: "atoll2026",
  demoAgencyCode: "ATL-UK-01",
  demoAgencyPin: "2026"
};

interface SlideMeta {
  id: string;
  shortTitle: string;
  section: string;
}

const SLIDES: SlideMeta[] = [
  { id: "cover", shortTitle: "Kapak", section: "01" },
  { id: "workflow_shift", shortTitle: "Dijital Dönüşüm", section: "02" },
  { id: "data_room", shortTitle: "Kurumsal B2B Portal", section: "03" },
  { id: "contracts", shortTitle: "Çift Dilli & Manuel Sözleşme", section: "04" },
  { id: "agency_control", shortTitle: "Global Acente & Denetim", section: "05" },
  { id: "web_control", shortTitle: "Gelecek & Web Senaryoları", section: "06" },
  { id: "portfolio", shortTitle: "Atoll 8 Proje Vitrini", section: "07" },
  { id: "corporate_erp", shortTitle: "Finans, Kasa, İK & Filo", section: "08" },
  { id: "executive_panel", shortTitle: "Çok Dilli Yönetim & Güvenlik", section: "09" },
  { id: "live_demo", shortTitle: "Canlı Demo Komuta Merkezi", section: "10" }
];

export const ProjeLPExecutiveBrochure: React.FC = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [themeId, setThemeId] = useState<string>("atoll_signature");
  const [customAccent, setCustomAccent] = useState<string>("#C49B5F");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [demoInfo, setDemoInfo] = useState<DemoSeedInfo>(DEFAULT_DEMO_INFO);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [seedReady, setSeedReady] = useState(false);
  const deckRef = useRef<HTMLDivElement | null>(null);

  const activeTheme = useMemo(() => {
    const base = BROCHURE_THEMES.find((t) => t.id === themeId) || BROCHURE_THEMES[0];
    return { ...base, accent: customAccent || base.accent };
  }, [themeId, customAccent]);

  const handleThemeSelect = (preset: BrandThemePreset) => {
    setThemeId(preset.id);
    setCustomAccent(preset.accent);
  };

  const seedAtollDemo = useCallback(async () => {
    setSeedingDemo(true);
    try {
      const res = await fetch("/api/developer-projects/seed-atoll-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        const data = await res.json();
        const slug = data.slug || "atoll-construction";
        setDemoInfo({
          slug,
          webUrl: data.webUrl || `/s/${slug}`,
          b2bPortalUrl: data.portalUrl || data.b2bPortalUrl || `/b2b-portal/${slug}`,
          dashboardUrl: data.dashboardUrl || `/dashboard/${slug}`,
          contractSignUrl:
            data.contractSignUrl ||
            data.pendingContractUrl ||
            (data.pendingContractToken ? `/b2b-contract/${data.pendingContractToken}` : DEFAULT_DEMO_INFO.contractSignUrl),
          panelEmail: data.credentials?.email || DEFAULT_DEMO_INFO.panelEmail,
          panelPassword: data.credentials?.password || DEFAULT_DEMO_INFO.panelPassword,
          demoAgencyCode: data.demoAgency?.agency_code || data.demoAgency?.portalCode || "AG-KKTC-101",
          demoAgencyPin: data.demoAgency?.access_pin || data.demoAgency?.portalPin || "2026"
        });
        setSeedReady(true);
      }
    } catch (e) {
      console.error("Atoll demo seed failed", e);
    } finally {
      setSeedingDemo(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Atoll Development × ProjeLP — Yönetici Sunumu & Dijital Broşür";
    seedAtollDemo();
  }, [seedAtollDemo]);

  const goNext = useCallback(() => {
    setActiveSlide((prev) => Math.min(SLIDES.length - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setActiveSlide((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && deckRef.current) {
        await deckRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen browser restrictions inside sandboxed iframes
    }
  };

  // Pure embedded-CSS A4 Landscape Executive PDF Brochure Export (ZERO external Tailwind CDN per AGENTS.md §9)
  const handlePrintA4Pdf = () => {
    const origin = window.location.origin;
    const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>Atoll Development x ProjeLP - Yönetici Broşürü</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #0D1520;
      color: #141D28;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      width: 297mm;
      height: 210mm;
      page-break-after: always;
      position: relative;
      overflow: hidden;
      padding: 14mm 16mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .page:last-child { page-break-after: auto; }
    .dark { background: ${activeTheme.darkBg}; color: ${activeTheme.inkLight}; }
    .light { background: ${activeTheme.lightBg}; color: ${activeTheme.inkDark}; }
    .accent { color: ${activeTheme.accent}; }
    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(196,155,95,0.35);
      padding-bottom: 4mm;
      font-size: 9pt;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid rgba(148,163,184,0.28);
      padding-top: 3mm;
      font-size: 8.5pt;
      opacity: 0.8;
    }
    h1 { font-size: 30pt; line-height: 1.12; font-weight: 700; margin: 4mm 0; }
    h2 { font-size: 22pt; line-height: 1.18; font-weight: 700; margin-bottom: 4mm; }
    h3 { font-size: 12.5pt; font-weight: 700; margin-bottom: 2.5mm; }
    p { font-size: 10.5pt; line-height: 1.5; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; align-items: stretch; }
    .grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5mm; }
    .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4.5mm; }
    .card {
      border-radius: 3mm;
      padding: 5.5mm;
      border: 1px solid rgba(196,155,95,0.35);
    }
    .card-dark { background: rgba(255,255,255,0.04); color: #F7F5F0; }
    .card-light { background: #FFFFFF; color: #141D28; border-color: #E2DFD7; }
    .card-danger { background: #FEF2F2; color: #7F1D1D; border-color: #FECACA; }
    .card-success { background: #ECFDF5; color: #064E3B; border-color: #A7F3D0; }
    .hero-img {
      width: 100%;
      height: 112mm;
      object-fit: cover;
      border-radius: 3mm;
      border: 1px solid rgba(196,155,95,0.45);
    }
    .list { list-style: none; display: flex; flex-direction: column; gap: 3mm; margin-top: 3mm; }
    .list li { font-size: 10pt; line-height: 1.42; padding-left: 4mm; border-left: 2px solid ${activeTheme.accent}; }
    .kpi { font-size: 20pt; font-weight: 800; color: ${activeTheme.accent}; font-family: monospace; }
    .proj-img { width: 100%; height: 28mm; object-fit: cover; border-radius: 2mm; margin-bottom: 2.5mm; }
    .badge {
      display: inline-block;
      padding: 1.2mm 3mm;
      border-radius: 1.5mm;
      font-size: 8pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: ${activeTheme.accent};
      color: #0D1520;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  </style>
</head>
<body>
  <section class="page dark">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">ATOLL DEVELOPMENT × PROJELP</span>
      <span>YÖNETİCİ STRATEJİ BROŞÜRÜ · 2026</span>
    </div>
    <div class="grid2" style="align-items:center; flex:1; margin: 4mm 0;">
      <div>
        <span class="badge">TEK PLATFORM · TÜM ŞİRKET YÖNETİMİNE TEK BAŞINA YETER</span>
        <h1>Satıştan <span class="accent">Finans, İK ve Filoya</span> Tek Kurumsal Komuta Merkezi.</h1>
        <p style="opacity:0.88; margin-top:3mm;">
          Atoll Development için proje portföyü, uluslararası acente ağı ve çift dilli sözleşmelerin yanı sıra; gelir-gider, çoklu döviz kasa/banka/kambiyo hesapları, personel/İK ve şirket filo yönetimi — tüm kurumsal ihtiyaçlar tek başına LookPrice ProjeLP sisteminde birleşir.
        </p>
        <div class="grid3" style="margin-top:6mm;">
          <div class="card card-dark"><div class="kpi">8 Proje</div><p style="font-size:8.5pt;">Canlı Stok & B2B Portal</p></div>
          <div class="card card-dark"><div class="kpi">360° ERP</div><p style="font-size:8.5pt;">Finans, Kasa, İK & Filo</p></div>
          <div class="card card-dark"><div class="kpi">Tek Sistem</div><p style="font-size:8.5pt;">Harici Yazılım İhtiyacı Yok</p></div>
        </div>
      </div>
      <div>
        <img class="hero-img" src="${origin}/assets/images/atoll_hero_render.jpg" alt="Atoll Render" />
      </div>
    </div>
    <div class="footer">
      <span>LookPrice ProjeLP · Tüm Şirket Operasyonlarına Tek Başına Yeter</span>
      <span>01 / 07</span>
    </div>
  </section>

  <section class="page light">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">SEKTÖR ANALİZİ</span>
      <span>DAĞINIK DOSYA PAYLAŞIMINDAN KURUMSAL SATIŞ ALTYAPISINA</span>
    </div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <h2>Geleneksel Paylaşım Yöntemlerinden <span class="accent">Canlı Satış Altyapısına</span></h2>
      <div class="grid2" style="margin-top:3mm;">
        <div class="card card-danger">
          <h3>✕ Geleneksel Dağınık Paylaşım Modeli</h3>
          <ul class="list">
            <li style="border-color:#DC2626;">Emlakçılar eski tarihli statik listelerle yatırımcıya yanlış fiyat teklifi sunabilir.</li>
            <li style="border-color:#DC2626;">Satılmış veya opsiyonlanmış kapı numarası aynı gün birden fazla acenteye önerilebilir.</li>
            <li style="border-color:#DC2626;">Hangi emlak ofisinin hangi yüksek çözünürlüklü medya veya fiyat dosyasını indirdiği izlenemez.</li>
            <li style="border-color:#DC2626;">Uluslararası acente sözleşmeleri için fiziksel ziyaret, kargo, tarama ve uzun onay süreçleri gerekir.</li>
            <li style="border-color:#DC2626;">İş birliği sonlanan acentenin elindeki açık klasör bağlantılarının yayılımı kontrol edilemez.</li>
          </ul>
        </div>
        <div class="card card-success">
          <h3>✓ ProjeLP Merkezi Komuta Sistemi</h3>
          <ul class="list">
            <li style="border-color:#059669;">Tek merkezde canlı Kapı No Müsaitlik Matrisi ve anlık GBP / EUR / USD / TRY fiyat çevirimi.</li>
            <li style="border-color:#059669;">4K render, drone, kat planı ve broşürler doğrudan proje kasasından tek tıkla indirilir.</li>
            <li style="border-color:#059669;">Her emlakçı girişi, indirmesi ve opsiyon talebi IP + zaman damgasıyla anlık loglanır.</li>
            <li style="border-color:#059669;">Ofise gelmeden çift dilli online dijital sözleşme + ıslak imzalı manuel sözleşme arşivi.</li>
            <li style="border-color:#059669;">Tek tıkla Anlık Erişim Kilidi (Kill-Switch) ile istenmeyen acentenin bağlantısı saniyesinde kesilir.</li>
          </ul>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>Atoll Development × LookPrice ProjeLP</span>
      <span>02 / 07</span>
    </div>
  </section>

  <section class="page dark">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">ULUSLARARASI SÖZLEŞME & GLOBAL ACENTE AĞI</span>
      <span>BAĞLAYICI ÇİFT DİLLİ HUKUKİ ALTYAPI</span>
    </div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <h2>Ofise Gelmeden <span class="accent">Çift Dilli Dijital Sözleşme</span> & Tam Denetim</h2>
      <div class="grid3" style="margin-top:4mm;">
        <div class="card card-dark">
          <h3 class="accent">1. Çift Sütunlu Uluslararası Sözleşme</h3>
          <p>TR–EN, TR–RU, TR–DE, TR–AR ve TR–FA çift sütunlu bağlayıcı acente sözleşmeleri. Emlakçı ofise gelmeden bağlantıyı açar, HTML5 imza pediyle imzalar; IP ve zaman damgalı PDF arşive işlenir.</p>
        </div>
        <div class="card card-dark">
          <h3 class="accent">2. Manuel Sözleşme Arşivi</h3>
          <p>Yüz yüze veya önceden ıslak imzalı yapılan tüm kurumsal anlaşmalar komisyon oranı, sözleşme numarası ve PDF taramasıyla sisteme işlenir. Dijital ve fiziksel arşiv tek çatı altında birleşir.</p>
        </div>
        <div class="card card-dark">
          <h3 class="accent">3. Emlakçı Denetim & Kill-Switch</h3>
          <p>SüperAdmin Global Emlak Ofisleri havuzundan acenteleri tek tıkla aktarın. Hangi acente hangi dosyayı indirdi, hangi müşteriyi 60 gün koruma altına aldı anlık izleyin; gerekirse erişimi anında dondurun.</p>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>60 Gün Lead Koruma · 72 Saat Ünite Opsiyonu · Tam IP Denetimi</span>
      <span>03 / 07</span>
    </div>
  </section>

  <section class="page light">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">GELECEK PROJEKSİYONU & DİNAMİK WEB SENARYOLARI</span>
      <span>YAZILIMCI BEKLEMEDEN HER AN YAYINLANABİLİR VİTRİN MODLARI</span>
    </div>
    <div class="grid2" style="align-items:center; flex:1; margin: 3mm 0;">
      <div>
        <h2>Projenin Yaşam Döngüsüne Göre <span class="accent">Anlık Değişen Web Senaryoları</span></h2>
        <ul class="list">
          <li><strong>Lansman & Ön Satış Modu:</strong> Topraktan satışa özel başlangıç fiyatları, ödeme takvimi, 3B kat planları ve VIP talep formu öne çıkar.</li>
          <li><strong>Global Çok Dilli & Çoklu Döviz Vitrini:</strong> Yatırımcının diline göre TR/EN/RU içerikler, teknik şartname ve GBP/EUR/USD/TRY kurları anlık senkronize olur.</li>
          <li><strong>Anahtar Teslim & Kira Havuzu ROI Modu:</strong> Teslim sonrası yıllık kira getirisi, doluluk simülatörü ve hazır daire kapı no galerisi otomatik ön plana alınır.</li>
          <li><strong>Kurumsal Tema & Bölüm Kontrolü:</strong> Her firma ve proje için renk paleti, manşetler, KPI sayaçları, logo ve B2B veri odası bağlantıları kodsuz yönetilir.</li>
        </ul>
      </div>
      <div class="grid2" style="gap:3.5mm;">
        <div class="card card-light" style="padding:3.5mm;">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">SENARYO 01</div>
          <h3 style="margin-top:1mm;">Lansman & Off-Plan</h3>
          <p style="font-size:8.5pt;">Ön satış ödeme planları, proje fazları ve yüksek çözünürlüklü 3B kat planı sunumu.</p>
        </div>
        <div class="card card-light" style="padding:3.5mm;">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">SENARYO 02</div>
          <h3 style="margin-top:1mm;">Çok Dilli & Döviz</h3>
          <p style="font-size:8.5pt;">İngiltere, Avrupa ve BDT pazarına özel anlık kur dönüşümü ve yerel dil deneyimi.</p>
        </div>
        <div class="card card-light" style="padding:3.5mm;">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">SENARYO 03</div>
          <h3 style="margin-top:1mm;">Kira Havuzu & ROI</h3>
          <p style="font-size:8.5pt;">Teslim aşamasında yatırımcıya net amortisman süresi ve kira geliri projeksiyonu.</p>
        </div>
        <div class="card card-light" style="padding:3.5mm; border-color:${activeTheme.accent};">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">SENARYO 04</div>
          <h3 style="margin-top:1mm;">B2B Veri Odası</h3>
          <p style="font-size:8.5pt;">Kapı numarası bazlı daire fotoğrafları, ortak alan arşivi ve tek tıkla ZIP medya kiti.</p>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>Web VIP Yatırımcı Talepleri Doğrudan ProjeLP Paneline Düşer</span>
      <span>04 / 07</span>
    </div>
  </section>

  <section class="page light">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">ATOLL DEVELOPMENT CANLI PORTFÖY</span>
      <span>8 PROJE SİSTEME ÖN YÜKLÜ & CANLI TESTE HAZIR</span>
    </div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <div class="grid4">
        ${ATOLL_PROJECTS_SHOWCASE.map(
          (p) => `
          <div class="card card-light" style="padding:3.5mm;">
            <img class="proj-img" src="${origin}${p.image}" alt="${p.name}" />
            <div style="font-size:10.5pt; font-weight:700;">${p.name}</div>
            <div style="font-size:8.2pt; opacity:0.75; margin:0.8mm 0;">${p.region}</div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:2mm; border-top:1px solid #ECE9E2; padding-top:1.5mm;">
              <span class="mono" style="font-weight:700; color:${activeTheme.accent}; font-size:9.5pt;">${p.price}</span>
              <span style="font-size:8pt; font-weight:600;">${p.delivery}</span>
            </div>
          </div>`
        ).join("")}
      </div>
    </div>
    <div class="footer">
      <span>Girne · Alsancak · Lapta · Karaoğlanoğlu</span>
      <span>05 / 07</span>
    </div>
  </section>

  <section class="page light">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">TEK PLATFORM · TÜM ŞİRKET YÖNETİM MODÜLLERİ</span>
      <span>FİNANS, KASA, BANKA, KAMBİYO, PERSONEL &amp; FİLO YÖNETİMİ</span>
    </div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <h2>Tüm Şirket İhtiyaçlarına <span class="accent">Tek Başına LookPrice ProjeLP Yeter</span></h2>
      <p style="opacity:0.85; margin-bottom:4mm;">
        İnşaat ve geliştirme şirketleri satış, muhasebe, İK ve araç filosu için 4 farklı yazılım kullanmak zorunda kalmaz. Tüm idari ve finansal operasyonlar tek veritabanında entegre çalışır.
      </p>
      <div class="grid2" style="gap:4.5mm;">
        <div class="card card-light">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">01 · GELİR – GİDER &amp; MALİYET</div>
          <h3 style="margin-top:1mm;">Gelir–Gider &amp; Proje Bütçe Kontrolü</h3>
          <p style="font-size:9pt;">Satış tahsilatları, peşinat/taksit akışları, şantiye harcamaları, taşeron hakedişleri ve operasyonel giderler kategori bazlı işlenir; anlık kârlılık ve nakit akışı tek ekrandan izlenir.</p>
        </div>
        <div class="card card-light">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">02 · HAZİNE &amp; DÖVİZ</div>
          <h3 style="margin-top:1mm;">Kasalar, Bankalar &amp; Kambiyo Hesapları</h3>
          <p style="font-size:9pt;">GBP, EUR, USD ve TRY çoklu döviz kasaları, şirket banka hesapları, çek/senet &amp; kambiyo vadeleri ve TCMB canlı döviz alış kurlarıyla çapraz kur mutabakatı sıfır hatayla yönetilir.</p>
        </div>
        <div class="card card-light">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">03 · İNSAN KAYNAKLARI</div>
          <h3 style="margin-top:1mm;">Personel, İK &amp; Rol Yetki Modülü</h3>
          <p style="font-size:9pt;">Merkez ofis, satış ekibi ve şantiye personelinin özlük dosyaları, departman/şube atamaları, maaş, avans, izin takibi ve rol bazlı panel erişim yetkileri eksiksiz yönetilir.</p>
        </div>
        <div class="card card-light" style="border-color:${activeTheme.accent};">
          <div class="mono accent" style="font-size:8.5pt; font-weight:700;">04 · ARAÇ &amp; ŞANTİYE FİLOSU</div>
          <h3 style="margin-top:1mm;">Filo, Araç &amp; Şantiye Ekipmanı Yönetimi</h3>
          <p style="font-size:9pt;">Şirket araçları ve saha ekipmanlarının sürücü zimmetleri, periyodik bakım/servis takvimleri, kasko/sigorta/muayene tarihleri, kilometre ve hasar maliyetleri merkezi olarak takip edilir.</p>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>LookPrice ProjeLP · Satış + B2B + Finans + Kasa/Banka/Kambiyo + İK + Filo Tek Çatı Altında</span>
      <span>06 / 07</span>
    </div>
  </section>

  <section class="page dark">
    <div class="topbar">
      <span class="accent" style="font-weight:700;">CANLI DEMO ERİŞİM BİLGİLERİ</span>
      <span>TOPLANTI SONRASI HEMEN TEST EDİN</span>
    </div>
    <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
      <h2>Atoll Development <span class="accent">Canlı Demo Ortamı</span></h2>
      <div class="grid2" style="margin-top:4mm;">
        <div class="card card-dark">
          <h3 class="accent">1. Canlı Web Sitesi</h3>
          <p class="mono" style="font-size:10pt; margin-top:2mm;">${origin}${demoInfo.webUrl}</p>
          <p style="font-size:9pt; opacity:0.75; margin-top:2mm;">Eskizden Gerçeğe geçişli, panelden anlık özelleştirilebilir Atoll web vitrini.</p>
        </div>
        <div class="card card-dark">
          <h3 class="accent">2. Çift Dilli Sözleşme İmza Demosu</h3>
          <p class="mono" style="font-size:9.5pt; margin-top:2mm; word-break:break-all;">${origin}${demoInfo.contractSignUrl}</p>
          <p style="font-size:9pt; opacity:0.75; margin-top:2mm;">Emlakçının ofise gelmeden çift dilli sözleşme imzalayıp portal açma akışı.</p>
        </div>
        <div class="card card-dark">
          <h3 class="accent">3. Kurumsal B2B Veri Odası</h3>
          <p class="mono" style="font-size:10pt; margin-top:2mm;">${origin}${demoInfo.b2bPortalUrl}</p>
          <p style="font-size:9pt; opacity:0.85; margin-top:2mm;">Acente Kodu: <strong class="mono">${demoInfo.demoAgencyCode}</strong> · PIN: <strong class="mono">${demoInfo.demoAgencyPin}</strong></p>
        </div>
        <div class="card card-dark">
          <h3 class="accent">4. ProjeLP Yönetici Kontrol Paneli</h3>
          <p class="mono" style="font-size:10pt; margin-top:2mm;">${origin}${demoInfo.dashboardUrl}</p>
          <p style="font-size:9pt; opacity:0.85; margin-top:2mm;">E-posta: <strong class="mono">${demoInfo.panelEmail}</strong> · Şifre: <strong class="mono">${demoInfo.panelPassword}</strong> · Projeler, Finans/Kasa, Personel ve Filo aktif.</p>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>Atoll Development Yönetim Kurulu İçin Özel Hazırlanmıştır</span>
      <span>07 / 07</span>
    </div>
  </section>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1200);
      }, 450);
    }
  };

  const currentSlideMeta = SLIDES[activeSlide];

  return (
    <div
      ref={deckRef}
      className="min-h-screen flex flex-col select-none"
      style={{ backgroundColor: activeTheme.darkBg, color: activeTheme.inkLight }}
    >
      {/* Top Executive Presenter Toolbar */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 py-2.5 border-b border-white/10 bg-black/40 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs tracking-wider"
            style={{ backgroundColor: activeTheme.accent, color: "#0D1520" }}
          >
            AD
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold tracking-wide text-white">
                ATOLL DEVELOPMENT × PROJELP
              </span>
              <span className="hidden md:inline text-[11px] font-mono text-white/60">
                · {currentSlideMeta.section} / {String(SLIDES.length).padStart(2, "0")}
              </span>
            </div>
            <p className="text-[11px] text-white/60 hidden sm:block">
              Yönetici Sunum Broşürü & Canlı Sistem Komuta Merkezi
            </p>
          </div>
        </div>

        {/* Brand Palette Live Customizer + Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
            <Palette className="w-3.5 h-3.5 text-white/70" />
            {BROCHURE_THEMES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleThemeSelect(preset)}
                title={preset.label}
                className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                  themeId === preset.id ? "scale-125 border-white" : "border-white/30 opacity-75 hover:opacity-100"
                }`}
                style={{ backgroundColor: preset.accent }}
              />
            ))}
            <input
              type="color"
              value={customAccent}
              onChange={(e) => setCustomAccent(e.target.value)}
              title="Özel Vurgu Rengi Seç"
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={handlePrintA4Pdf}
            title="A4 PDF Broşür Yazdır"
            aria-label="A4 PDF Broşür Yazdır"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white text-slate-900 hover:bg-slate-100 transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>

          <a
            href={demoInfo.webUrl}
            target="_blank"
            rel="noreferrer"
            title="Canlı Atoll Web Sitesini Aç"
            aria-label="Canlı Atoll Web Sitesini Aç"
            className="w-9 h-9 rounded-lg flex items-center justify-center transition"
            style={{ backgroundColor: activeTheme.accent, color: "#0D1520" }}
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
            title={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran Sunum"}
            aria-label={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran Sunum"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Slide Canvas */}
      <main className="flex-1 flex flex-col justify-center px-4 sm:px-8 lg:px-12 py-6 max-w-[1440px] w-full mx-auto">
        {/* SLIDE 1: COVER */}
        {activeSlide === 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-h-[70vh]">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                <Compass className="w-4 h-4" />
                <span>TEK PLATFORM · TÜM ŞİRKET YÖNETİMİNE TEK BAŞINA YETER</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-serif font-bold leading-[1.12] text-white">
                Mimari Satıştan{" "}
                <span style={{ color: activeTheme.accent }}>Finans, İK ve Filoya</span>{" "}
                Tek Kurumsal Komuta Merkezi.
              </h1>

              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                <strong className="text-white">LookPrice ProjeLP</strong>; projeler, canlı kapı no stoğu,
                uluslararası B2B acente sözleşmeleri ve dinamik web sitesinin yanında{" "}
                <strong className="text-white">
                  gelir-gider, kasalar, bankalar, kambiyo hesapları, personel/İK ve şirket filo yönetimini
                </strong>{" "}
                tek bir kurumsal sistemde toplar.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-mono font-bold" style={{ color: activeTheme.accent }}>8 Proje</div>
                  <div className="text-xs text-white/70 mt-1">Canlı Stok & B2B Portal</div>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-mono font-bold" style={{ color: activeTheme.accent }}>360° ERP</div>
                  <div className="text-xs text-white/70 mt-1">Finans, Kasa, İK & Filo</div>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-mono font-bold" style={{ color: activeTheme.accent }}>Tek Sistem</div>
                  <div className="text-xs text-white/70 mt-1">Tüm Şirkete Tek Başına Yeter</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={goNext}
                  className="px-5 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 transition cursor-pointer shadow-lg"
                  style={{ backgroundColor: activeTheme.accent, color: "#0D1520" }}
                >
                  <span>Sunuma Başla</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide(SLIDES.length - 1)}
                  className="px-5 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white border border-white/15 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" style={{ color: activeTheme.accent }} />
                  <span>Canlı Demolara Atla</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-black/40">
                <div className="relative h-[280px] sm:h-[340px] w-full">
                  <img
                    src="/assets/images/atoll_hero_render.jpg"
                    alt="Atoll Development — Canlı Komuta Merkezi"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1520] via-transparent to-black/30" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md border border-white/15 text-[11px] font-mono text-white">
                      ATOLL RAIN · ALSANÇAK, GİRNE
                    </span>
                    <span
                      className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-slate-950"
                      style={{ backgroundColor: activeTheme.accent }}
                    >
                      B2B VERİ ODASI AKTİF
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-lg bg-black/75 backdrop-blur-md border border-white/15">
                      <div className="text-[10px] font-mono text-emerald-300">ATL-01-A01</div>
                      <div className="text-xs font-bold text-white mt-0.5">1+1 Bahçe Katı</div>
                      <div className="text-[11px] font-mono text-white/75">72 m² · £139.000</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/75 backdrop-blur-md border border-white/15">
                      <div className="text-[10px] font-mono text-amber-300">ATL-01-B12</div>
                      <div className="text-xs font-bold text-white mt-0.5">2+1 Teras Loft</div>
                      <div className="text-[11px] font-mono text-white/75">114 m² · £218.000</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/75 backdrop-blur-md border border-white/15">
                      <div className="text-[10px] font-mono" style={{ color: activeTheme.accent }}>ZIP PAKETİ</div>
                      <div className="text-xs font-bold text-white mt-0.5">Daire + Ortak Alan</div>
                      <div className="text-[11px] font-mono text-white/75">Tek Tık İndirme</div>
                    </div>
                  </div>
                </div>
                <div className="px-4 py-3 bg-black/60 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
                  <span>Canlı Kapı No Matrisi · Özel Daire Görselleri · Çok Dilli Çift Sütun Sözleşme</span>
                  <span className="font-mono" style={{ color: activeTheme.accent }}>8 PROJE SENKRON</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 2: OPERATIONAL SHIFT */}
        {activeSlide === 1 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                02 · KURUMSAL DİJİTAL DÖNÜŞÜM
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                Dağınık Dosya Paylaşımından Canlı Kurumsal Satış Altyapısına Geçiş
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Old Model */}
              <div className="rounded-2xl p-6 bg-rose-950/35 border border-rose-500/30 space-y-4">
                <div className="flex items-center justify-between border-b border-rose-400/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <XCircle className="w-5 h-5 text-rose-400" />
                    <h3 className="text-lg font-bold text-white">Geleneksel Dağınık Paylaşım Modeli</h3>
                  </div>
                  <span className="text-xs font-mono text-rose-300">KONTROLSÜZ</span>
                </div>
                <ul className="space-y-3 text-sm text-rose-100/90">
                  <li className="flex items-start gap-2.5">
                    <span className="text-rose-400 font-bold mt-0.5">✕</span>
                    <span>Emlakçılar eski tarihli statik listelerle yatırımcıya hatalı fiyat teklifi sunabilir.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-rose-400 font-bold mt-0.5">✕</span>
                    <span>Satılmış ya da opsiyonlanmış kapı numarası aynı gün farklı acentelere pazarlanabilir.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-rose-400 font-bold mt-0.5">✕</span>
                    <span>Hangi emlak ofisinin hangi 4K render, katalog veya fiyat dosyasını ne zaman indirdiği izlenemez.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-rose-400 font-bold mt-0.5">✕</span>
                    <span>Uluslararası acente sözleşmeleri için fiziksel ziyaret, kargo, tarama ve günlerce bekleme yaşanır.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-rose-400 font-bold mt-0.5">✕</span>
                    <span>İş birliği biten acentenin paylaştığı herkese açık klasör bağlantıları geri alınamaz.</span>
                  </li>
                </ul>
              </div>

              {/* ProjeLP Solution */}
              <div className="rounded-2xl p-6 bg-emerald-950/35 border border-emerald-400/35 space-y-4">
                <div className="flex items-center justify-between border-b border-emerald-400/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-lg font-bold text-white">ProjeLP: Tek Merkezli Canlı Komuta Sistemi</h3>
                  </div>
                  <span className="text-xs font-mono text-emerald-300">TAM KONTROL</span>
                </div>
                <ul className="space-y-3 text-sm text-emerald-50/95">
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                    <span>Tüm acenteler her saniye güncel <strong>Canlı Kapı No Müsaitlik Matrisi</strong> ve kur dönüşümü görür.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                    <span>4K render, kat planı, drone ve broşürler tek <strong>B2B Veri Odası</strong> içinden tek tıkla indirilir.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                    <span>Her giriş, dosya indirmesi ve opsiyon talebi <strong>IP + zaman damgası</strong> ile yöneticiye raporlanır.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                    <span>Emlakçı ofise gelmeden <strong>çift dilli online sözleşme</strong> imzalar, portalı saniyesinde açılır.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                    <span><strong>Anlık Erişim Kilidi (Kill-Switch)</strong> ile kural ihlali yapan acentenin bağlantısı tek tıkla kesilir.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 3: LIVE B2B DATA ROOM */}
        {activeSlide === 2 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                03 · KURUMSAL B2B VERİ ODASI
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                Emlak Ofisleri İçin Kişiselleştirilmiş, Canlı ve Denetlenen Dijital Medya & Stok Kasası
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}>
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Anlık Kapı No Matrisi</h3>
                <p className="text-sm text-white/75 leading-relaxed">
                  Blok, kat, cephe, net/brüt/teras m² ve statü (Müsait, Opsiyonlu, Sözleşmede, Satıldı) panelde güncellendiği salisede tüm dünyadaki emlakçılara yansır.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}>
                  <FolderLock className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">4K Medya & Kat Planı Kasası</h3>
                <p className="text-sm text-white/75 leading-relaxed">
                  Kapı numarasına özel iç/dış mekan ve pencere manzarası fotoğrafları, 3B kat planları, ortak alan görselleri ve güncel CSV/PDF fiyat listesi tek bir ekranda. Seçilen medya tek tıkla ZIP arşivi olarak indirilir.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}>
                  <Download className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Canlı Kur & Opsiyon Talebi</h3>
                <p className="text-sm text-white/75 leading-relaxed">
                  Yatırımcı GBP, EUR, USD veya TRY görmek istediğinde fiyat tek tıkla çevrilir. Emlakçı beğendiği kapı numarasına doğrudan 72 saatlik opsiyon ve 60 günlük müşteri koruması açar.
                </p>
              </div>
            </div>

            {/* Live Simulated Matrix Preview Strip */}
            <div className="rounded-2xl p-5 bg-[#F7F5F0] text-slate-900 border border-white/20">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Örnek Canlı Veri Odası Görünümü · Atoll Rain (Alsancak, Girne)
                </span>
                <span className="text-xs font-mono text-emerald-700 font-semibold">
                  ● CANLI STOK SENKRONİZASYONU
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  { unit: "A-101", type: "2+1 Garden Loft", sqm: "118 m²", price: "£189,000", status: "MÜSAİT", cls: "bg-emerald-50 border-emerald-300 text-emerald-900" },
                  { unit: "A-204", type: "2+1 Penthouse", sqm: "142 m²", price: "£245,000", status: "OPSİYON (72s)", cls: "bg-amber-50 border-amber-300 text-amber-900" },
                  { unit: "B-102", type: "1+1 Deniz Cephe", sqm: "76 m²", price: "£149,000", status: "MÜSAİT", cls: "bg-emerald-50 border-emerald-300 text-emerald-900" },
                  { unit: "V-01", type: "4+1 Özel Havuzlu", sqm: "295 m²", price: "£465,000", status: "SATILDI", cls: "bg-slate-100 border-slate-300 text-slate-500" }
                ].map((u) => (
                  <div key={u.unit} className={`p-3 rounded-xl border ${u.cls}`}>
                    <div className="flex items-center justify-between font-mono font-bold">
                      <span>{u.unit}</span>
                      <span className="text-[10px]">{u.status}</span>
                    </div>
                    <div className="font-semibold mt-1">{u.type}</div>
                    <div className="flex items-center justify-between mt-2 text-[11px] opacity-80">
                      <span>{u.sqm}</span>
                      <span className="font-mono font-bold">{u.price}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 4: BILINGUAL CONTRACTS + MANUAL ARCHIVE */}
        {activeSlide === 3 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                04 · ULUSLARARASI HUKUKİ BAĞLAYICILIK & SIFIR FİZİKSEL ZİYARET
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                Ofise Gelmeden Çift Dilli Dijital Sözleşme & Islak İmzalı Manuel Arşiv
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-2xl p-6 bg-white text-slate-900 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <FileSignature className="w-5 h-5 text-amber-700" />
                    <h3 className="font-bold text-base">Çift Sütunlu Bağlayıcı Acente Sözleşmesi</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-600">TR + EN / RU / DE / AR / FA</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="space-y-1.5 border-r border-slate-200 pr-3">
                    <div className="font-bold text-slate-900 uppercase">TÜRKÇE (BAĞLAYICI METİN)</div>
                    <p className="text-slate-700">
                      Madde 3 — Komisyon (%5) ve 60 Günlük Müşteri Koruması: Yetkili Acente tarafından ProjeLP
                      sistemine kayıt edilen her yatırımcı 60 gün süreyle koruma altındadır.
                    </p>
                    <p className="text-slate-700">
                      Madde 6 — Gizlilik & Dijital Erişim: Veri Odası erişimi münhasıran imzalayan acenteye aittir.
                    </p>
                  </div>
                  <div className="space-y-1.5 pl-1">
                    <div className="font-bold text-slate-900 uppercase">ENGLISH (COUNTERPART TEXT)</div>
                    <p className="text-slate-700">
                      Clause 3 — Commission (5%) & 60-Day Lead Protection: Every investor registered by the
                      Authorized Agency in ProjeLP is protected for 60 calendar days.
                    </p>
                    <p className="text-slate-700">
                      Clause 6 — Confidentiality & Data Room Access: Portal credentials are strictly personal to the signing agency.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                    1. Tek Tıkla WhatsApp / Link Gönder
                  </div>
                  <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 font-semibold">
                    2. HTML5 İmza + IP & Zaman Mührü
                  </div>
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                    3. Anında A4 PDF & B2B Portal Açılışı
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="flex-1 rounded-2xl p-6 bg-white/5 border border-white/15 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold" style={{ color: activeTheme.accent }}>
                    <ShieldCheck className="w-5 h-5" />
                    <span>Neden Çift Dilli (Dual-Column) Sözleşme?</span>
                  </div>
                  <p className="text-sm text-white/80 leading-relaxed">
                    Londra, Moskova, Berlin veya Dubai'deki bir acente metni kendi dilinde güvenle okur; KKTC hukuk
                    yargı yetkisi için Türkçe sütun aynı sayfada yan yana yer alır. İki taraf açısından da tam hukuki
                    bağlayıcılık sağlar.
                  </p>
                </div>

                <div className="flex-1 rounded-2xl p-6 bg-white/5 border border-white/15 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold" style={{ color: activeTheme.accent }}>
                    <KeyRound className="w-5 h-5" />
                    <span>Manuel (Islak İmzalı) Sözleşme Girişi Unutulmadı</span>
                  </div>
                  <p className="text-sm text-white/80 leading-relaxed">
                    Ofiste yüz yüze veya geçmişte imzalanmış tüm kağıt sözleşmelerin numarası, tarihi, komisyon oranı ve
                    taranmış PDF / görsel kopyası panele tek ekrandan yüklenip arşivlenir.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 5: GLOBAL AGENCY POOL & FULL AUDIT + KILL-SWITCH */}
        {activeSlide === 4 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                05 · GLOBAL ACENTE HAVUZU & TAM EMLAKÇI DENETİMİ
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                SüperAdmin Acente Havuzu Entegrasyonu, Saniye Saniye İzleme & Anlık Erişim Kilidi
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-4">
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Users className="w-5 h-5" style={{ color: activeTheme.accent }} />
                    <span>Global Emlak Ofisleri Tek Tıkla Bağlanır</span>
                  </div>
                  <p className="text-sm text-white/75 leading-relaxed">
                    SüperAdmin panelinde kayıtlı KKTC, Türkiye, İngiltere, Almanya, Rusya ve BAE emlak ofisleri tek
                    butonla Atoll ProjeLP acente ağına senkronize edilir.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Eye className="w-5 h-5" style={{ color: activeTheme.accent }} />
                    <span>En İnce Ayrıntısına Kadar Emlakçı Denetimi</span>
                  </div>
                  <p className="text-sm text-white/75 leading-relaxed">
                    Hangi acente saat kaçta giriş yaptı, hangi projenin fiyat listesini veya 4K görselini indirdi,
                    hangi müşteri için opsiyon talep etti — tüm hareketler IP adresiyle kayıt altında.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/35 space-y-2">
                  <div className="flex items-center gap-2 text-rose-200 font-bold">
                    <ShieldAlert className="w-5 h-5 text-rose-400" />
                    <span>Anlık Erişim Kilidi (Kill-Switch)</span>
                  </div>
                  <p className="text-sm text-rose-100/85 leading-relaxed">
                    Etik dışı fiyat kırımı veya sözleşme ihlali mi tespit edildi? Tek tıkla ilgili emlakçının B2B Veri
                    Odası girişi anında kesilir.
                  </p>
                </div>
              </div>

              {/* Live Audit Feed Preview */}
              <div className="lg:col-span-7 rounded-2xl p-6 bg-black/45 border border-white/15 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      Canlı Emlakçı İşlem Denetim Kaydı (Audit Trail)
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400">● GERÇEK ZAMANLI KAYIT</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {[
                      {
                        time: "14:22:08",
                        agency: "Kyrenia Crown Estates (İngiltere / KKTC)",
                        action: "4K Medya İndirdi",
                        detail: "Atoll Rain — 4K Dış Cephe Render & Kat Planı PDF",
                        ip: "82.132.194.18",
                        color: "text-sky-300"
                      },
                      {
                        time: "14:18:41",
                        agency: "Nordic Sun Cyprus (İsveç / DACH)",
                        action: "Çift Dilli Sözleşme İmzalandı",
                        detail: "TR–EN Yetkili Satış Sözleşmesi · Dijital İmza + IP Mührü",
                        ip: "91.198.44.102",
                        color: "text-emerald-300"
                      },
                      {
                        time: "13:55:19",
                        agency: "Bosporus Global Realty (İstanbul)",
                        action: "72 Saat Opsiyon & Lead Koruma",
                        detail: "Atoll Park A-204 · Yatırımcı: M. Yılmaz (60 Gün Koruma)",
                        ip: "176.88.210.44",
                        color: "text-amber-300"
                      },
                      {
                        time: "13:12:04",
                        agency: "Caspian Luxury Homes (Dubai / CIS)",
                        action: "Canlı Fiyat Listesi (CSV)",
                        detail: "Mountain Hill 2 — Güncel GBP / EUR Liste İndirildi",
                        ip: "185.14.92.71",
                        color: "text-purple-300"
                      }
                    ].map((row, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-white/50">{row.time}</span>
                            <span className="font-semibold text-white">{row.agency}</span>
                          </div>
                          <div className="text-white/70 mt-0.5">{row.detail}</div>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <div className={`font-semibold ${row.color}`}>{row.action}</div>
                          <div className="font-mono text-[10px] text-white/45">IP: {row.ip}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
                  <span>Yönetici tüm hareketleri filtreler, indirir ve tek tıkla acente erişimini yönetir.</span>
                  <span className="font-mono" style={{ color: activeTheme.accent }}>ZERO LEAK</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 6: FUTURE PROJECTION & DYNAMIC WEB SCENARIOS */}
        {activeSlide === 5 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                06 · GELECEK PROJEKSİYONU & DİNAMİK WEB SENARYOLARI
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                Yazılımcı Beklemeden Projenin Her Fazına Göre Anında Değişen Canlı Web Senaryoları
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  code: "SENARYO 01 · LANSMAN",
                  title: "Off-Plan Ön Satış & Lansman Vitrini",
                  desc: "Topraktan satış fazında lansman başlangıç fiyatları, faizsiz taksit oranları, 3B kat planı indirmeleri ve ön talep kuyruğu anında vitrine taşınır.",
                  tag: "Ön Satış Odaklı"
                },
                {
                  code: "SENARYO 02 · KÜRESEL",
                  title: "Çok Dilli & Çoklu Döviz Yatırımcı Portalı",
                  desc: "İngiltere, Avrupa ve BDT yatırımcıları için TR/EN/RU içerikler, teknik şartname ve GBP/EUR/USD/TRY kurları tek tıkla anlık senkronize çalışır.",
                  tag: "TR / EN / RU · 4 Döviz"
                },
                {
                  code: "SENARYO 03 · TESLİM SONRASI",
                  title: "Anahtar Teslim & Kira Havuzu ROI Modu",
                  desc: "İnşaat teslimine yaklaşıldığında yıllık kira getirisi projeksiyonu, amortisman süresi hesaplayıcısı ve hazır daire kapı numarası galerisi öne çıkar.",
                  tag: "ROI & Kira Yönetimi"
                },
                {
                  code: "SENARYO 04 · KURUMSAL MARKA",
                  title: "Firma & Proje Bazlı Özel Renk & Metin Kontrolü",
                  desc: "Atoll marka kimliği başta olmak üzere 12 granüler renk ayarı, tüm manşetler, istatistikler, logo ve bölüm görünürlüğü panelden saniyede güncellenir.",
                  tag: "%100 Panel Hakimiyeti"
                },
                {
                  code: "SENARYO 05 · B2B DAĞITIM",
                  title: "Kapı No Bazlı Emlakçı Satış Kiti & ZIP",
                  desc: "Yetkili emlakçılar kapı numarasını seçtiğinde daireye özel pencere manzarası, kat planı ve site ortak havuz görsellerini tek ZIP kiti halinde indirir.",
                  tag: "Tek Tık ZIP Arşivi"
                },
                {
                  code: "GELECEK VİZYONU",
                  title: "Yeni Proje & Faz Eklendikçe Otomatik Ölçeklenme",
                  desc: "Yeni bir arsa veya faz açıldığında mevcut emlakçı sözleşmeleri, onaylı ajans havuzu, harita pinleri ve B2B veri odası ek yazılım gerektirmeden devralınır.",
                  tag: "Sınırsız Proje & Faz"
                }
              ].map((sc) => (
                <div
                  key={sc.code}
                  className="rounded-2xl p-5 bg-white/5 border border-white/12 hover:border-white/25 transition flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold tracking-wider" style={{ color: activeTheme.accent }}>
                        {sc.code}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-medium text-white/85">
                        {sc.tag}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug">{sc.title}</h3>
                    <p className="text-xs sm:text-sm text-white/75 leading-relaxed">{sc.desc}</p>
                  </div>
                  <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-white/60 flex items-center justify-between">
                    <span>Panelden Aktifleştirilebilir</span>
                    <span style={{ color: activeTheme.accent }}>● HAZIR</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE 7: ATOLL 8-PROJECT LIVE PORTFOLIO */}
        {activeSlide === 6 && (
          <div className="space-y-5 min-h-[70vh] flex flex-col justify-center">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                  07 · ATOLL DEVELOPMENT PORTFÖY MİMARİSİ
                </p>
                <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-1">
                  8 Atoll Projesi Canlı Demo Sisteminde Hazır
                </h2>
              </div>
              <a
                href={demoInfo.webUrl}
                target="_blank"
                rel="noreferrer"
                title="Canlı Vitrinde İncele"
                aria-label="Canlı Vitrinde İncele"
                className="w-9 h-9 rounded-lg flex items-center justify-center transition"
                style={{ backgroundColor: activeTheme.accent, color: "#0D1520" }}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ATOLL_PROJECTS_SHOWCASE.map((proj) => (
                <div
                  key={proj.name}
                  className="rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-white/30 transition flex flex-col"
                >
                  <div className="h-32 overflow-hidden relative">
                    <img src={proj.image} alt={proj.name} className="w-full h-full object-cover" />
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white">
                      {proj.delivery}
                    </div>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-sm font-bold text-white">{proj.name}</div>
                      <div className="text-[11px] text-white/65 mt-0.5">{proj.region}</div>
                      <div className="text-[11px] text-white/55 mt-1">{proj.type}</div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-white/50">Başlangıç</span>
                      <span className="font-mono font-bold text-sm" style={{ color: activeTheme.accent }}>
                        {proj.price}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE 8: ALL-IN-ONE CORPORATE MANAGEMENT SUITE (FINANCE, CASH/BANK/FX, HR & FLEET) */}
        {activeSlide === 7 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-4xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                08 · TÜM ŞİRKET YÖNETİMİNE TEK BAŞINA YETER — ENTEGRE KURUMSAL MODÜLLER
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                Sadece Satış Değil: Gelir–Gider, Kasa/Banka/Kambiyo, Personel ve Filo Yönetimi Tek Sistemde
              </h2>
              <p className="text-sm text-white/75 mt-2">
                İnşaat ve proje geliştirme firmalarının ayrı muhasebe, İK ve araç takip yazılımlarına olan bağımlılığını bitirir. Tüm şirket operasyonları tek bir LookPrice ProjeLP panelinde canlı olarak yönetilir.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-white/5 border border-white/15 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}
                    >
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/60">FİNANSAL KONTROL</div>
                      <h3 className="text-base font-bold text-white">Gelir–Gider &amp; Proje Bütçe Takibi</h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">AKTİF</span>
                </div>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Konut satış tahsilatları, peşinat/taksit planları, acente komisyon ödemeleri, şantiye harcamaları ve genel şirket giderleri tek merkezde işlenir; dönemlik gelir-gider dengesi ve kârlılık anlık raporlanır.
                </p>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-white/80">
                  <span className="px-2 py-0.5 rounded bg-white/10">Gelir–Gider Analizi</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Komisyon &amp; Hakediş</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Nakit Akışı</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/5 border border-white/15 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}
                    >
                      <Landmark className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/60">HAZİNE &amp; ÇOKLU DÖVİZ</div>
                      <h3 className="text-base font-bold text-white">Kasalar, Bankalar &amp; Kambiyo Hesapları</h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">GBP/EUR/USD/TRY</span>
                </div>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Farklı döviz cinslerindeki nakit kasalar, tüm banka hesapları, kambiyo / çek-senet portföyü ve virman işlemleri TCMB canlı döviz alış kurlarıyla senkronize edilir; konsolide şirket nakit pozisyonu tek bakışta görülür.
                </p>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-white/80">
                  <span className="px-2 py-0.5 rounded bg-white/10">Çoklu Döviz Kasa</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Banka &amp; Kambiyo</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">TCMB Canlı Kur</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/5 border border-white/15 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/60">İNSAN KAYNAKLARI</div>
                      <h3 className="text-base font-bold text-white">Personel, İK &amp; Rol Yetki Modülü</h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">TAM ENTEGRE</span>
                </div>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Satış ofisi, muhasebe ve şantiye personelinin özlük kayıtları, maaş/avans/izin hareketleri, departman dağılımı ve rol bazlı modül yetkileri doğrudan yönetim panelinden kontrol edilir.
                </p>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-white/80">
                  <span className="px-2 py-0.5 rounded bg-white/10">Özlük &amp; İzin</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Maaş &amp; Avans</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Rol Bazlı Yetki</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/5 border border-white/20 space-y-3" style={{ borderColor: `${activeTheme.accent}60` }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}
                    >
                      <Car className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/60">SAHA &amp; VARLIK TAKİBİ</div>
                      <h3 className="text-base font-bold text-white">Filo, Araç &amp; Şantiye Ekipmanı Yönetimi</h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">YENİ KOZ</span>
                </div>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Şirket araçları, VIP transfer filosu ve şantiye ekipmanlarının sürücü zimmetleri, periyodik bakım/servis takvimleri, sigorta/muayene tarihleri, kilometre/saat kayıtları ve hasar masrafları eksiksiz izlenir.
                </p>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-white/80">
                  <span className="px-2 py-0.5 rounded bg-white/10">Araç &amp; Ekipman</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Bakım &amp; Sigorta</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Sürücü Zimmeti</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl px-4 py-3 bg-white/5 border border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-white">
                <Wallet className="w-4 h-4 shrink-0" style={{ color: activeTheme.accent }} />
                <span>
                  <strong>Tek Çatı Avantajı:</strong> Web + B2B Satış + Gelir/Gider + Kasa/Banka/Kambiyo + Personel + Filo Yönetimi tek abonelik ve tek yönetim panelinde.
                </span>
              </div>
              <span className="font-mono font-bold" style={{ color: activeTheme.accent }}>
                LOOKPRICE PROJELP ALL-IN-ONE
              </span>
            </div>
          </div>
        )}

        {/* SLIDE 9: MULTILINGUAL EXECUTIVE PANEL & GOVERNANCE */}
        {activeSlide === 8 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                09 · KURUMSAL YÖNETİŞİM & ÇOK DİLLİ OPERASYON
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-2">
                Uluslararası Satış &amp; İdari Ekipler İçin Çok Dilli Panel &amp; Kurumsal Güvenlik
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Globe,
                  title: "Panel İçi Çoklu Dil (TR / EN / RU / DE)",
                  desc: "Farklı dillerdeki satış direktörleri, finans uzmanları ve ofis çalışanları yönetim panelinin dilini üst menüden anında değiştirebilir."
                },
                {
                  icon: Lock,
                  title: "Rol Bazlı Yetkilendirme",
                  desc: "Yönetim Kurulu, Finans, İK, Filo Sorumlusu, Satış Müdürü ve B2B Koordinatörü için ayrı görünüm ve işlem yetkileri."
                },
                {
                  icon: Building2,
                  title: "Sıfır Komisyon İhtilafı",
                  desc: "Her müşteri kaydı zaman damgasıyla ilk kaydeden acenteye 60 gün atanır; kimin müşterisi tartışması tamamen biter."
                },
                {
                  icon: LayoutDashboard,
                  title: "Tek Tıkla 360° Yönetim Raporu",
                  desc: "Proje doluluk oranı, kasa/banka/kambiyo bakiyeleri, gelir-gider dengesi, personel ve filo giderleri tek yönetim ekranında."
                }
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div key={i} className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${activeTheme.accent}25`, color: activeTheme.accent }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-white">{card.title}</h3>
                    <p className="text-sm text-white/75 leading-relaxed">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SLIDE 10: LIVE DEMO LAUNCHPAD */}
        {activeSlide === 9 && (
          <div className="space-y-6 min-h-[70vh] flex flex-col justify-center">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: activeTheme.accent }}>
                  10 · CANLI DEMO KOMUTA MERKEZİ
                </p>
                <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-1">
                  Atoll Development Canlı Sistemini Şimdi Deneyimleyin
                </h2>
              </div>
              <button
                type="button"
                onClick={seedAtollDemo}
                disabled={seedingDemo}
                title={seedingDemo ? "Demo Hazırlanıyor..." : seedReady ? "Atoll Demosu Hazır (Yenile)" : "Atoll Demosunu Başlat"}
                aria-label="Atoll Demosunu Başlat veya Yenile"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-white border border-white/15 flex items-center justify-center cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${seedingDemo ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 1. Live Web */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/15 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-bold" style={{ color: activeTheme.accent }}>01 · MÜŞTERİ VİTRİNİ</div>
                  <h3 className="text-xl font-bold text-white mt-1">Canlı Atoll Development Web Sitesi</h3>
                  <p className="text-sm text-white/75 mt-2">
                    Eskizden Gerçeğe 4K geçişli, 8 Atoll projesi, TR/EN/RU dil seçici ve panele düşen VIP yatırım formuyla canlı web sitesi.
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="font-mono text-xs text-white/60">{demoInfo.webUrl}</span>
                  <a
                    href={demoInfo.webUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Web Sitesini Aç"
                    aria-label="Web Sitesini Aç"
                    className="w-9 h-9 rounded-lg flex items-center justify-center transition"
                    style={{ backgroundColor: activeTheme.accent, color: "#0D1520" }}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* 2. Bilingual Contract */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/15 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-bold" style={{ color: activeTheme.accent }}>02 · UZAKTAN İMZA DEMOSU</div>
                  <h3 className="text-xl font-bold text-white mt-1">Çift Dilli Online Acente Sözleşmesi</h3>
                  <p className="text-sm text-white/75 mt-2">
                    Yurt dışındaki emlak ofisinin ofise gelmeden TR–EN sözleşmeyi imzalayıp dijital mühürle B2B portalını açma akışı.
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="font-mono text-xs text-white/60 truncate max-w-[200px]">{demoInfo.contractSignUrl}</span>
                  <a
                    href={demoInfo.contractSignUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Sözleşme Ekranını Aç"
                    aria-label="Sözleşme Ekranını Aç"
                    className="w-9 h-9 rounded-lg flex items-center justify-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* 3. B2B Data Room */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/15 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-bold" style={{ color: activeTheme.accent }}>03 · KURUMSAL B2B PORTALI</div>
                  <h3 className="text-xl font-bold text-white mt-1">Canlı B2B Emlakçı Veri Odası</h3>
                  <p className="text-sm text-white/75 mt-2">
                    Canlı kapı no matrisi, 4K medya kasası, anlık CSV fiyat listesi ve her indirmenin IP loglanması.
                  </p>
                  <div className="mt-2 inline-flex items-center gap-3 px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-white/85">
                    <span>Kod: <strong className="text-white">{demoInfo.demoAgencyCode}</strong></span>
                    <span>PIN: <strong className="text-white">{demoInfo.demoAgencyPin}</strong></span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="font-mono text-xs text-white/60">{demoInfo.b2bPortalUrl}</span>
                  <a
                    href={demoInfo.b2bPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Veri Odasını Aç"
                    aria-label="Veri Odasını Aç"
                    className="w-9 h-9 rounded-lg flex items-center justify-center bg-sky-400 hover:bg-sky-300 text-slate-950 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* 4. Executive Panel */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/15 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-bold" style={{ color: activeTheme.accent }}>04 · %100 ARKA PANEL HAKİMİYETİ</div>
                  <h3 className="text-xl font-bold text-white mt-1">ProjeLP Tüm Şirket Yönetim Paneli</h3>
                  <p className="text-sm text-white/75 mt-2">
                    Projeler, web stüdyosu ve global emlakçı ağına ek olarak; Finans (Gelir-Gider, Kasa/Banka/Kambiyo), Personel/İK ve Filo &amp; Ekipman modüllerini canlı test edin.
                  </p>
                  <div className="mt-2 inline-flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-white/85">
                    <span>E-posta: <strong className="text-white">{demoInfo.panelEmail}</strong></span>
                    <span>Şifre: <strong className="text-white">{demoInfo.panelPassword}</strong></span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="font-mono text-xs text-white/60">{demoInfo.dashboardUrl}</span>
                  <a
                    href={`/login?redirect=${encodeURIComponent(demoInfo.dashboardUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Yönetim Panelini Aç"
                    aria-label="Yönetim Panelini Aç"
                    className="w-9 h-9 rounded-lg flex items-center justify-center bg-white hover:bg-slate-100 text-slate-950 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Slide Navigation Bar */}
      <footer className="sticky bottom-0 z-40 px-4 sm:px-6 py-3 border-t border-white/10 bg-black/50 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={activeSlide === 0}
            title="Önceki Slayt"
            aria-label="Önceki Slayt"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Mobile Collapsible Slide Selector */}
          <div className="md:hidden flex-1 min-w-0">
            <select
              value={activeSlide}
              onChange={(e) => setActiveSlide(Number(e.target.value))}
              aria-label="Slayt Seçin"
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 text-white border border-white/20 outline-none cursor-pointer"
            >
              {SLIDES.map((s, idx) => (
                <option key={s.id} value={idx} className="bg-slate-900 text-white">
                  {s.section} · {s.shortTitle}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop Slide Index Tabs */}
          <div className="hidden md:flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-[70vw]">
            {SLIDES.map((s, idx) => {
              const isActive = idx === activeSlide;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? "text-slate-950 shadow"
                      : "bg-white/5 hover:bg-white/15 text-white/70"
                  }`}
                  style={isActive ? { backgroundColor: activeTheme.accent } : undefined}
                >
                  <span className="font-mono mr-1">{s.section}</span>
                  <span>{s.shortTitle}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={activeSlide === SLIDES.length - 1}
            title="Sonraki Slayt"
            aria-label="Sonraki Slayt"
            className="w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
            style={{ backgroundColor: activeTheme.accent, color: "#0D1520" }}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};

export default ProjeLPExecutiveBrochure;
