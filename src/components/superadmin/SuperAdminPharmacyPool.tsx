import React, { useState, useEffect, useRef, useMemo } from "react";
import * as XLSX from "xlsx";
import {
  Cross,
  RefreshCw,
  Search,
  MapPin,
  Phone,
  Plus,
  Edit3,
  Trash2,
  Download,
  Upload,
  Globe,
  CheckCircle2,
  Square,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../services/api";

interface ProvinceStat {
  plate_code: string;
  name: string;
  slug: string;
  iso_code: string;
  total_count: number;
  with_phone_count: number;
  with_address_count: number;
  last_synced_at?: string | null;
}

interface PharmacyRecord {
  id: number;
  pharmacy_key: string;
  pharmacy_name: string;
  pharmacist_name?: string | null;
  province: string;
  province_slug: string;
  plate_code?: string | null;
  district?: string | null;
  district_slug?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  source?: string | null;
  is_on_duty_enriched?: boolean;
  verified?: boolean;
  notes?: string | null;
  last_synced_at?: string | null;
}

export const SuperAdminPharmacyPool: React.FC = () => {
  const [provinces, setProvinces] = useState<ProvinceStat[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<string>("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("");
  const [districts, setDistricts] = useState<{ district: string; district_slug: string; count: number }[]>([]);
  const [items, setItems] = useState<PharmacyRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    total_records: 0,
    with_phone: 0,
    with_address: 0,
    synced_provinces: 0,
  });

  const [search, setSearch] = useState("");
  const [onlyWithPhone, setOnlyWithPhone] = useState(false);
  const [offset, setOffset] = useState(0);
  const PAGE_SIZE = 100;

  const [loading, setLoading] = useState(true);
  const [syncProvinceSlug, setSyncProvinceSlug] = useState("hatay");
  const [enrichDuty, setEnrichDuty] = useState(true);
  const [enrichOsm, setEnrichOsm] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    running: boolean;
    current: number;
    total: number;
    currentName: string;
  }>({ running: false, current: 0, total: 81, currentName: "" });
  const cancelBatchRef = useRef(false);
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<PharmacyRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    pharmacy_name: "",
    pharmacist_name: "",
    province_slug: "hatay",
    district: "",
    address: "",
    phone: "",
    email: "",
    notes: "",
  });

  const fetchProvinces = async () => {
    const res = await api.getAdminPharmacyProvinces();
    if (res?.provinces) {
      setProvinces(res.provinces);
    }
  };

  const fetchEntries = async (nextOffset = offset) => {
    setLoading(true);
    try {
      const res = await api.getAdminPharmacyPool({
        province: selectedProvince || undefined,
        district: selectedDistrict || undefined,
        search: search.trim() || undefined,
        onlyWithPhone,
        limit: PAGE_SIZE,
        offset: nextOffset,
      });
      if (res?.items) {
        setItems(res.items);
        setTotal(res.total || 0);
        if (res.summary) setSummary(res.summary);
        setDistricts(Array.isArray(res.districts) ? res.districts : []);
      }
    } catch (e: any) {
      toast.error("Eczacılar havuzu yüklenemedi: " + (e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProvinces();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEntries(offset);
    }, 180);
    return () => clearTimeout(timer);
  }, [selectedProvince, selectedDistrict, onlyWithPhone, search, offset]);

  const handleSelectProvinceFilter = (slug: string) => {
    setSelectedProvince(slug);
    setSelectedDistrict("");
    setOffset(0);
    if (slug) setSyncProvinceSlug(slug);
  };

  const handleSyncSingleProvince = async () => {
    if (!syncProvinceSlug || syncing || batchProgress.running) return;
    setSyncing(true);
    try {
      const res = await api.syncAdminPharmacyProvince({
        province_slug: syncProvinceSlug,
        enrichDuty,
        enrichOsm,
      });
      if (res?.success) {
        toast.success(
          `${res.province}: ${res.total_in_province} eczane havuza işlendi (${res.with_phone_in_province} telefon, ${res.with_address_in_province} adres).`
        );
        setSelectedProvince(res.province_slug);
        setSelectedDistrict("");
        setOffset(0);
        await Promise.all([fetchProvinces(), fetchEntries(0)]);
      } else {
        toast.error(res?.error || "İl senkronizasyonu başarısız.");
      }
    } catch (e: any) {
      toast.error("Senkronizasyon hatası: " + (e?.message || e));
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncAll81Provinces = async () => {
    if (provinces.length === 0 || syncing || batchProgress.running) return;
    cancelBatchRef.current = false;
    const queue = provinces.map((p) => p);
    setBatchProgress({ running: true, current: 0, total: queue.length, currentName: queue[0]?.name || "" });
    let successCount = 0;

    for (let i = 0; i < queue.length; i++) {
      if (cancelBatchRef.current) {
        toast.info("81 il toplu çekim işlemi durduruldu.");
        break;
      }
      const p = queue[i];
      setBatchProgress({ running: true, current: i + 1, total: queue.length, currentName: p.name });
      try {
        const res = await api.syncAdminPharmacyProvince({
          province_slug: p.slug,
          enrichDuty,
          enrichOsm,
        });
        if (res?.success) successCount++;
      } catch {
        // continue with remaining provinces
      }
      await new Promise((r) => setTimeout(r, 350));
    }

    setBatchProgress((prev) => ({ ...prev, running: false }));
    toast.success(`${successCount} il için canlı eczane senkronizasyonu tamamlandı.`);
    await Promise.all([fetchProvinces(), fetchEntries(0)]);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      pharmacy_name: "",
      pharmacist_name: "",
      province_slug: selectedProvince || syncProvinceSlug || "hatay",
      district: selectedDistrict || "",
      address: "",
      phone: "",
      email: "",
      notes: "",
    });
    setShowModal(true);
  };

  const openEditModal = (item: PharmacyRecord) => {
    setEditingItem(item);
    setForm({
      pharmacy_name: item.pharmacy_name || "",
      pharmacist_name: item.pharmacist_name || "",
      province_slug: item.province_slug || "hatay",
      district: item.district || "",
      address: item.address || "",
      phone: item.phone || "",
      email: item.email || "",
      notes: item.notes || "",
    });
    setShowModal(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.pharmacy_name.trim()) {
      toast.error("Eczane adı zorunludur.");
      return;
    }
    setSaving(true);
    try {
      const res = editingItem
        ? await api.updateAdminPharmacyEntry(editingItem.id, form)
        : await api.saveAdminPharmacyEntry(form);
      if (res?.success) {
        toast.success(editingItem ? "Eczane kaydı güncellendi." : "Eczane havuza eklendi.");
        setShowModal(false);
        await Promise.all([fetchProvinces(), fetchEntries(offset)]);
      } else {
        toast.error(res?.error || "Kaydedilemedi.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (item: PharmacyRecord) => {
    const res = await api.deleteAdminPharmacyEntry(item.id);
    if (res?.success) {
      toast.success(`${item.pharmacy_name} silindi.`);
      await Promise.all([fetchProvinces(), fetchEntries(offset)]);
    } else {
      toast.error(res?.error || "Silinemedi.");
    }
  };

  const handleExportExcel = async () => {
    const res = await api.getAdminPharmacyPool({
      province: selectedProvince || undefined,
      district: selectedDistrict || undefined,
      search: search.trim() || undefined,
      onlyWithPhone,
      limit: 1000,
      offset: 0,
    });
    const exportRows = (res?.items || items).map((r: PharmacyRecord) => ({
      "Plaka": r.plate_code || "",
      "İl": r.province,
      "İlçe": r.district || "",
      "Eczane Adı": r.pharmacy_name,
      "Eczacı": r.pharmacist_name || "",
      "Telefon": r.phone || "",
      "Adres": r.address || "",
      "E-Posta": r.email || "",
      "Enlem": r.latitude || "",
      "Boylam": r.longitude || "",
      "Kaynak": r.source || "",
    }));
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "EczacilarHavuzu");
    XLSX.writeFile(wb, `eczaneler-${selectedProvince || "turkiye"}.xlsx`);
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);
      if (!Array.isArray(rows) || rows.length === 0) {
        toast.error("Dosyada içe aktarılacak veri bulunamadı.");
        return;
      }
      const res = await api.importAdminPharmacyPool(rows);
      if (res?.success) {
        toast.success(`${res.imported} eczane aktarıldı (${res.skipped || 0} atlandı).`);
        await Promise.all([fetchProvinces(), fetchEntries(0)]);
      } else {
        toast.error(res?.error || "İçe aktarım başarısız.");
      }
    } catch (err: any) {
      toast.error("Excel okunamadı: " + (err?.message || err));
    } finally {
      e.target.value = "";
    }
  };

  const syncedProvincePills = useMemo(
    () => provinces.filter((p) => p.total_count > 0),
    [provinces]
  );

  const safeExternalMapHref = (item: PharmacyRecord) => {
    if (item.latitude && item.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${item.latitude},${item.longitude}`
      )}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${item.pharmacy_name} ${item.address || ""} ${item.district || ""} ${item.province}`
    )}`;
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="space-y-3">
      {/* Executive Header Card (Koyu Arka Plan + Beyaz Kontrast) */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="h-8 w-8 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                <Cross className="h-4 w-4 text-teal-300" />
              </span>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                Türkiye Eczacılar Havuzu (81 İl • İl &amp; İlçe Rehberi)
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-[10px] font-black text-teal-200 uppercase">
                TİTCK + Nöbetçi + OSM Çoklu Kaynak
              </span>
            </div>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>
                eczaneler.gen.tr sunucu isteklerini Cloudflare ile engellediğinden, sistem 81 il verisini doğrudan{" "}
                <b className="text-white">nobetcieczanen.com (TİTCK resmî listesi + nöbetçi adres/telefon)</b> ve{" "}
                <b className="text-white">OpenStreetMap Overpass</b> üzerinden çekip tek havuzda birleştirir.
              </span>
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
              <div className="text-[10px] text-slate-300 font-bold">Toplam Eczane</div>
              <div className="text-sm font-black text-white">{summary.total_records.toLocaleString("tr-TR")}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
              <div className="text-[10px] text-slate-300 font-bold">Telefonlu</div>
              <div className="text-sm font-black text-emerald-300">{summary.with_phone.toLocaleString("tr-TR")}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
              <div className="text-[10px] text-slate-300 font-bold">Adresli</div>
              <div className="text-sm font-black text-sky-300">{summary.with_address.toLocaleString("tr-TR")}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
              <div className="text-[10px] text-slate-300 font-bold">Çekilen İl</div>
              <div className="text-sm font-black text-amber-300">{summary.synced_provinces} / 81</div>
            </div>
          </div>
        </div>

        {/* Live Sync Control Strip */}
        <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={syncProvinceSlug}
              onChange={(e) => setSyncProvinceSlug(e.target.value)}
              disabled={syncing || batchProgress.running}
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white outline-none"
            >
              {provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.plate_code} - {p.name} ({p.total_count} kayıt)
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
              <input
                type="checkbox"
                checked={enrichDuty}
                onChange={(e) => setEnrichDuty(e.target.checked)}
                className="rounded border-slate-600 text-teal-500"
              />
              <span>Nöbetçi Adres/Tel</span>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
              <input
                type="checkbox"
                checked={enrichOsm}
                onChange={(e) => setEnrichOsm(e.target.checked)}
                className="rounded border-slate-600 text-teal-500"
              />
              <span>OSM Harita Telefon/Adres</span>
            </label>

            <button
              type="button"
              onClick={handleSyncSingleProvince}
              disabled={syncing || batchProgress.running}
              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Çekiliyor..." : "Seçili İli Canlı Çek"}</span>
            </button>

            {!batchProgress.running ? (
              <button
                type="button"
                onClick={handleSyncAll81Provinces}
                disabled={syncing}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>81 İli Sırayla Çek</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cancelBatchRef.current = true;
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" />
                <span>
                  Durdur ({batchProgress.current}/{batchProgress.total}: {batchProgress.currentName})
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImportExcel}
            />
            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-amber-300" />
              <span>Excel İçe Aktar</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Excel Dışa Aktar</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Eczane Ekle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Synced Provinces Strip */}
      {syncedProvincePills.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleSelectProvinceFilter("")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
              selectedProvince === ""
                ? "bg-slate-900 text-white border-slate-900 dark:bg-teal-600 dark:border-teal-600"
                : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
            }`}
          >
            Tüm İller ({summary.total_records})
          </button>
          {syncedProvincePills.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => handleSelectProvinceFilter(p.slug)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                selectedProvince === p.slug
                  ? "bg-teal-600 text-white border-teal-600"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400"
              }`}
            >
              <span>{p.name}</span>
              <span className="opacity-80 font-extrabold">({p.total_count})</span>
            </button>
          ))}
        </div>
      )}

      {/* Filter & Directory Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <select
              value={selectedProvince}
              onChange={(e) => handleSelectProvinceFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
            >
              <option value="">Tüm İller (81 İl)</option>
              {provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.plate_code} - {p.name} ({p.total_count})
                </option>
              ))}
            </select>

            <select
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setOffset(0);
              }}
              disabled={!selectedProvince || districts.length === 0}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none disabled:opacity-50"
            >
              <option value="">Tüm İlçeler</option>
              {districts.map((d) => (
                <option key={d.district_slug} value={d.district_slug}>
                  {d.district} ({d.count})
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setOffset(0);
                }}
                placeholder="Eczane adı, eczacı, adres veya telefon ara..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={onlyWithPhone}
                onChange={(e) => {
                  setOnlyWithPhone(e.target.checked);
                  setOffset(0);
                }}
              />
              <span>Sadece Telefonu Olanlar</span>
            </label>
          </div>

          <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Toplam <span className="font-black text-slate-900 dark:text-white">{total.toLocaleString("tr-TR")}</span> kayıt
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Eczane &amp; Eczacı</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">İl / İlçe</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Telefon</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Açık Adres &amp; Konum</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Kaynak</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 font-semibold">
                    Eczacılar havuzu yükleniyor...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 font-semibold">
                    Seçili filtreye uygun kayıt yok. Üst bölümden bir il seçip &ldquo;Seçili İli Canlı Çek&rdquo; butonuna basabilirsiniz.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="px-3 py-2">
                      <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-teal-500 shrink-0" />
                        <span>{item.pharmacy_name}</span>
                      </div>
                      {item.pharmacist_name && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 pl-3.5">
                          Ecz. {item.pharmacist_name}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="font-bold text-slate-800 dark:text-slate-100">{item.province}</span>
                      {item.district && (
                        <span className="text-slate-500 dark:text-slate-400"> / {item.district}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {item.phone ? (
                        <a
                          href={`tel:${item.phone.replace(/[^+\d]/g, "")}`}
                          className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          {item.phone}
                        </a>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 max-w-md">
                      <div className="flex items-start gap-1.5">
                        <span className="text-slate-700 dark:text-slate-200 line-clamp-2">
                          {item.address || <span className="text-slate-400 dark:text-slate-500">Adres bilgisi bekleniyor</span>}
                        </span>
                        <a
                          href={safeExternalMapHref(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 p-1 rounded bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50"
                          title="Google Haritalar'da Aç"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                        {item.source || "manual"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 cursor-pointer"
                          title="Düzenle"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(item)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > PAGE_SIZE && (
          <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Sayfa {currentPage} / {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Önceki
              </button>
              <button
                type="button"
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => setOffset(offset + PAGE_SIZE)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
              >
                Sonraki <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Pharmacy Modal (Viewport-Fit Compliant) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2 font-black text-sm">
                <CheckCircle2 className="h-4 w-4 text-teal-400" />
                <span>{editingItem ? "Eczane Kaydını Düzenle" : "Yeni Eczane Kaydı Ekle"}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEntry} className="p-4 space-y-3 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Eczane Adı *</label>
                  <input
                    type="text"
                    required
                    value={form.pharmacy_name}
                    onChange={(e) => setForm((f) => ({ ...f, pharmacy_name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                    placeholder="Örn. Hayat Eczanesi"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Eczacı Adı Soyadı</label>
                  <input
                    type="text"
                    value={form.pharmacist_name}
                    onChange={(e) => setForm((f) => ({ ...f, pharmacist_name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">İl *</label>
                  <select
                    value={form.province_slug}
                    onChange={(e) => setForm((f) => ({ ...f, province_slug: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                  >
                    {provinces.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.plate_code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">İlçe</label>
                  <input
                    type="text"
                    value={form.district}
                    onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                    placeholder="Örn. Antakya"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Telefon</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                    placeholder="+90 5XX XXX XX XX"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">E-Posta</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Açık Adres</label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Notlar</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
