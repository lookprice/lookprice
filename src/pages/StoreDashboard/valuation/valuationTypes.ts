export interface ValuationComparable {
  id: string;
  nitelik: string;
  brutAlanM2: string;
  yapiYasi: string;
  cephesi: string;
  imarHaklari: string;
  mesafeM: string;
  durum: "Satılık" | "Kiralık" | "Satıldı";
  tarih: string;
  fiyat: number;
  paraBirimi: string;
  m2BirimFiyat: number;
  kaynak: string;
  telefon: string;
}

export interface ValuationReportItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: "taslak" | "tamamlandi" | "teslim_edildi";

  // Danışmanlık Hizmet Bedeli (Gelir Kalemi)
  hizmetBedeli: number;
  hizmetParaBirimi: string;
  tahsilatDurumu: "bekliyor" | "tahsil_edildi";

  // 1. Raporu Hazırlayan Emlak Ofisine Ait Bilgiler
  kurulusAdi: string;
  sozlesmeTarihi: string;
  sozlesmeSayisi: string;
  spkListeTarihi: string;

  // 2. Rapor Bilgileri
  musteriAdi: string;
  musteriTelefon: string;
  raporTarihi: string;
  degerlemeTarihi: string;
  raporNo: string;
  acikAdres: string;
  tasinmazKodu: string;
  kullanimAmaci: "Konut" | "Ticari" | "Sanayi" | "Tarım" | "Diğer";
  kullanimAciklamasi: string;
  konuOzeti: string;

  // 3. Ana Taşınmaz Bilgileri (Tapu Kayıtları)
  ulke: string;
  kaza: string;
  kasabaKoy: string;
  mahalle: string;
  mevki: string;
  kocanNo: string;
  paftaNo: string;
  haritaNo: string;
  adaNo: string;
  parselNo: string;
  donum: string;
  evlek: string;
  ayakkare: string;
  yuzolcumuM2: string;

  // 4. Bağımsız Bölüm Bilgileri
  arsaPayi: string;
  tasinmazSistemNo: string;

  // 5. İncelenen Belgeler
  mimariProjeTarihi: string;
  mimariProjeSayisi: string;
  mimariProjeKurum: string;
  mimariProjeKatSayisi: string;
  yapiRuhsatiTarihi: string;
  yapiRuhsatiSayisi: string;
  yapiRuhsatiKurum: string;
  yapiRuhsatiKatSayisi: string;
  yapiKullanimTarihi: string;
  yapiKullanimSayisi: string;
  yapiKullanimKurum: string;
  yapiKullanimKatSayisi: string;

  // 6. İmar Durumu
  yapiNizami: string;
  taks: string;
  kaksImarOrani: string;
  katAdedi: string;
  lejant: string;
  imarAciklama: string;

  // 7. Yapı Özellikleri
  yapiDurumu: "Var" | "Yok";
  yapiAdedi: string;
  insaatSeviyesi: string;
  yapiMalzemesi: "Betonarme" | "Kargir" | "Ahşap" | "Çelik" | "Diğer";
  yapiYasi: string;
  yapiSinifi: string;
  yapiKatAdedi: string;
  bagimsizBolumSayisi: string;
  isinmaSistemi: "Doğal gaz" | "Kombi" | "Merkezi Sistem" | "Klima" | "Diğer";
  manzara: string;

  // 8. Bağımsız Bölüm Özellikleri
  brutKullanimAlaniM2: string;
  bbInsaatSeviyesi: string;
  cepheSayisi: string;
  baktigiYon: string;
  salonSayisi: string;
  odaSayisi: string;
  banyoWcSayisi: string;
  balkonSayisi: string;
  kilerSayisi: string;
  terasSayisi: string;
  digerBolumler: string;

  // 9. Diğer Özellikler
  siteIci: "Evet" | "Hayır";
  yuzmeHavuzu: "Evet" | "Hayır";
  acikOtopark: "Evet" | "Hayır";
  kapaliOtopark: "Evet" | "Hayır";
  guvenlik: "Evet" | "Hayır";
  asansor: "Evet" | "Hayır";

  // 10. Konum, Ulaşım ve Çevre Yapılaşma Analizi
  konumTipi: "Kent merkezi" | "Kent çeperi" | "Kırsal";
  ekonomikGelisme: "Hızlı" | "Sabit" | "Yavaş";
  arzTalepDengesi: "Hızlı" | "Sabit" | "Yavaş";
  yapilasmaOrani: "%0 - %25" | "%25 - %50" | "%50 - %75" | "%75 - %100";
  dolulukOrani: "%0 - %25" | "%25 - %50" | "%50 - %75" | "%75 - %100";
  ulasimOlanaklari: string;
  depremBolgesi: "1" | "2" | "3" | "4";
  yakinlikKonut: boolean;
  yakinlikRekreasyon: boolean;
  yakinlikKulturel: boolean;
  yakinlikAvmOkulHastane: boolean;
  olumluOzellikler: string;
  olumsuzOzellikler: string;

  // 11. Emsal Analizi & Kroki & Fotoğraflar
  emsaller: ValuationComparable[];
  krokiNotu: string;
  fotograflar: string[];

  // 12. Takyidat Bilgileri
  takyidatDurumu: "Var" | "Yok";
  takyidatEtkisi: string;
  takyidatAciklama: string;

  // 13. Değerlemede Kullanılan Yöntem
  yontemEmsalAciklama: string;
  yontemMaliyetAciklama: string;
  yontemGelirAciklama: string;

  // 14. Değer Hesabı, Uzlaştırma ve İmzalar
  paraBirimi: "GBP" | "USD" | "EUR" | "TRY";
  arsaPazarDegeri: number;
  arsaDegerNotu: string;
  yapiPazarDegeri: number;
  yapiDegerNotu: string;
  emlakDegeriYil: number;
  yasalDurumDegeri: number;
  mevcutDurumDegeri: number;
  tcmbKurUsd: number;
  tcmbKurGbp: number;
  degerlemeUzmani: string;
  degerlemeUzmaniLisansNo: string;
  sorumluUzman: string;
  sorumluUzmanLisansNo: string;
}

export type ValuationPreviewMode = "bildirim" | "teknik" | "tam";
export type ValuationStatusFilter = "all" | "taslak" | "tamamlandi" | "teslim_edildi";

export interface RealEstateValuationTabProps {
  storeId: string | number;
  branding: any;
  properties?: any[];
  onSaveBranding?: (updated?: any) => void;
}
