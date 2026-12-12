export const AUTO_STAGES = [
  'Yeni Talep / Aday',
  'Görüşme / Analiz',
  'Test Sürüşü & Ekspertiz',
  'Teklif & Pazarlık',
  'Satış Tamamlandı / Kapandı'
];

export const RE_STAGES = [
  'Yeni Talep / Aday',
  'Görüşme / Analiz',
  'Yer Gösterme / Sunum',
  'Teklif / Sözleşme',
  'Kazanıldı'
];

export const isAutomotiveMatching = (deal: any): boolean => {
  if (deal.sector === 'automotive') return true;
  if (deal.sector === 'real_estate') return false;
  // Strict keyword detection: exclude all real estate patterns
  const rePattern = /dükkan|dukkan|villa|daire|arsa|konut|gayrimenkul|emlak|tapu|bina|yer gösterme|sunum|karaoğlanoğlu|karaoglanoglu|girne|lefkoşa|mağusa|iskele|etiler|sarıyer|kadıköy|gbp/i;
  const text = `${deal.title || ''} ${deal.description || ''} ${deal.stage || ''}`;
  return !rePattern.test(text);
};

export const isRealEstateMatching = (deal: any): boolean => {
  if (deal.sector === 'real_estate') return true;
  if (deal.sector === 'automotive') return false;
  // Strict keyword detection: exclude all automotive patterns
  const autoPattern = /araç|arac|otomobil|sedan|suv|panelvan|galeri|kilometre|\bkm\b|ekspertiz|motorlu|test sürüşü/i;
  const text = `${deal.title || ''} ${deal.description || ''} ${deal.stage || ''}`;
  return !autoPattern.test(text);
};

export const getSectorDefaultDeals = (isAuto: boolean, sid?: number) => {
  if (isAuto) {
    return [
      {
        id: 'd_auto_1',
        title: '2023 Mercedes-Benz S400d AMG Executive Talebi (Levent K.)',
        description: 'Düşük kilometreli, hatasız boyasız, Burmester ses sistemli makam aracı arayışı. Takas + Nakit ödeme.',
        agent_name: 'Kaan Soylu',
        budget: '£115,000 Bütçe',
        stage: 'Test Sürüşü & Ekspertiz',
        sector: 'automotive',
        store_id: sid
      },
      {
        id: 'd_auto_2',
        title: 'Range Rover Sport D300 Dynamic SE Siparişi (Cemre A.)',
        description: 'Panoramik cam tavanlı, 2023 model SUV için ekspertiz raporu paylaşıldı, kapora sözleşmesi aşamasında.',
        agent_name: 'Merve Aydın',
        budget: '£125,000 Bütçe',
        stage: 'Teklif & Pazarlık',
        sector: 'automotive',
        store_id: sid
      },
      {
        id: 'd_auto_3',
        title: 'Porsche Taycan 4S Performance Plus (Barış T.)',
        description: 'Elektrikli spor sedan için batarya SOH sağlık raporu ve gümrük evrakları onaylandı.',
        agent_name: 'Bora Tekin',
        budget: '£98,000 Bütçe',
        stage: 'Görüşme / Analiz',
        sector: 'automotive',
        store_id: sid
      },
      {
        id: 'd_auto_4',
        title: 'Kurumsal Filo 3 Adet SUV / Pickup Alımı (Kıbrıs Lojistik A.Ş.)',
        description: 'Şirket üst düzey yöneticileri için 2 adet SUV ve 1 adet 4x4 Pickup paket teklifi sunuldu.',
        agent_name: 'Kaan Soylu',
        budget: '£155,000 Bütçe',
        stage: 'Yeni Talep / Aday',
        sector: 'automotive',
        store_id: sid
      },
      {
        id: 'd_auto_5',
        title: 'BMW 520i M Sport Carbon Edition Satışı (Serhat D.)',
        description: 'Peşin ödeme ve devir işlemleri tamamlandı, seyrüsefer ve kasko poliçesi teslim edildi.',
        agent_name: 'Merve Aydın',
        budget: '£58,000 Bütçe',
        stage: 'Satış Tamamlandı / Kapandı',
        sector: 'automotive',
        store_id: sid
      }
    ];
  }
  return [
    {
      id: 'd_re_1',
      title: 'Bellapais Deniz Manzaralı Villa Talebi (Michael Harrison)',
      description: '4+1 müstakil havuzlu villa arayışı. İngiltere merkezli yatırımcı, peşin ödeme yapacak.',
      agent_name: 'Emre Can Polat',
      budget: '£485,000 Bütçe',
      stage: 'Yeni Talep / Aday',
      sector: 'real_estate',
      store_id: sid
    },
    {
      id: 'd_re_2',
      title: 'Alsancak 2+1 Daire Keşif & Kredi Görüşmesi (Ahmet Demir)',
      description: 'Escape plajı bölgesindeki ortak havuzlu daire için banka ekspertiz aşamasında.',
      agent_name: 'Selin Karahan',
      budget: '£135,000 Bütçe',
      stage: 'Görüşme / Analiz',
      sector: 'real_estate',
      store_id: sid
    },
    {
      id: 'd_re_3',
      title: 'Dereboyu Cadde Mağazası Ticari Yatırım (Dr. Hakan Öztürk)',
      description: '5 yıllık kurumsal kiracılı mağaza için £280,000 nakit teklif sunuldu. Pazarlık sürüyor.',
      agent_name: 'Barış Yılmaz',
      budget: '£290,000 Bütçe',
      stage: 'Teklif & Pazarlık',
      sector: 'real_estate',
      store_id: sid
    },
    {
      id: 'd_re_4',
      title: 'Long Beach Penthouse Kapora & Sözleşme (Elena Rostova)',
      description: '£10,000 kapora tahsil edildi, satış sözleşmesi ve vekaletname hazırlandı.',
      agent_name: 'Selin Karahan',
      budget: '£245,000 Bütçe',
      stage: 'Kapora & Sözleşme',
      sector: 'real_estate',
      store_id: sid
    },
    {
      id: 'd_re_5',
      title: 'Çatalköy Arsa Tek Yetki Satış Başarısı (Turgut Ceylan)',
      description: '850 m² villa parseli için tek yetkili aracılık sözleşmesi imzalandı ve portföye alındı.',
      agent_name: 'Barış Yılmaz',
      budget: '£165,000 Bütçe',
      stage: 'Tapu Devri / Başarılı',
      sector: 'real_estate',
      store_id: sid
    }
  ];
};

export const loadIsolatedDeals = (isAuto: boolean, sid?: number, key?: string) => {
  const effectiveKey = key || (isAuto ? `autolp_crm_deals_${sid || 'default'}` : `restatelp_crm_deals_${sid || 'default'}`);
  const stored = localStorage.getItem(effectiveKey);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const filtered = parsed.filter(d => isAuto ? isAutomotiveMatching(d) : isRealEstateMatching(d));
        if (filtered.length > 0) return filtered;
      }
    } catch (e) {
      console.error(e);
    }
  }

  // Check legacy unisolated key if it exists, strictly filter out opposite sector items
  const legacyStored = localStorage.getItem('lookprice_crm_deals');
  if (legacyStored) {
    try {
      const parsedLegacy = JSON.parse(legacyStored);
      if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
        const matching = parsedLegacy.filter(d => isAuto ? isAutomotiveMatching(d) : isRealEstateMatching(d));
        if (matching.length > 0) {
          const stamped = matching.map(d => ({ ...d, sector: isAuto ? 'automotive' : 'real_estate', store_id: sid }));
          localStorage.setItem(effectiveKey, JSON.stringify(stamped));
          return stamped;
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  const defaults = getSectorDefaultDeals(isAuto, sid);
  localStorage.setItem(effectiveKey, JSON.stringify(defaults));
  return defaults;
};
