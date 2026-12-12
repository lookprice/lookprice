import type { ValuationPreviewMode, ValuationReportItem } from "./valuationTypes";
import {
  amountToReadableTurkishWords,
  formatDotDate,
  formatLongTurkishDate
} from "./valuationHelpers";

export function buildValuationPrintHtml(rep: ValuationReportItem, mode: ValuationPreviewMode): string {
  const totalVal = (Number(rep.arsaPazarDegeri) || 0) + (Number(rep.yapiPazarDegeri) || 0);
  const arsaWords = amountToReadableTurkishWords(rep.arsaPazarDegeri, rep.paraBirimi);
  const yapiWords = amountToReadableTurkishWords(rep.yapiPazarDegeri, rep.paraBirimi);
  const totalWords = amountToReadableTurkishWords(totalVal, rep.paraBirimi);

  const tlRate =
    rep.paraBirimi === "GBP" ? rep.tcmbKurGbp || 38.6 : rep.paraBirimi === "USD" ? rep.tcmbKurUsd || 30.5 : 1;
  const usdRate = rep.tcmbKurUsd || 30.5;
  const gbpRate = rep.tcmbKurGbp || 38.6;

  const toTL = (v: number) => Math.round(v * tlRate).toLocaleString("tr-TR");
  const toUSD = (v: number) => Math.round((v * tlRate) / usdRate).toLocaleString("tr-TR");
  const toGBP = (v: number) => Math.round((v * tlRate) / gbpRate).toLocaleString("tr-TR");

  const bildirimHtml = `
    <div class="page-sheet">
      <div class="doc-header">
        <div>
          <div class="brand-name">${rep.kurulusAdi}</div>
          <div class="doc-sub">GAYRİMENKUL DEĞERLEME BİLDİRİM FORMU</div>
        </div>
        <div class="doc-meta">
          <div><strong>Tarih:</strong> ${formatLongTurkishDate(rep.raporTarihi)}</div>
          <div><strong>Rapor No:</strong> ${rep.raporNo}</div>
        </div>
      </div>

      <div class="section-banner">GAYRİMENKULÜN TANIMI</div>
      <div class="subject-box">
        <strong>Konu:</strong> ${rep.konuOzeti || `${rep.ulke}, ${rep.kaza} İlçesi, ${rep.mahalle} sınırlarında ${rep.mevki} Mevkiinde yer alan 1 Adet Arsa’nın ve üstündeki yapının Pazar Değeri Tespiti.`}
      </div>

      <div class="letter-body">
        <p><strong>Sayın; ${rep.musteriAdi},</strong></p>
        <p>Talebiniz doğrultusunda konu gayrimenkul için hazırlamış olduğumuz, <strong>“Pazar Değeri Tespiti”</strong> çalışmamızı ekte bilgilerinize sunuyoruz.</p>
        <p>Gayrimenkulü ve çevre özelliklerini yerinde inceledikten sonra konu gayrimenkullerin bölgedeki konumunu da dikkate alarak çalışmalarımız tamamlanmıştır.</p>
        <p>Ekteki rapor; gayrimenkulle ilgili kısıtlamaları, gayrimenkulün fiziki ve hukuki tanımlarını, imar durumunu ve lokasyon bilgilerini, bölge ve çevre ile ilgili önemli bilgileri, çevre gelişimlerini ve gayrimenkullerin pazar koşullarını kapsamaktadır.</p>
        <p>Konu gayrimenkul ile maddi herhangi bir ilişkimiz olmadığını sonuçlarla bağlantısı olmadığını belirtiriz.</p>
        <p style="margin-top:10px;">Saygılarımızla,</p>
        <div class="letter-sign">
          <div><strong>${rep.kurulusAdi}</strong></div>
          <div>${rep.degerlemeUzmani}</div>
        </div>
      </div>

      <div class="section-banner" style="margin-top:14px;">YÖNETİCİ ÖZETİ</div>
      <table class="summary-table">
        <tbody>
          <tr>
            <th>Rapor Tarihi ve Numarası</th>
            <td>${formatDotDate(rep.raporTarihi)} / ${rep.raporNo}</td>
          </tr>
          <tr>
            <th>Raporu Talep Eden</th>
            <td><strong>${rep.musteriAdi}</strong></td>
          </tr>
          <tr>
            <th>Değerleme Tarihi</th>
            <td>${formatDotDate(rep.degerlemeTarihi)}</td>
          </tr>
          <tr>
            <th>Gayrimenkullerin Açık Adresi</th>
            <td>${rep.acikAdres}</td>
          </tr>
          <tr>
            <th>Gayrimenkullerin Kullanımı</th>
            <td>${rep.kullanimAciklamasi}</td>
          </tr>
          <tr>
            <th>Tapu Kayıtları</th>
            <td>
              <strong>Kaza:</strong> ${rep.kaza} – <strong>Kasaba/Köy:</strong> ${rep.kasabaKoy || rep.kaza} &nbsp;|&nbsp;
              <strong>Mahalle:</strong> ${rep.mahalle} &nbsp;|&nbsp; <strong>Mevki:</strong> ${rep.mevki}<br/>
              <strong>Koçan No:</strong> ${rep.kocanNo || "-"} &nbsp;|&nbsp; <strong>Pafta/Harita:</strong> ${rep.paftaNo || "-"}/${rep.haritaNo || "-"} &nbsp;|&nbsp; <strong>Ada/Parsel:</strong> ${rep.adaNo || "-"}/${rep.parselNo || "-"}<br/>
              <strong>Yüz Ölçümü:</strong> ${rep.donum || "0"} Dönüm, ${rep.evlek || "0"} Evlek, ${rep.ayakkare || "0"} Ayakkare ${rep.yuzolcumuM2 ? `(${rep.yuzolcumuM2} m²)` : ""}
            </td>
          </tr>
          <tr>
            <th>İmar Durumu</th>
            <td>
              Değerlemeye konu Arsanın imarı :<br/>
              • <strong>${rep.kaksImarOrani}</strong> &nbsp; • <strong>${rep.katAdedi}</strong> &nbsp; • <strong>${rep.lejant}</strong>
            </td>
          </tr>
          <tr class="val-highlight">
            <th>Pazar Değeri (Arsa)<br/><span style="font-weight:normal;font-size:10px;">(KDV dahil fiyatı)<br/>${rep.arsaDegerNotu || ""}</span></th>
            <td>
              <div class="price-big">${(rep.arsaPazarDegeri || 0).toLocaleString("tr-TR")} ${rep.paraBirimi}</div>
              <div class="price-words">(${arsaWords})</div>
            </td>
          </tr>
          ${
            rep.yapiDurumu === "Var" || rep.yapiPazarDegeri > 0
              ? `<tr class="val-highlight">
                  <th>Pazar Değeri (Yapı)<br/><span style="font-weight:normal;font-size:10px;">(${rep.yapiDegerNotu || "Arazi üstündeki kapalı alan değerlendirilmesi"})</span></th>
                  <td>
                    <div class="price-big">${(rep.yapiPazarDegeri || 0).toLocaleString("tr-TR")} ${rep.paraBirimi}</div>
                    <div class="price-words">(${yapiWords})</div>
                  </td>
                </tr>`
              : ""
          }
          <tr class="val-total">
            <th>TOPLAM PAZAR DEĞERİ</th>
            <td>
              <div class="price-big">${totalVal.toLocaleString("tr-TR")} ${rep.paraBirimi}</div>
              <div class="price-words">(${totalWords})</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  const teknikHtml = `
    <div class="page-sheet ${mode === "tam" ? "page-break" : ""}">
      <div class="doc-header">
        <div>
          <div class="brand-name">${rep.kurulusAdi}</div>
          <div class="doc-sub">TAŞINMAZ DEĞERLEME RAPORU (TEKNİK EK)</div>
        </div>
        <div class="doc-meta">
          <div><strong>Rapor No:</strong> ${rep.raporNo}</div>
          <div><strong>Değerleme Tarihi:</strong> ${formatDotDate(rep.degerlemeTarihi)}</div>
        </div>
      </div>

      <div class="tech-grid-2">
        <div>
          <div class="tech-sec-title">1. RAPORU HAZIRLAYAN EMLAK OFİSİ BİLGİLERİ</div>
          <table class="tech-table">
            <tr><th>Kuruluş Adı</th><td>${rep.kurulusAdi}</td></tr>
            <tr><th>Dayanak Sözleşme</th><td>${formatDotDate(rep.sozlesmeTarihi)} / ${rep.sozlesmeSayisi}</td></tr>
            <tr><th>Yetki / Liste Tarihi</th><td>${rep.spkListeTarihi || "-"}</td></tr>
          </table>
        </div>
        <div>
          <div class="tech-sec-title">2. RAPOR BİLGİLERİ</div>
          <table class="tech-table">
            <tr><th>Müşteri Bilgileri</th><td>${rep.musteriAdi} (${rep.musteriTelefon || "-"})</td></tr>
            <tr><th>Rapor & Değerleme Tarihi</th><td>${formatDotDate(rep.raporTarihi)} / ${formatDotDate(rep.degerlemeTarihi)}</td></tr>
            <tr><th>Taşınmaz Kodu & Kullanım</th><td>${rep.tasinmazKodu} — ${rep.kullanimAmaci}</td></tr>
          </table>
        </div>
      </div>

      <div class="tech-sec-title">3. ANA TAŞINMAZ & 4. BAĞIMSIZ BÖLÜM BİLGİLERİ</div>
      <table class="tech-table">
        <tr>
          <th>Kaza / Kasaba / Mahalle / Mevki</th>
          <td>${rep.kaza} / ${rep.kasabaKoy || rep.kaza} / ${rep.mahalle} / ${rep.mevki}</td>
          <th>Koçan / Pafta / Harita</th>
          <td>${rep.kocanNo || "-"} / ${rep.paftaNo || "-"} / ${rep.haritaNo || "-"}</td>
        </tr>
        <tr>
          <th>Ada / Parsel No</th>
          <td>${rep.adaNo || "-"} / ${rep.parselNo || "-"}</td>
          <th>Yüz Ölçümü</th>
          <td>${rep.donum} Dönüm, ${rep.evlek} Evlek, ${rep.ayakkare} a² (${rep.yuzolcumuM2 || "-"} m²)</td>
        </tr>
        <tr>
          <th>Arsa Payı & Sistem No</th>
          <td>${rep.arsaPayi || "Tam"} / ${rep.tasinmazSistemNo || "-"}</td>
          <th>Açık Adres</th>
          <td>${rep.acikAdres}</td>
        </tr>
      </table>

      <div class="tech-sec-title">5. İNCELENEN BELGELER & 6. İMAR DURUMU</div>
      <table class="tech-table">
        <tr>
          <th>Belge Türü</th>
          <th>Tarihi</th>
          <th>Sayısı</th>
          <th>İncelendiği Kurum</th>
          <th>Kat Sayısı</th>
        </tr>
        <tr>
          <td>Onaylı Mimari Proje</td>
          <td>${rep.mimariProjeTarihi || "-"}</td>
          <td>${rep.mimariProjeSayisi || "-"}</td>
          <td>${rep.mimariProjeKurum || "-"}</td>
          <td>${rep.mimariProjeKatSayisi || "-"}</td>
        </tr>
        <tr>
          <td>Yapı Ruhsatı</td>
          <td>${rep.yapiRuhsatiTarihi || "-"}</td>
          <td>${rep.yapiRuhsatiSayisi || "-"}</td>
          <td>${rep.yapiRuhsatiKurum || "-"}</td>
          <td>${rep.yapiRuhsatiKatSayisi || "-"}</td>
        </tr>
        <tr>
          <td>Yapı Kullanma İzin Belgesi</td>
          <td>${rep.yapiKullanimTarihi || "-"}</td>
          <td>${rep.yapiKullanimSayisi || "-"}</td>
          <td>${rep.yapiKullanimKurum || "-"}</td>
          <td>${rep.yapiKullanimKatSayisi || "-"}</td>
        </tr>
      </table>
      <table class="tech-table" style="margin-top:4px;">
        <tr>
          <th>Yapı Nizamı</th><td>${rep.yapiNizami}</td>
          <th>TAKS / KAKS (İmar)</th><td>${rep.taks || "-"} / ${rep.kaksImarOrani}</td>
          <th>Kat Adedi & Lejant</th><td>${rep.katAdedi} — ${rep.lejant}</td>
        </tr>
      </table>

      <div class="tech-sec-title">7. YAPI ÖZELLİKLERİ, 8. BAĞIMSIZ BÖLÜM & 9. DİĞER ÖZELLİKLER</div>
      <table class="tech-table">
        <tr>
          <th>Yapı Durumu / Adedi</th><td>${rep.yapiDurumu} (${rep.yapiAdedi || "0"} Adet)</td>
          <th>Yapı Malzemesi / Sınıfı</th><td>${rep.yapiMalzemesi} / ${rep.yapiSinifi || "-"}</td>
          <th>Yapı Yaşı / İnşaat %</th><td>${rep.yapiYasi || "-"} Yıl / ${rep.insaatSeviyesi || "%100"}</td>
        </tr>
        <tr>
          <th>Brüt Alan / Kat Adedi</th><td>${rep.brutKullanimAlaniM2 || "-"} m² / ${rep.yapiKatAdedi || "-"} Kat</td>
          <th>Oda / Salon / Banyo / Balkon</th><td>${rep.odaSayisi} Oda, ${rep.salonSayisi} Salon, ${rep.banyoWcSayisi} Banyo, ${rep.balkonSayisi} Balkon</td>
          <th>Isınma / Cephe / Manzara</th><td>${rep.isinmaSistemi} / ${rep.baktigiYon} / ${rep.manzara}</td>
        </tr>
        <tr>
          <th>Site İçi / Havuz</th><td>Site: ${rep.siteIci} | Havuz: ${rep.yuzmeHavuzu}</td>
          <th>Açık / Kapalı Otopark</th><td>Açık: ${rep.acikOtopark} | Kapalı: ${rep.kapaliOtopark}</td>
          <th>Güvenlik / Asansör</th><td>Güvenlik: ${rep.guvenlik} | Asansör: ${rep.asansor}</td>
        </tr>
      </table>

      <div class="tech-sec-title">10. KONUM, ULAŞIM VE YAKIN ÇEVRE YAPILAŞMA ANALİZİ</div>
      <table class="tech-table">
        <tr>
          <th>Konum / Gelişme / Arz-Talep</th>
          <td>${rep.konumTipi} | Gelişme: ${rep.ekonomikGelisme} | Arz/Talep: ${rep.arzTalepDengesi}</td>
          <th>Yapılaşma / Doluluk / Deprem</th>
          <td>Yapılaşma: ${rep.yapilasmaOrani} | Doluluk: ${rep.dolulukOrani} | Deprem: ${rep.depremBolgesi}. Bölge</td>
        </tr>
        <tr>
          <th>Ulaşım Olanakları</th>
          <td colspan="3">${rep.ulasimOlanaklari}</td>
        </tr>
        <tr>
          <th>Olumlu Özellikler</th>
          <td>${rep.olumluOzellikler}</td>
          <th>Olumsuz Özellikler</th>
          <td>${rep.olumsuzOzellikler}</td>
        </tr>
      </table>

      <div class="tech-sec-title">11. EMSAL ANALİZİ TABLOSU</div>
      <table class="tech-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Niteliği</th>
            <th>Alan (m²)</th>
            <th>Yaş / Cephe</th>
            <th>İmar Hakkı</th>
            <th>Mesafe</th>
            <th>Durum / Tarih</th>
            <th>Fiyat</th>
            <th>m² Birim</th>
            <th>Kaynak / İletişim</th>
          </tr>
        </thead>
        <tbody>
          ${rep.emsaller
            .map(
              (e, idx) => `
            <tr>
              <td><strong>Emsal ${idx + 1}</strong></td>
              <td>${e.nitelik}</td>
              <td>${e.brutAlanM2}</td>
              <td>${e.yapiYasi} / ${e.cephesi}</td>
              <td>${e.imarHaklari}</td>
              <td>${e.mesafeM}</td>
              <td>${e.durum} (${e.tarih})</td>
              <td><strong>${(e.fiyat || 0).toLocaleString("tr-TR")} ${e.paraBirimi}</strong></td>
              <td>${(e.m2BirimFiyat || 0).toLocaleString("tr-TR")} ${e.paraBirimi}/m²</td>
              <td>${e.kaynak} (${e.telefon})</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
      ${rep.krokiNotu ? `<div class="note-line"><strong>11.1. Kroki & Konum Notu:</strong> ${rep.krokiNotu}</div>` : ""}

      <div class="tech-sec-title">12. TAKYİDAT BİLGİLERİ & 13. DEĞERLEME YÖNTEMLERİ</div>
      <table class="tech-table">
        <tr>
          <th>Takyidat Durumu</th>
          <td><strong>${rep.takyidatDurumu}</strong> — ${rep.takyidatEtkisi} (${rep.takyidatAciklama})</td>
        </tr>
        <tr>
          <th>Emsal Karşılaştırma</th>
          <td>${rep.yontemEmsalAciklama}</td>
        </tr>
        <tr>
          <th>Maliyet & Gelir Yaklaşımı</th>
          <td>${rep.yontemMaliyetAciklama} ${rep.yontemGelirAciklama ? `| ${rep.yontemGelirAciklama}` : ""}</td>
        </tr>
      </table>

      <div class="tech-sec-title">14. DEĞER HESABI, UZLAŞTIRMA VE UYGUNLUK BEYANI</div>
      <table class="tech-table">
        <thead>
          <tr>
            <th>Değer Kalemi</th>
            <th>Orijinal Tutar (${rep.paraBirimi})</th>
            <th>TL Karşılığı</th>
            <th>USD Karşılığı</th>
            <th>GBP Karşılığı</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Arsa Pazar Değeri</td>
            <td><strong>${(rep.arsaPazarDegeri || 0).toLocaleString("tr-TR")} ${rep.paraBirimi}</strong></td>
            <td>${toTL(rep.arsaPazarDegeri || 0)} TL</td>
            <td>${toUSD(rep.arsaPazarDegeri || 0)} USD</td>
            <td>${toGBP(rep.arsaPazarDegeri || 0)} GBP</td>
          </tr>
          <tr>
            <td>Yapı (Kapalı Alan) Pazar Değeri</td>
            <td><strong>${(rep.yapiPazarDegeri || 0).toLocaleString("tr-TR")} ${rep.paraBirimi}</strong></td>
            <td>${toTL(rep.yapiPazarDegeri || 0)} TL</td>
            <td>${toUSD(rep.yapiPazarDegeri || 0)} USD</td>
            <td>${toGBP(rep.yapiPazarDegeri || 0)} GBP</td>
          </tr>
          <tr>
            <td>Yasal & Mevcut Durum Toplam Pazar Değeri</td>
            <td><strong>${totalVal.toLocaleString("tr-TR")} ${rep.paraBirimi}</strong></td>
            <td><strong>${toTL(totalVal)} TL</strong></td>
            <td><strong>${toUSD(totalVal)} USD</strong></td>
            <td><strong>${toGBP(totalVal)} GBP</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="compliance-box">
        <strong>Uygunluk Beyanı:</strong> Rapor TDES-310 ve TKGM 2019/1 - 2019/5 sayılı genelgelerine uygun olarak hazırlanmıştır.
      </div>

      <div class="signatures-row">
        <div class="sig-card">
          <div class="sig-role">Raporu Hazırlayan Değerleme Uzmanı</div>
          <div class="sig-name">${rep.degerlemeUzmani}</div>
          <div class="sig-lic">Lisans No: ${rep.degerlemeUzmaniLisansNo || "-"}</div>
          <div class="sig-line">İmza / Kaşe</div>
        </div>
        <div class="sig-card">
          <div class="sig-role">Sorumlu Değerleme Uzmanı (Onay)</div>
          <div class="sig-name">${rep.sorumluUzman}</div>
          <div class="sig-lic">Lisans No: ${rep.sorumluUzmanLisansNo || "-"}</div>
          <div class="sig-line">İmza / Kaşe</div>
        </div>
      </div>
    </div>
  `;

  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8" />
      <title>Gayrimenkul Değerleme Raporu - ${rep.raporNo}</title>
      <style>
        @page { size: A4 portrait; margin: 10mm; }
        * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; }
        body { margin: 0; padding: 0; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.4; }
        .page-sheet { width: 100%; max-width: 190mm; margin: 0 auto; padding: 4mm; border: 1.5px solid #1e293b; }
        .page-break { page-break-before: always; margin-top: 8mm; }
        .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
        .brand-name { font-size: 18px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; }
        .doc-sub { font-size: 11px; font-weight: 700; color: #475569; margin-top: 2px; }
        .doc-meta { text-align: right; font-size: 11px; color: #334155; }
        .section-banner { background: #0f172a; color: #ffffff; font-weight: 800; font-size: 11px; padding: 5px 10px; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 8px; }
        .subject-box { background: #f8fafc; border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 11.5px; margin-bottom: 10px; }
        .letter-body p { margin: 5px 0; text-align: justify; font-size: 11.5px; }
        .letter-sign { margin-top: 10px; font-size: 12px; }
        .summary-table { width: 100%; border-collapse: collapse; margin-top: 4px; }
        .summary-table th, .summary-table td { border: 1px solid #94a3b8; padding: 7px 9px; vertical-align: top; text-align: left; }
        .summary-table th { width: 34%; background: #f1f5f9; font-weight: 700; color: #1e293b; }
        .val-highlight th { background: #eff6ff; color: #1e3a8a; }
        .val-highlight td { background: #f8fafc; }
        .val-total th, .val-total td { background: #0f172a; color: #ffffff; }
        .price-big { font-size: 15px; font-weight: 900; }
        .price-words { font-size: 11px; font-weight: 600; opacity: 0.9; margin-top: 2px; }
        .tech-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .tech-sec-title { background: #1e293b; color: #ffffff; font-size: 10px; font-weight: 800; padding: 4px 8px; margin-top: 8px; margin-bottom: 3px; text-transform: uppercase; }
        .tech-table { width: 100%; border-collapse: collapse; font-size: 10px; }
        .tech-table th, .tech-table td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; }
        .tech-table th { background: #f8fafc; font-weight: 700; color: #334155; }
        .note-line { font-size: 9.5px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 4px 6px; margin-top: 3px; }
        .compliance-box { margin-top: 8px; padding: 6px 8px; background: #f1f5f9; border: 1px solid #94a3b8; font-size: 10px; }
        .signatures-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 12px; }
        .sig-card { border: 1px solid #cbd5e1; padding: 8px; text-align: center; }
        .sig-role { font-size: 9.5px; font-weight: 700; color: #475569; text-transform: uppercase; }
        .sig-name { font-size: 12px; font-weight: 800; color: #0f172a; margin-top: 3px; }
        .sig-lic { font-size: 9.5px; color: #64748b; }
        .sig-line { margin-top: 22px; border-top: 1px dashed #94a3b8; padding-top: 3px; font-size: 9px; color: #64748b; }
      </style>
    </head>
    <body>
      ${mode === "bildirim" ? bildirimHtml : mode === "teknik" ? teknikHtml : `${bildirimHtml}${teknikHtml}`}
    </body>
    </html>
  `;
}

export function printValuationReport(rep: ValuationReportItem, mode: ValuationPreviewMode): void {
  const htmlContent = buildValuationPrintHtml(rep, mode);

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
    doc.write(htmlContent);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1500);
    }, 250);
  }
}
