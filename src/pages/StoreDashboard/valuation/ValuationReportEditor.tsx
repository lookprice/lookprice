import React from "react";
import { Calculator, Save, Trash2, X } from "lucide-react";
import type { ValuationComparable, ValuationReportItem } from "./valuationTypes";
import {
  amountToReadableTurkishWords,
  formatDotDate,
  formatNumberInput,
  parseFormattedNumber
} from "./valuationHelpers";

interface ValuationReportEditorProps {
  editingReport: ValuationReportItem;
  activeFormStep: number;
  setActiveFormStep: (step: number) => void;
  onChangeReport: (next: ValuationReportItem) => void;
  properties: any[];
  onFillFromPortfolio: (propId: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export const ValuationReportEditor: React.FC<ValuationReportEditorProps> = ({
  editingReport,
  activeFormStep,
  setActiveFormStep,
  onChangeReport,
  properties,
  onFillFromPortfolio,
  onSave,
  onCancel
}) => {
  return (
    <div className="bg-white border-2 border-slate-900 rounded-xl shadow-lg overflow-hidden">
      <div className="bg-slate-900 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-black uppercase tracking-wide">
            Değerleme Raporu Düzenle — {editingReport.raporNo}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {properties.length > 0 && (
            <select
              onChange={e => onFillFromPortfolio(e.target.value)}
              defaultValue=""
              className="bg-slate-800 text-white text-[11px] font-semibold px-2 py-1 rounded border border-slate-700"
            >
              <option value="">Portföyden Bilgi Aktar...</option>
              {properties.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.reference_code ? `[${p.reference_code}] ` : ""}
                  {p.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onSave}
            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Kaydet</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Step Navigation */}
      <div className="flex items-center gap-1 px-3 py-2 bg-slate-100 border-b border-slate-200 overflow-x-auto">
        {[
          { id: 1, label: "1. Rapor & Müşteri" },
          { id: 2, label: "2. Tapu & İmar" },
          { id: 3, label: "3. Yapı & Çevre" },
          { id: 4, label: "4. Emsal & Takyidat" },
          { id: 5, label: "5. Değer & Sonuç" }
        ].map(st => (
          <button
            key={st.id}
            type="button"
            onClick={() => setActiveFormStep(st.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeFormStep === st.id
                ? "bg-slate-900 text-white shadow-2xs"
                : "bg-white text-slate-700 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="p-3.5 space-y-3">
        {/* STEP 1: RAPOR & MÜŞTERİ */}
        {activeFormStep === 1 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rapor No</label>
                <input
                  type="text"
                  value={editingReport.raporNo}
                  onChange={e => onChangeReport({ ...editingReport, raporNo: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rapor Tarihi</label>
                <input
                  type="date"
                  value={editingReport.raporTarihi}
                  onChange={e => onChangeReport({ ...editingReport, raporTarihi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Değerleme Tarihi</label>
                <input
                  type="date"
                  value={editingReport.degerlemeTarihi}
                  onChange={e => onChangeReport({ ...editingReport, degerlemeTarihi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rapor Durumu</label>
                <select
                  value={editingReport.status}
                  onChange={e => onChangeReport({ ...editingReport, status: e.target.value as any })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-bold text-slate-900"
                >
                  <option value="taslak">Taslak</option>
                  <option value="tamamlandi">Tamamlandı</option>
                  <option value="teslim_edildi">Müşteriye Teslim Edildi</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Raporu Talep Eden Yatırımcı</label>
                <input
                  type="text"
                  placeholder="Örn: Gonce Avaş"
                  value={editingReport.musteriAdi}
                  onChange={e => onChangeReport({ ...editingReport, musteriAdi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Müşteri Telefon</label>
                <input
                  type="text"
                  placeholder="+90 548 ..."
                  value={editingReport.musteriTelefon}
                  onChange={e => onChangeReport({ ...editingReport, musteriTelefon: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Hazırlayan Kuruluş</label>
                <input
                  type="text"
                  value={editingReport.kurulusAdi}
                  onChange={e => onChangeReport({ ...editingReport, kurulusAdi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Taşınmazın Açık Adresi</label>
                <input
                  type="text"
                  placeholder="Örn: YZB. TEKİN YURDABAK CADDESİ ORTAKÖY/LEFKOŞA"
                  value={editingReport.acikAdres}
                  onChange={e => onChangeReport({ ...editingReport, acikAdres: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Kullanım Amacı</label>
                  <select
                    value={editingReport.kullanimAmaci}
                    onChange={e => onChangeReport({ ...editingReport, kullanimAmaci: e.target.value as any })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                  >
                    <option value="Konut">Konut</option>
                    <option value="Ticari">Ticari</option>
                    <option value="Sanayi">Sanayi</option>
                    <option value="Tarım">Tarım</option>
                    <option value="Diğer">Diğer</option>
                  </select>
                </div>
                <div className="w-28">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Taşınmaz Kodu</label>
                  <input
                    type="text"
                    value={editingReport.tasinmazKodu}
                    onChange={e => onChangeReport({ ...editingReport, tasinmazKodu: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Bildirim Formu Konu Metni</label>
                <input
                  type="text"
                  placeholder="Otomatik oluşturulur veya özel girilebilir"
                  value={editingReport.konuOzeti}
                  onChange={e => onChangeReport({ ...editingReport, konuOzeti: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Gayrimenkul Kullanım Notu</label>
                <input
                  type="text"
                  value={editingReport.kullanimAciklamasi}
                  onChange={e => onChangeReport({ ...editingReport, kullanimAciklamasi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            </div>

            {/* Hizmet Bedeli */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Değerleme Hizmet Ücreti</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    value={formatNumberInput(editingReport.hizmetBedeli)}
                    onChange={e =>
                      onChangeReport({ ...editingReport, hizmetBedeli: parseFormattedNumber(e.target.value) })
                    }
                    className="w-32 px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-l-lg text-slate-900 bg-white"
                  />
                  <select
                    value={editingReport.hizmetParaBirimi}
                    onChange={e => onChangeReport({ ...editingReport, hizmetParaBirimi: e.target.value })}
                    className="w-20 px-2 py-1.5 text-xs font-bold border-y border-r border-slate-300 rounded-r-lg bg-slate-100 text-slate-900"
                  >
                    <option value="GBP">GBP</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="TRY">TRY</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tahsilat Durumu</label>
                <select
                  value={editingReport.tahsilatDurumu}
                  onChange={e => onChangeReport({ ...editingReport, tahsilatDurumu: e.target.value as any })}
                  className="w-36 px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
                >
                  <option value="bekliyor">Tahsilat Bekliyor</option>
                  <option value="tahsil_edildi">Tahsil Edildi</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Sözleşme No</label>
                <input
                  type="text"
                  value={editingReport.sozlesmeSayisi}
                  onChange={e => onChangeReport({ ...editingReport, sozlesmeSayisi: e.target.value })}
                  className="w-36 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: TAPU & İMAR */}
        {activeFormStep === 2 && (
          <div className="space-y-3">
            <div className="text-xs font-black text-slate-800 uppercase">3. Ana Taşınmaz & Tapu Kayıtları</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Kaza / İlçe</label>
                <input
                  type="text"
                  value={editingReport.kaza}
                  onChange={e => onChangeReport({ ...editingReport, kaza: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Kasaba / Köy</label>
                <input
                  type="text"
                  value={editingReport.kasabaKoy}
                  onChange={e => onChangeReport({ ...editingReport, kasabaKoy: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Mahalle</label>
                <input
                  type="text"
                  value={editingReport.mahalle}
                  onChange={e => onChangeReport({ ...editingReport, mahalle: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Mevki</label>
                <input
                  type="text"
                  value={editingReport.mevki}
                  onChange={e => onChangeReport({ ...editingReport, mevki: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Koçan No</label>
                <input
                  type="text"
                  value={editingReport.kocanNo}
                  onChange={e => onChangeReport({ ...editingReport, kocanNo: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="w-24">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Pafta No</label>
                <input
                  type="text"
                  value={editingReport.paftaNo}
                  onChange={e => onChangeReport({ ...editingReport, paftaNo: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-28">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Harita No</label>
                <input
                  type="text"
                  value={editingReport.haritaNo}
                  onChange={e => onChangeReport({ ...editingReport, haritaNo: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-24">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Ada No</label>
                <input
                  type="text"
                  value={editingReport.adaNo}
                  onChange={e => onChangeReport({ ...editingReport, adaNo: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-24">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Parsel No</label>
                <input
                  type="text"
                  value={editingReport.parselNo}
                  onChange={e => onChangeReport({ ...editingReport, parselNo: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-20">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Dönüm</label>
                <input
                  type="text"
                  value={editingReport.donum}
                  onChange={e => onChangeReport({ ...editingReport, donum: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="w-20">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Evlek</label>
                <input
                  type="text"
                  value={editingReport.evlek}
                  onChange={e => onChangeReport({ ...editingReport, evlek: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="w-24">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Ayakkare (a²)</label>
                <input
                  type="text"
                  value={editingReport.ayakkare}
                  onChange={e => onChangeReport({ ...editingReport, ayakkare: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="w-28">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Toplam m²</label>
                <input
                  type="text"
                  value={editingReport.yuzolcumuM2}
                  onChange={e => onChangeReport({ ...editingReport, yuzolcumuM2: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <div className="text-xs font-black text-slate-800 uppercase mb-2">6. İmar Durumu</div>
              <div className="flex flex-wrap gap-2.5">
                <div className="w-36">
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Yapı Nizamı</label>
                  <input
                    type="text"
                    value={editingReport.yapiNizami}
                    onChange={e => onChangeReport({ ...editingReport, yapiNizami: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">TAKS</label>
                  <input
                    type="text"
                    value={editingReport.taks}
                    onChange={e => onChangeReport({ ...editingReport, taks: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="w-28">
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">İmar Oranı (KAKS)</label>
                  <input
                    type="text"
                    placeholder="Örn: %160"
                    value={editingReport.kaksImarOrani}
                    onChange={e => onChangeReport({ ...editingReport, kaksImarOrani: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Kat Adedi</label>
                  <input
                    type="text"
                    placeholder="Örn: 5 Kat"
                    value={editingReport.katAdedi}
                    onChange={e => onChangeReport({ ...editingReport, katAdedi: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div className="w-44">
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Lejant (İmar Fonksiyonu)</label>
                  <select
                    value={editingReport.lejant}
                    onChange={e => onChangeReport({ ...editingReport, lejant: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                  >
                    <option value="Konut + Ticari">Konut + Ticari</option>
                    <option value="Konut">Konut</option>
                    <option value="Ticari">Ticari</option>
                    <option value="Turizm">Turizm</option>
                    <option value="Sanayi">Sanayi</option>
                    <option value="Tarım">Tarım</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: YAPI & ÇEVRE ÖZELLİKLERİ */}
        {activeFormStep === 3 && (
          <div className="space-y-3">
            <div className="text-xs font-black text-slate-800 uppercase">7 & 8. Yapı ve Bağımsız Bölüm Özellikleri</div>
            <div className="flex flex-wrap gap-2">
              <div className="w-28">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Yapı Durumu</label>
                <select
                  value={editingReport.yapiDurumu}
                  onChange={e => onChangeReport({ ...editingReport, yapiDurumu: e.target.value as any })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                >
                  <option value="Var">Var</option>
                  <option value="Yok">Yok (Boş Arsa)</option>
                </select>
              </div>
              <div className="w-28">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Yapı Malzemesi</label>
                <select
                  value={editingReport.yapiMalzemesi}
                  onChange={e => onChangeReport({ ...editingReport, yapiMalzemesi: e.target.value as any })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                >
                  <option value="Betonarme">Betonarme</option>
                  <option value="Kargir">Kargir</option>
                  <option value="Ahşap">Ahşap</option>
                  <option value="Çelik">Çelik</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>
              <div className="w-24">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">İnşaat %</label>
                <input
                  type="text"
                  value={editingReport.insaatSeviyesi}
                  onChange={e => onChangeReport({ ...editingReport, insaatSeviyesi: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-20">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Yapı Yaşı</label>
                <input
                  type="text"
                  value={editingReport.yapiYasi}
                  onChange={e => onChangeReport({ ...editingReport, yapiYasi: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-28">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Kapalı Alan m²</label>
                <input
                  type="text"
                  value={editingReport.brutKullanimAlaniM2}
                  onChange={e => onChangeReport({ ...editingReport, brutKullanimAlaniM2: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="w-20">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Oda</label>
                <input
                  type="text"
                  value={editingReport.odaSayisi}
                  onChange={e => onChangeReport({ ...editingReport, odaSayisi: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-20">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Salon</label>
                <input
                  type="text"
                  value={editingReport.salonSayisi}
                  onChange={e => onChangeReport({ ...editingReport, salonSayisi: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-32">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Isınma</label>
                <select
                  value={editingReport.isinmaSistemi}
                  onChange={e => onChangeReport({ ...editingReport, isinmaSistemi: e.target.value as any })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                >
                  <option value="Klima">Klima</option>
                  <option value="Merkezi Sistem">Merkezi Sistem</option>
                  <option value="Kombi">Kombi</option>
                  <option value="Doğal gaz">Doğal gaz</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <div className="text-xs font-black text-slate-800 uppercase mb-2">10. Konum ve Çevre Yapılaşma Analizi</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    Değeri Olumlu Etkileyen Faktörler
                  </label>
                  <input
                    type="text"
                    value={editingReport.olumluOzellikler}
                    onChange={e => onChangeReport({ ...editingReport, olumluOzellikler: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    Değeri Olumsuz Etkileyen Faktörler
                  </label>
                  <input
                    type="text"
                    value={editingReport.olumsuzOzellikler}
                    onChange={e => onChangeReport({ ...editingReport, olumsuzOzellikler: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: EMSAL ANALİZİ & TAKYİDAT */}
        {activeFormStep === 4 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-black text-slate-800 uppercase">11. Emsal Karşılaştırma Tablosu</div>
              <button
                type="button"
                onClick={() => {
                  const nextEmsal: ValuationComparable = {
                    id: `ems_${Date.now()}`,
                    nitelik: "Benzer İmarlı Arsa",
                    brutAlanM2: "1.500",
                    yapiYasi: "-",
                    cephesi: "Güney",
                    imarHaklari: editingReport.kaksImarOrani || "%160",
                    mesafeM: "300 m",
                    durum: "Satılık",
                    tarih: formatDotDate(editingReport.degerlemeTarihi),
                    fiyat: 350000,
                    paraBirimi: editingReport.paraBirimi,
                    m2BirimFiyat: 233,
                    kaynak: "Bölge Emlak Ofisi",
                    telefon: ""
                  };
                  onChangeReport({
                    ...editingReport,
                    emsaller: [...editingReport.emsaller, nextEmsal]
                  });
                }}
                className="px-2.5 py-1 bg-slate-900 text-white rounded-md text-[11px] font-bold cursor-pointer"
              >
                + Emsal Ekle
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-[10px] uppercase">
                    <th className="p-2">Nitelik</th>
                    <th className="p-2 w-20">Alan m²</th>
                    <th className="p-2 w-24">İmar</th>
                    <th className="p-2 w-20">Mesafe</th>
                    <th className="p-2 w-32">Fiyat</th>
                    <th className="p-2 w-24">m² Birim</th>
                    <th className="p-2">Kaynak / Tel</th>
                    <th className="p-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {editingReport.emsaller.map((em, idx) => (
                    <tr key={em.id}>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={em.nitelik}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, nitelik: e.target.value };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={em.brutAlanM2}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, brutAlanM2: e.target.value };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={em.imarHaklari}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, imarHaklari: e.target.value };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={em.mesafeM}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, mesafeM: e.target.value };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={formatNumberInput(em.fiyat)}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, fiyat: parseFormattedNumber(e.target.value) };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs font-bold border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={formatNumberInput(em.m2BirimFiyat)}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, m2BirimFiyat: parseFormattedNumber(e.target.value) };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={em.kaynak}
                          onChange={e => {
                            const list = [...editingReport.emsaller];
                            list[idx] = { ...em, kaynak: e.target.value };
                            onChangeReport({ ...editingReport, emsaller: list });
                          }}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                        />
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeReport({
                              ...editingReport,
                              emsaller: editingReport.emsaller.filter((_, i) => i !== idx)
                            })
                          }
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">12. Takyidat / Şerh Durumu</label>
                <select
                  value={editingReport.takyidatDurumu}
                  onChange={e => onChangeReport({ ...editingReport, takyidatDurumu: e.target.value as any })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                >
                  <option value="Yok">Yok (Temiz)</option>
                  <option value="Var">Var</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Takyidat Açıklaması</label>
                <input
                  type="text"
                  value={editingReport.takyidatAciklama}
                  onChange={e => onChangeReport({ ...editingReport, takyidatAciklama: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: DEĞER HESABI, UZLAŞTIRMA VE İMZALAR */}
        {activeFormStep === 5 && (
          <div className="space-y-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 uppercase">
                  14. Pazar Değeri Tespiti (Bildirim Formunu Otomatik Besler)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-600">Rapor Para Birimi:</span>
                  <select
                    value={editingReport.paraBirimi}
                    onChange={e => onChangeReport({ ...editingReport, paraBirimi: e.target.value as any })}
                    className="w-24 px-2 py-1 text-xs font-black border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    <option value="GBP">GBP (£)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                  <label className="block text-[11px] font-bold text-slate-800 mb-1">
                    Pazar Değeri (Arsa / Ana Taşınmaz - KDV Dahil)
                  </label>
                  <div className="flex items-center">
                    <input
                      type="text"
                      value={formatNumberInput(editingReport.arsaPazarDegeri)}
                      onChange={e => {
                        const val = parseFormattedNumber(e.target.value);
                        onChangeReport({
                          ...editingReport,
                          arsaPazarDegeri: val,
                          yasalDurumDegeri: val + (Number(editingReport.yapiPazarDegeri) || 0),
                          mevcutDurumDegeri: val + (Number(editingReport.yapiPazarDegeri) || 0)
                        });
                      }}
                      placeholder="400.000"
                      className="w-44 px-3 py-1.5 text-sm font-black border border-slate-300 rounded-l-lg text-slate-900"
                    />
                    <span className="px-3 py-1.5 text-xs font-black bg-slate-100 border-y border-r border-slate-300 rounded-r-lg text-slate-700">
                      {editingReport.paraBirimi}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-indigo-700 mt-1">
                    Yazıyla: {amountToReadableTurkishWords(editingReport.arsaPazarDegeri, editingReport.paraBirimi)}
                  </div>
                  <input
                    type="text"
                    placeholder="Özel Not (Örn: Gayrimenkulün şekilsizliği göz önünde bulundurulmuştur.)"
                    value={editingReport.arsaDegerNotu}
                    onChange={e => onChangeReport({ ...editingReport, arsaDegerNotu: e.target.value })}
                    className="w-full mt-2 px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                  <label className="block text-[11px] font-bold text-slate-800 mb-1">
                    Pazar Değeri (Arazi Üstündeki Yapı / Kapalı Alan)
                  </label>
                  <div className="flex items-center">
                    <input
                      type="text"
                      value={formatNumberInput(editingReport.yapiPazarDegeri)}
                      onChange={e => {
                        const val = parseFormattedNumber(e.target.value);
                        onChangeReport({
                          ...editingReport,
                          yapiPazarDegeri: val,
                          yasalDurumDegeri: (Number(editingReport.arsaPazarDegeri) || 0) + val,
                          mevcutDurumDegeri: (Number(editingReport.arsaPazarDegeri) || 0) + val
                        });
                      }}
                      placeholder="200.000"
                      className="w-44 px-3 py-1.5 text-sm font-black border border-slate-300 rounded-l-lg text-slate-900"
                    />
                    <span className="px-3 py-1.5 text-xs font-black bg-slate-100 border-y border-r border-slate-300 rounded-r-lg text-slate-700">
                      {editingReport.paraBirimi}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-indigo-700 mt-1">
                    Yazıyla: {amountToReadableTurkishWords(editingReport.yapiPazarDegeri, editingReport.paraBirimi)}
                  </div>
                  <input
                    type="text"
                    placeholder="Yapı Değerleme Notu"
                    value={editingReport.yapiDegerNotu}
                    onChange={e => onChangeReport({ ...editingReport, yapiDegerNotu: e.target.value })}
                    className="w-full mt-2 px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                  />
                </div>
              </div>
            </div>

            {/* Uzman & Onaylayan İmzaları */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Raporu Hazırlayan Uzman</label>
                <input
                  type="text"
                  value={editingReport.degerlemeUzmani}
                  onChange={e => onChangeReport({ ...editingReport, degerlemeUzmani: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Uzman Lisans No</label>
                <input
                  type="text"
                  value={editingReport.degerlemeUzmaniLisansNo}
                  onChange={e => onChangeReport({ ...editingReport, degerlemeUzmaniLisansNo: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Sorumlu Değerleme Uzmanı</label>
                <input
                  type="text"
                  value={editingReport.sorumluUzman}
                  onChange={e => onChangeReport({ ...editingReport, sorumluUzman: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Sorumlu Lisans No</label>
                <input
                  type="text"
                  value={editingReport.sorumluUzmanLisansNo}
                  onChange={e => onChangeReport({ ...editingReport, sorumluUzmanLisansNo: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
