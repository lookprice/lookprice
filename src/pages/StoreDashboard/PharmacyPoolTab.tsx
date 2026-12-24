import React, { useState, useEffect, useMemo } from "react";
import * as XLSX from "xlsx";
import {
  Cross,
  Search,
  Phone,
  MapPin,
  Download,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../services/api";

interface ProvinceOption {
  plate_code: string;
  name: string;
  slug: string;
  total_count: number;
  with_phone_count: number;
  with_address_count: number;
}

interface PharmacyEntry {
  id: number;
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
}

interface PharmacyPoolTabProps {
  storeId: number;
  isTr: boolean;
}

export default function PharmacyPoolTab({ storeId, isTr }: PharmacyPoolTabProps) {
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<string>("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("");
  const [districts, setDistricts] = useState<{ district: string; district_slug: string; count: number }[]>([]);
  const [items, setItems] = useState<PharmacyEntry[]>([]);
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
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const PAGE_SIZE = 100;

  const fetchProvinces = async () => {
    const res = await api.getStorePharmacyProvinces(storeId);
    if (res?.provinces) {
      setProvinces(res.provinces);
    }
  };

  const fetchEntries = async (nextOffset = offset) => {
    setLoading(true);
    try {
      const res = await api.getStorePharmacyPool({
        storeId,
        province: selectedProvince || undefined,
        district: selectedDistrict || undefined,
        search: search.trim() || undefined,
        onlyWithPhone,
        limit: PAGE_SIZE,
        offset: nextOffset,
      });
      if (res?.error) {
        toast.error(res.error);
        setItems([]);
      } else if (res?.items) {
        setItems(res.items);
        setTotal(res.total || 0);
        if (res.summary) setSummary(res.summary);
        setDistricts(Array.isArray(res.districts) ? res.districts : []);
      }
    } catch (e: any) {
      toast.error(e?.message || (isTr ? "Veri yüklenemedi" : "Failed to load directory"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProvinces();
  }, [storeId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEntries(offset);
    }, 180);
    return () => clearTimeout(timer);
  }, [storeId, selectedProvince, selectedDistrict, onlyWithPhone, search, offset]);

  const syncedProvinces = useMemo(
    () => provinces.filter((p) => p.total_count > 0),
    [provinces]
  );

  const handleCopyInfo = async (item: PharmacyEntry) => {
    const text = [
      item.pharmacy_name,
      `${item.province}${item.district ? ` / ${item.district}` : ""}`,
      item.phone ? `Tel: ${item.phone}` : "",
      item.address ? `Adres: ${item.address}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      toast.success(isTr ? "İletişim bilgisi kopyalandı." : "Copied contact details.");
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1500);
    } catch {
      toast.error(isTr ? "Panoya kopyalanamadı." : "Clipboard copy failed.");
    }
  };

  const handleExportExcel = async () => {
    const res = await api.getStorePharmacyPool({
      storeId,
      province: selectedProvince || undefined,
      district: selectedDistrict || undefined,
      search: search.trim() || undefined,
      onlyWithPhone,
      limit: 1000,
      offset: 0,
    });
    const list = res?.items || items;
    const rows = list.map((r: PharmacyEntry) => ({
      "Plaka": r.plate_code || "",
      "İl": r.province,
      "İlçe": r.district || "",
      "Eczane Adı": r.pharmacy_name,
      "Eczacı": r.pharmacist_name || "",
      "Telefon": r.phone || "",
      "Açık Adres": r.address || "",
      "E-Posta": r.email || "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "EczacilarDeposu");
    XLSX.writeFile(wb, `eczacilar-deposu-${selectedProvince || "turkiye"}.xlsx`);
  };

  const safeMapUrl = (item: PharmacyEntry) => {
    if (item.latitude && item.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${item.latitude},${item.longitude}`
      )}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${item.pharmacy_name} ${item.address || ""} ${item.district || ""} ${item.province}`
    )}`;
  };

  const toWaDigits = (phone?: string | null) => {
    if (!phone) return "";
    const d = phone.replace(/\D/g, "");
    if (d.startsWith("905") && d.length === 12) return d;
    if (d.startsWith("05") && d.length === 11) return `9${d}`;
    if (d.startsWith("5") && d.length === 10) return `90${d}`;
    return "";
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="space-y-3">
      {/* Single Integrated Module Header Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-3.5 sm:p-4 border border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
            <Cross className="h-5 w-5 text-teal-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                {isTr ? "Eczacılar Deposu (Türkiye İl & İlçe Rehberi)" : "Pharmacy Directory (Turkey B2B)"}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-[10px] font-black text-teal-200 uppercase">
                B2B Portföy
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {isTr
                ? "İl ve ilçe bazlı güncel eczane isimleri, açık adresler, telefon numaraları ve harita konumlarına tek ekrandan erişin."
                : "Browse verified Turkish pharmacies by province and district with phone, address, and map coordinates."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
            <div className="text-[10px] text-slate-300 font-bold">Eczane</div>
            <div className="text-sm font-black text-white">{summary.total_records.toLocaleString("tr-TR")}</div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
            <div className="text-[10px] text-slate-300 font-bold">Telefonlu</div>
            <div className="text-sm font-black text-emerald-300">{summary.with_phone.toLocaleString("tr-TR")}</div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
            <div className="text-[10px] text-slate-300 font-bold">Aktif İl</div>
            <div className="text-sm font-black text-amber-300">{summary.synced_provinces} / 81</div>
          </div>
          <button
            type="button"
            onClick={() => {
              fetchProvinces();
              fetchEntries(offset);
            }}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Yenile</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Excel İndir</span>
          </button>
        </div>
      </div>

      {/* Synced Province Quick Pills */}
      {syncedProvinces.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setSelectedProvince("");
              setSelectedDistrict("");
              setOffset(0);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
              selectedProvince === ""
                ? "bg-slate-900 text-white border-slate-900 dark:bg-teal-600 dark:border-teal-600"
                : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
            }`}
          >
            Tümü ({summary.total_records})
          </button>
          {syncedProvinces.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => {
                setSelectedProvince(p.slug);
                setSelectedDistrict("");
                setOffset(0);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                selectedProvince === p.slug
                  ? "bg-teal-600 text-white border-teal-600"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400"
              }`}
            >
              {p.name} ({p.total_count})
            </button>
          ))}
        </div>
      )}

      {/* Filter Bar + High-Density Directory Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <select
              value={selectedProvince}
              onChange={(e) => {
                setSelectedProvince(e.target.value);
                setSelectedDistrict("");
                setOffset(0);
              }}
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
                placeholder="Eczane adı, eczacı, mahalle/cadde veya telefon..."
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
              <span>Telefonu Olanlar</span>
            </label>
          </div>

          <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Gösterilen: <span className="font-black text-slate-900 dark:text-white">{total.toLocaleString("tr-TR")}</span> kayıt
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Eczane &amp; Yetkili</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">İl / İlçe</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Telefon &amp; WhatsApp</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase">Açık Adres</th>
                <th className="px-3 py-2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase text-right">Hızlı Aksiyon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 font-semibold">
                    Eczacılar deposu yükleniyor...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 font-semibold">
                    Henüz bu filtreye uygun eczane kaydı bulunmuyor. Kaptan Köşkü &gt; Eczacılar Havuzu üzerinden ilgili ili çektiğinizde burada anında listelenir.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const waDigits = toWaDigits(item.phone);
                  return (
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
                        <div className="flex items-center gap-1.5">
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
                          {waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[9px] font-black inline-flex items-center gap-0.5"
                              title="WhatsApp Mesajı Gönder"
                            >
                              <MessageCircle className="h-2.5 w-2.5" />
                              WP
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 max-w-md">
                        <span className="text-slate-700 dark:text-slate-200 line-clamp-2">
                          {item.address || <span className="text-slate-400 dark:text-slate-500">—</span>}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={safeMapUrl(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[10px] font-bold inline-flex items-center gap-1"
                            title="Haritada Konumunu Aç"
                          >
                            <MapPin className="h-3 w-3 text-indigo-500" />
                            <span>Harita</span>
                            <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyInfo(item)}
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="İletişim Bilgisini Kopyala"
                          >
                            {copiedId === item.id ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                            )}
                            <span>{copiedId === item.id ? "Kopyalandı" : "Kopyala"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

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
    </div>
  );
}
