import bcrypt from 'bcryptjs';
import { pool } from '../models/db';

export const ATOLL_DEFAULT_WEB_CONFIG = {
  theme: 'atoll_signature',
  panel_theme: 'atoll_signature',
  uiverse_preset: 'atoll_architectural',
  hero_image_url: '/assets/images/atoll_hero_render.jpg',
  hero_sketch_url: '/assets/images/atoll_hero_sketch.jpg',
  sketch_morph_enabled: true,
  sketch_morph_mode: 'contour_pencil_auto',
  sketch_morph_duration: 4.0,
  hero_slide_duration: 4.5,
  hero_autoplay_enabled: true,
  sketch_card_morph_enabled: false,
  default_language: 'tr',
  enabled_languages: ['tr', 'en', 'ru'],
  custom_colors: {
    canvas_bg: '#F7F5F0',
    surface_bg: '#ECE7DE',
    card_bg: '#FFFFFF',
    accent_color: '#B8924A',
    heading_color: '#111827',
    body_color: '#374151',
    muted_color: '#6B7280',
    button_bg: '#101926',
    button_text: '#FFFFFF',
    hero_overlay_bg: '#0C141F',
    hero_text_color: '#FFFFFF',
    hero_accent_color: '#D8B46A',
  },
  custom_copy: {
    header_badge: 'GİRNE · ALSANCAK · LAPTA · KARAOĞLANOĞLU',
    hero_eyebrow: 'KKTC MİMARİ GELİŞTİRME & SAHİL REZİDANSLARI',
    hero_title: 'Atoll Development',
    hero_subtitle:
      'Girne, Alsancak ve Lapta hattında doğayla uyumlu mimari, canlı kapı numarası müsaitliği ve şeffaf yatırım planlarıyla Akdeniz’in seçkin yaşam projeleri.',
    hero_cta_primary: 'Projeleri & Müsaitliği İncele',
    hero_cta_secondary: 'VIP Yatırım Görüşmesi',
    kpi_1_value: '8',
    kpi_1_label: 'Seçkin Girne & Lapta Projesi',
    kpi_2_value: '420+',
    kpi_2_label: 'Teslim & Devam Eden Bağımsız Bölüm',
    kpi_3_value: '%0',
    kpi_3_label: '48 Aya Varan Şirket İçi Faizsiz Vade',
    kpi_4_value: '£89.000',
    kpi_4_label: 'Başlangıç Fiyatı & Sterlin Kira Getirisi',
    portfolio_eyebrow: 'GÜNCEL PORTFÖY & CANLI STOK',
    portfolio_heading: 'Mimari Eskizden Akdeniz Gerçeğine: Atoll Projeleri',
    lifestyle_heading: 'Girne Batı Kıyı Şeridi: Yaşam & Yatırım Standardı',
    contact_title: 'Özel Yatırım & Online Sunum Talebi',
    contact_subtitle:
      'Seçtiğiniz proje veya bağımsız bölüm için güncel kat planı, ödeme takvimi ve canlı saha turu planlayalım.',
    office_title: 'Merkez Satış Ofisi',
    office_address: 'Karaoğlanoğlu Caddesi, Girne, Kuzey Kıbrıs',
    footer_tagline: 'Atoll Development · Girne, Kuzey Kıbrıs — ProjeLP Canlı Altyapısı',
  },
  social_links: {
    instagram: 'https://www.instagram.com/atolldevelopment/',
    facebook: 'https://www.facebook.com/atolldevelopment/',
    youtube: 'https://www.youtube.com/@atolldevelopment',
    linkedin: 'https://www.linkedin.com/company/atoll-development/',
    twitter: '',
    tiktok: '',
  },
  section_visibility: {
    show_kpi_bar: true,
    show_unit_matrix: true,
    show_payment_calculator: true,
    show_lifestyle_section: true,
    show_lead_form: true,
    show_b2b_agency_link: true,
  },
};

export async function ensureAtollStoreRecord(): Promise<number | null> {
  const existing = await pool.query(`SELECT id, branding FROM stores WHERE LOWER(slug) = 'atoll-construction' LIMIT 1`);
  const defaultBranding = {
    store_name: 'Atoll Development',
    name: 'Atoll Development',
    slug: 'atoll-construction',
    contact_person: 'Atoll Development Satış & B2B Direktörlüğü',
    phone: '+90 548 870 10 00',
    whatsapp_number: '905488701000',
    address: 'Karaoğlanoğlu Caddesi, Girne / KKTC',
    email: 'b2b@atolldevelopment.com',
    country: 'CY',
    default_currency: 'GBP',
    language: 'tr',
    store_type: 'developer_project',
    sub_sector: 'developer_project',
    store_concept: 'developer_project',
    panel_theme: 'atoll_signature',
    hero_image_url: '/assets/images/atoll_hero_render.jpg',
    instagram_url: 'https://www.instagram.com/atolldevelopment/',
    facebook_url: 'https://www.facebook.com/atolldevelopment/',
    youtube_url: 'https://www.youtube.com/@atolldevelopment',
    linkedin_url: 'https://www.linkedin.com/company/atoll-development/',
    social_media: {
      instagram: 'https://www.instagram.com/atolldevelopment/',
      facebook: 'https://www.facebook.com/atolldevelopment/',
      youtube: 'https://www.youtube.com/@atolldevelopment',
      linkedin: 'https://www.linkedin.com/company/atoll-development/',
      twitter: '',
      tiktok: '',
    },
    developer_web_config: ATOLL_DEFAULT_WEB_CONFIG,
    page_layout_settings: {
      sector: 'developer_project',
      developer_web_config: ATOLL_DEFAULT_WEB_CONFIG,
    },
  };

  let storeId: number | null = null;
  if (existing.rows.length === 0) {
    const ins = await pool.query(
      `INSERT INTO stores (
        name, slug, address, contact_person, phone, country, email, subscription_end,
        default_currency, language, plan, store_type, sub_sector,
        status, is_approved, max_products, max_properties, max_vehicles, max_users, max_customers, branding, page_layout_settings
      ) VALUES (
        'Atoll Development', 'atoll-construction', 'Karaoğlanoğlu Caddesi, Girne / KKTC',
        'Atoll Development Satış & B2B Direktörlüğü', '+90 548 870 10 00', 'CY', 'b2b@atolldevelopment.com',
        CURRENT_DATE + INTERVAL '365 days', 'GBP', 'tr', 'enterprise', 'developer_project', 'developer_project',
        'approved', true, 500, 500, 20, 25, 10000, $1::jsonb, $2::jsonb
      ) RETURNING id`,
      [JSON.stringify(defaultBranding), JSON.stringify(defaultBranding.page_layout_settings)]
    );
    storeId = ins.rows[0]?.id || null;
  } else {
    storeId = Number(existing.rows[0].id);
    let curBranding: any = existing.rows[0].branding || {};
    if (typeof curBranding === 'string') {
      try {
        curBranding = JSON.parse(curBranding);
      } catch {
        curBranding = {};
      }
    }
    const curDevCfg = curBranding?.developer_web_config || {};
    const curCustomCopy = curDevCfg?.custom_copy || {};
    if (
      !curDevCfg?.custom_colors ||
      !curBranding?.panel_theme ||
      curDevCfg?.hero_slide_duration === undefined ||
      !curCustomCopy?.office_address ||
      !curCustomCopy?.office_title ||
      !curDevCfg?.social_links
    ) {
      const upgradedMode =
        curDevCfg?.hero_slide_duration === undefined &&
        curDevCfg?.sketch_morph_mode === 'dual_image' &&
        (!curDevCfg?.hero_sketch_url || curDevCfg?.hero_sketch_url === '/assets/images/atoll_hero_sketch.jpg')
          ? 'contour_pencil_auto'
          : curDevCfg?.sketch_morph_mode || 'contour_pencil_auto';
      const merged = {
        ...defaultBranding,
        ...curBranding,
        panel_theme: curBranding?.panel_theme || curDevCfg?.panel_theme || 'atoll_signature',
        instagram_url: curBranding?.instagram_url ?? defaultBranding.instagram_url,
        facebook_url: curBranding?.facebook_url ?? defaultBranding.facebook_url,
        youtube_url: curBranding?.youtube_url ?? defaultBranding.youtube_url,
        linkedin_url: curBranding?.linkedin_url ?? defaultBranding.linkedin_url,
        social_media: {
          ...defaultBranding.social_media,
          ...(curBranding?.social_media || {}),
        },
        developer_web_config: {
          ...ATOLL_DEFAULT_WEB_CONFIG,
          ...curDevCfg,
          social_links: {
            ...ATOLL_DEFAULT_WEB_CONFIG.social_links,
            ...(curDevCfg?.social_links || {}),
          },
          custom_copy: {
            ...ATOLL_DEFAULT_WEB_CONFIG.custom_copy,
            ...curCustomCopy,
            office_title: curCustomCopy?.office_title || ATOLL_DEFAULT_WEB_CONFIG.custom_copy.office_title,
            office_address: curCustomCopy?.office_address || ATOLL_DEFAULT_WEB_CONFIG.custom_copy.office_address,
          },
          sketch_morph_mode: upgradedMode,
          hero_slide_duration: curDevCfg?.hero_slide_duration ?? 4.5,
          hero_autoplay_enabled: curDevCfg?.hero_autoplay_enabled ?? true,
          panel_theme: curBranding?.panel_theme || curDevCfg?.panel_theme || 'atoll_signature',
        },
      };
      await pool.query(
        `UPDATE stores SET branding = $1::jsonb, page_layout_settings = COALESCE(page_layout_settings, '{}'::jsonb) || $2::jsonb WHERE id = $3`,
        [JSON.stringify(merged), JSON.stringify({ sector: 'developer_project', developer_web_config: merged.developer_web_config }), storeId]
      );
    }
  }

  if (storeId) {
    const userCheck = await pool.query(`SELECT id, role, is_active FROM users WHERE LOWER(email) = 'b2b@atolldevelopment.com'`);
    if (userCheck.rows.length === 0) {
      const hashedAtollPw = bcrypt.hashSync('atoll2026', 10);
      await pool.query(
        `INSERT INTO users (email, password, role, store_id, is_active) VALUES ('b2b@atolldevelopment.com', $1, 'storeadmin', $2, true)`,
        [hashedAtollPw, storeId]
      );
    } else if (userCheck.rows[0].role === 'admin' || userCheck.rows[0].is_active === false) {
      await pool.query(
        `UPDATE users SET role = CASE WHEN role = 'admin' THEN 'storeadmin' ELSE role END, store_id = COALESCE(store_id, $1), is_active = true WHERE id = $2`,
        [storeId, userCheck.rows[0].id]
      );
    }
  }

  return storeId;
}

export async function ensureAtollStoreData(
  storeId: number,
  syncGlobalPoolFn: (sid: number) => Promise<number>
) {
  // 1. Developer Company Profile
  const compCheck = await pool.query('SELECT COUNT(*)::INT as cnt FROM developer_companies WHERE store_id = $1', [storeId]);
  if (compCheck.rows[0].cnt === 0) {
    await pool.query(
      `INSERT INTO developer_companies (
        store_id, company_code, company_name, headquarters_region, license_grade,
        contact_director, phone, email, website,
        default_commission_rate, lead_protection_days, option_hold_hours, active_projects_count
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        storeId,
        'DEV-ATOLL-01',
        'Atoll Development',
        'Girne — Alsancak, Lapta & Karaoğlanoğlu, KKTC',
        '1. Sınıf Müteahhitlik & Gayrimenkul Geliştirme',
        'Atoll Development Yönetim & B2B Satış Direktörlüğü',
        '+90 548 870 10 00',
        'b2b@atolldevelopment.com',
        'https://atolldevelopment.com/tr',
        8,
        60,
        72,
        8,
      ]
    );
  }

  // 2. Seed 8 Authentic Atoll Projects
  const projCountRes = await pool.query('SELECT COUNT(*)::INT as cnt FROM developer_projects WHERE store_id = $1', [storeId]);
  if (projCountRes.rows[0].cnt === 0) {
    const atollProjects = [
      {
        code: 'ATL-01',
        prefix: '01. Atoll Rain — Lapta',
        name: 'Atoll Rain',
        region: 'Girne',
        sub_region: 'Lapta Kıyı Hattı',
        lat: 35.3442,
        lng: 33.1495,
        tagline: 'Akdeniz’in mavisine açılan teraslar, doğal traverten cepheler ve modern resort havuzlarıyla Lapta’nın imza yaşam projesi.',
        status: 'under_construction',
        completion: 'Q4 2026',
        progress: 72,
        total: 64,
        avail: 18,
        opt: 6,
        sold: 40,
        price: 139000,
        cover: '/assets/images/atoll_hero_render.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Doğal traverten taş cephe ve bronz ısı yalıtımlı alüminyum doğrama',
          'Panoramik deniz ve Beşparmak Dağları manzaralı geniş cam teraslar',
          'Merkezi VRF iklimlendirme altyapısı ve yerden ısıtma hazırlığı',
          'Yüzme havuzu, çocuk havuzu, peyzajlı zeytin bahçeleri ve kapalı otopark',
        ],
        facilities: {
          beach_marina: ['Lapta Yürüyüş Yolu (350m)', 'Özel Anlaşmalı Plaj Erişimi'],
          wellness_spa: ['Resort Yüzme Havuzu', 'Fitness & Sauna Stüdyosu'],
          family_sports: ['Zeytin Ağaçlı Peyzaj Avlusu', '7/24 Güvenlik & Akıllı Giriş'],
        },
        plan: {
          plan_name: 'Atoll Esnek Lansman Planı',
          down_payment_percent: 35,
          installment_months: 48,
          interest_rate: 0,
          reservation_deposit_gbp: 5000,
          notes: '%35 Peşinat, kalan tutar 48 ay %0 faizle şirket içi ödeme takvimi.',
        },
        metrics: {
          annual_rental_yield_percent: 9.8,
          capital_appreciation_percent: 42,
          short_term_occupancy_percent: 84,
        },
      },
      {
        code: 'ATL-02',
        prefix: '02. Atoll Park — Karaoğlanoğlu',
        name: 'Atoll Park',
        region: 'Girne',
        sub_region: 'Karaoğlanoğlu',
        lat: 35.3365,
        lng: 33.2847,
        tagline: 'Girne merkeze ve üniversitelere dakikalar mesafesinde, geniş yeşil avlu etrafında kurgulanan yüksek kira getirili rezidanslar.',
        status: 'under_construction',
        completion: 'Q2 2026',
        progress: 86,
        total: 52,
        avail: 11,
        opt: 4,
        sold: 37,
        price: 118000,
        cover: '/assets/images/atoll_project_park.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Girne Amerikan Üniversitesi ve anayola yürüme mesafesi',
          'Yüksek kira talepli 1+1, 2+1 bahçe katı ve çatı teraslı daire tipleri',
          'Ortak havuz, güneşlenme terası ve botanik peyzaj avlusu',
          '1. sınıf mutfak dolapları, kuvars tezgah ve ses yalıtımlı bölmeler',
        ],
        facilities: {
          wellness_spa: ['Avlu Yüzme Havuzu', 'Açık Dinlenme Terasları'],
          family_sports: ['Çocuk Oyun Alanı', 'Özel Otopark'],
        },
        plan: {
          plan_name: 'Teslime Yakın Ödeme Planı',
          down_payment_percent: 40,
          installment_months: 30,
          interest_rate: 0,
          reservation_deposit_gbp: 3000,
          notes: '%40 Peşinat ile kalan bakiye 30 ay %0 faiz.',
        },
        metrics: {
          annual_rental_yield_percent: 10.4,
          capital_appreciation_percent: 38,
          short_term_occupancy_percent: 90,
        },
      },
      {
        code: 'ATL-03',
        prefix: '03. Mountain Hill 2 — Alsancak',
        name: 'Mountain Hill 2',
        region: 'Girne',
        sub_region: 'Alsancak Yamaç',
        lat: 35.3398,
        lng: 33.2265,
        tagline: 'Beşparmak eteklerinde kesintisiz Akdeniz panoramasına hakim, özel havuzlu ve geniş bahçeli modern mimari konutlar.',
        status: 'under_construction',
        completion: 'Q3 2027',
        progress: 48,
        total: 44,
        avail: 19,
        opt: 5,
        sold: 20,
        price: 215000,
        cover: '/assets/images/atoll_project_villas.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Kademeli yamaç yerleşimi sayesinde her üniteden kapanmaz deniz manzarası',
          'Özel sonsuzluk havuzu opsiyonlu 2+1 loft ve 3+1 müstakil villa tipleri',
          'Doğal ahşap güneş kırıcılar ve yüksek tavanlı galeri salonlar',
          'Alsancak Milli Parkı ve Necat British College’a 4 dakika mesafe',
        ],
        facilities: {
          beach_marina: ['Camelot & Escape Plajlarına 5 Dakika'],
          wellness_spa: ['Panoramik Seyir Terası', 'Özel Havuz Seçenekleri'],
        },
        plan: {
          plan_name: 'İnşaat Süreci Esnek Plan',
          down_payment_percent: 35,
          installment_months: 48,
          interest_rate: 0,
          reservation_deposit_gbp: 5000,
          notes: '%35 Peşinat, anahtar teslime kadar kademeli %0 faizli ödeme.',
        },
        metrics: {
          annual_rental_yield_percent: 9.2,
          capital_appreciation_percent: 46,
          short_term_occupancy_percent: 82,
        },
      },
      {
        code: 'ATL-04',
        prefix: '04. Olivia Court — Lapta',
        name: 'Olivia Court',
        region: 'Girne',
        sub_region: 'Lapta',
        lat: 35.3412,
        lng: 33.1628,
        tagline: 'Asırlık zeytin ağaçlarının gölgesinde, az katlı butik site konseptiyle aile yaşamına odaklanan huzurlu Akdeniz rezidansları.',
        status: 'ready_to_move',
        completion: 'Teslime Hazır',
        progress: 100,
        total: 36,
        avail: 6,
        opt: 2,
        sold: 28,
        price: 129000,
        cover: '/assets/images/lora_cyprus_villa_twilight_1794568366585.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Hemen taşınmaya ve kira geliri elde etmeye hazır anahtar teslim üniteler',
          'Az katlı 2 bloklu butik yerleşim ve geniş zeytinlik peyzajı',
          'Özel barbekülü çatı terasları ve geniş zemin kat bahçeleri',
        ],
        facilities: {
          wellness_spa: ['Site İçi Yüzme Havuzu', 'Güneşlenme Alanı'],
        },
        plan: {
          plan_name: 'Anahtar Teslim Plan',
          down_payment_percent: 50,
          installment_months: 24,
          interest_rate: 0,
          reservation_deposit_gbp: 3000,
          notes: '%50 Peşinat ile anında anahtar teslim, kalan bakiye 24 ay %0 faiz.',
        },
        metrics: {
          annual_rental_yield_percent: 9.5,
          capital_appreciation_percent: 32,
          short_term_occupancy_percent: 88,
        },
      },
      {
        code: 'ATL-05',
        prefix: '05. Plan B — Girne Batı',
        name: 'Plan B Residences',
        region: 'Girne',
        sub_region: 'Girne Batı Aksı',
        lat: 35.3358,
        lng: 33.2715,
        tagline: 'Minimalist çizgiler, akıllı ev otomasyonu ve yüksek likidite sağlayan şehir & sahil dengesi.',
        status: 'off_plan',
        completion: 'Q4 2027',
        progress: 32,
        total: 58,
        avail: 29,
        opt: 7,
        sold: 22,
        price: 109000,
        cover: '/assets/images/cyprus_launch_banner_1790708092704.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Lansman öncesi özel fiyat avantajı ile yüksek değer artışı potansiyeli',
          'Akıllı ev aydınlatma ve iklimlendirme hazırlığı',
          'Kapalı fitness, kafe-lounge ve elektrikli araç şarj istasyonları',
        ],
        facilities: {
          wellness_spa: ['Sonsuzluk Havuzu', 'Kafe & Co-Working Lounge'],
        },
        plan: {
          plan_name: 'Off-Plan Lansman Avantajı',
          down_payment_percent: 30,
          installment_months: 48,
          interest_rate: 0,
          reservation_deposit_gbp: 3000,
          notes: '%30 Peşinat, 48 ay %0 faizli şirket içi ödeme planı.',
        },
        metrics: {
          annual_rental_yield_percent: 10.2,
          capital_appreciation_percent: 52,
          short_term_occupancy_percent: 85,
        },
      },
      {
        code: 'ATL-06',
        prefix: '06. Jalisu Olive Garden — Lapta',
        name: 'Jalisu Olive Garden',
        region: 'Girne',
        sub_region: 'Lapta Zeytinlik',
        lat: 35.3372,
        lng: 33.1585,
        tagline: 'Doğa ile iç içe bahçeli dubleksler ve çatı teraslı penthouse dairelerle dört mevsim Akdeniz konforu.',
        status: 'under_construction',
        completion: 'Q1 2027',
        progress: 64,
        total: 40,
        avail: 14,
        opt: 3,
        sold: 23,
        price: 154000,
        cover: '/assets/images/lora_virtual_staging_interior_1794568367265.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Özel bahçe kullanımlı 2+1 dubleksler ve panoramik çatı teraslı penthouse’lar',
          'Sürdürülebilir güneş enerjisi destekli sıcak su ve yalıtım sistemi',
          'Lapta kıyı şeridine ve restoranlara 3 dakika mesafe',
        ],
        facilities: {
          wellness_spa: ['Yüzme Havuzu', 'Yürüyüş & Yoga Bahçesi'],
        },
        plan: {
          plan_name: 'Standart Atoll Planı',
          down_payment_percent: 35,
          installment_months: 36,
          interest_rate: 0,
          reservation_deposit_gbp: 4000,
          notes: '%35 Peşinat, 36 ay %0 faiz.',
        },
        metrics: {
          annual_rental_yield_percent: 9.4,
          capital_appreciation_percent: 40,
          short_term_occupancy_percent: 83,
        },
      },
      {
        code: 'ATL-07',
        prefix: '07. Monde Life Villas — Alsancak',
        name: 'Monde Life Villas',
        region: 'Girne',
        sub_region: 'Alsancak',
        lat: 35.3468,
        lng: 33.2310,
        tagline: 'Müstakil arsa paylı, özel havuzlu, yüksek mahremiyetli 3+1 ve 4+1 lüks villa koleksiyonu.',
        status: 'under_construction',
        completion: 'Q3 2026',
        progress: 78,
        total: 18,
        avail: 5,
        opt: 2,
        sold: 11,
        price: 385000,
        cover: '/assets/images/atoll_project_villas.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Her villaya özel 4x8m sonsuzluk havuzu ve müstakil kapalı garaj',
          'Eşdeğer koçan, 240 m² kapalı alan + geniş roof terrace',
          'İtalyan tasarım mutfak, şömine ve akıllı güvenlik sistemi',
        ],
        facilities: {
          wellness_spa: ['Müstakil Özel Havuz', 'Özel Peyzaj Bahçesi'],
        },
        plan: {
          plan_name: 'Özel Villa Ödeme Planı',
          down_payment_percent: 40,
          installment_months: 36,
          interest_rate: 0,
          reservation_deposit_gbp: 10000,
          notes: '%40 Peşinat, kalan tutar 36 ay esnek taksit.',
        },
        metrics: {
          annual_rental_yield_percent: 8.8,
          capital_appreciation_percent: 44,
          short_term_occupancy_percent: 80,
        },
      },
      {
        code: 'ATL-08',
        prefix: '08. Alpino Island — Lapta',
        name: 'Alpino Island',
        region: 'Girne',
        sub_region: 'Lapta Sahil',
        lat: 35.3485,
        lng: 33.1415,
        tagline: 'Ada konseptli peyzaj havuzları, modern loft daireler ve yüksek turizm getirili tatil rezidansı.',
        status: 'off_plan',
        completion: 'Q2 2028',
        progress: 18,
        total: 88,
        avail: 46,
        opt: 9,
        sold: 33,
        price: 89000,
        cover: '/assets/images/atoll_project_park.jpg',
        sketch: '/assets/images/atoll_hero_sketch.jpg',
        specs: [
          'Stüdyo, 1+1 Loft ve 2+1 Bahçe Dubleks seçenekleri',
          'Ada konseptli merkezi lagün havuz, spa, sauna ve restoran',
          'Profesyonel kısa dönem kiralama yönetim paketi (Rental Pool)',
        ],
        facilities: {
          beach_marina: ['Özel Plaj Servisi', 'Lagün Ada Havuzu'],
          wellness_spa: ['Spa, Hamam, Sauna', 'Kapalı Isıtmalı Havuz'],
          gastronomy: ['Pool Bar & Akdeniz Bistro'],
        },
        plan: {
          plan_name: 'Erken Lansman 48 Ay Plan',
          down_payment_percent: 30,
          installment_months: 48,
          interest_rate: 0,
          reservation_deposit_gbp: 2500,
          notes: '%30 Peşinat, 48 ay %0 faizli erken dönem yatırım fırsatı.',
        },
        metrics: {
          annual_rental_yield_percent: 11.2,
          capital_appreciation_percent: 55,
          short_term_occupancy_percent: 88,
        },
      },
    ];

    const ATOLL_STANDARD_TECHNICAL_SECTIONS = [
      {
        code: '01',
        title_tr: 'Taşıyıcı sistem',
        title_en: 'Structural system',
        title_ru: 'Несущая система',
        items_tr: [
          'Betonarme karkas sistem',
          '25 cm dış tuğla duvarlar',
          'Ses yalıtımlı iç tuğla duvarlar',
        ],
        items_en: [
          'Reinforced concrete frame system',
          '25 cm exterior brick walls',
          'Sound-insulated interior brick walls',
        ],
        items_ru: [
          'Монолитный железобетонный каркас',
          'Наружные кирпичные стены 25 см',
          'Звукоизолированные внутренние кирпичные стены',
        ],
      },
      {
        code: '02',
        title_tr: 'Cephe ve yalıtım',
        title_en: 'Facade & insulation',
        title_ru: 'Фасад и теплоизоляция',
        items_tr: [
          'Çatıda ısı ve su yalıtımı',
          'Silikon esaslı dış cephe boyası',
          'PVC doğramalı çift camlı alüminyum pencere ve balkon kapıları',
        ],
        items_en: [
          'Thermal & water insulation on roof terrace',
          'Silicone-based exterior facade coating',
          'Double-glazed aluminum windows & balcony doors with thermal-break frames',
        ],
        items_ru: [
          'Тепло- и гидроизоляция кровли',
          'Фасадная краска на силиконовой основе',
          'Двухкамерные окна и балконные двери с алюминиевым профилем',
        ],
      },
      {
        code: '03',
        title_tr: 'İç mekân ve bitişler',
        title_en: 'Interiors & finishes',
        title_ru: 'Интерьер и отделка',
        items_tr: [
          'Doğal bej mermer merdiven basamakları',
          'İç duvarlarda alçı sıva üzerine üç kat mat plastik boya',
          'Alçı asma tavanlarda plastik boya',
          'Alüminyum ve cam merdiven/balkon korkulukları',
          'Renk seçeneğine sahip MDF veya profilli mutfak dolapları',
          'Paslanmaz çelik evye',
          'TSE belgeli birinci sınıf banyo armatürleri',
          'Çelik giriş kapısı',
          'Amerikan pres iç kapılar',
        ],
        items_en: [
          'Natural beige marble staircase steps',
          'Three coats of matte interior paint over gypsum plaster walls',
          'Gypsum suspended ceiling finishes with matte acoustic coating',
          'Aluminum & tempered glass staircase/balcony balustrades',
          'Custom MDF or profiled kitchen cabinetry with selectable color palette',
          'Brushed stainless-steel kitchen sink & quartz countertop',
          'TSE-certified first-class bathroom fixtures & concealed cisterns',
          'Reinforced steel security entrance door',
          'American press interior doors',
        ],
        items_ru: [
          'Лестничные ступени из натурального бежевого мрамора',
          'Три слоя матовой краски по гипсовой штукатурке на внутренних стенах',
          'Подвесные гипсокартонные потолки с матовым покрытием',
          'Алюминиевые и стеклянные ограждения лестниц и балконов',
          'Кухонные шкафы из МДФ с выбором цветовой палитры',
          'Мойка из нержавеющей стали',
          'Сертифицированная сантехника TSE первого класса',
          'Стальная входная дверь повышенной безопасности',
          'Межкомнатные двери с фрезеровкой',
        ],
      },
      {
        code: '04',
        title_tr: 'Bina sistemleri',
        title_en: 'Building systems',
        title_ru: 'Инженерные системы',
        items_tr: [
          'Tüm odalarda klima ve TV altyapısı',
          'Birinci sınıf TSE belgeli sıhhi tesisat ve elektrik malzemeleri',
          'Hidrofor sistemi',
          'Her konut için bir güneş paneli',
        ],
        items_en: [
          'Multi-split air conditioning & central TV/Fiber infrastructure in all rooms',
          'First-class TSE-certified plumbing & electrical distribution equipment',
          'Pressurized hydrofor water booster system',
          'Dedicated solar hot-water panel for every residence',
        ],
        items_ru: [
          'Разводка под кондиционеры и ТВ/интернет во всех комнатах',
          'Сертифицированные TSE сантехнические и электрические коммуникации',
          'Насосная гидрофорная система водоснабжения',
          'Индивидуальная солнечная панель нагрева воды для каждой квартиры',
        ],
      },
      {
        code: '05',
        title_tr: 'Dış alanlar',
        title_en: 'Exterior spaces',
        title_ru: 'Придомовая территория',
        items_tr: [
          'Teras ve balkonlarda seramik zemin',
          'Alüminyum ve cam korkuluklar',
          'Peyzaj',
          'Dış aydınlatma',
          'Huzur taşı yerleştirmeleri',
        ],
        items_en: [
          'Non-slip ceramic tile flooring on terraces & balconies',
          'Aluminum & laminated glass outdoor railings',
          'Botanical Mediterranean landscape & irrigation architecture',
          'Architectural dusk-to-dawn exterior lighting',
          'Natural stone paved walkways & courtyard plazas',
        ],
        items_ru: [
          'Противоскользящая керамическая плитка на террасах и балконах',
          'Алюминиевые и стеклянные наружные ограждения',
          'Средиземноморский ландшафтный дизайн',
          'Архитектурная наружная подсветка',
          'Мощение дорожек натуральным камнем',
        ],
      },
      {
        code: '06',
        title_tr: 'Garantiler',
        title_en: 'Warranties',
        title_ru: 'Гарантии',
        items_tr: [
          '2 yıl inşaat / işçilik garantisi',
          'Tamamlanmadan itibaren ana taşıyıcı sistem için 5 yıl garanti',
        ],
        items_en: [
          '2-year comprehensive construction & workmanship warranty',
          '5-year primary structural system warranty from completion',
        ],
        items_ru: [
          '2 года гарантии на строительные и отделочные работы',
          '5 лет гарантии на несущий конструктив со дня сдачи',
        ],
      },
    ];

    const buildTechSectionsForProject = (code: string) => {
      const cloned = ATOLL_STANDARD_TECHNICAL_SECTIONS.map((sec) => ({
        ...sec,
        items_tr: [...sec.items_tr],
        items_en: [...sec.items_en],
        items_ru: [...sec.items_ru],
      }));
      if (code === 'ATL-07') {
        cloned[4].items_tr.unshift('Müstakil 4x8m sonsuzluk havuzu ve özel bahçe duvarı');
        cloned[4].items_en.unshift('Private 4x8m infinity swimming pool & perimeter garden wall');
        cloned[4].items_ru.unshift('Частный инфинити-бассейн 4x8 м и приватный сад');
      }
      return cloned;
    };

    const UNIT_DOC_TEMPLATES = [
      { key: '1p1_garden', type: '1+1 Bahçe Katı', gross: 72, net: 60, terrace: 18, mult: 1.0, img: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg' },
      { key: '2p1_seaview', type: '2+1 Deniz Manzaralı', gross: 108, net: 92, terrace: 22, mult: 1.32, img: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg' },
      { key: '2p1_penthouse', type: '2+1 Penthouse + Çatı Terası', gross: 124, net: 96, terrace: 55, mult: 1.58, img: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg' },
      { key: '2p1_duplex', type: '2+1 Bahçe Dubleks', gross: 132, net: 112, terrace: 34, mult: 1.44, img: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg' },
      { key: '3p1_corner', type: '3+1 Köşe Rezidans', gross: 165, net: 142, terrace: 38, mult: 1.85, img: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg' },
      { key: '1p1_loft', type: '1+1 Loft Teraslı', gross: 84, net: 68, terrace: 26, mult: 1.15, img: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg' },
    ];

    const buildUnitTypePdfDocs = (pCode: string, pName: string, startPrice: number) =>
      UNIT_DOC_TEMPLATES.map((ut) => ({
        id: `media_${pCode}_fp_${ut.key}`,
        name: `${pName} — ${ut.type} Kat Planı & Teknik Föy (${ut.gross} m² Brüt).pdf`,
        type: 'masterplan',
        category: 'Kat Planları & Daire Föyleri',
        media_role: 'floorplan',
        unit_type_match: ut.type,
        gross_sqm: ut.gross,
        net_sqm: ut.net,
        terrace_sqm: ut.terrace,
        starting_price: Math.round((Number(startPrice) || 129000) * ut.mult),
        url: ut.img,
        size: '1.8 MB',
      }));

    for (const p of atollProjects) {
      const techSections = buildTechSectionsForProject(p.code);
      const vault = [
        {
          id: `media_${p.code}_ext`,
          name: `${p.name} — 4K Dış Cephe & Masterplan.jpg`,
          type: 'photos',
          category: '4K Görsel & Render Paketi',
          media_role: 'exterior',
          unit_type_match: '__common_area__',
          url: p.cover,
          size: '4.2 MB',
        },
        {
          id: `media_${p.code}_int`,
          name: `${p.name} — İç Mekan & Panoramik Salon.jpg`,
          type: 'photos',
          category: '4K Görsel & Render Paketi',
          media_role: 'interior',
          unit_type_match: '__common_area__',
          url: '/assets/images/lora_virtual_staging_interior_1794568367265.jpg',
          size: '3.4 MB',
        },
        {
          id: `media_${p.code}_price`,
          name: `${p.name} — Genel Proje Fiyat Listesi (GBP) & Ödeme Planı.pdf`,
          type: 'pricelist',
          category: 'Fiyat Listesi & Ödeme Planı',
          media_role: 'document',
          unit_type_match: '__common_area__',
          url: p.cover,
          size: '1.1 MB',
        },
        ...buildUnitTypePdfDocs(p.code, p.name, p.price),
      ];

      const insProj = await pool.query(
        `INSERT INTO developer_projects (
          store_id, project_code, folder_prefix, name, region, sub_region, concept_tagline,
          status, completion_date, construction_progress, total_units, available_units,
          optioned_units, sold_units, starting_price, currency, default_commission_rate,
          cover_image, sketch_image_url, latitude, longitude, architectural_specs, technical_specs_sections, lifestyle_facilities, payment_plan, investment_metrics, media_vault
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'GBP',8,$16,$17,$18,$19,$20::jsonb,$21::jsonb,$22::jsonb,$23::jsonb,$24::jsonb,$25::jsonb)
        RETURNING id`,
        [
          storeId,
          p.code,
          p.prefix,
          p.name,
          p.region,
          p.sub_region,
          p.tagline,
          p.status,
          p.completion,
          p.progress,
          p.total,
          p.avail,
          p.opt,
          p.sold,
          p.price,
          p.cover,
          p.sketch,
          (p as any).lat ?? null,
          (p as any).lng ?? null,
          JSON.stringify(p.specs),
          JSON.stringify(techSections),
          JSON.stringify(p.facilities),
          JSON.stringify(p.plan),
          JSON.stringify(p.metrics),
          JSON.stringify(vault),
        ]
      );

      const projectId = insProj.rows[0]?.id;
      if (projectId) {
        const sampleUnits = [
          { block: 'A Blok', floor: 'Zemin Kat', num: `${p.code}-A01`, type: '1+1 Bahçe Katı', gross: 72, net: 60, terrace: 18, view: 'Havuz & Peyzaj', price: p.price, status: 'available' },
          { block: 'A Blok', floor: '1. Kat', num: `${p.code}-A04`, type: '2+1 Deniz Manzaralı', gross: 108, net: 92, terrace: 22, view: 'Tam Akdeniz Manzarası', price: Math.round(p.price * 1.32), status: 'available' },
          { block: 'A Blok', floor: '2. Kat', num: `${p.code}-A08`, type: '2+1 Penthouse + Çatı Terası', gross: 124, net: 96, terrace: 55, view: '360° Deniz & Dağ', price: Math.round(p.price * 1.58), status: 'optioned' },
          { block: 'B Blok', floor: 'Zemin Kat', num: `${p.code}-B02`, type: '2+1 Bahçe Dubleks', gross: 132, net: 112, terrace: 34, view: 'Havuz & Deniz', price: Math.round(p.price * 1.44), status: 'available' },
          { block: 'B Blok', floor: '1. Kat', num: `${p.code}-B05`, type: '3+1 Köşe Rezidans', gross: 165, net: 142, terrace: 38, view: 'Panoramik Kıyı', price: Math.round(p.price * 1.85), status: 'sold' },
          { block: 'C Blok', floor: '2. Kat', num: `${p.code}-C09`, type: '1+1 Loft Teraslı', gross: 84, net: 68, terrace: 26, view: 'Gün Batımı & Deniz', price: Math.round(p.price * 1.15), status: 'available' },
        ];

        for (const u of sampleUnits) {
          await pool.query(
            `INSERT INTO developer_project_units (
              store_id, project_id, block_name, floor_level, unit_number, unit_type,
              gross_sqm, net_sqm, terrace_sqm, pool_access, view_direction, price, currency, status,
              optioned_by_agency_name, optioned_client_name
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'GBP',$13,$14,$15)`,
            [
              storeId,
              projectId,
              u.block,
              u.floor,
              u.num,
              u.type,
              u.gross,
              u.net,
              u.terrace,
              u.type.includes('Villa') ? 'Özel Havuz' : 'Ortak Resort Havuzu',
              u.view,
              u.price,
              u.status,
              u.status === 'optioned' ? 'Thames Global Property Advisors Ltd.' : null,
              u.status === 'optioned' ? 'James H. (Londra Yatırımcı)' : null,
            ]
          );
        }
      }
    }
  }

  // Repair any legacy broken asset paths on already-seeded projects
  await pool.query(
    `UPDATE developer_projects
     SET cover_image = CASE
       WHEN cover_image LIKE '%cyprus_sunlit_resort_hero_1794578840052%' THEN '/assets/images/lora_cyprus_villa_twilight_1794568366585.jpg'
       WHEN cover_image LIKE '%cyprus_villa_masterplan_1794578840537%' THEN '/assets/images/cyprus_launch_banner_1790708092704.jpg'
       WHEN cover_image LIKE '%cyprus_marina_lifestyle_1794578840217%' THEN '/assets/images/lora_virtual_staging_interior_1794568367265.jpg'
       WHEN cover_image LIKE '%cyprus_penthouse_interior_1794578840887%' THEN '/assets/images/atoll_project_park.jpg'
       ELSE cover_image
     END,
     media_vault = REPLACE(
       REPLACE(
         REPLACE(
           REPLACE(
             COALESCE(media_vault::text, '[]'),
             '/assets/images/cyprus_sunlit_resort_hero_1794578840052.jpg',
             '/assets/images/lora_cyprus_villa_twilight_1794568366585.jpg'
           ),
           '/assets/images/cyprus_villa_masterplan_1794578840537.jpg',
           '/assets/images/cyprus_launch_banner_1790708092704.jpg'
         ),
         '/assets/images/cyprus_marina_lifestyle_1794578840217.jpg',
         '/assets/images/lora_virtual_staging_interior_1794568367265.jpg'
       ),
       '/assets/images/cyprus_penthouse_interior_1794578840887.jpg',
       '/assets/images/lora_virtual_staging_interior_1794568367265.jpg'
     )::jsonb
     WHERE store_id = $1
       AND (cover_image LIKE '%cyprus_%179457884%' OR media_vault::text LIKE '%cyprus_%179457884%')`,
    [storeId]
  );

  // Backfill KKTC coordinates for already-seeded Atoll projects lacking latitude/longitude
  await pool.query(
    `UPDATE developer_projects
     SET latitude = CASE project_code
           WHEN 'ATL-01' THEN 35.3442
           WHEN 'ATL-02' THEN 35.3365
           WHEN 'ATL-03' THEN 35.3398
           WHEN 'ATL-04' THEN 35.3412
           WHEN 'ATL-05' THEN 35.3358
           WHEN 'ATL-06' THEN 35.3372
           WHEN 'ATL-07' THEN 35.3468
           WHEN 'ATL-08' THEN 35.3485
           ELSE 35.3365
         END,
         longitude = CASE project_code
           WHEN 'ATL-01' THEN 33.1495
           WHEN 'ATL-02' THEN 33.2847
           WHEN 'ATL-03' THEN 33.2265
           WHEN 'ATL-04' THEN 33.1628
           WHEN 'ATL-05' THEN 33.2715
           WHEN 'ATL-06' THEN 33.1585
           WHEN 'ATL-07' THEN 33.2310
           WHEN 'ATL-08' THEN 33.1415
           ELSE 33.2800
         END
     WHERE store_id = $1
       AND (latitude IS NULL OR longitude IS NULL)`,
    [storeId]
  );

  // Safe backfill: 6-category technical_specs_sections + unit-type-specific floorplan PDFs for existing Atoll projects
  const BACKFILL_TECH_SECTIONS = [
    {
      code: '01',
      title_tr: 'Taşıyıcı sistem',
      title_en: 'Structural system',
      title_ru: 'Несущая система',
      items_tr: ['Betonarme karkas sistem', '25 cm dış tuğla duvarlar', 'Ses yalıtımlı iç tuğla duvarlar'],
      items_en: ['Reinforced concrete frame system', '25 cm exterior brick walls', 'Sound-insulated interior brick walls'],
      items_ru: ['Монолитный железобетонный каркас', 'Наружные кирпичные стены 25 см', 'Звукоизолированные внутренние кирпичные стены'],
    },
    {
      code: '02',
      title_tr: 'Cephe ve yalıtım',
      title_en: 'Facade & insulation',
      title_ru: 'Фасад и теплоизоляция',
      items_tr: ['Çatıda ısı ve su yalıtımı', 'Silikon esaslı dış cephe boyası', 'PVC doğramalı çift camlı alüminyum pencere ve balkon kapıları'],
      items_en: ['Thermal & water insulation on roof terrace', 'Silicone-based exterior facade coating', 'Double-glazed aluminum windows & balcony doors with thermal-break frames'],
      items_ru: ['Тепло- и гидроизоляция кровли', 'Фасадная краска на силиконовой основе', 'Двухкамерные окна и балконные двери с алюминиевым профилем'],
    },
    {
      code: '03',
      title_tr: 'İç mekân ve bitişler',
      title_en: 'Interiors & finishes',
      title_ru: 'Интерьер и отделка',
      items_tr: [
        'Doğal bej mermer merdiven basamakları',
        'İç duvarlarda alçı sıva üzerine üç kat mat plastik boya',
        'Alçı asma tavanlarda plastik boya',
        'Alüminyum ve cam merdiven/balkon korkulukları',
        'Renk seçeneğine sahip MDF veya profilli mutfak dolapları',
        'Paslanmaz çelik evye',
        'TSE belgeli birinci sınıf banyo armatürleri',
        'Çelik giriş kapısı',
        'Amerikan pres iç kapılar',
      ],
      items_en: [
        'Natural beige marble staircase steps',
        'Three coats of matte interior paint over gypsum plaster walls',
        'Gypsum suspended ceiling finishes with matte acoustic coating',
        'Aluminum & tempered glass staircase/balcony balustrades',
        'Custom MDF or profiled kitchen cabinetry with selectable color palette',
        'Brushed stainless-steel kitchen sink & quartz countertop',
        'TSE-certified first-class bathroom fixtures & concealed cisterns',
        'Reinforced steel security entrance door',
        'American press interior doors',
      ],
      items_ru: [
        'Лестничные ступени из натурального бежевого мрамора',
        'Три слоя матовой краски по гипсовой штукатурке на внутренних стенах',
        'Подвесные гипсокартонные потолки с матовым покрытием',
        'Алюминиевые и стеклянные ограждения лестниц и балконов',
        'Кухонные шкафы из МДФ с выбором цветовой палитры',
        'Мойка из нержавеющей стали',
        'Сертифицированная сантехника TSE первого класса',
        'Стальная входная дверь повышенной безопасности',
        'Межкомнатные двери с фрезеровкой',
      ],
    },
    {
      code: '04',
      title_tr: 'Bina sistemleri',
      title_en: 'Building systems',
      title_ru: 'Инженерные системы',
      items_tr: [
        'Tüm odalarda klima ve TV altyapısı',
        'Birinci sınıf TSE belgeli sıhhi tesisat ve elektrik malzemeleri',
        'Hidrofor sistemi',
        'Her konut için bir güneş paneli',
      ],
      items_en: [
        'Multi-split air conditioning & central TV/Fiber infrastructure in all rooms',
        'First-class TSE-certified plumbing & electrical distribution equipment',
        'Pressurized hydrofor water booster system',
        'Dedicated solar hot-water panel for every residence',
      ],
      items_ru: [
        'Разводка под кондиционеры и ТВ/интернет во всех комнатах',
        'Сертифицированные TSE сантехнические и электрические коммуникации',
        'Насосная гидрофорная система водоснабжения',
        'Индивидуальная солнечная панель нагрева воды для каждой квартиры',
      ],
    },
    {
      code: '05',
      title_tr: 'Dış alanlar',
      title_en: 'Exterior spaces',
      title_ru: 'Придомовая территория',
      items_tr: ['Teras ve balkonlarda seramik zemin', 'Alüminyum ve cam korkuluklar', 'Peyzaj', 'Dış aydınlatma', 'Huzur taşı yerleştirmeleri'],
      items_en: [
        'Non-slip ceramic tile flooring on terraces & balconies',
        'Aluminum & laminated glass outdoor railings',
        'Botanical Mediterranean landscape & irrigation architecture',
        'Architectural dusk-to-dawn exterior lighting',
        'Natural stone paved walkways & courtyard plazas',
      ],
      items_ru: [
        'Противоскользящая керамическая плитка на террасах и балконах',
        'Алюминиевые и стеклянные наружные ограждения',
        'Средиземноморский ландшафтный дизайн',
        'Архитектурная наружная подсветка',
        'Мощение дорожек натуральным камнем',
      ],
    },
    {
      code: '06',
      title_tr: 'Garantiler',
      title_en: 'Warranties',
      title_ru: 'Гарантии',
      items_tr: ['2 yıl inşaat / işçilik garantisi', 'Tamamlanmadan itibaren ana taşıyıcı sistem için 5 yıl garanti'],
      items_en: ['2-year comprehensive construction & workmanship warranty', '5-year primary structural system warranty from completion'],
      items_ru: ['2 года гарантии на строительные и отделочные работы', '5 лет гарантии на несущий конструктив со дня сдачи'],
    },
  ];

  const existingAtollProjects = await pool.query(
    'SELECT id, project_code, name, starting_price, cover_image, technical_specs_sections, media_vault FROM developer_projects WHERE store_id = $1 ORDER BY id ASC',
    [storeId]
  );

  const unitTemplatesForBackfill = [
    { key: '1p1_garden', type: '1+1 Bahçe Katı', gross: 72, net: 60, terrace: 18, mult: 1.0 },
    { key: '2p1_seaview', type: '2+1 Deniz Manzaralı', gross: 108, net: 92, terrace: 22, mult: 1.32 },
    { key: '2p1_penthouse', type: '2+1 Penthouse + Çatı Terası', gross: 124, net: 96, terrace: 55, mult: 1.58 },
    { key: '2p1_duplex', type: '2+1 Bahçe Dubleks', gross: 132, net: 112, terrace: 34, mult: 1.44 },
    { key: '3p1_corner', type: '3+1 Köşe Rezidans', gross: 165, net: 142, terrace: 38, mult: 1.85 },
    { key: '1p1_loft', type: '1+1 Loft Teraslı', gross: 84, net: 68, terrace: 26, mult: 1.15 },
  ];

  for (const row of existingAtollProjects.rows) {
    const curTech = Array.isArray(row.technical_specs_sections) ? row.technical_specs_sections : [];
    const curVault = Array.isArray(row.media_vault) ? row.media_vault : [];
    let needsTech = curTech.length === 0;
    const pCode = String(row.project_code || `ATL-${row.id}`);
    const pName = String(row.name || 'Atoll');
    const basePrice = Number(row.starting_price) || 129000;

    // Normalize generic floorplan item names if present and append unit-type-labeled floorplan PDFs safely
    const normalizedVault = curVault.map((doc: any) => {
      if (doc?.id === `media_${pCode}_price` && String(doc?.name || '').includes('Güncel Canlı Fiyat')) {
        return {
          ...doc,
          name: `${pName} — Genel Proje Fiyat Listesi (GBP) & Ödeme Planı.pdf`,
        };
      }
      return doc;
    });

    const existingUnitMatchedIds = new Set(normalizedVault.map((d: any) => String(d?.id || '')));
    const existingUnitMatchTypes = new Set(
      normalizedVault
        .filter((d: any) => d?.unit_type_match && d.unit_type_match !== '__common_area__')
        .map((d: any) => String(d.unit_type_match))
    );

    const addedDocs: any[] = [];
    for (const ut of unitTemplatesForBackfill) {
      const targetId = `media_${pCode}_fp_${ut.key}`;
      if (!existingUnitMatchedIds.has(targetId) && !existingUnitMatchTypes.has(ut.type)) {
        addedDocs.push({
          id: targetId,
          name: `${pName} — ${ut.type} Kat Planı & Teknik Föy (${ut.gross} m² Brüt).pdf`,
          type: 'masterplan',
          category: 'Kat Planları & Daire Föyleri',
          media_role: 'floorplan',
          unit_type_match: ut.type,
          gross_sqm: ut.gross,
          net_sqm: ut.net,
          terrace_sqm: ut.terrace,
          starting_price: Math.round(basePrice * ut.mult),
          url: '/assets/images/lora_isometric_3d_floorplan_1794568366571.jpg',
          size: '1.8 MB',
        });
      }
    }

    const vaultChanged =
      addedDocs.length > 0 ||
      JSON.stringify(normalizedVault) !== JSON.stringify(curVault);

    if (needsTech || vaultChanged) {
      const nextTech = needsTech
        ? BACKFILL_TECH_SECTIONS.map((s) => {
            const copy = {
              ...s,
              items_tr: [...s.items_tr],
              items_en: [...s.items_en],
              items_ru: [...s.items_ru],
            };
            if (pCode === 'ATL-07' && copy.code === '05') {
              copy.items_tr.unshift('Müstakil 4x8m sonsuzluk havuzu ve özel bahçe duvarı');
              copy.items_en.unshift('Private 4x8m infinity swimming pool & perimeter garden wall');
              copy.items_ru.unshift('Частный инфинити-бассейн 4x8 м и приватный сад');
            }
            return copy;
          })
        : curTech;

      await pool.query(
        'UPDATE developer_projects SET technical_specs_sections = $1::jsonb, media_vault = $2::jsonb WHERE id = $3',
        [JSON.stringify(nextTech), JSON.stringify([...normalizedVault, ...addedDocs]), row.id]
      );
    }
  }

  // 3. Sync Global Agency Pool into Atoll & enrich contract metadata for live demo
  await syncGlobalPoolFn(storeId);
  const agenciesRes = await pool.query(
    'SELECT id, agency_code, broker_name, country, contract_token, contract_status, contract_mode, contract_signed_ip, contract_signature_data FROM developer_b2b_agencies WHERE store_id = $1 ORDER BY id ASC',
    [storeId]
  );
  const demoIps = ['185.44.12.91', '88.241.90.14', '81.149.202.33', '95.165.88.104'];
  for (let i = 0; i < agenciesRes.rows.length; i++) {
    const ag = agenciesRes.rows[i];
    const demoIp = demoIps[i % demoIps.length];
    const safeSigner = String(ag.broker_name || 'Authorized Broker').replace(/[<>&"']/g, '');
    const demoSigSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="72" viewBox="0 0 260 72"><path d="M18 46 C 36 16, 48 56, 68 28 C 82 14, 92 50, 118 34 C 142 20, 168 48, 224 30" fill="none" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round"/><path d="M24 54 Q 130 48 238 56" fill="none" stroke="#B8924A" stroke-width="1.2" opacity="0.75"/><text x="24" y="67" font-family="Georgia, serif" font-style="italic" font-size="11" fill="#334155">${safeSigner}</text></svg>`
    )}`;

    if (!ag.contract_token) {
      const token = `atoll-b2b-${String(ag.agency_code || ag.id).toLowerCase().replace(/[^a-z0-9]/g, '')}-${ag.id}`;
      const langPair =
        String(ag.country || '').toLowerCase().includes('rusya') ? 'TR-RU' :
        String(ag.country || '').toLowerCase().includes('almanya') ? 'TR-DE' :
        String(ag.country || '').toLowerCase().includes('bae') ? 'TR-AR' :
        'TR-EN';
      const isManual = i === 1;
      const isPending = i === 2 || i === 4;
      await pool.query(
        `UPDATE developer_b2b_agencies
         SET contract_token = $1,
             contract_language_pair = $2,
             contract_mode = $3,
             contract_status = $4,
             contract_number = $5,
             contract_valid_until = '2027-12-31',
             contract_signer_name = CASE WHEN $4 = 'signed' THEN broker_name ELSE NULL END,
             contract_signed_at = CASE WHEN $4 = 'signed' THEN COALESCE(contract_signed_at, CURRENT_TIMESTAMP - INTERVAL '12 days') ELSE NULL END,
             contract_signed_ip = CASE WHEN $4 = 'signed' THEN COALESCE(contract_signed_ip, $7) ELSE NULL END,
             contract_signature_data = CASE WHEN $4 = 'signed' THEN COALESCE(contract_signature_data, $8) ELSE NULL END,
             last_meeting_note = CASE WHEN $3 = 'manual_uploaded' AND (last_meeting_note IS NULL OR last_meeting_note = '') THEN 'Girne Merkez Ofis üzerinden ıslak imzalı olarak teslim alındı ve sisteme arşivlendi.' ELSE last_meeting_note END,
             access_enabled = TRUE
         WHERE id = $6`,
        [
          token,
          langPair,
          isManual ? 'manual_uploaded' : 'online_bilingual',
          isPending ? 'pending' : 'signed',
          `ATL-B2B-2026-${String(100 + i)}`,
          ag.id,
          demoIp,
          demoSigSvg,
        ]
      );
    } else if (ag.contract_status === 'signed' && (!ag.contract_signed_ip || !ag.contract_signature_data)) {
      await pool.query(
        `UPDATE developer_b2b_agencies
         SET contract_signed_ip = COALESCE(contract_signed_ip, $1),
             contract_signature_data = COALESCE(contract_signature_data, $2),
             last_meeting_note = CASE WHEN contract_mode = 'manual_uploaded' AND (last_meeting_note IS NULL OR last_meeting_note = '') THEN 'Girne Merkez Ofis üzerinden ıslak imzalı olarak teslim alındı ve sisteme arşivlendi.' ELSE last_meeting_note END
         WHERE id = $3`,
        [demoIp, demoSigSvg, ag.id]
      );
    }
  }

  // 4. Seed Internal Staff
  const staffCheck = await pool.query('SELECT COUNT(*)::INT as cnt FROM developer_internal_staff WHERE store_id = $1', [storeId]);
  if (staffCheck.rows[0].cnt === 0) {
    const staff = [
      { name: 'B2B Satış Direktörü', title: 'Global Acente & Sözleşme Direktörü', dept: 'B2B Satış', email: 'b2b@atolldevelopment.com', phone: '+90 548 870 10 01', regions: 'KKTC, Türkiye, Avrupa, CIS' },
      { name: 'Uluslararası Masa Yöneticisi', title: 'UK & DACH Partner Yöneticisi', dept: 'Yurt Dışı Satış', email: 'uk.dach@atolldevelopment.com', phone: '+90 548 870 10 02', regions: 'İngiltere, Almanya, İskandinavya' },
      { name: 'Proje Stok & Hukuk Sorumlusu', title: 'Sözleşme & Stok Koordinatörü', dept: 'Hukuk & Operasyon', email: 'legal@atolldevelopment.com', phone: '+90 548 870 10 03', regions: 'Girne Merkez Ofis' },
    ];
    for (const s of staff) {
      await pool.query(
        `INSERT INTO developer_internal_staff (store_id, full_name, title_role, department, email, phone, assigned_regions, active_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE)`,
        [storeId, s.name, s.title, s.dept, s.email, s.phone, s.regions]
      );
    }
  }

  // 5. Seed Live Agency Activity Audit Logs (so developer sees real audit trail immediately)
  const logsCheck = await pool.query('SELECT COUNT(*)::INT as cnt FROM developer_agency_activity_logs WHERE store_id = $1', [storeId]);
  if (logsCheck.rows[0].cnt === 0 && agenciesRes.rows.length > 0) {
    const firstAgencies = await pool.query('SELECT id, company_name FROM developer_b2b_agencies WHERE store_id = $1 ORDER BY id ASC LIMIT 5', [storeId]);
    const sampleLogs = [
      { idx: 0, action: 'pricelist_download', proj: 'Atoll Rain', unit: 'Tüm Müsait Liste', detail: 'Güncel GBP fiyat ve ödeme tablosunu B2B Portal üzerinden PDF olarak indirdi.', ip: '185.44.12.91' },
      { idx: 1, action: 'contract_signed', proj: 'Genel Portföy', unit: 'ATL-B2B-2026-101', detail: 'Islak imzalı manuel acente sözleşmesi yönetici tarafından PDF olarak sisteme arşivlendi.', ip: '88.241.90.14' },
      { idx: 2, action: 'media_download', proj: 'Mountain Hill 2', unit: 'ATL-03-A04', detail: '4K dış cephe render + 3B kat planı paketini WhatsApp müşteri sunumu için indirdi.', ip: '81.149.202.33' },
      { idx: 3, action: 'option_requested', proj: 'Atoll Park', unit: 'ATL-02-A08', detail: '72 saatlik ünite opsiyon talebi ve müşteri zimmetleme kaydı oluşturdu.', ip: '95.165.88.104' },
      { idx: 0, action: 'login', proj: 'B2B Veri Odası', unit: 'Portal Girişi', detail: 'Doğrulanmış acente kodu ile Canlı Veri Odasına oturum açtı.', ip: '185.44.12.91' },
    ];
    for (const l of sampleLogs) {
      const ag = firstAgencies.rows[l.idx % firstAgencies.rows.length];
      if (!ag) continue;
      await pool.query(
        `INSERT INTO developer_agency_activity_logs (store_id, agency_id, agency_name, action_type, project_name, unit_label, detail, ip_address)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [storeId, ag.id, ag.company_name, l.action, l.proj, l.unit, l.detail, l.ip]
      );
    }
  }

  // 6. Seed Sample Lead Protection & Option Requests
  const reqCheck = await pool.query('SELECT COUNT(*)::INT as cnt FROM developer_b2b_requests WHERE store_id = $1', [storeId]);
  if (reqCheck.rows[0].cnt === 0) {
    const sampleReqs = [
      { agency: 'Thames Global Property Advisors Ltd.', country: 'İngiltere (UK)', type: 'unit_option', proj: 'Atoll Rain', unit: 'ATL-01-A08', inv: 'James Harrison', nat: 'İngiltere', phone: '+44 7700 *** 412', budget: 219000, status: 'pending', note: '72 saatlik opsiyon talebi — müşteri haftaya Girne’ye geliyor.' },
      { agency: 'Eurasia Prime Overseas Realty', country: 'Rusya & CIS', type: 'lead_protection', proj: 'Mountain Hill 2', unit: 'ATL-03-B02', inv: 'Aleksey Sokolov', nat: 'Rusya', phone: '+7 916 *** 8840', budget: 310000, status: 'approved', note: '60 gün müşteri zimmetleme koruması onaylandı.' },
      { agency: 'Rheinland Mediterranean Invest GmbH', country: 'Almanya (DACH)', type: 'lead_protection', proj: 'Monde Life Villas', unit: 'ATL-07-A04', inv: 'Katrin Weber', nat: 'Almanya', phone: '+49 172 *** 910', budget: 440000, status: 'pending', note: 'Münih yatırımcı sunumu sonrası 3+1 müstakil villa ilgisi.' },
    ];
    for (const r of sampleReqs) {
      await pool.query(
        `INSERT INTO developer_b2b_requests (
          store_id, agency_name, agency_country, request_type, project_name, unit_code,
          investor_name, investor_nationality, investor_phone_masked, budget_gbp, notes, status,
          protection_expires_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, CURRENT_TIMESTAMP + INTERVAL '60 days')`,
        [storeId, r.agency, r.country, r.type, r.proj, r.unit, r.inv, r.nat, r.phone, r.budget, r.note, r.status]
      );
    }
  }
}
