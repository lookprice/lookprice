import type {
  MarketingSectorKey,
  MarketingToneKey,
  SectorMarketingConfig
} from './marketingTypes';

export const MARKETING_CAMPAIGNS_STORAGE_KEY = 'lookprice_superadmin_marketing_campaigns_v2';

export const SECTOR_CONFIGS: Record<MarketingSectorKey, SectorMarketingConfig> = {
  shoplp: {
    key: 'shoplp',
    name: 'Perakende & Mağazacılık (ShopLP)',
    productBrand: 'ShopLP Cloud Retail & E-Ticaret',
    shortLabel: 'Perakende & E-Mağaza',
    demoSlug: 'shoplp-demo',
    webLpDemoSlug: 'weblp-demo',
    demoStoreTitle: 'ShopLP Çok Şubeli Perakende & E-Mağaza Vitrini',
    heroKicker: 'KURUMSAL WEB SİTENİZ HAZIR — KONTROL TAMAMEN SİZDE',
    heroHeadline: 'Kurumsal Web Sitenizi Hazırladık. Kendi Panelinizden Kişiselleştirin ve Anında Yayına Alın.',
    heroSubheadline: 'Size özel kurguladığımız modern e-mağaza ve kurumsal web vitrininizi dakikalar içinde logonuz, kurumsal renkleriniz ve kendi alan adınızla kişiselleştirerek teslim alabilirsiniz.',
    websiteHookTitle: 'Web Siteniz İçin Size Ulaştık: Kurumsal Vitrininiz Teslime Hazır',
    websiteHookDescription: 'Ajans beklemeye veya teknik kod bilgisine ihtiyaç duymadan; size özel hazırladığımız kurumsal web sitenizi yönetim panelinizden kendi marka kimliğinize göre saniyeler içinde şekillendirebilirsiniz.',
    customizationSteps: [
      {
        stepNumber: '01',
        title: 'Marka Kimliği, Logo ve Kurumsal Renk Seçimi',
        desc: 'Yönetim panelinizden logonuzu yükleyin, kurumsal renk paletinizi, yazı karakterinizi ve ana sayfa vitrin bloklarınızı tek tıkla kendi zevkinize göre belirleyin.'
      },
      {
        stepNumber: '02',
        title: 'Canlı Ürün Vitrini & Çoklu Dil (TR / EN / EL)',
        desc: 'Panelinize eklediğiniz veya fiyatını güncellediğiniz her ürün, kategori ve kampanya bannerı hiçbir ek işlem gerektirmeden web sitenizde anında canlı yayına girer.'
      },
      {
        stepNumber: '03',
        title: 'Kendi Alan Adınız (Domain) & Kurumsal Sayfalar',
        desc: 'Sitenizi kendi kurumsal alan adınızla (firmaadiniz.com) yayınlayın; Hakkımızda, Şube Lokasyonlarımız ve İletişim sayfalarınızı dilediğiniz an güncelleyin.'
      }
    ],
    sweetenerLead: 'Peki Web Sitenizin Arkasında Nasıl Bir Güç Var? Geleneksel masaüstü yazılımların aksine, web sitenizle aynı panelde çalışan ShopLP ile tüm şubelerinizi, pazaryerlerinizi ve ön muhasebenizi tek merkezden yönetebilirsiniz:',
    painPointSummary: 'Şubeler arası kopuk masaüstü programları, manuel stok takibi ve pazaryerlerinde tek tek ürün/fiyat güncelleme zahmetini tamamen ortadan kaldırır.',
    valuePillars: [
      {
        code: '01',
        title: 'Çok Şubeli Canlı Stok & Barkodlu Hızlı POS',
        desc: 'Tüm şubelerinizin kasa satışlarını, depo bakiyelerini ve şubeler arası barkodlu ürün transferlerini tek bir bulut ekrandan saniyesi saniyesine izleyin.'
      },
      {
        code: '02',
        title: '5 Büyük Pazaryeri & İlan Hata Teşhis Merkezi',
        desc: 'Trendyol, Hepsiburada, N11, Amazon ve Pazarama mağazalarınıza tek tıkla ürün gönderin; reddedilen ilanların sebebini (görsel, barkod, kategori) net olarak görün.'
      },
      {
        code: '03',
        title: 'Resmi e-Fatura & e-Arşiv Entegrasyonu',
        desc: 'GİB mükellef sorgulama, alış/satış e-Fatura ve e-Arşiv süreçlerinizi döviz karşılıkları ve otomatik KDV gruplamasıyla doğrudan panelinizden kesin.'
      },
      {
        code: '04',
        title: 'TCMB Dövizli Cari Hesap & WhatsApp Mutabakat',
        desc: 'Toptancı ve müşteri bakiyelerinizi güncel TCMB döviz kurlarıyla takip edin; tek tıkla PDF hesap ekstresi ve WhatsApp üzerinden dijital mutabakat gönderin.'
      },
      {
        code: '05',
        title: 'Ürünlerden Tek Tıkla Sosyal Medya & Slayt Stüdyosu',
        desc: 'Stoktaki ürünlerinizin fotoğraflarından saniyeler içinde kurumsal fiyat etiketli Instagram postları ve çok sahneli Reels slayt videoları oluşturun.'
      },
      {
        code: '06',
        title: 'Web Siteniz ve Kasanız Arasında Sıfır Fark',
        desc: 'Mağaza kasanızda satılan bir ürünün stoğu aynı saniyede kurumsal web sitenizden ve bağlı pazaryerlerinizden otomatik olarak düşer.'
      }
    ],
    brochureTagline: 'Kurumsal Web Siteniz + Çok Şubeli Perakende, POS, Pazaryeri ve e-Fatura Yönetimi Tek Panelde.',
    accentHex: '#2563eb',
    secondaryHex: '#0284c7',
    defaultLoginEmail: 'demo@shoplp.com',
    defaultLoginPass: '123456'
  },
  horecalp: {
    key: 'horecalp',
    name: 'Restoran, Kafe & Otel (HoReCaLP)',
    productBrand: 'HoReCaLP Cloud Gastronomy & Hospitality',
    shortLabel: 'Restoran, Kafe & Otel',
    demoSlug: 'horecalp-demo',
    webLpDemoSlug: 'weblp-demo',
    demoStoreTitle: 'HoReCaLP Dijital QR Menü, Adisyon & Mutfak Vitrini',
    heroKicker: 'KURUMSAL WEB SİTENİZ VE QR MENÜNÜZ HAZIR — KONTROL SİZDE',
    heroHeadline: 'Mekanınızın Kurumsal Web Sitesi ve Dijital QR Menüsü Hazır. Kendi Panelinizden Kişiselleştirin.',
    heroSubheadline: 'Restoran, kafe veya oteliniz için hazırladığımız modern web sitesini ve çok dilli temassız QR menüyü kendi logonuz, renkleriniz ve menü fotoğraflarınızla dakikalar içinde yayına alın.',
    websiteHookTitle: 'Web Siteniz ve Dijital Menünüz İçin Size Ulaştık: Teslime Hazır',
    websiteHookDescription: 'Matbaa baskı maliyetlerine veya dışarıdan ajans desteğine bağımlı kalmadan; mekanınızın kurumsal web sitesini ve masalardaki QR menüsünü kendi yönetim panelinizden anlık olarak yönetebilirsiniz.',
    customizationSteps: [
      {
        stepNumber: '01',
        title: 'Mekan Kimliğine Uygun Tasarım & Renk Kişiselleştirme',
        desc: 'Logonuzu, mekan atmosferinizi yansıtan kapak görsellerini ve kurumsal renk paletinizi seçerek web sitenizi ve dijital menünüzü kendi tarzınıza göre uyarlayın.'
      },
      {
        stepNumber: '02',
        title: 'Anlık Fiyat, Porsiyon & Çoklu Dil (TR / EN / EL)',
        desc: 'Panelden değiştirdiğiniz her yemek fiyatı, yeni eklenen ürünler veya tükenen kalemler aynı saniyede web sitenizde ve masalardaki QR menüde (Türkçe, İngilizce, Yunanca) güncellenir.'
      },
      {
        stepNumber: '03',
        title: 'Özel Alan Adı (Domain) & Şube/İletişim Bilgileri',
        desc: 'Mekanınızın kendi alan adıyla (mekanadiniz.com) yayına çıkın; çalışma saatlerinizi, konum haritanızı ve şube iletişim bilgilerinizi tek tıkla düzenleyin.'
      }
    ],
    sweetenerLead: 'Sadece Bir Web Sitesi ve QR Menü Değil! Web sitenizi yönettiğiniz aynı panel üzerinden tüm şubelerinizin masa adisyonunu, mutfak ekranlarını ve kasa raporlarını da uçtan uca yönetebilirsiniz:',
    painPointSummary: 'Yüksek yıllık lisanslı hantal adisyon cihazlarını, kağıt adisyon karmaşasını ve şubedeki bilgisayara bağımlı kalma zorunluluğunu ortadan kaldırır.',
    valuePillars: [
      {
        code: '01',
        title: 'Hızlı POS & Gelişmiş Masa / Adisyon Yönetimi',
        desc: 'Bahçe, teras ve salon masa planlarınızı oluşturun; masa birleştirme, masa taşıma, ikram ve Alman usulü (ürün bazlı veya tutar bazlı) hesap bölmeyi tek dokunuşla yapın.'
      },
      {
        code: '02',
        title: 'Dijital Mutfak & Bar Hazırlık Ekranı (KDS)',
        desc: 'Garsonun veya müşterinin girdiği siparişler porsiyon ve pişirme notlarıyla birlikte anında mutfak ve bar ekranlarına düşer; hazırlanan ürünler saniyesiyle takip edilir.'
      },
      {
        code: '03',
        title: 'Çok Şubeli Canlı Ciro & Gün Sonu Z Raporu',
        desc: 'Mekanda olmasanız bile cep telefonunuzdan hangi şubede kaç masa açık, anlık kasa cirosu ne kadar ve en çok hangi ürünler satılıyor canlı olarak izleyin.'
      },
      {
        code: '04',
        title: 'Gıda Stok, Tedarikçi Cari & Resmi e-Fatura',
        desc: 'Mutfak sarf malzemelerinizi, içecek stoklarınızı, tedarikçi alış faturalarınızı ve cari hesap bakiyelerinizi aynı bulut panelden eksiksiz kontrol edin.'
      },
      {
        code: '05',
        title: 'Otel & Konaklama Folyo Modülü (İsteğe Bağlı)',
        desc: 'Butik otel veya hibrit tesis işletiyorsanız; oda rezervasyonlarını, konaklama folyolarını ve restoran adisyonlarını tek bir entegre yapıda birleştirin.'
      },
      {
        code: '06',
        title: 'Sosyal Medya Menü & Kampanya Afiş Stüdyosu',
        desc: 'Günün menüsünü, yeni kokteyllerinizi veya hafta sonu etkinliklerinizi ürün fotoğraflarınızdan saniyeler içinde kurumsal sosyal medya afişine dönüştürün.'
      }
    ],
    brochureTagline: 'Kurumsal Web Siteniz + Çok Dilli QR Menü, Hızlı Adisyon, Mutfak Ekranı ve Şube Yönetimi.',
    accentHex: '#2563eb',
    secondaryHex: '#0284c7',
    defaultLoginEmail: 'demo@horecalp.com',
    defaultLoginPass: '123456'
  },
  restatelp: {
    key: 'restatelp',
    name: 'Gayrimenkul & Emlak Ofisleri (REstateLP)',
    productBrand: 'REstateLP Prestij Emlak & Portföy CRM',
    shortLabel: 'Gayrimenkul & Emlak',
    demoSlug: 'emlak-demo',
    webLpDemoSlug: 'weblp-demo',
    demoStoreTitle: 'REstateLP Haritalı İlan Vitrini & Emlak CRM Sistemi',
    heroKicker: 'PRESTİJLİ EMLAK WEB SİTENİZ HAZIR — KENDİ PANELİNİZDEN YÖNETİN',
    heroHeadline: 'Emlak Ofisinizin Kurumsal Web Sitesi ve Haritalı Portföy Vitrini Hazır.',
    heroSubheadline: 'Sadece seri ilan portallarına bağımlı kalmayın; kendi logonuz, kurumsal kimliğiniz ve kendi alan adınızla çalışan tam ekran haritalı (IDX) emlak web sitenizi hemen kişiselleştirin.',
    websiteHookTitle: 'Kurumsal Emlak Web Siteniz İçin Size Ulaştık: Teslime Hazır',
    websiteHookDescription: 'Ofisinizin prestijini yansıtan, yatırımcıların harita ve gelişmiş filtrelerle portföylerinizi inceleyebileceği kurumsal web sitenizi kendi yönetim panelinizden kolayca özelleştirebilirsiniz.',
    customizationSteps: [
      {
        stepNumber: '01',
        title: 'Kurumsal Ofis Kimliği, Logo & Vitrin Şablonu',
        desc: 'Emlak ofisinizin logosunu, kurumsal renklerini, üst başlık (header) tasarımını ve danışman kadronuzun profillerini yönetim panelinizden dakikalar içinde tanımlayın.'
      },
      {
        stepNumber: '02',
        title: 'KKTC & Türkiye Uyumlu Gelişmiş İlan Filtreleri',
        desc: 'Panelinize girdiğiniz her gayrimenkul; Koçan/Tapu türü (Eşdeğer, Türk Koçanlı, Tahsis), İmar durumu, KAKS, Trafo, KDV ve Sterlin/Döviz fiyatıyla web sitenizde anında yayınlanır.'
      },
      {
        stepNumber: '03',
        title: 'Tam Ekran İnteraktif Harita (IDX) & Özel Domain',
        desc: 'Kendi alan adınızla (emlakofisiniz.com) yayınlanan sitenizde müşterileriniz ilanlarınızı uydu ve sokak haritası üzerinde konumlarıyla birlikte interaktif olarak keşfeder.'
      }
    ],
    sweetenerLead: 'Web Sitenizin Arkasındaki Tam Donanımlı Emlak CRM Gücü: Sitenizi yönettiğiniz panel, aynı zamanda tüm şubelerinizin ve danışmanlarınızın saha operasyonunu dijitalleştiren eksiksiz bir gayrimenkul yönetim merkezidir:',
    painPointSummary: 'Dağınık WhatsApp gruplarında kaybolan portföy bilgilerini, kağıt yer gösterme belgelerini ve manuel vitrin afişi hazırlama zahmetini bitirir.',
    valuePillars: [
      {
        code: '01',
        title: 'Çok Şubeli Portföy Havuzu & Danışman Yetkilendirme',
        desc: 'Ofislerinizdeki tüm satılık/kiralık portföyleri, mülk sahibi özel notlarını ve danışman prim/performans dağılımlarını güvenli bulut ortamında yönetin.'
      },
      {
        code: '02',
        title: 'Biyometrik Dijital İmzalı Yer Gösterme & Sözleşmeler',
        desc: 'Sahada tablet veya telefondan Yer Gösterme Belgesi, Kira Kontratı ve Satış Sözleşmesi oluşturun; müşterinizden ekrana dokunarak dijital imza alın.'
      },
      {
        code: '03',
        title: 'Tek Tıkla Standart A4 Cam Vitrini & PDF Katalog',
        desc: 'İlanınızdan tek tuşla ofis camınıza asmaya hazır, QR kodlu ve kurumsal logolu standart A4 dikey vitrin posteri veya müşteriye özel PDF sunum dosyası üretin.'
      },
      {
        code: '04',
        title: 'Alıcı Talep Havuzu & Otomatik Eşleştirme Radarı',
        desc: 'Bütçe, bölge ve oda kriterlerini kaydettiğiniz yatırımcı taleplerini yeni giren portföylerinizle otomatik eşleştirerek satış hızınızı ikiye katlayın.'
      },
      {
        code: '05',
        title: 'Kopyala-Yapıştır Hazır Sosyal Medya & Slayt Stüdyosu',
        desc: 'İlan fotoğraflarınızdan kurumsal fiyat bantlı Instagram görselleri, çok sahneli slayt videoları ve tüm teknik detayları içeren hazır paylaşım metinleri üretin.'
      },
      {
        code: '06',
        title: 'Çoklu Döviz (GBP / EUR / USD / TRY) & Çoklu Dil',
        desc: 'Yurt dışı yatırımcılar için hem web sitenizi çok dilli kullanın hem de Sterlin, Euro, Dolar ve TL bazlı portföy fiyatlamasını sıfır kur hatasıyla yönetin.'
      }
    ],
    brochureTagline: 'Kurumsal Haritalı Emlak Web Siteniz + Portföy CRM, Dijital Sözleşme ve A4 Vitrin Stüdyosu.',
    accentHex: '#2563eb',
    secondaryHex: '#0284c7',
    defaultLoginEmail: 'demo@restatelp.com',
    defaultLoginPass: '123456'
  },
  autolp: {
    key: 'autolp',
    name: 'Oto Galeri & Motorlu Araçlar (AutoLP)',
    productBrand: 'AutoLP Dijital Showroom & Galeri Yönetim Sistemi',
    shortLabel: 'Oto Galeri & Otomotiv',
    demoSlug: 'oto-demo',
    webLpDemoSlug: 'weblp-demo',
    demoStoreTitle: 'AutoLP Dijital Oto Showroom & Galeri Yönetim Vitrini',
    heroKicker: 'DİJİTAL OTO SHOWROOM WEB SİTENİZ HAZIR — KONTROL SİZDE',
    heroHeadline: 'Galerinizin Kurumsal Web Sitesi ve Dijital Araç Showroomu Hazır.',
    heroSubheadline: 'Araç portföyünüzü kendi marka çatınız altında sergileyebileceğiniz, ekspertiz ve teknik donanım filtreli kurumsal oto galeri web sitenizi kendi panelinizden kişiselleştirerek hemen yayına alın.',
    websiteHookTitle: 'Kurumsal Galeri Web Siteniz İçin Size Ulaştık: Teslime Hazır',
    websiteHookDescription: 'Müşterilerinize güven veren, tüm araç envanterinizi detaylı teknik özellikleri ve yüksek çözünürlüklü galerisiyle sunan kurumsal web sitenizi dakikalar içinde kendi kimliğinize uyarlayabilirsiniz.',
    customizationSteps: [
      {
        stepNumber: '01',
        title: 'Showroom Marka Kimliği, Logo & Tema Ayarları',
        desc: 'Galerinizin logosunu, kurumsal renklerini, vitrin düzenini ve iletişim kanallarını yönetim panelinizden hiçbir teknik destek almadan kolayca belirleyin.'
      },
      {
        stepNumber: '02',
        title: 'Anlık Araç Envanteri & Ekspertiz Gösterimi',
        desc: 'Panelinize eklediğiniz her aracın marka, model, yıl, kilometre, yakıt, vites, ekspertiz durumu ve döviz/TL fiyatı web sitenizde anında canlı vitrine çıkar.'
      },
      {
        stepNumber: '03',
        title: 'Kendi Alan Adınız (Domain) & WhatsApp Hızlı Teklif',
        desc: 'Kendi alan adınızla (galeriadiniz.com) çalışan web siteniz üzerinden müşterileriniz ilgilendikleri araç için doğrudan WhatsApp hattınıza veya panelinize talep gönderebilir.'
      }
    ],
    sweetenerLead: 'Web Sitenizin Arkasındaki Galeri & Filo Yönetim Gücü: Sitenizi yönettiğiniz panel üzerinden aynı zamanda tüm şubelerinizin araç maliyetlerini, satış sözleşmelerini ve müşteri taleplerini eksiksiz yönetebilirsiniz:',
    painPointSummary: 'Araç alış/masraf hesaplarının defterlerde kaybolmasını, manuel sözleşme hazırlama sürecini ve sosyal medya için tek tek görsel tasarlama zahmetini bitirir.',
    valuePillars: [
      {
        code: '01',
        title: 'Çok Şubeli Araç Envanteri & Dövizli Maliyet/Kâr Analizi',
        desc: 'Aracın alış bedeli, gümrük, bakım, kuaför ve ekspertiz masraflarını GBP/EUR/USD veya TL bazında kaydedin; satış anında net kârlılığınızı kuruşu kuruşuna görün.'
      },
      {
        code: '02',
        title: 'Biyometrik Dijital İmzalı Araç Satış & Kapora Sözleşmesi',
        desc: 'Araç satış, kapora, konsinye bırakma ve test sürüşü sözleşmelerini otomatik araç bilgileriyle saniyeler içinde oluşturup tablet/telefondan dijital imzayla arşivleyin.'
      },
      {
        code: '03',
        title: 'Müşteri Araç Talep Radarı & Takas Değerleme',
        desc: 'Showroomda aradığı aracı bulamayan müşterilerinizin kriterlerini kaydedin; uygun araç stoğunuza girdiğinde sistem sizi anında bilgilendirsin.'
      },
      {
        code: '04',
        title: 'Kiralık / Şirket Araç Filosu & Muayene Takibi',
        desc: 'Bünyenizdeki araçların kasko, trafik sigortası, fenni muayene, seyrüsefer ve periyodik bakım tarihlerini otomatik hatırlatmalarla eksiksiz takip edin.'
      },
      {
        code: '05',
        title: 'Tek Tıkla Showroom Vitrin Afişi & Sosyal Medya Stüdyosu',
        desc: 'Yeni gelen araçlarınızın fotoğraflarından teknik özellik bantlı, kurumsal logolu Instagram postları, slayt videoları ve hazır ilan metinleri üretin.'
      },
      {
        code: '06',
        title: 'TCMB Döviz Kurlu Cari Hesap & Senet/Ödeme Takibi',
        desc: 'Müşteri ve tedarikçi cari bakiyelerinizi, vadeli ödemelerinizi ve döviz kurlarını tek bir güvenli finans ekranından kontrol edin.'
      }
    ],
    brochureTagline: 'Kurumsal Dijital Showroom Web Siteniz + Envanter, Maliyet, Dijital Sözleşme ve Filo Yönetimi.',
    accentHex: '#2563eb',
    secondaryHex: '#0284c7',
    defaultLoginEmail: 'demo@autolp.com',
    defaultLoginPass: '123456'
  },
  booklp: {
    key: 'booklp',
    name: 'Kitabevi, Kırtasiye & Kültür (BookLP)',
    productBrand: 'BookLP Kitabevi & Kültür Mağazası Sistemi',
    shortLabel: 'Kitabevi & Kırtasiye',
    demoSlug: 'booklp-demo',
    webLpDemoSlug: 'weblp-demo',
    demoStoreTitle: 'BookLP Online Kitabevi Vitrini & ISBN POS Sistemi',
    heroKicker: 'ONLINE KİTABEVİ WEB SİTENİZ HAZIR — KENDİ PANELİNİZDEN YÖNETİN',
    heroHeadline: 'Kitabevinizin Kurumsal Web Sitesi ve Online Eser Vitrini Hazır.',
    heroSubheadline: 'Okurlarınızın yazar, yayınevi, çevirmen veya ISBN ile saniyeler içinde kitap arayabileceği modern online kitabevi web sitenizi kendi logonuz ve kurumsal kimliğinizle hemen yayına alın.',
    websiteHookTitle: 'Online Kitabevi Web Siteniz İçin Size Ulaştık: Teslime Hazır',
    websiteHookDescription: 'Binlerce eseri kategorileri, kapak görselleri ve künye bilgileriyle sergileyebileceğiniz kurumsal web sitenizi kendi yönetim panelinizden zahmetsizce kişiselleştirebilirsiniz.',
    customizationSteps: [
      {
        stepNumber: '01',
        title: 'Kitabevi Kimliği, Logo & Vitrin Koleksiyonları',
        desc: 'Logonuzu, kurumsal renklerinizi, Haftanın Seçkisi / Çok Satanlar vitrin bloklarınızı ve okur duyurularınızı panelinizden dilediğiniz gibi düzenleyin.'
      },
      {
        stepNumber: '02',
        title: 'Yazar, Yayınevi & ISBN Odaklı Canlı Katalog',
        desc: 'Panelinizdeki her eser; yazar, yayınevi, baskı yılı, sayfa sayısı ve güncel stok/fiyat bilgisiyle web sitenizde anında okurlarınızın erişimine açılır.'
      },
      {
        stepNumber: '03',
        title: 'Kendi Alan Adınız (Domain) & Mağaza İçi QR Sorgulama',
        desc: 'Kendi alan adınızla (kitabeviniz.com) yayın yapın; mağaza içindeki okurlarınızın raflardaki QR kodları okutarak güncel fiyat ve eser özeti görmesini sağlayın.'
      }
    ],
    sweetenerLead: 'Web Sitenizin Arkasındaki Çok Şubeli Kitabevi & Kırtasiye Gücü: Sitenizi yönettiğiniz panel, tüm şubelerinizin kasa satışlarını, yayınevi carilerini ve kurumsal okul listesi tekliflerini tek merkezde birleştirir:',
    painPointSummary: 'On binlerce ISBN barkodunun şubeler arasında karışmasını, sezonluk fiyat geçişlerindeki etiket karmaşasını ve yayınevi mutabakat zorluklarını çözer.',
    valuePillars: [
      {
        code: '01',
        title: 'ISBN Barkodlu Hızlı POS & Çok Şubeli Stok',
        desc: 'Kasada saniyeler içinde barkod okutarak satış yapın; aranan bir kitabın hangi şubenizde kaç adet kaldığını anında görüp şubeler arası transfer başlatın.'
      },
      {
        code: '02',
        title: 'Yayınevi & Dağıtımcı İskonto / Cari Hesap Takibi',
        desc: 'Yayınevlerinden gelen faturaları, alış iskonto oranlarını, konsinye eserleri ve döviz/TL cari bakiyelerinizi tek ekrandan hatasız yönetin.'
      },
      {
        code: '03',
        title: 'Okul & Kurumsal Toplu Liste Teklif Modülü',
        desc: 'Okul sezonunda veli veya kurum listelerini hızla oluşturun, özel iskonto tanımlayın ve tek tıkla kurumsal PDF teklif veya e-Fatura/e-Arşiv kesin.'
      },
      {
        code: '04',
        title: '5 Büyük Pazaryeri Entegrasyonu & Hata Teşhisi',
        desc: 'Kitap ve kırtasiye ürünlerinizi Trendyol, Hepsiburada, N11, Amazon ve Pazarama mağazalarınıza tek merkezden aktarın, stokları otomatik eşitleyin.'
      },
      {
        code: '05',
        title: 'Yeni Çıkan Eserler İçin Sosyal Medya Afiş Stüdyosu',
        desc: 'Kitap kapağından ve arka kapak yazısından saniyeler içinde Instagram hikaye/post tasarımları ve çok sahneli tanıtım videoları oluşturun.'
      },
      {
        code: '06',
        title: 'Resmi e-Fatura, e-Arşiv & Gün Sonu Raporlama',
        desc: 'Tüm şubelerinizin kasa Z raporlarını, nakit/kredi kartı dağılımlarını ve resmi e-Fatura süreçlerini bulut üzerinden güvenle yönetin.'
      }
    ],
    brochureTagline: 'Kurumsal Online Kitabevi Web Siteniz + ISBN Hızlı POS, Çok Şubeli Stok ve Yayınevi Yönetimi.',
    accentHex: '#2563eb',
    secondaryHex: '#0284c7',
    defaultLoginEmail: 'demo@booklp.com',
    defaultLoginPass: '123456'
  },
  weblp: {
    key: 'weblp',
    name: 'Kurumsal Firma & Hizmet Sektörü (WebLP)',
    productBrand: 'WebLP Kurumsal Web & Bulut İşletme Platformu',
    shortLabel: 'Kurumsal Web & CRM',
    demoSlug: 'weblp-demo',
    webLpDemoSlug: 'weblp-demo',
    demoStoreTitle: 'WebLP Dinamik Kurumsal Web Sitesi & İşletme Yönetim Paneli',
    heroKicker: 'KURUMSAL WEB SİTENİZ TESLİME HAZIR — KONTROL TAMAMEN SİZDE',
    heroHeadline: 'Firmanızın Yeni Nesil Kurumsal Web Sitesi Hazır. Kendi Panelinizden Kişiselleştirin.',
    heroSubheadline: 'Ajanslara bağımlı kalmadan; kendi logonuz, kurumsal renkleriniz, hizmet sayfalarınız ve kendi alan adınızla yönetebileceğiniz kurumsal web sitenizi hemen teslim alın.',
    websiteHookTitle: 'Kurumsal Web Siteniz İçin Size Ulaştık: Teslime Hazır',
    websiteHookDescription: 'Firmanızın dijital vitrinini yenilemek veya güçlendirmek için aylarca süren tasarım süreçlerine ihtiyacınız yok. Hazırladığımız kurumsal web sitenizi kendi yönetim panelinizden dakikalar içinde kişiselleştirebilirsiniz.',
    customizationSteps: [
      {
        stepNumber: '01',
        title: 'Kurumsal Kimlik, Logo, Renk & Font Kişiselleştirme',
        desc: 'Firmanızın logosunu yükleyin, kurumsal renk paletinizi ve tipografinizi seçin; ana sayfa hero alanını ve kurumsal vitrin bloklarını tek tıkla düzenleyin.'
      },
      {
        stepNumber: '02',
        title: 'Hizmetler, Projeler, Referanslar & Çoklu Dil (TR / EN / EL)',
        desc: 'Sunduğunuz hizmetleri, tamamladığınız projeleri ve kurumsal duyurularınızı kod bilmeden ekleyin; sitenizi Türkçe, İngilizce ve Yunanca olarak yayınlayın.'
      },
      {
        stepNumber: '03',
        title: 'Kendi Alan Adınız (Domain), SEO & İletişim Formları',
        desc: 'Sitenizi kendi kurumsal alan adınızla (firmaadiniz.com) bağlayın; Google SEO ayarlarınızı ve web sitenizden gelen müşteri iletişim taleplerini panelinizden takip edin.'
      }
    ],
    sweetenerLead: 'Peki İleride Daha Fazlasına İhtiyaç Duyarsanız? WebLP ile kurumsal web sitenizi yönettiğiniz panel, işletmeniz büyüdükçe tek bir anahtarla tam kapsamlı bir ticari yönetim (ERP/CRM) sistemine dönüşür:',
    painPointSummary: 'Sadece statik bir tanıtım sitesiyle sınırlı kalmanızı önler; web siteniz ile şirket içi teklif, fatura ve şube operasyonlarınızı tek çatı altında birleştirir.',
    valuePillars: [
      {
        code: '01',
        title: 'Müşteri İletişim & Kurumsal Teklif / Sözleşme Yönetimi',
        desc: 'Web sitenizden gelen talepleri anında yakalayın; müşterilerinize kurumsal antetli PDF fiyat teklifleri ve dijital imzalı hizmet sözleşmeleri hazırlayın.'
      },
      {
        code: '02',
        title: 'TCMB Döviz Kurlu Cari Hesap & Tahsilat Takibi',
        desc: 'Müşteri ve tedarikçi hesaplarınızı TRY, USD, EUR ve GBP bazında takip edin; tek tıkla cari hesap ekstresi ve WhatsApp üzerinden mutabakat gönderin.'
      },
      {
        code: '03',
        title: 'Resmi e-Fatura & e-Arşiv Entegrasyonu',
        desc: 'Muhasebe süreçlerinizi hızlandırın; hizmet veya ürün faturalarınızı GİB entegrasyonuyla doğrudan kendi kurumsal panelinizden kesin.'
      },
      {
        code: '04',
        title: 'Çok Şubeli Stok, Hizmet & Depo Modülü',
        desc: 'Dilediğiniz an ürün/hizmet kataloglarınızı, şubeler arası stoklarınızı ve barkodlu Hızlı POS satış ekranını panelinizde aktif hale getirin.'
      },
      {
        code: '05',
        title: 'Kurumsal Sosyal Medya Görsel & Slayt Stüdyosu',
        desc: 'Hizmetlerinizi ve kampanyalarınızı tanıtan kurumsal sosyal medya postlarını ve çok sahneli slayt videolarını ajans maliyeti olmadan kendiniz üretin.'
      },
      {
        code: '06',
        title: '%100 Bulut Tabanlı, Mobil ve Masaüstü Uyumlu',
        desc: 'Ofiste bilgisayara bağımlı kalmadan; cep telefonunuzdan, tabletinizden veya herhangi bir bilgisayardan hem web sitenizi hem de şirketinizi yönetin.'
      }
    ],
    brochureTagline: 'Kişiselleştirilebilir Kurumsal Web Siteniz + Teklif, Cari Hesap, e-Fatura ve Çok Şubeli İşletme Yönetimi.',
    accentHex: '#2563eb',
    secondaryHex: '#0284c7',
    defaultLoginEmail: 'demo@weblp.com',
    defaultLoginPass: '123456'
  }
};

export const TONE_OPTIONS: { key: MarketingToneKey; label: string; desc: string }[] = [
  {
    key: 'direct_hook',
    label: 'Kurumsal Web Sitesi Odaklı (Önerilen)',
    desc: '"Web siteniz için size ulaştık, kurumsal siteniz hazır" girişiyle yakalar; nasıl kişiselleştirileceğini anlatıp ardından büyük resmi sunar.'
  },
  {
    key: 'consultative',
    label: 'Kişiselleştirme & Dijital Dönüşüm',
    desc: 'Web sitesini kendi panelinden yönetme özgürlüğünü ve masaüstü yazılımlardan bulut ekosisteme geçiş avantajlarını vurgular.'
  },
  {
    key: 'executive',
    label: 'Üst Düzey Yönetici Özeti (Kısa & Net)',
    desc: 'Firma sahipleri için doğrudan hazır web vitrini, özelleştirme adımları ve çok şubeli yönetim gücünü özetleyen net kurumsal metin.'
  },
  {
    key: 'transformation',
    label: 'Çok Şubeli Büyüme & Tam Entegrasyon',
    desc: 'Birden fazla şubesi olan işletmelere web sitesi + tüm şubelerin tek ekrandan kontrolü vizyonunu aktarır.'
  }
];
