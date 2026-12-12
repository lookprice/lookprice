import React, { useState, useEffect, useMemo } from "react";
import {
  FileCheck,
  Plus,
  Search,
  Printer,
  Edit2,
  Trash2,
  Eye,
  Share2,
  FileText
} from "lucide-react";
import { toast } from "sonner";
import { formatPhoneForWhatsApp } from "../../utils/formatUtils";
import type {
  RealEstateValuationTabProps,
  ValuationComparable,
  ValuationPreviewMode,
  ValuationReportItem,
  ValuationStatusFilter
} from "./valuation/valuationTypes";
import {
  amountToReadableTurkishWords,
  buildValuationWhatsAppSummary,
  createBlankValuationReport,
  createSampleOrtakoyReport,
  formatDotDate
} from "./valuation/valuationHelpers";
import { printValuationReport } from "./valuation/valuationPrintBuilder";
import { ValuationReportEditor } from "./valuation/ValuationReportEditor";
import { ValuationPreviewModal } from "./valuation/ValuationPreviewModal";

export type { ValuationComparable, ValuationReportItem };
export { amountToReadableTurkishWords };

export const RealEstateValuationTab: React.FC<RealEstateValuationTabProps> = ({
  storeId,
  branding,
  properties = [],
  onSaveBranding
}) => {
  const resolvedStoreName = useMemo(() => {
    const raw = branding?.store_name || branding?.name || "";
    if (raw && !/^lookprice$/i.test(raw.trim())) return raw.trim();
    return "Seçkin Emlak";
  }, [branding]);

  const storageKey = `re_valuation_reports_${storeId || "default"}`;

  const [reports, setReports] = useState<ValuationReportItem[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      if (Array.isArray(branding?.valuation_reports) && branding.valuation_reports.length > 0) {
        return branding.valuation_reports;
      }
    } catch {
      // ignore
    }
    return [createSampleOrtakoyReport(resolvedStoreName)];
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ValuationStatusFilter>("all");
  const [editingReport, setEditingReport] = useState<ValuationReportItem | null>(null);
  const [activeFormStep, setActiveFormStep] = useState<number>(1);
  const [previewReport, setPreviewReport] = useState<ValuationReportItem | null>(null);
  const [previewMode, setPreviewMode] = useState<ValuationPreviewMode>("tam");

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(reports));
    } catch {
      // ignore
    }
  }, [reports, storageKey]);

  const saveReportsList = (nextReports: ValuationReportItem[]) => {
    setReports(nextReports);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextReports));
    } catch {
      // ignore
    }
    if (onSaveBranding && branding) {
      onSaveBranding({ ...branding, valuation_reports: nextReports });
    }
  };

  const handleCreateNewReport = () => {
    setEditingReport(createBlankValuationReport(resolvedStoreName));
    setActiveFormStep(1);
  };

  const handleFillFromPortfolio = (propId: string) => {
    if (!editingReport || !propId) return;
    const found = properties.find((p: any) => String(p.id) === String(propId));
    if (!found) return;
    const specs = found.real_estate_specs || {};
    const arsaVal = Number(found.price) || 0;
    setEditingReport({
      ...editingReport,
      acikAdres: found.location || specs.address || editingReport.acikAdres,
      tasinmazKodu: found.reference_code || `REF-${found.id}`,
      kaza: specs.city || specs.district || editingReport.kaza,
      mahalle: specs.neighborhood || editingReport.mahalle,
      kocanNo: specs.title_deed_no || editingReport.kocanNo,
      paftaNo: specs.sheet_no || editingReport.paftaNo,
      haritaNo: specs.map_no || editingReport.haritaNo,
      parselNo: specs.parcel_no || editingReport.parselNo,
      yuzolcumuM2: String(specs.area_m2 || specs.gross_m2 || editingReport.yuzolcumuM2 || ""),
      brutKullanimAlaniM2: String(specs.area_m2 || editingReport.brutKullanimAlaniM2 || ""),
      kaksImarOrani: specs.zoning_rate || editingReport.kaksImarOrani,
      katAdedi: specs.max_floors ? `${specs.max_floors} Kat` : editingReport.katAdedi,
      paraBirimi: (found.currency || "GBP") as any,
      arsaPazarDegeri: arsaVal,
      yasalDurumDegeri: arsaVal + (editingReport.yapiPazarDegeri || 0),
      mevcutDurumDegeri: arsaVal + (editingReport.yapiPazarDegeri || 0)
    });
    toast.success("Portföy verileri aktarıldı");
  };

  const handleSaveReport = () => {
    if (!editingReport) return;
    if (!editingReport.musteriAdi.trim()) {
      toast.error("Lütfen raporu talep eden müşteri adını girin");
      setActiveFormStep(1);
      return;
    }

    const totalVal = (Number(editingReport.arsaPazarDegeri) || 0) + (Number(editingReport.yapiPazarDegeri) || 0);
    const autoKonu =
      editingReport.konuOzeti?.trim() ||
      `${editingReport.ulke || "KKTC"}, ${(editingReport.kaza || "").toUpperCase()} İlçesi, ${(editingReport.mahalle || "").toUpperCase()} sınırlarında ${(editingReport.mevki || "").toUpperCase()} Mevkiinde yer alan 1 Adet Arsa’nın${editingReport.yapiDurumu === "Var" ? " ve üstündeki yapının" : ""} Pazar Değeri Tespiti.`;

    const autoImar =
      editingReport.imarAciklama?.trim() ||
      `Değerlemeye konu Arsanın imarı : • ${editingReport.kaksImarOrani || "%100"} • ${editingReport.katAdedi || "2 Kat"} • ${editingReport.lejant || "Konut"}`;

    const finalized: ValuationReportItem = {
      ...editingReport,
      konuOzeti: autoKonu,
      imarAciklama: autoImar,
      yasalDurumDegeri: editingReport.yasalDurumDegeri || totalVal,
      mevcutDurumDegeri: editingReport.mevcutDurumDegeri || totalVal,
      updatedAt: new Date().toISOString()
    };

    const exists = reports.some(r => r.id === finalized.id);
    const nextList = exists
      ? reports.map(r => (r.id === finalized.id ? finalized : r))
      : [finalized, ...reports];

    saveReportsList(nextList);
    setEditingReport(null);
    toast.success("Değerleme raporu kaydedildi");
  };

  const handleDeleteReport = (id: string) => {
    const next = reports.filter(r => r.id !== id);
    saveReportsList(next);
    toast.success("Rapor silindi");
  };

  const handleSendWhatsApp = (rep: ValuationReportItem) => {
    const text = buildValuationWhatsAppSummary(rep);
    const cleanPhone = formatPhoneForWhatsApp(rep.musteriTelefon || "");
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;

    navigator.clipboard?.writeText(text).catch(() => {});
    toast.success("Değerleme özeti panoya kopyalandı, WhatsApp açılıyor...");
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.click();
  };

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          r.raporNo.toLowerCase().includes(q) ||
          r.musteriAdi.toLowerCase().includes(q) ||
          r.acikAdres.toLowerCase().includes(q) ||
          r.kaza.toLowerCase().includes(q) ||
          r.mahalle.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [reports, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const totalCount = reports.length;
    const completedCount = reports.filter(r => r.status === "tamamlandi" || r.status === "teslim_edildi").length;
    const collectedRevenue = reports
      .filter(r => r.tahsilatDurumu === "tahsil_edildi")
      .reduce((acc, r) => acc + (Number(r.hizmetBedeli) || 0), 0);
    const pendingRevenue = reports
      .filter(r => r.tahsilatDurumu === "bekliyor")
      .reduce((acc, r) => acc + (Number(r.hizmetBedeli) || 0), 0);
    return { totalCount, completedCount, collectedRevenue, pendingRevenue };
  }, [reports]);

  return (
    <div className="space-y-3">
      {/* Compact Header & KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight uppercase">
                Gayrimenkul Değerleme & Bildirim Raporları
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                14 bölümlü teknik değerleme raporu ve yönetici özeti bildirim formu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCreateNewReport}
              className="px-3 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Değerleme Raporu</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-2.5 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Toplam Rapor</div>
            <div className="text-sm font-black text-slate-900">{stats.totalCount} Adet</div>
          </div>
          <div className="bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Tamamlanan</div>
            <div className="text-sm font-black text-emerald-700">{stats.completedCount} Rapor</div>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-emerald-700 uppercase">Tahsil Edilen Hizmet</div>
            <div className="text-sm font-black text-emerald-900">
              {stats.collectedRevenue.toLocaleString("tr-TR")} GBP
            </div>
          </div>
          <div className="bg-amber-50/70 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-amber-700 uppercase">Bekleyen Hizmet Bedeli</div>
            <div className="text-sm font-black text-amber-900">{stats.pendingRevenue.toLocaleString("tr-TR")} GBP</div>
          </div>
        </div>
      </div>

      {/* Editor Modal / Panel */}
      {editingReport && (
        <ValuationReportEditor
          editingReport={editingReport}
          activeFormStep={activeFormStep}
          setActiveFormStep={setActiveFormStep}
          onChangeReport={setEditingReport}
          properties={properties}
          onFillFromPortfolio={handleFillFromPortfolio}
          onSave={handleSaveReport}
          onCancel={() => setEditingReport(null)}
        />
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rapor no, müşteri adı, adres veya bölge ara..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { id: "all", label: "Tümü" },
            { id: "tamamlandi", label: "Tamamlanan" },
            { id: "taslak", label: "Taslak" },
            { id: "teslim_edildi", label: "Teslim Edilen" }
          ].map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id as ValuationStatusFilter)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                statusFilter === f.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Table / Cards */}
      <div className="space-y-2.5">
        {filteredReports.map(rep => {
          const totalVal = (Number(rep.arsaPazarDegeri) || 0) + (Number(rep.yapiPazarDegeri) || 0);
          return (
            <div
              key={rep.id}
              className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-3 shadow-2xs transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[11px] font-black">
                      {rep.raporNo}
                    </span>
                    <span className="text-xs font-bold text-slate-500">{formatDotDate(rep.raporTarihi)}</span>
                    <span className="text-sm font-black text-slate-900">Sayın {rep.musteriAdi}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        rep.tahsilatDurumu === "tahsil_edildi"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Hizmet: {rep.hizmetBedeli} {rep.hizmetParaBirimi} (
                      {rep.tahsilatDurumu === "tahsil_edildi" ? "Tahsil Edildi" : "Bekliyor"})
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-700 truncate">{rep.konuOzeti}</div>

                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                    <span>
                      <strong>Tapu:</strong> {rep.kaza} / {rep.mahalle} / {rep.mevki} ({rep.donum} Dönüm, {rep.evlek}{" "}
                      Evlek, {rep.ayakkare} a²)
                    </span>
                    <span>•</span>
                    <span>
                      <strong>İmar:</strong> {rep.kaksImarOrani} • {rep.katAdedi} • {rep.lejant}
                    </span>
                  </div>
                </div>

                {/* Valuation Summary & Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0 border-t lg:border-t-0 pt-2.5 lg:pt-0 border-slate-100">
                  <div className="text-left sm:text-right">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Arsa: {(rep.arsaPazarDegeri || 0).toLocaleString("tr-TR")} {rep.paraBirimi}
                      {rep.yapiPazarDegeri > 0
                        ? ` + Yapı: ${rep.yapiPazarDegeri.toLocaleString("tr-TR")} ${rep.paraBirimi}`
                        : ""}
                    </div>
                    <div className="text-base font-black text-slate-900">
                      Toplam: {totalVal.toLocaleString("tr-TR")} {rep.paraBirimi}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewReport(rep);
                        setPreviewMode("bildirim");
                      }}
                      className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Bildirim Formu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPreviewReport(rep);
                        setPreviewMode("teknik");
                      }}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Teknik Rapor</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => printValuationReport(rep, "tam")}
                      className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Yazdır</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendWhatsApp(rep)}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingReport(rep);
                        setActiveFormStep(1);
                      }}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer"
                      title="Düzenle"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteReport(rep.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Document Preview Modal (Bildirim Formu & Teknik Rapor) */}
      {previewReport && (
        <ValuationPreviewModal
          report={previewReport}
          mode={previewMode}
          onChangeMode={setPreviewMode}
          onPrint={printValuationReport}
          onClose={() => setPreviewReport(null)}
        />
      )}
    </div>
  );
};

export default RealEstateValuationTab;
