import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogOut,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  CURRENCY_FX_APPROX,
  DisplayCurrency,
  formatInSelectedCurrency,
} from "../layout/developerThemesAndHelpers";

interface DeveloperB2BDataRoomPageProps {
  embeddedMode?: boolean;
  embeddedStoreId?: number;
  embeddedCompanyName?: string;
  embeddedProjects?: any[];
  embeddedUnits?: any[];
  embeddedAgency?: any;
}

export default function DeveloperB2BDataRoomPage({
  embeddedMode = false,
  embeddedStoreId,
  embeddedCompanyName,
  embeddedProjects,
  embeddedUnits,
  embeddedAgency,
}: DeveloperB2BDataRoomPageProps) {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();

  const [agencyCode, setAgencyCode] = useState(searchParams.get("code") || "");
  const [accessPin, setAccessPin] = useState(searchParams.get("pin") || "");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [session, setSession] = useState<any | null>(() =>
    embeddedMode
      ? {
          storeId: embeddedStoreId || 1,
          company: { company_name: embeddedCompanyName || "Atoll Development" },
          agency: embeddedAgency || {
            id: null,
            company_name: "Demo Yetkili Emlak Ofisi (Önizleme)",
            agency_code: "AG-KKTC-101",
            commission_rate: 8,
            bonus_commission_rate: 2,
            contract_status: "signed",
            contract_language_pair: "TR-EN",
          },
          projects: embeddedProjects || [],
          units: embeddedUnits || [],
        }
      : null
  );

  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [currency, setCurrency] = useState<DisplayCurrency>("GBP");
  const [unitStatusFilter, setUnitStatusFilter] = useState<"all" | "available" | "optioned" | "sold">("available");
  const [optionUnitModal, setOptionUnitModal] = useState<any | null>(null);
  const [optionForm, setOptionForm] = useState({
    request_type: "unit_option",
    investor_name: "",
    investor_nationality: "İngiltere",
    investor_phone_masked: "",
    notes: "",
  });
  const [submittingOption, setSubmittingOption] = useState(false);

  // Keep embedded mode synced with parent state
  useEffect(() => {
    if (!embeddedMode) return;
    setSession({
      storeId: embeddedStoreId || 1,
      company: { company_name: embeddedCompanyName || "Atoll Development" },
      agency: embeddedAgency || {
        id: null,
        company_name: "Yetkili Acente Görünümü (Panel Önizleme)",
        agency_code: "AG-KKTC-101",
        commission_rate: 8,
        bonus_commission_rate: 2,
        contract_status: "signed",
        contract_language_pair: "TR-EN",
      },
      projects: embeddedProjects || [],
      units: embeddedUnits || [],
    });
  }, [embeddedMode, embeddedStoreId, embeddedCompanyName, embeddedProjects, embeddedUnits, embeddedAgency]);

  // Auto-login if query params code & pin are present on public portal
  useEffect(() => {
    if (embeddedMode) return;
    const c = searchParams.get("code");
    const p = searchParams.get("pin");
    if (c && p && !session) {
      performLogin(c, p);
    }
  }, [embeddedMode]);

  const performLogin = async (code: string, pin: string) => {
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/developer-projects/b2b-portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug: slug || "atoll-construction",
          agencyCode: code,
          accessPin: pin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Giriş başarısız.");
      setSession(data);
      if (data.projects?.[0]) setSelectedProjectId(Number(data.projects[0].id));
      toast.success(`Hoş geldiniz, ${data.agency?.company_name}! Canlı Veri Odası açıldı.`);
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleDemoQuickFill = async () => {
    try {
      const res = await fetch("/api/developer-projects/seed-atoll-demo", { method: "POST" });
      const data = await res.json();
      if (data?.demoAgency?.agency_code && data?.demoAgency?.access_pin) {
        setAgencyCode(data.demoAgency.agency_code);
        setAccessPin(data.demoAgency.access_pin);
        await performLogin(data.demoAgency.agency_code, data.demoAgency.access_pin);
      }
    } catch {
      toast.error("Demo acente bilgileri yüklenemedi.");
    }
  };

  const projects: any[] = session?.projects || [];
  const activeProject = useMemo(() => {
    if (!projects.length) return null;
    return projects.find((p) => Number(p.id) === Number(selectedProjectId)) || projects[0];
  }, [projects, selectedProjectId]);

  const projectUnits = useMemo(() => {
    if (!activeProject) return [];
    const list = (session?.units || []).filter((u: any) => Number(u.project_id) === Number(activeProject.id));
    if (unitStatusFilter === "all") return list;
    return list.filter((u: any) => u.status === unitStatusFilter);
  }, [session?.units, activeProject, unitStatusFilter]);

  const logAgencyAction = async (
    actionType: string,
    projectName: string,
    unitLabel: string,
    detail: string
  ) => {
    if (!session?.storeId) return;
    try {
      await fetch("/api/developer-projects/b2b-portal/log-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_id: session.storeId,
          agency_id: session.agency?.id || null,
          agency_name: session.agency?.company_name || "Partner Acente",
          action_type: actionType,
          project_name: projectName,
          unit_label: unitLabel,
          detail,
        }),
      });
    } catch {
      // silent
    }
  };

  const handleDownloadMedia = async (item: any) => {
    await logAgencyAction(
      item.type === "pricelist" ? "pricelist_download" : "media_download",
      activeProject?.name || "",
      item.name,
      `Canlı Veri Odasından "${item.name}" dosyasını indirdi.`
    );
    const link = document.createElement("a");
    link.href = item.url;
    link.download = item.name || "proje-dosyasi.jpg";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`"${item.name}" indirildi ve geliştirici denetim kaydına işlendi.`);
  };

  const handleDownloadLivePricelist = async () => {
    if (!activeProject) return;
    await logAgencyAction(
      "pricelist_download",
      activeProject.name,
      `${projectUnits.length} Ünite`,
      `${activeProject.name} güncel ${currency} canlı fiyat ve müsaitlik tablosunu indirdi.`
    );
    const rows = [
      ["Proje", "Blok", "Kat", "Kapı No", "Tip", "Brüt m2", "Fiyat (" + currency + ")", "Durum"],
      ...projectUnits.map((u: any) => [
        activeProject.name,
        u.block_name,
        u.floor_level,
        u.unit_number,
        u.unit_type,
        u.gross_sqm,
        formatInSelectedCurrency(u.price, currency),
        u.status === "available" ? "Müsait" : u.status === "optioned" ? "Opsiyonlu" : "Satıldı",
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c || "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProject.name.replace(/\s+/g, "_")}_Canli_Fiyat_Listesi.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Güncel canlı fiyat listesi indirildi (Eski Excel/Drive sürümü yok!).");
  };

  const handleSubmitOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionUnitModal || !optionForm.investor_name.trim()) return;
    setSubmittingOption(true);
    try {
      const res = await fetch("/api/developer-projects/b2b-portal/submit-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_id: session.storeId,
          agency_id: session.agency?.id || null,
          agency_name: session.agency?.company_name,
          agency_country: session.agency?.country || "KKTC",
          request_type: optionForm.request_type,
          project_name: activeProject?.name,
          unit_code: optionUnitModal.unit_number,
          investor_name: optionForm.investor_name,
          investor_nationality: optionForm.investor_nationality,
          investor_phone_masked: optionForm.investor_phone_masked,
          budget_gbp: Number(optionUnitModal.price) || 0,
          notes: optionForm.notes,
        }),
      });
      if (!res.ok) throw new Error("Talep iletilemedi.");
      await logAgencyAction(
        "option_requested",
        activeProject?.name || "",
        optionUnitModal.unit_number,
        `${optionForm.investor_name} adına ${optionForm.request_type === "unit_option" ? "72 saatlik opsiyon" : "60 günlük müşteri zimmetleme"} talebi gönderdi.`
      );
      toast.success("Talebiniz geliştirici satış direktörlüğüne anında iletildi!");
      setOptionUnitModal(null);
      setOptionForm({
        request_type: "unit_option",
        investor_name: "",
        investor_nationality: "İngiltere",
        investor_phone_masked: "",
        notes: "",
      });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmittingOption(false);
    }
  };

  // PUBLIC LOGIN GATE
  if (!session && !embeddedMode) {
    return (
      <div className="min-h-screen bg-[#0D1520] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#131E2E] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-widest text-[#D8B46A] font-semibold">
              ProjeLP Canlı B2B Veri Odası
            </div>
            <h1 className="text-xl font-bold tracking-tight">Yetkili Emlak Ofisi Girişi</h1>
            <p className="text-xs text-slate-300">
              Google Drive klasörü aramadan güncel kapı no müsaitliği, 4K medya ve anlık fiyat listelerine sözleşmeli erişim.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              performLogin(agencyCode, accessPin);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Acente Kodu</label>
              <input
                required
                value={agencyCode}
                onChange={(e) => setAgencyCode(e.target.value)}
                placeholder="Örn: AG-KKTC-101"
                className="w-full px-3 py-2 rounded-lg bg-[#0B121C] border border-white/15 text-sm text-white font-mono outline-none focus:border-[#D8B46A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Erişim PIN</label>
              <input
                required
                type="password"
                value={accessPin}
                onChange={(e) => setAccessPin(e.target.value)}
                placeholder="4 haneli PIN"
                className="w-full px-3 py-2 rounded-lg bg-[#0B121C] border border-white/15 text-sm text-white font-mono outline-none focus:border-[#D8B46A]"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-lg bg-[#C49B5F] hover:bg-[#b58b4e] text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{loggingIn ? "Doğrulanıyor..." : "Veri Odasına Giriş Yap"}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={handleDemoQuickFill}
              className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#D8B46A] cursor-pointer"
            >
              Sunum İçin Tek Tıkla Yetkili Acente Demo Girişi Yap
            </button>
          </div>
        </div>
      </div>
    );
  }

  const companyName = session?.company?.company_name || session?.store?.name || "Atoll Development";
  const mediaVault: any[] = Array.isArray(activeProject?.media_vault) ? activeProject.media_vault : [];

  return (
    <div className={embeddedMode ? "space-y-3" : "min-h-screen bg-[#F7F5F0] text-slate-900 pb-10"}>
      {/* Header */}
      <div
        className={`${
          embeddedMode ? "rounded-xl" : ""
        } bg-[#101926] text-white px-4 py-3.5 border-b border-slate-800`}
      >
        <div className={`${embeddedMode ? "" : "max-w-7xl mx-auto"} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#D8B46A] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Canlı B2B Emlakçı Veri Odası · Sıfır Google Drive Kaosu</span>
            </div>
            <h2 className="text-base font-bold tracking-tight mt-0.5">
              {companyName} <span className="text-slate-400 font-normal">/ {session?.agency?.company_name}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 font-semibold font-mono">
              Komisyon: %{session?.agency?.commission_rate || 8} + %{session?.agency?.bonus_commission_rate || 2}
            </span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
              className="px-2.5 py-1 rounded-md bg-white/10 border border-white/20 text-white font-semibold outline-none"
            >
              {(Object.keys(CURRENCY_FX_APPROX) as DisplayCurrency[]).map((c) => (
                <option key={c} value={c} className="text-slate-900 bg-white">
                  {CURRENCY_FX_APPROX[c].label}
                </option>
              ))}
            </select>
            {!embeddedMode && (
              <button
                type="button"
                onClick={() => setSession(null)}
                className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıkış</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={`${embeddedMode ? "" : "max-w-7xl mx-auto px-4 pt-4"} space-y-4`}>
        {/* Project Selector Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {projects.map((p) => {
            const active = activeProject && Number(p.id) === Number(activeProject.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProjectId(Number(p.id))}
                className={`px-3 py-2 rounded-xl border text-left shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-[#101926] text-white border-[#101926]"
                    : "bg-white hover:bg-stone-50 text-slate-900 border-stone-200"
                }`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#C49B5F]" />
                  <span>{p.name}</span>
                </div>
                <div className={`text-[10px] font-mono tabular-nums mt-0.5 ${active ? "text-slate-300" : "text-slate-500"}`}>
                  {p.sub_region || p.region} · {p.available_units} Müsait
                </div>
              </button>
            );
          })}
        </div>

        {activeProject && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT 7 COLS: LIVE UNIT MATRIX */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    {activeProject.name} — Anlık Kapı No & Fiyat Matrisi
                  </h3>
                  <div className="text-[11px] text-slate-600">
                    Geliştirici fiyatı güncellediği saniye burada güncellenir — eski Excel/Drive riski sıfır.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadLivePricelist}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Canlı Fiyat Listesi İndir</span>
                  </button>
                </div>
              </div>

              <div className="px-4 py-2 border-b border-stone-100 flex items-center gap-1.5 text-xs">
                {(
                  [
                    { id: "available", label: "Sadece Müsaitler" },
                    { id: "all", label: "Tüm Üniteler" },
                    { id: "optioned", label: "Opsiyonlular" },
                    { id: "sold", label: "Satılanlar" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setUnitStatusFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer border ${
                      unitStatusFilter === f.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-stone-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-[10px] uppercase text-slate-600">
                      <th className="px-3 py-2 font-semibold">Kapı No / Blok</th>
                      <th className="px-3 py-2 font-semibold">Tip & m²</th>
                      <th className="px-3 py-2 font-semibold text-right">Canlı Fiyat</th>
                      <th className="px-3 py-2 font-semibold">Durum</th>
                      <th className="px-3 py-2 font-semibold text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {projectUnits.map((u: any) => (
                      <tr key={u.id} className="hover:bg-stone-50/70">
                        <td className="px-3 py-2">
                          <div className="font-mono font-bold text-slate-950">{u.unit_number}</div>
                          <div className="text-[10px] text-slate-500">
                            {u.block_name} · {u.floor_level}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-medium text-slate-900">{u.unit_type}</div>
                          <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                            {u.gross_sqm} m² Brüt · {u.view_direction}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-950 tabular-nums">
                          {formatInSelectedCurrency(u.price, currency)}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              u.status === "available"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : u.status === "optioned"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-rose-50 text-rose-800 border-rose-200"
                            }`}
                          >
                            {u.status === "available" ? "MÜSAİT" : u.status === "optioned" ? "OPSİYON" : "SATILDI"}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          {u.status === "available" ? (
                            <button
                              type="button"
                              onClick={() => setOptionUnitModal(u)}
                              className="px-2.5 py-1 rounded bg-[#101926] hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Opsiyon / Zimmetle
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {projectUnits.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                          Seçili filtrede ünite bulunamadı.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RIGHT 5 COLS: 4K MEDIA & TECHNICAL FILES VAULT (GOOGLE DRIVE KILLER) */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-stone-200 overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-stone-50 border-b border-stone-200">
                <h3 className="text-sm font-bold text-slate-950 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#B8924A]" />
                  <span>4K Medya, Kat Planı & Sunum Dosyaları</span>
                </h3>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Tek tıkla indirin veya müşterinize paylaşın. Tüm indirmeler yetkili acente hesabınızla kaydedilir.
                </div>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                {mediaVault.map((m: any) => (
                  <div
                    key={m.id || m.name}
                    className="flex items-center gap-3 p-2.5 rounded-lg border border-stone-200 hover:border-stone-300 bg-stone-50/40"
                  >
                    <img
                      src={m.url}
                      alt={m.name}
                      className="w-16 h-12 rounded-md object-cover border border-stone-200 shrink-0 bg-stone-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-950 truncate">{m.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {m.category || "Proje Dosyası"} {m.size ? `· ${m.size}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadMedia(m)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#101926] hover:bg-slate-800 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>İndir</span>
                    </button>
                  </div>
                ))}
                {mediaVault.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Bu proje için medya yüklenmemiş.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* OPTION / LEAD PROTECTION MODAL */}
      {optionUnitModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitOption}
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full overflow-hidden shadow-xl"
          >
            <div className="bg-[#101926] text-white px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {optionUnitModal.unit_number} — Opsiyon & Müşteri Zimmetleme
              </span>
              <button type="button" onClick={() => setOptionUnitModal(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="bg-stone-50 border border-stone-200 rounded-lg p-2.5 flex justify-between items-center">
                <div>
                  <div className="font-bold text-slate-950">
                    {activeProject?.name} · {optionUnitModal.unit_type}
                  </div>
                  <div className="text-slate-600">{optionUnitModal.block_name} · {optionUnitModal.floor_level}</div>
                </div>
                <div className="font-mono font-bold text-slate-950">
                  {formatInSelectedCurrency(optionUnitModal.price, currency)}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Talep Türü</label>
                <select
                  value={optionForm.request_type}
                  onChange={(e) => setOptionForm((p) => ({ ...p, request_type: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="unit_option">72 Saatlik Ünite Opsiyon Talebi</option>
                  <option value="lead_protection">60 Günlük Müşteri Zimmetleme (Lead Protection)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Yatırımcı Ad Soyad *</label>
                <input
                  required
                  value={optionForm.investor_name}
                  onChange={(e) => setOptionForm((p) => ({ ...p, investor_name: e.target.value }))}
                  placeholder="Örn: David Miller"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Uyruk / Ülke</label>
                  <input
                    value={optionForm.investor_nationality}
                    onChange={(e) => setOptionForm((p) => ({ ...p, investor_nationality: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Maskeli Telefon</label>
                  <input
                    value={optionForm.investor_phone_masked}
                    onChange={(e) => setOptionForm((p) => ({ ...p, investor_phone_masked: e.target.value }))}
                    placeholder="+44 7700 *** 123"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Not / Ziyaret Tarihi</label>
                <textarea
                  rows={2}
                  value={optionForm.notes}
                  onChange={(e) => setOptionForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setOptionUnitModal(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={submittingOption}
                  className="px-4 py-1.5 rounded-lg bg-[#101926] hover:bg-slate-800 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#D8B46A]" />
                  <span>{submittingOption ? "Gönderiliyor..." : "Geliştiriciye Gönder"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
