import type { ValuationReportItem } from "./valuationTypes";

export const formatNumberInput = (val: number | string | undefined): string => {
  if (val === undefined || val === null || val === "") return "";
  const digits = String(val).replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("tr-TR");
};

export const parseFormattedNumber = (raw: string): number => {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
};

export const amountToReadableTurkishWords = (amount: number, currency: string = "GBP"): string => {
  const num = Math.floor(Math.abs(Number(amount) || 0));
  if (num === 0) return "Sıfır";

  const units = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
  const tens = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
  const scales = ["", "Bin", "Milyon", "Milyar", "Trilyon"];

  const threeDigitsToWords = (n: number): string[] => {
    const words: string[] = [];
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const u = n % 10;

    if (h > 0) {
      if (h > 1) words.push(units[h]);
      words.push("Yüz");
    }
    if (t > 0) words.push(tens[t]);
    if (u > 0) words.push(units[u]);
    return words;
  };

  let temp = num;
  let scaleIdx = 0;
  const parts: string[] = [];

  while (temp > 0) {
    const chunk = temp % 1000;
    if (chunk > 0) {
      const chunkWords = threeDigitsToWords(chunk);
      if (scaleIdx === 1 && chunk === 1) {
        parts.unshift("Bin");
      } else {
        if (scales[scaleIdx]) chunkWords.push(scales[scaleIdx]);
        parts.unshift(chunkWords.join(" "));
      }
    }
    temp = Math.floor(temp / 1000);
    scaleIdx++;
  }

  const currencyLabelMap: Record<string, string> = {
    GBP: "İngiliz Sterlini",
    STG: "İngiliz Sterlini",
    USD: "Amerikan Doları",
    EUR: "Euro",
    TRY: "Türk Lirası",
    TL: "Türk Lirası"
  };

  const currencyName = currencyLabelMap[currency.toUpperCase()] || currency;
  return `${parts.join(" ")} ${currencyName}`;
};

export const formatLongTurkishDate = (dateStr: string): string => {
  if (!dateStr) return "";
  const months = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];
  if (dateStr.includes("-")) {
    const [y, m, d] = dateStr.split("-");
    const mIdx = parseInt(m, 10) - 1;
    if (mIdx >= 0 && mIdx < 12) return `${d} ${months[mIdx]} ${y}`;
  }
  if (dateStr.includes(".")) {
    const [d, m, y] = dateStr.split(".");
    const mIdx = parseInt(m, 10) - 1;
    if (mIdx >= 0 && mIdx < 12) return `${d} ${months[mIdx]} ${y}`;
  }
  return dateStr;
};

export const formatDotDate = (dateStr: string): string => {
  if (!dateStr) return "";
  if (dateStr.includes("-")) {
    const [y, m, d] = dateStr.split("-");
    return `${d}.${m}.${y}`;
  }
  return dateStr;
};

export const createSampleOrtakoyReport = (storeName: string): ValuationReportItem => {
  const resolvedStore = storeName && !/^lookprice$/i.test(storeName.trim()) ? storeName.trim() : "Rodel Investment";
  return {
    id: "val_2024_rodel_380",
    createdAt: "2024-02-06T10:00:00.000Z",
    updatedAt: "2024-02-06T10:00:00.000Z",
    status: "tamamlandi",
    hizmetBedeli: 750,
    hizmetParaBirimi: "GBP",
    tahsilatDurumu: "tahsil_edildi",

    // 1. Ofis Bilgileri
    kurulusAdi: resolvedStore,
    sozlesmeTarihi: "2024-02-05",
    sozlesmeSayisi: "2024/DEĞ-380",
    spkListeTarihi: "12.04.2019",

    // 2. Rapor Bilgileri
    musteriAdi: "Gonce Avaş",
    musteriTelefon: "+90 548 890 23 09",
    raporTarihi: "2024-02-06",
    degerlemeTarihi: "2024-02-06",
    raporNo: "2024_RODEL_380",
    acikAdres: "YZB. TEKİN YURDABAK CADDESİ ORTAKÖY/LEFKOŞA",
    tasinmazKodu: "ORT-380",
    kullanimAmaci: "Ticari",
    kullanimAciklamasi: "Boş arsa ve ayrıca üstündeki yapı ayrı ayrı olarak değerlendirildi.",
    konuOzeti: "KKTC, LEFKOŞA İlçesi, ORTAKÖY sınırlarında KÖY YANI Mevkiinde yer alan 1 Adet Arsa’nın ve üstündeki yapının Pazar Değeri Tespiti.",

    // 3. Ana Taşınmaz Bilgileri
    ulke: "KKTC",
    kaza: "Lefkoşa",
    kasabaKoy: "Lefkoşa",
    mahalle: "Ortaköy",
    mevki: "Köy Yanı",
    kocanNo: "K-4821",
    paftaNo: "XXI",
    haritaNo: "21.14.W",
    adaNo: "14",
    parselNo: "288",
    donum: "1",
    evlek: "1",
    ayakkare: "2700",
    yuzolcumuM2: "1923",

    // 4. Bağımsız Bölüm
    arsaPayi: "Tam",
    tasinmazSistemNo: "KKTC-LFK-380",

    // 5. İncelenen Belgeler
    mimariProjeTarihi: "14.06.2018",
    mimariProjeSayisi: "MP-2018/412",
    mimariProjeKurum: "Lefkoşa Türk Belediyesi",
    mimariProjeKatSayisi: "2",
    yapiRuhsatiTarihi: "20.08.2018",
    yapiRuhsatiSayisi: "YR-2018/109",
    yapiRuhsatiKurum: "Lefkoşa Türk Belediyesi",
    yapiRuhsatiKatSayisi: "2",
    yapiKullanimTarihi: "10.11.2020",
    yapiKullanimSayisi: "YK-2020/88",
    yapiKullanimKurum: "Lefkoşa Türk Belediyesi",
    yapiKullanimKatSayisi: "2",

    // 6. İmar Durumu
    yapiNizami: "Ayrık Nizam",
    taks: "0.35",
    kaksImarOrani: "%160",
    katAdedi: "5 Kat",
    lejant: "Konut + Ticari",
    imarAciklama: "Değerlemeye konu Arsanın imarı : • %160 • 5 Kat • Konut + Ticari",

    // 7. Yapı Özellikleri
    yapiDurumu: "Var",
    yapiAdedi: "1",
    insaatSeviyesi: "%100",
    yapiMalzemesi: "Betonarme",
    yapiYasi: "6",
    yapiSinifi: "3B",
    yapiKatAdedi: "2",
    bagimsizBolumSayisi: "1",
    isinmaSistemi: "Klima",
    manzara: "Şehir",

    // 8. Bağımsız Bölüm Özellikleri
    brutKullanimAlaniM2: "340",
    bbInsaatSeviyesi: "%100",
    cepheSayisi: "3",
    baktigiYon: "K / G / D",
    salonSayisi: "1",
    odaSayisi: "4",
    banyoWcSayisi: "2",
    balkonSayisi: "2",
    kilerSayisi: "1",
    terasSayisi: "1",
    digerBolumler: "Bahçe ve Açık Otopark Alanı",

    // 9. Diğer Özellikler
    siteIci: "Hayır",
    yuzmeHavuzu: "Hayır",
    acikOtopark: "Evet",
    kapaliOtopark: "Hayır",
    guvenlik: "Hayır",
    asansor: "Hayır",

    // 10. Konum ve Çevre
    konumTipi: "Kent merkezi",
    ekonomikGelisme: "Hızlı",
    arzTalepDengesi: "Hızlı",
    yapilasmaOrani: "%75 - %100",
    dolulukOrani: "%75 - %100",
    ulasimOlanaklari: "Ana arter üzerinde, toplu taşıma ve özel araç ile ulaşım çok kolay.",
    depremBolgesi: "2",
    yakinlikKonut: true,
    yakinlikRekreasyon: true,
    yakinlikKulturel: true,
    yakinlikAvmOkulHastane: true,
    olumluOzellikler: "Ortaköy merkezi konum, %160 5 Kat Konut+Ticari yüksek imar hakkı, ana cadde yakınlığı.",
    olumsuzOzellikler: "Parsel geometrisinde kısmi şekilsizlik mevcuttur.",

    // 11. Emsaller
    emsaller: [
      {
        id: "ems_1",
        nitelik: "Ticari + Konut İmarlı Arsa",
        brutAlanM2: "1.650",
        yapiYasi: "-",
        cephesi: "Güney-Doğu",
        imarHaklari: "%160 / 5 Kat",
        mesafeM: "250 m",
        durum: "Satılık",
        tarih: "01.02.2024",
        fiyat: 385000,
        paraBirimi: "GBP",
        m2BirimFiyat: 233,
        kaynak: "Bölge Emlak Ofisi",
        telefon: "+90 533 800 10 20"
      },
      {
        id: "ems_2",
        nitelik: "Arsa + Müstakil Bina",
        brutAlanM2: "2.050",
        yapiYasi: "8",
        cephesi: "Kuzey-Batı",
        imarHaklari: "%160 / 5 Kat",
        mesafeM: "400 m",
        durum: "Satılık",
        tarih: "25.01.2024",
        fiyat: 640000,
        paraBirimi: "GBP",
        m2BirimFiyat: 312,
        kaynak: "Sahibinden / Portföy",
        telefon: "+90 542 850 30 40"
      },
      {
        id: "ems_3",
        nitelik: "Ticari İmarlı Parsel",
        brutAlanM2: "1.338",
        yapiYasi: "-",
        cephesi: "Doğu",
        imarHaklari: "%160 / 5 Kat",
        mesafeM: "320 m",
        durum: "Satıldı",
        tarih: "15.01.2024",
        fiyat: 310000,
        paraBirimi: "GBP",
        m2BirimFiyat: 231,
        kaynak: "Tapu / Bölge Araştırması",
        telefon: "+90 548 860 50 60"
      }
    ],
    krokiNotu: "Emsal 1 konu taşınmazın 250m güneyinde, Emsal 2 400m kuzeybatısında, Emsal 3 ise 320m doğusunda Yzb. Tekin Yurdabak Caddesi aksında yer almaktadır.",
    fotograflar: [],

    // 12. Takyidat
    takyidatDurumu: "Yok",
    takyidatEtkisi: "Değeri olumsuz etkileyen herhangi bir şerh veya ipotek bulunmamaktadır.",
    takyidatAciklama: "Tapu kaydında satışı engelleyici kısıtlama tespit edilmemiştir.",

    // 13. Yöntem
    yontemEmsalAciklama: "Bölgedeki benzer imar haklarına (%160, 5 Kat, Konut+Ticari) sahip arsa ve yapılı taşınmaz satışları karşılaştırılarak şerefiyelendirme yapılmıştır.",
    yontemMaliyetAciklama: "Arazi üzerindeki mevcut betonarme yapının yeniden inşa maliyeti üzerinden yıpranma payı düşülerek yapı değeri hesaplanmıştır.",
    yontemGelirAciklama: "Bölgedeki ticari ve konut kira çarpanları kontrol amaçlı dikkate alınmıştır.",

    // 14. Değer Hesabı & Uzlaştırma
    paraBirimi: "GBP",
    arsaPazarDegeri: 400000,
    arsaDegerNotu: "Gayrimenkulün şekilsizliği göz önünde bulundurulmuştur.",
    yapiPazarDegeri: 200000,
    yapiDegerNotu: "Arazi üstündeki kapalı alan ayrıca değerlendirilmiştir.",
    emlakDegeriYil: 540000,
    yasalDurumDegeri: 600000,
    mevcutDurumDegeri: 600000,
    tcmbKurUsd: 30.5,
    tcmbKurGbp: 38.6,
    degerlemeUzmani: "Emrah CEYHAN",
    degerlemeUzmaniLisansNo: "SPK-DEĞ-4092",
    sorumluUzman: "Sercan GÖRGÜNER",
    sorumluUzmanLisansNo: "SPK-SDU-1184"
  };
};

export const createBlankValuationReport = (resolvedStoreName: string): ValuationReportItem => {
  const todayIso = new Date().toISOString().split("T")[0];
  const year = new Date().getFullYear();
  const randomNum = Math.floor(100 + Math.random() * 900);
  const prefix = resolvedStoreName.split(" ")[0].toUpperCase().replace(/[^A-Z0-9]/g, "") || "EMLAK";

  return {
    ...createSampleOrtakoyReport(resolvedStoreName),
    id: `val_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "taslak",
    hizmetBedeli: 500,
    hizmetParaBirimi: "GBP",
    tahsilatDurumu: "bekliyor",
    kurulusAdi: resolvedStoreName,
    sozlesmeTarihi: todayIso,
    sozlesmeSayisi: `${year}/DEĞ-${randomNum}`,
    musteriAdi: "",
    musteriTelefon: "",
    raporTarihi: todayIso,
    degerlemeTarihi: todayIso,
    raporNo: `${year}_${prefix}_${randomNum}`,
    acikAdres: "",
    tasinmazKodu: `TSN-${randomNum}`,
    konuOzeti: "",
    kaza: "Lefkoşa",
    kasabaKoy: "",
    mahalle: "",
    mevki: "",
    kocanNo: "",
    paftaNo: "",
    haritaNo: "",
    adaNo: "",
    parselNo: "",
    donum: "0",
    evlek: "0",
    ayakkare: "0",
    yuzolcumuM2: "",
    arsaPazarDegeri: 0,
    yapiPazarDegeri: 0,
    yasalDurumDegeri: 0,
    mevcutDurumDegeri: 0
  };
};

export const buildValuationWhatsAppSummary = (rep: ValuationReportItem): string => {
  const totalVal = (Number(rep.arsaPazarDegeri) || 0) + (Number(rep.yapiPazarDegeri) || 0);
  return [
    `*GAYRİMENKUL DEĞERLEME BİLDİRİM FORMU*`,
    `*Rapor No:* ${rep.raporNo} (${formatDotDate(rep.raporTarihi)})`,
    `*Sayın:* ${rep.musteriAdi}`,
    `*Konu:* ${rep.konuOzeti}`,
    `*Açık Adres:* ${rep.acikAdres}`,
    `*Tapu Kaydı:* Kaza: ${rep.kaza} - Mahalle: ${rep.mahalle} - Mevki: ${rep.mevki} (${rep.donum} Dönüm, ${rep.evlek} Evlek, ${rep.ayakkare} Ayakkare)`,
    `*İmar Durumu:* ${rep.kaksImarOrani} • ${rep.katAdedi} • ${rep.lejant}`,
    `*Arsa Pazar Değeri:* ${rep.arsaPazarDegeri.toLocaleString("tr-TR")} ${rep.paraBirimi} (${amountToReadableTurkishWords(rep.arsaPazarDegeri, rep.paraBirimi)})`,
    rep.yapiDurumu === "Var" && rep.yapiPazarDegeri > 0
      ? `*Yapı Pazar Değeri:* ${rep.yapiPazarDegeri.toLocaleString("tr-TR")} ${rep.paraBirimi} (${amountToReadableTurkishWords(rep.yapiPazarDegeri, rep.paraBirimi)})`
      : null,
    `*TOPLAM PAZAR DEĞERİ:* ${totalVal.toLocaleString("tr-TR")} ${rep.paraBirimi}`,
    ``,
    `Saygılarımızla,`,
    `*${rep.kurulusAdi}* - ${rep.degerlemeUzmani}`
  ]
    .filter(Boolean)
    .join("\n");
};
