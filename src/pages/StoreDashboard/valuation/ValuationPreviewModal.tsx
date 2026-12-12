import React from "react";
import { FileCheck, Printer, X } from "lucide-react";
import type { ValuationPreviewMode, ValuationReportItem } from "./valuationTypes";
import {
  amountToReadableTurkishWords,
  formatDotDate,
  formatLongTurkishDate
} from "./valuationHelpers";

interface ValuationPreviewModalProps {
  report: ValuationReportItem;
  mode: ValuationPreviewMode;
  onChangeMode: (mode: ValuationPreviewMode) => void;
  onPrint: (report: ValuationReportItem, mode: ValuationPreviewMode) => void;
  onClose: () => void;
}

export const ValuationPreviewModal: React.FC<ValuationPreviewModalProps> = ({
  report,
  mode,
  onChangeMode,
  onPrint,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-xs sm:text-sm font-black uppercase">
              {report.raporNo} — {report.musteriAdi}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onChangeMode("bildirim")}
              className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                mode === "bildirim" ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300"
              }`}
            >
              Bildirim Formu
            </button>
            <button
              type="button"
              onClick={() => onChangeMode("teknik")}
              className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                mode === "teknik" ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300"
              }`}
            >
              Teknik Rapor (14 Bölüm)
            </button>
            <button
              type="button"
              onClick={() => onPrint(report, mode)}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>A4 Yazdır / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-slate-900 text-xs leading-relaxed">
          {mode === "bildirim" ? (
            <div className="border-2 border-slate-900 p-4 sm:p-6 rounded-lg space-y-4 bg-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-900 pb-3 gap-2">
                <div>
                  <div className="text-lg font-black text-slate-900 uppercase">{report.kurulusAdi}</div>
                  <div className="text-xs font-bold text-slate-600">Gayrimenkul Değerleme Bildirim Formu</div>
                </div>
                <div className="text-right text-xs font-bold text-slate-700">
                  <div>{formatLongTurkishDate(report.raporTarihi)}</div>
                  <div>Rapor No: {report.raporNo}</div>
                </div>
              </div>

              <div className="bg-slate-900 text-white px-3 py-1.5 font-black text-xs uppercase">
                GAYRİMENKULÜN TANIMI
              </div>

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg font-semibold text-slate-800">
                <strong>Konu:</strong> {report.konuOzeti}
              </div>

              <div className="space-y-2 text-slate-800">
                <p className="font-bold">Sayın; {report.musteriAdi},</p>
                <p>
                  Talebiniz doğrultusunda konu gayrimenkul için hazırlamış olduğumuz, <strong>“Pazar Değeri Tespiti”</strong> çalışmamızı ekte bilgilerinize sunuyoruz.
                </p>
                <p>
                  Gayrimenkulü ve çevre özelliklerini yerinde inceledikten sonra konu gayrimenkullerin bölgedeki konumunu da dikkate alarak çalışmalarımız tamamlanmıştır.
                </p>
                <p>
                  Ekteki rapor; gayrimenkulle ilgili kısıtlamaları, gayrimenkulün fiziki ve hukuki tanımlarını, imar durumunu ve lokasyon bilgilerini, bölge ve çevre ile ilgili önemli bilgileri, çevre gelişimlerini ve gayrimenkullerin pazar koşullarını kapsamaktadır.
                </p>
                <p>
                  Konu gayrimenkul ile maddi herhangi bir ilişkimiz olmadığını sonuçlarla bağlantısı olmadığını belirtiriz.
                </p>
                <div className="pt-2">
                  <div>Saygılarımızla,</div>
                  <div className="font-black text-slate-900 mt-1">{report.kurulusAdi}</div>
                  <div className="font-bold text-slate-700">{report.degerlemeUzmani}</div>
                </div>
              </div>

              <div className="bg-slate-900 text-white px-3 py-1.5 font-black text-xs uppercase">
                YÖNETİCİ ÖZETİ
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left w-1/3 font-bold">Rapor Tarihi ve Numarası</th>
                      <td className="p-2.5 font-semibold">
                        {formatDotDate(report.raporTarihi)} / {report.raporNo}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left font-bold">Raporu Talep Eden</th>
                      <td className="p-2.5 font-bold">{report.musteriAdi}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left font-bold">Değerleme Tarihi</th>
                      <td className="p-2.5">{formatDotDate(report.degerlemeTarihi)}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left font-bold">Gayrimenkullerin Açık Adresi</th>
                      <td className="p-2.5 font-semibold">{report.acikAdres}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left font-bold">Gayrimenkullerin Kullanımı</th>
                      <td className="p-2.5">{report.kullanimAciklamasi}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left font-bold">Tapu Kayıtları</th>
                      <td className="p-2.5">
                        <div>
                          <strong>Kaza:</strong> {report.kaza} – <strong>Kasaba/köy:</strong>{" "}
                          {report.kasabaKoy || report.kaza} – <strong>Mahalle:</strong> {report.mahalle} –{" "}
                          <strong>Mevki:</strong> {report.mevki}
                        </div>
                        <div className="mt-0.5">
                          <strong>Yüz Ölçümü:</strong> {report.donum} Dönüm, {report.evlek} Evlek, {report.ayakkare}{" "}
                          Ayakkare
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <th className="bg-slate-100 p-2.5 text-left font-bold">İmar Durumu</th>
                      <td className="p-2.5 font-semibold">
                        Değerlemeye konu Arsanın imarı : • {report.kaksImarOrani} • {report.katAdedi} • {report.lejant}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 bg-indigo-50/50">
                      <th className="p-2.5 text-left font-bold text-indigo-950">
                        Pazar Değeri (KDV dahil fiyatı)
                        {report.arsaDegerNotu && (
                          <div className="text-[11px] font-normal text-slate-600 mt-0.5">({report.arsaDegerNotu})</div>
                        )}
                      </th>
                      <td className="p-2.5">
                        <div className="text-base font-black text-slate-900">
                          {(report.arsaPazarDegeri || 0).toLocaleString("tr-TR")} {report.paraBirimi}
                        </div>
                        <div className="text-xs font-bold text-indigo-800">
                          ({amountToReadableTurkishWords(report.arsaPazarDegeri, report.paraBirimi)})
                        </div>
                      </td>
                    </tr>
                    {(report.yapiDurumu === "Var" || report.yapiPazarDegeri > 0) && (
                      <tr className="border-b border-slate-300 bg-emerald-50/50">
                        <th className="p-2.5 text-left font-bold text-emerald-950">
                          Pazar Değeri
                          <div className="text-[11px] font-normal text-slate-600 mt-0.5">
                            ({report.yapiDegerNotu || "Arazi üstündeki kapalı alan değerlendirilmesi"})
                          </div>
                        </th>
                        <td className="p-2.5">
                          <div className="text-base font-black text-slate-900">
                            {(report.yapiPazarDegeri || 0).toLocaleString("tr-TR")} {report.paraBirimi}
                          </div>
                          <div className="text-xs font-bold text-emerald-800">
                            ({amountToReadableTurkishWords(report.yapiPazarDegeri, report.paraBirimi)})
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="border-2 border-slate-900 p-4 sm:p-6 rounded-lg space-y-4 bg-white">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div>
                  <div className="text-base font-black text-slate-900 uppercase">
                    TAŞINMAZ DEĞERLEME RAPORU (14 BÖLÜM)
                  </div>
                  <div className="text-xs text-slate-600">
                    {report.kurulusAdi} — Rapor No: {report.raporNo}
                  </div>
                </div>
                <div className="text-right text-xs font-bold">
                  Değerleme Tarihi: {formatDotDate(report.degerlemeTarihi)}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-lg p-2.5">
                  <div className="font-black text-slate-900 uppercase mb-1">1. Emlak Ofisi Bilgileri</div>
                  <div>
                    <strong>Kuruluş:</strong> {report.kurulusAdi}
                  </div>
                  <div>
                    <strong>Sözleşme:</strong> {formatDotDate(report.sozlesmeTarihi)} / {report.sozlesmeSayisi}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-2.5">
                  <div className="font-black text-slate-900 uppercase mb-1">2. Rapor & Müşteri Bilgileri</div>
                  <div>
                    <strong>Talep Eden:</strong> {report.musteriAdi}
                  </div>
                  <div>
                    <strong>Açık Adres:</strong> {report.acikAdres}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-2.5">
                <div className="font-black text-slate-900 uppercase mb-1">3-6. Tapu Kayıtları ve İmar Durumu</div>
                <div>
                  <strong>Kaza/Mahalle/Mevki:</strong> {report.kaza} / {report.mahalle} / {report.mevki} |{" "}
                  <strong>Koçan:</strong> {report.kocanNo} | <strong>Ada/Parsel:</strong> {report.adaNo}/
                  {report.parselNo}
                </div>
                <div>
                  <strong>Yüz Ölçümü:</strong> {report.donum} Dönüm, {report.evlek} Evlek, {report.ayakkare} Ayakkare (
                  {report.yuzolcumuM2} m²)
                </div>
                <div>
                  <strong>İmar Durumu:</strong> {report.yapiNizami} • TAKS: {report.taks} • KAKS:{" "}
                  {report.kaksImarOrani} • {report.katAdedi} • {report.lejant}
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-2.5">
                <div className="font-black text-slate-900 uppercase mb-1">
                  7-10. Yapı, Bağımsız Bölüm ve Çevre Analizi
                </div>
                <div>
                  <strong>Yapı:</strong> {report.yapiDurumu} ({report.yapiMalzemesi}, {report.brutKullanimAlaniM2} m²,{" "}
                  {report.odaSayisi}+{report.salonSayisi}, Isınma: {report.isinmaSistemi})
                </div>
                <div>
                  <strong>Olumlu Faktörler:</strong> {report.olumluOzellikler}
                </div>
                <div>
                  <strong>Olumsuz Faktörler:</strong> {report.olumsuzOzellikler}
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-2.5">
                <div className="font-black text-slate-900 uppercase mb-1">11. Emsal Karşılaştırma Analizi</div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-200 text-[11px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-200 p-1.5 text-left">Emsal</th>
                        <th className="border border-slate-200 p-1.5 text-left">Nitelik</th>
                        <th className="border border-slate-200 p-1.5 text-left">Alan (m²)</th>
                        <th className="border border-slate-200 p-1.5 text-left">İmar</th>
                        <th className="border border-slate-200 p-1.5 text-left">Fiyat</th>
                        <th className="border border-slate-200 p-1.5 text-left">m² Birim</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.emsaller.map((em, i) => (
                        <tr key={em.id}>
                          <td className="border border-slate-200 p-1.5 font-bold">Emsal {i + 1}</td>
                          <td className="border border-slate-200 p-1.5">{em.nitelik}</td>
                          <td className="border border-slate-200 p-1.5">{em.brutAlanM2}</td>
                          <td className="border border-slate-200 p-1.5">{em.imarHaklari}</td>
                          <td className="border border-slate-200 p-1.5 font-bold">
                            {em.fiyat.toLocaleString("tr-TR")} {em.paraBirimi}
                          </td>
                          <td className="border border-slate-200 p-1.5">
                            {em.m2BirimFiyat.toLocaleString("tr-TR")} {em.paraBirimi}/m²
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-2.5">
                <div className="font-black text-slate-900 uppercase mb-1">
                  12-14. Takyidat, Yöntem ve Nihai Değer Uzlaştırması
                </div>
                <div>
                  <strong>Takyidat:</strong> {report.takyidatDurumu} — {report.takyidatAciklama}
                </div>
                <div className="mt-1 font-bold text-slate-900">
                  Arsa Pazar Değeri: {(report.arsaPazarDegeri || 0).toLocaleString("tr-TR")} {report.paraBirimi} | Yapı
                  Pazar Değeri: {(report.yapiPazarDegeri || 0).toLocaleString("tr-TR")} {report.paraBirimi}
                </div>
                <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                  <span>
                    <strong>Hazırlayan Uzman:</strong> {report.degerlemeUzmani} ({report.degerlemeUzmaniLisansNo})
                  </span>
                  <span>
                    <strong>Sorumlu Uzman:</strong> {report.sorumluUzman} ({report.sorumluUzmanLisansNo})
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
