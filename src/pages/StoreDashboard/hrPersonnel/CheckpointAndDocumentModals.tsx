import React, { useState } from "react";
import { X, Upload, Crosshair } from "lucide-react";
import { toast } from "sonner";
import { DomainId } from "../../../utils/sectorCapability";
import { getSectorDocumentTypes } from "../../../utils/hrPrintHelpers";
import { getAuthHeaders } from "./hrModalAuth";

// ============================================================================
// CHECKPOINT GPS SETTINGS MODAL
// ============================================================================
export function CheckpointGpsModal({
  storeId,
  checkpoint,
  onClose,
  onSaved,
}: {
  storeId: number;
  checkpoint: any;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [form, setForm] = useState({
    label: checkpoint.label || "",
    latitude:
      checkpoint.latitude !== null && checkpoint.latitude !== undefined
        ? String(checkpoint.latitude)
        : "",
    longitude:
      checkpoint.longitude !== null && checkpoint.longitude !== undefined
        ? String(checkpoint.longitude)
        : "",
    radius_meters: String(checkpoint.radius_meters || 150),
    strict_gps: checkpoint.strict_gps !== false,
    work_start: checkpoint.work_start || "09:00",
    work_end: checkpoint.work_end || "18:00",
    late_tolerance_min: String(checkpoint.late_tolerance_min ?? 15),
  });

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Tarayıcınız konum servisini desteklemiyor.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((p) => ({
          ...p,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setLocating(false);
        toast.success("Mevcut GPS koordinatı alındı.");
      },
      () => {
        setLocating(false);
        toast.error("Konum alınamadı. Tarayıcı konum iznini kontrol edin.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        `/api/store/hr/checkpoints/${checkpoint.branch_id}?storeId=${storeId}`,
        {
          method: "PUT",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Güncellenemedi.");
      toast.success("Lokasyon GPS & vardiya ayarları kaydedildi.");
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Lokasyon GPS & QR Ayarı
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div>
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Lokasyon Adı
            </label>
            <input
              type="text"
              required
              value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
              className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
              GPS Koordinatları
            </span>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Crosshair className={`w-3.5 h-3.5 ${locating ? "animate-spin" : ""}`} />
              <span>{locating ? "Alınıyor..." : "Mevcut Konumumu Al"}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Enlem (Lat)</label>
              <input
                type="text"
                value={form.latitude}
                onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                placeholder="41.0082"
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Boylam (Lng)</label>
              <input
                type="text"
                value={form.longitude}
                onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                placeholder="28.9784"
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Yarıçap (m)</label>
              <input
                type="number"
                min="30"
                max="5000"
                value={form.radius_meters}
                onChange={(e) => setForm((p) => ({ ...p, radius_meters: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.strict_gps}
              onChange={(e) => setForm((p) => ({ ...p, strict_gps: e.target.checked }))}
              className="rounded border-slate-300"
            />
            <span className="text-slate-700 dark:text-slate-300">
              Yarıçap dışından giriş-çıkışı engelle (Suiistimal koruması)
            </span>
          </label>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Varsayılan Giriş</label>
              <input
                type="time"
                value={form.work_start}
                onChange={(e) => setForm((p) => ({ ...p, work_start: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Varsayılan Çıkış</label>
              <input
                type="time"
                value={form.work_end}
                onChange={(e) => setForm((p) => ({ ...p, work_end: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 block mb-0.5">Tolerans (dk)</label>
              <input
                type="number"
                min="0"
                max="120"
                value={form.late_tolerance_min}
                onChange={(e) => setForm((p) => ({ ...p, late_tolerance_min: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer"
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// DOCUMENT UPLOAD MODAL (SECTOR-AWARE PRESETS)
// ============================================================================
export function DocumentUploadModal({
  storeId,
  employees,
  domainId,
  defaultEmployeeId,
  onClose,
  onSaved,
}: {
  storeId: number;
  employees: any[];
  domainId?: DomainId;
  defaultEmployeeId?: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const presets = getSectorDocumentTypes(domainId);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    employee_id: defaultEmployeeId
      ? String(defaultEmployeeId)
      : employees[0]?.id
        ? String(employees[0].id)
        : "",
    doc_type: presets[0]?.id || "id_card",
    title: presets[0]?.label || "Kimlik Fotokopisi",
    issue_date: "",
    expiry_date: "",
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("employee_id", form.employee_id);
      fd.append("doc_type", form.doc_type);
      fd.append("title", form.title);
      if (form.issue_date) fd.append("issue_date", form.issue_date);
      if (form.expiry_date) fd.append("expiry_date", form.expiry_date);
      if (form.notes) fd.append("notes", form.notes);
      if (file) fd.append("file", file);

      const res = await fetch(`/api/store/hr/documents?storeId=${storeId}`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Belge kaydedilemedi.");
      toast.success("Özlük belgesi kaydedildi.");
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Özlük Belgesi Ekle
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div>
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Personel *
            </label>
            <select
              required
              value={form.employee_id}
              onChange={(e) => setForm((p) => ({ ...p, employee_id: e.target.value }))}
              className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Belge Türü
              </label>
              <select
                value={form.doc_type}
                onChange={(e) => {
                  const found = presets.find((x) => x.id === e.target.value);
                  setForm((p) => ({
                    ...p,
                    doc_type: e.target.value,
                    title: found ? found.label : p.title,
                  }));
                }}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {presets.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Belge Başlığı *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Düzenleme Tarihi
              </label>
              <input
                type="date"
                value={form.issue_date}
                onChange={(e) => setForm((p) => ({ ...p, issue_date: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                Geçerlilik Bitiş (Uyarı için)
              </label>
              <input
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm((p) => ({ ...p, expiry_date: e.target.value }))}
                className="w-full h-9 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Dosya (PDF, JPG, PNG · Maks. 10 MB)
            </label>
            <label className="flex items-center justify-center gap-2 h-11 px-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:border-slate-500">
              <Upload className="w-4 h-4 text-slate-500" />
              <span className="truncate text-slate-700 dark:text-slate-300">
                {file ? file.name : "Dosya seçin (isteğe bağlı)"}
              </span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-medium cursor-pointer"
            >
              {saving ? "Yükleniyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
