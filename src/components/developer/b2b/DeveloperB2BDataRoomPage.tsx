import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Archive,
  ArrowLeft,
  BookmarkPlus,
  Building2,
  Check,
  CheckSquare,
  ChevronDown,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Home,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Play,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Waves,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  CURRENCY_FX_APPROX,
  DisplayCurrency,
  formatInSelectedCurrency,
} from "../layout/developerThemesAndHelpers";
import {
  getGoogleDrivePreviewUrl,
  getYouTubeEmbedUrl,
  isDirectVideoFileUrl,
  isDownloadableAssetUrl,
  isYouTubeUrl,
  resolveDisplayImageUrl,
} from "../developerProjectUtils";

interface DeveloperB2BDataRoomPageProps {
  embeddedMode?: boolean;
  embeddedStoreId?: number;
  embeddedCompanyName?: string;
  embeddedProjects?: any[];
  embeddedUnits?: any[];
  embeddedAgency?: any;
}

const getRoleDisplayLabel = (role?: string): string => {
  switch (String(role || "").toLowerCase()) {
    case "exterior":
      return "Dış Konum Açısı";
    case "interior":
      return "İç Mekan";
    case "window_view":
      return "Pencere Manzarası";
    case "floorplan":
      return "3B Kat Planı";
    case "lifestyle":
      return "Sahil & Havuz";
    case "masterplan":
      return "Masterplan";
    case "video":
      return "Tanıtım Videosu";
    case "pricelist":
      return "Fiyat Listesi";
    default:
      return "Proje Dosyası";
  }
};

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
  const navigate = useNavigate();
  const returnUrl = searchParams.get("from") || `/s/${slug || "atoll-construction"}`;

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

  const [selectedProjectIds, setSelectedProjectIds] = useState<number[]>([]);
  const [isProjectPickerOpen, setIsProjectPickerOpen] = useState(false);
  const [projectPickerSearch, setProjectPickerSearch] = useState("");
  const projectPickerRef = useRef<HTMLDivElement | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [selectedMediaKeys, setSelectedMediaKeys] = useState<string[]>([]);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [previewItem, setPreviewItem] = useState<any | null>(null);
  const [currency, setCurrency] = useState<DisplayCurrency>("GBP");
  const [unitStatusFilter, setUnitStatusFilter] = useState<
    "all" | "available" | "optioned" | "sold"
  >("available");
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

  useEffect(() => {
    if (!previewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewItem]);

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
      if (data.projects?.[0]) setSelectedProjectIds([Number(data.projects[0].id)]);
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
  const projectByIdMap = useMemo(() => {
    const map = new Map<number, any>();
    projects.forEach((p) => map.set(Number(p.id), p));
    return map;
  }, [projects]);

  useEffect(() => {
    if (!projects.length) return;
    setSelectedProjectIds((prev) => {
      const valid = prev.filter((id) => projectByIdMap.has(Number(id)));
      return valid.length > 0 ? valid : [Number(projects[0].id)];
    });
  }, [projects, projectByIdMap]);

  useEffect(() => {
    if (!isProjectPickerOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (projectPickerRef.current && !projectPickerRef.current.contains(e.target as Node)) {
        setIsProjectPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsProjectPickerOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isProjectPickerOpen]);

  const selectedProjects = useMemo(() => {
    if (!projects.length) return [];
    const matched = projects.filter((p) => selectedProjectIds.includes(Number(p.id)));
    return matched.length > 0 ? matched : [projects[0]];
  }, [projects, selectedProjectIds]);

  const projectUnits = useMemo(() => {
    if (!selectedProjects.length) return [];
    const allowedIds = new Set(selectedProjects.map((p) => Number(p.id)));
    const list = (session?.units || []).filter((u: any) => allowedIds.has(Number(u.project_id)));
    if (unitStatusFilter === "all") return list;
    return list.filter((u: any) => u.status === unitStatusFilter);
  }, [session?.units, selectedProjects, unitStatusFilter]);

  const selectedUnit = useMemo(() => {
    if (!projectUnits.length) return null;
    return (
      projectUnits.find((u: any) => Number(u.id) === Number(selectedUnitId)) || projectUnits[0]
    );
  }, [projectUnits, selectedUnitId]);

  const activeProject = useMemo(() => {
    if (!projects.length) return null;
    if (selectedUnit && projectByIdMap.has(Number(selectedUnit.project_id))) {
      return projectByIdMap.get(Number(selectedUnit.project_id));
    }
    return selectedProjects[0] || projects[0];
  }, [projects, selectedProjects, selectedUnit, projectByIdMap]);

  const toggleProjectSelection = (projId: number) => {
    setSelectedProjectIds((prev) => {
      const exists = prev.includes(projId);
      if (exists) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== projId);
      }
      return [...prev, projId];
    });
    setSelectedUnitId(null);
  };

  const selectOnlyProject = (projId: number) => {
    setSelectedProjectIds([projId]);
    setSelectedUnitId(null);
    setIsProjectPickerOpen(false);
  };

  const selectAllProjects = () => {
    setSelectedProjectIds(projects.map((p) => Number(p.id)));
    setSelectedUnitId(null);
  };

  // Reset media selection cleanly when switching projects or units
  useEffect(() => {
    setSelectedMediaKeys([]);
  }, [activeProject?.id, selectedUnit?.id]);

  // Build categorized & deduplicated 3-tier media sections for the selected Door Number
  const categorizedMedia = useMemo(() => {
    const vault: any[] = Array.isArray(activeProject?.media_vault)
      ? activeProject.media_vault
      : [];
    const normUnitNo = String(selectedUnit?.unit_number || "").trim().toLowerCase();
    const normUnitType = String(selectedUnit?.unit_type || "").trim().toLowerCase();

    const seenKeys = new Set<string>();
    const makeKey = (m: any, idx: number) =>
      String(m?.id || m?.url || m?.name || idx);

    const doorSpecific: any[] = [];
    const unitTypeMedia: any[] = [];
    const commonAreaMedia: any[] = [];

    // Tier 1: Strictly this Door Number's photos/media
    if (normUnitNo) {
      vault.forEach((m, idx) => {
        const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
        if (mUnitNo && mUnitNo === normUnitNo) {
          const k = makeKey(m, idx);
          if (!seenKeys.has(k)) {
            seenKeys.add(k);
            doorSpecific.push({ ...m, _b2bKey: k });
          }
        }
      });
    }

    // Tier 2: Matching Unit Type floorplans, renders & type pricelists (excluding unit_number overrides)
    if (normUnitType) {
      vault.forEach((m, idx) => {
        const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
        const mTypeMatch = String(m?.unit_type_match || "").trim().toLowerCase();
        if (!mUnitNo && mTypeMatch === normUnitType) {
          const k = makeKey(m, idx);
          if (!seenKeys.has(k)) {
            seenKeys.add(k);
            unitTypeMedia.push({ ...m, _b2bKey: k });
          }
        }
      });
    }

    // Tier 3: Site-wide Common Areas, Pools, Beaches, Masterplan & Shared Docs
    vault.forEach((m, idx) => {
      const mUnitNo = String(m?.unit_number_match || "").trim().toLowerCase();
      const mTypeMatch = String(m?.unit_type_match || "").trim().toLowerCase();
      const isCommon =
        !mTypeMatch ||
        mTypeMatch === "__common_area__" ||
        mTypeMatch === "common_areas" ||
        mTypeMatch === "all";
      if (!mUnitNo && isCommon) {
        const k = makeKey(m, idx);
        if (!seenKeys.has(k)) {
          seenKeys.add(k);
          commonAreaMedia.push({ ...m, _b2bKey: k });
        }
      }
    });

    const allKitItems = [...doorSpecific, ...unitTypeMedia, ...commonAreaMedia];
    const allDownloadable = allKitItems.filter((m) => isDownloadableAssetUrl(m.url));

    return {
      doorSpecific,
      unitTypeMedia,
      commonAreaMedia,
      allKitItems,
      allDownloadable,
    };
  }, [activeProject, selectedUnit]);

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

  const triggerSingleDownload = async (item: any) => {
    const cleanUrl = String(item?.url || "").trim();
    if (!cleanUrl) return;

    await logAgencyAction(
      item.type === "pricelist" ? "pricelist_download" : "media_download",
      activeProject?.name || "",
      selectedUnit?.unit_number ? `${selectedUnit.unit_number} · ${item.name}` : item.name,
      `Canlı Veri Odasından "${item.name}" dosyasını indirdi.`
    );

    if (isYouTubeUrl(cleanUrl)) {
      window.open(cleanUrl, "_blank", "noopener,noreferrer");
      toast.success(`"${item.name}" YouTube videosu yeni sekmede açıldı.`);
      return;
    }

    const proxyUrl = `/api/developer-projects/download-asset?url=${encodeURIComponent(
      cleanUrl
    )}&filename=${encodeURIComponent(item.name || "proje-dosyasi")}`;
    const link = document.createElement("a");
    link.href = proxyUrl;
    link.download = item.name || "proje-dosyasi";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`"${item.name}" indirildi ve geliştirici denetim kaydına işlendi.`);
  };

  const triggerZipPackageDownload = async (items: any[], archiveLabel: string) => {
    const downloadable = (items || []).filter((m) => isDownloadableAssetUrl(m?.url));
    if (downloadable.length === 0) {
      toast.info("İndirilebilir dosya bulunamadı.");
      return;
    }
    if (downloadable.length === 1) {
      await triggerSingleDownload(downloadable[0]);
      return;
    }

    setDownloadingZip(true);
    try {
      const res = await fetch("/api/developer-projects/download-zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          archiveName: archiveLabel,
          items: downloadable.map((m) => ({
            url: m.url,
            filename: m.name || "medya-dosyasi",
          })),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "ZIP arşivi oluşturulamadı.");
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `${archiveLabel.replace(/[^a-zA-Z0-9ğüşöçıİĞÜŞÖÇ_.-]+/g, "_")}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);

      await logAgencyAction(
        "media_download",
        activeProject?.name || "",
        selectedUnit?.unit_number || archiveLabel,
        `${downloadable.length} dosyayı tek ZIP satış paketi olarak indirdi (${archiveLabel}).`
      );
      toast.success(`${downloadable.length} dosya tek ZIP paketi olarak indirildi.`);
    } catch (err: any) {
      toast.error(err.message || "ZIP paketi indirilemedi.");
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleDownloadLivePricelist = async () => {
    if (!activeProject) return;
    const scopeLabel =
      selectedProjects.length > 1
        ? `${selectedProjects.length} Seçili Proje`
        : activeProject.name;
    await logAgencyAction(
      "pricelist_download",
      scopeLabel,
      `${projectUnits.length} Ünite`,
      `${scopeLabel} güncel ${currency} canlı fiyat ve müsaitlik tablosunu indirdi.`
    );
    const rows = [
      ["Proje", "Blok", "Kat", "Kapı No", "Tip", "Brüt m2", "Fiyat (" + currency + ")", "Durum"],
      ...projectUnits.map((u: any) => {
        const unitProj = projectByIdMap.get(Number(u.project_id)) || activeProject;
        return [
          unitProj.name,
          u.block_name,
          u.floor_level,
          u.unit_number,
          u.unit_type,
          u.gross_sqm,
          formatInSelectedCurrency(u.price, currency),
          u.status === "available" ? "Müsait" : u.status === "optioned" ? "Opsiyonlu" : "Satıldı",
        ];
      }),
    ];
    const csv =
      "\uFEFF" +
      rows
        .map((r) => r.map((c) => `"${String(c || "").replace(/"/g, '""')}"`).join(";"))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const filePrefix =
      selectedProjects.length > 1
        ? `Secili_${selectedProjects.length}_Proje`
        : activeProject.name.replace(/\s+/g, "_");
    a.download = `${filePrefix}_Canli_Fiyat_Listesi.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Güncel fiyat listesi indirildi.");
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
        `${optionForm.investor_name} adına ${
          optionForm.request_type === "unit_option"
            ? "72 saatlik opsiyon"
            : "60 günlük müşteri zimmetleme"
        } talebi gönderdi.`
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
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] uppercase tracking-widest text-[#D8B46A] font-semibold">
                ProjeLP Canlı B2B Veri Odası
              </div>
              <h1 className="text-xl font-bold tracking-tight">Yetkili Emlak Ofisi Girişi</h1>
              <p className="text-xs text-slate-300">
                Yetkili emlak ofisleri için anlık kapı numarası müsaitliği, daireye özel görsel arşivi ve güncel fiyat listesi erişimi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(returnUrl)}
              title="Web Sitesine Dön"
              aria-label="Web Sitesine Dön"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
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
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDemoQuickFill}
                  title="Sunum İçin Tek Tıkla Demo Acente Girişi"
                  aria-label="Sunum İçin Tek Tıkla Demo Acente Girişi"
                  className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[#D8B46A] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <span className="text-[11px] text-slate-400">Tek Tıkla Demo Girişi</span>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                title={loggingIn ? "Doğrulanıyor..." : "Veri Odasına Giriş Yap"}
                aria-label={loggingIn ? "Doğrulanıyor..." : "Veri Odasına Giriş Yap"}
                className="w-11 h-10 rounded-lg bg-[#C49B5F] hover:bg-[#b58b4e] text-slate-950 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
              >
                {loggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const companyName = session?.company?.company_name || session?.store?.name || "Atoll Development";
  const allDownloadableKeys = categorizedMedia.allKitItems.map((m) => m._b2bKey);
  const selectedKitItems = categorizedMedia.allKitItems.filter((m) =>
    selectedMediaKeys.includes(m._b2bKey)
  );
  const selectedDownloadableCount = selectedKitItems.filter((m) =>
    isDownloadableAssetUrl(m.url)
  ).length;
  const allSelected =
    allDownloadableKeys.length > 0 &&
    allDownloadableKeys.every((k) => selectedMediaKeys.includes(k));

  const toggleMediaSelection = (key: string) => {
    setSelectedMediaKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleSelectAllMedia = () => {
    if (allSelected) {
      setSelectedMediaKeys([]);
    } else {
      setSelectedMediaKeys(allDownloadableKeys);
    }
  };

  const renderMediaCard = (m: any) => {
    const isYt = isYouTubeUrl(m.url);
    const isVideo = m.type === "video" || m.media_role === "video" || isYt;
    const isPdf = String(m.url || "").toLowerCase().includes(".pdf") || m.type === "pricelist";
    const canDownload = isDownloadableAssetUrl(m.url);
    const isChecked = selectedMediaKeys.includes(m._b2bKey);
    const thumb = resolveDisplayImageUrl(m.url, activeProject?.cover_image);

    return (
      <div
        key={m._b2bKey}
        className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all ${
          isChecked
            ? "bg-indigo-50/70 border-indigo-500 ring-1 ring-indigo-500/20"
            : "bg-stone-50/50 border-stone-200 hover:border-stone-300"
        }`}
      >
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => toggleMediaSelection(m._b2bKey)}
          className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer shrink-0"
          title="Toplu ZIP indirme için seç"
        />
        <button
          type="button"
          onClick={() => setPreviewItem({ ...m, thumb })}
          className="relative w-14 h-11 rounded-md overflow-hidden border border-stone-200 shrink-0 bg-stone-100 cursor-pointer group"
          title="Büyüt / Önizle"
        >
          {isPdf && !thumb ? (
            <div className="w-full h-full flex items-center justify-center bg-slate-800 text-white">
              <FileText className="w-4 h-4" />
            </div>
          ) : (
            <img
              src={thumb}
              alt={m.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            />
          )}
          {isVideo && (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35">
              <Play className="w-3.5 h-3.5 text-white fill-current" />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setPreviewItem({ ...m, thumb })}
            className="text-xs font-semibold text-slate-950 hover:text-indigo-700 truncate block w-full text-left cursor-pointer"
            title={m.name}
          >
            {m.name}
          </button>
          <div className="text-[10px] text-slate-600 flex items-center gap-1.5 flex-wrap">
            <span className="px-1.5 py-0.5 rounded bg-white border border-stone-200 font-medium text-slate-700">
              {getRoleDisplayLabel(m.media_role)}
            </span>
            <span>{m.category || "Proje Dosyası"}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewItem({ ...m, thumb })}
            className="w-7 h-7 rounded-md bg-white hover:bg-indigo-600 text-slate-700 hover:text-white border border-stone-200 flex items-center justify-center cursor-pointer transition-colors"
            title="Önizle"
            aria-label="Önizle"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          {canDownload ? (
            <button
              type="button"
              onClick={() => triggerSingleDownload(m)}
              className="w-7 h-7 rounded-md bg-[#101926] hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer transition-colors"
              title="İndir"
              aria-label="İndir"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => triggerSingleDownload(m)}
              className="w-7 h-7 rounded-md bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer transition-colors"
              title="Aç / İzle"
              aria-label="Aç / İzle"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={embeddedMode ? "space-y-3" : "min-h-screen bg-[#F7F5F0] text-slate-900 pb-10"}>
      {/* Header */}
      <div
        className={`${
          embeddedMode ? "rounded-xl" : ""
        } bg-[#101926] text-white px-4 py-3.5 border-b border-slate-800`}
      >
        <div
          className={`${
            embeddedMode ? "" : "max-w-7xl mx-auto"
          } flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {!embeddedMode && (
              <button
                type="button"
                onClick={() => navigate(returnUrl)}
                title="Web Sitesine Dön"
                aria-label="Web Sitesine Dön"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#D8B46A] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Kurumsal B2B Emlakçı Portalı</span>
              </div>
              <h2 className="text-base font-bold tracking-tight mt-0.5 truncate">
                {companyName}{" "}
                <span className="text-slate-400 font-normal">/ {session?.agency?.company_name}</span>
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 font-semibold font-mono tabular-nums">
              Komisyon: %{session?.agency?.commission_rate || 8} + %
              {session?.agency?.bonus_commission_rate || 2}
            </span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
              aria-label="Para Birimi"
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
                title="Çıkış Yap"
                aria-label="Çıkış Yap"
                className="w-8 h-8 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={`${embeddedMode ? "" : "max-w-7xl mx-auto px-4 pt-4"} space-y-4`}>
        {/* Collapsible Multi-Select Project Selector (Mobile & Desktop) */}
        <div ref={projectPickerRef} className="relative">
          <div className="bg-white border border-stone-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
            <button
              type="button"
              onClick={() => setIsProjectPickerOpen((prev) => !prev)}
              className="flex-1 min-w-0 flex items-center justify-between gap-2.5 px-2 py-1 rounded-lg hover:bg-stone-50 transition-colors cursor-pointer text-left"
              aria-expanded={isProjectPickerOpen}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#101926] text-[#D8B46A] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Proje Seçimi
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-stone-100 border border-stone-200 text-[10px] font-mono font-semibold text-slate-700">
                      {selectedProjects.length}/{projects.length} Seçili
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-mono font-semibold text-emerald-800">
                      {selectedProjects.reduce((sum, p) => sum + Number(p.available_units || 0), 0)} Müsait
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-950 truncate mt-0.5">
                    {selectedProjects.length === projects.length && projects.length > 1
                      ? `Tüm Projeler (${projects.map((p) => p.name).join(", ")})`
                      : selectedProjects.length === 1
                      ? `${selectedProjects[0].name} · ${selectedProjects[0].sub_region || selectedProjects[0].region || ""}`
                      : selectedProjects.map((p) => p.name).join(", ")}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-600 shrink-0 transition-transform duration-200 ${
                  isProjectPickerOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedProjects.length === projects.length) {
                      selectOnlyProject(Number(projects[0].id));
                    } else {
                      selectAllProjects();
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] hover:bg-stone-100 text-slate-800 border border-stone-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                >
                  {selectedProjects.length === projects.length
                    ? "Tek Projeye Dön"
                    : `Tümünü Seç (${projects.length})`}
                </button>
              )}
            </div>
          </div>

          {isProjectPickerOpen && (
            <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden">
              <div className="px-3 py-2 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={projectPickerSearch}
                    onChange={(e) => setProjectPickerSearch(e.target.value)}
                    placeholder="Proje adı veya bölge filtrele..."
                    className="w-full pl-8 pr-2.5 py-1 bg-white border border-stone-300 rounded-lg text-xs text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={selectAllProjects}
                    className="px-2 py-1 rounded-md bg-white hover:bg-stone-100 text-slate-800 border border-stone-300 font-semibold cursor-pointer"
                  >
                    Tümünü İşaretle
                  </button>
                  {projects[0] && (
                    <button
                      type="button"
                      onClick={() => selectOnlyProject(Number(projects[0].id))}
                      className="px-2 py-1 rounded-md bg-white hover:bg-stone-100 text-slate-700 border border-stone-300 font-semibold cursor-pointer"
                    >
                      Sadece İlki
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsProjectPickerOpen(false)}
                    className="px-2.5 py-1 rounded-md bg-[#101926] hover:bg-slate-800 text-white font-semibold cursor-pointer"
                  >
                    Uygula
                  </button>
                </div>
              </div>

              <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-72 overflow-y-auto">
                {projects
                  .filter((p) => {
                    const q = projectPickerSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(p.name || "").toLowerCase().includes(q) ||
                      String(p.sub_region || p.region || "").toLowerCase().includes(q)
                    );
                  })
                  .map((p) => {
                    const pid = Number(p.id);
                    const checked = selectedProjectIds.includes(pid);
                    return (
                      <div
                        key={p.id}
                        onClick={() => toggleProjectSelection(pid)}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? "bg-[#101926] text-white border-[#101926]"
                            : "bg-white hover:bg-stone-50 text-slate-900 border-stone-200"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                              checked
                                ? "bg-[#D8B46A] border-[#D8B46A] text-[#101926]"
                                : "bg-white border-stone-300 text-transparent"
                            }`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{p.name}</div>
                            <div
                              className={`text-[10px] font-mono tabular-nums truncate ${
                                checked ? "text-slate-300" : "text-slate-500"
                              }`}
                            >
                              {p.sub_region || p.region} · {p.available_units} Müsait
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectOnlyProject(pid);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 cursor-pointer border ${
                            checked
                              ? "bg-white/10 hover:bg-white/20 text-[#D8B46A] border-white/15"
                              : "bg-stone-100 hover:bg-stone-200 text-slate-700 border-stone-200"
                          }`}
                          title="Yalnızca bu projeyi aç"
                        >
                          Tek
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {activeProject && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT 7 COLS: CLICKABLE LIVE UNIT MATRIX */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    {selectedProjects.length > 1
                      ? `${selectedProjects.length} Seçili Proje — Anlık Kapı No & Fiyat Matrisi`
                      : `${activeProject.name} — Anlık Kapı No & Fiyat Matrisi`}
                  </h3>
                  <div className="text-[11px] text-slate-600">
                    Sağdaki pazarlama paketini ve özel fotoğrafları görmek için bir kapı numarasına tıklayın.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadLivePricelist}
                    title="Canlı Fiyat Listesi İndir (.csv)"
                    aria-label="Canlı Fiyat Listesi İndir (.csv)"
                    className="w-8 h-8 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-4 py-2 border-b border-stone-100">
                <div className="md:hidden">
                  <select
                    value={unitStatusFilter}
                    onChange={(e) =>
                      setUnitStatusFilter(e.target.value as "available" | "all" | "optioned" | "sold")
                    }
                    aria-label="Ünite Durum Filtresi"
                    className="w-full px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 border border-stone-300 outline-none cursor-pointer"
                  >
                    <option value="available">Durum: Sadece Müsaitler</option>
                    <option value="all">Durum: Tüm Üniteler</option>
                    <option value="optioned">Durum: Opsiyonlular</option>
                    <option value="sold">Durum: Satılanlar</option>
                  </select>
                </div>
                <div className="hidden md:flex items-center gap-1.5 text-xs flex-wrap">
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
                    {projectUnits.map((u: any) => {
                      const isRowSelected =
                        selectedUnit && Number(u.id) === Number(selectedUnit.id);
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setSelectedUnitId(Number(u.id))}
                          className={`cursor-pointer transition-colors ${
                            isRowSelected
                              ? "bg-[#FAF6EE] ring-1 ring-inset ring-[#B8924A]"
                              : "hover:bg-stone-50/70"
                          }`}
                        >
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-950">
                                {u.unit_number}
                              </span>
                              {isRowSelected && (
                                <span className="px-1.5 py-0.5 rounded bg-[#B8924A] text-white text-[9px] font-bold">
                                  Seçili
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {selectedProjects.length > 1 && projectByIdMap.get(Number(u.project_id))?.name
                                ? `${projectByIdMap.get(Number(u.project_id)).name} · `
                                : ""}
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
                              {u.status === "available"
                                ? "MÜSAİT"
                                : u.status === "optioned"
                                ? "OPSİYON"
                                : "SATILDI"}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {u.status === "available" ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOptionUnitModal(u);
                                }}
                                title="72 Saatlik Opsiyon / Müşteri Zimmetle"
                                aria-label="72 Saatlik Opsiyon / Müşteri Zimmetle"
                                className="w-8 h-8 rounded-lg bg-[#101926] hover:bg-slate-800 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
                              >
                                <BookmarkPlus className="w-3.5 h-3.5 text-[#D8B46A]" />
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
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

            {/* RIGHT 5 COLS: DOOR-NUMBER CATEGORIZED MEDIA VAULT & ZIP SALES KIT */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-stone-200 overflow-hidden flex flex-col">
              {/* Selected Door Number Context Header */}
              <div className="px-4 py-3 bg-[#101926] text-white space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#D8B46A] font-semibold flex items-center gap-1">
                      <FolderArchive className="w-3.5 h-3.5" />
                      <span>Kapı No & Proje Medya Kasası</span>
                    </div>
                    <h3 className="text-sm font-bold mt-0.5">
                      {selectedUnit
                        ? `${selectedUnit.unit_number} · ${selectedUnit.unit_type}`
                        : `${activeProject.name} — Genel Medya`}
                    </h3>
                    {selectedUnit && (
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        {selectedUnit.block_name} · {selectedUnit.floor_level} ·{" "}
                        {selectedUnit.gross_sqm} m² Brüt · {selectedUnit.view_direction}
                      </div>
                    )}
                  </div>
                  {selectedUnit && (
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-sm text-[#D8B46A]">
                        {formatInSelectedCurrency(selectedUnit.price, currency)}
                      </div>
                      <div className="text-[10px] text-slate-300">
                        {selectedUnit.net_sqm || selectedUnit.gross_sqm} m² Net
                      </div>
                    </div>
                  )}
                </div>

                {/* Multi-Select & One-Click ZIP Sales Kit Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-white/15">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {categorizedMedia.allKitItems.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleSelectAllMedia}
                        title={allSelected ? "Seçimi Kaldır" : "Tümünü Seç"}
                        aria-label={allSelected ? "Seçimi Kaldır" : "Tümünü Seç"}
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer border border-white/15 transition-colors"
                      >
                        {allSelected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#D8B46A]" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    {selectedDownloadableCount > 0 && (
                      <button
                        type="button"
                        disabled={downloadingZip}
                        onClick={() =>
                          triggerZipPackageDownload(
                            selectedKitItems,
                            `${activeProject.name}-${selectedUnit?.unit_number || "Secili-Medya"}`
                          )
                        }
                        title={
                          downloadingZip
                            ? "ZIP Hazırlanıyor..."
                            : `Seçilenleri ZIP İndir (${selectedDownloadableCount})`
                        }
                        aria-label={`Seçilenleri ZIP İndir (${selectedDownloadableCount})`}
                        className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                      >
                        {downloadingZip ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {categorizedMedia.allDownloadable.length > 0 && (
                    <button
                      type="button"
                      disabled={downloadingZip}
                      onClick={() =>
                        triggerZipPackageDownload(
                          categorizedMedia.allDownloadable,
                          `${activeProject.name}-${selectedUnit?.unit_number || "Satis"}-Satis-Kiti`
                        )
                      }
                      title={
                        downloadingZip
                          ? "Hazırlanıyor..."
                          : `Tüm Satış Kitini İndir (.zip) (${categorizedMedia.allDownloadable.length})`
                      }
                      aria-label={`Tüm Satış Kitini İndir (.zip) (${categorizedMedia.allDownloadable.length})`}
                      className="w-8 h-8 rounded-lg bg-[#C49B5F] hover:bg-[#b58b4e] text-slate-950 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                    >
                      {downloadingZip ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Categorized 3-Tier Media List */}
              <div className="p-3 space-y-4 max-h-[680px] overflow-y-auto">
                {/* SECTION 1: DOOR NUMBER SPECIFIC */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                    <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-900 flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-amber-600" />
                      <span>
                        1. Bu Daireye Özel Görseller (
                        {selectedUnit?.unit_number || "Kapı No"})
                      </span>
                    </h4>
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                      {categorizedMedia.doorSpecific.length}
                    </span>
                  </div>

                  {categorizedMedia.doorSpecific.length > 0 ? (
                    <div className="space-y-1.5">
                      {categorizedMedia.doorSpecific.map(renderMediaCard)}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-stone-50 border border-dashed border-stone-300 text-[11px] text-slate-600">
                      Bu kapı numarasına özel iç mekan, site konumu veya pencere manzarası fotoğrafı henüz yüklenmedi. Müşteri sunumunuzda aşağıdaki Tip ve Ortak Alan görsellerini kullanabilirsiniz.
                    </div>
                  )}
                </div>

                {/* SECTION 2: UNIT TYPE SPECIFIC */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                    <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-600" />
                      <span>
                        2. Mülk Tipi Kat Planı & Teknik Föy (
                        {selectedUnit?.unit_type || "Tip"})
                      </span>
                    </h4>
                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-semibold">
                      {categorizedMedia.unitTypeMedia.length}
                    </span>
                  </div>

                  {categorizedMedia.unitTypeMedia.length > 0 ? (
                    <div className="space-y-1.5">
                      {categorizedMedia.unitTypeMedia.map(renderMediaCard)}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-stone-50 border border-dashed border-stone-300 text-[11px] text-slate-600">
                      Bu mülk tipi için ayrıca görsel/kat planı yüklenmemiş.
                    </div>
                  )}
                </div>

                {/* SECTION 3: SITE-WIDE COMMON AREAS & MASTERPLAN */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                    <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-900 flex items-center gap-1.5">
                      <Waves className="w-3.5 h-3.5 text-emerald-600" />
                      <span>3. Ortak Alanlar, Havuz & Proje Masterplanı</span>
                    </h4>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold">
                      {categorizedMedia.commonAreaMedia.length}
                    </span>
                  </div>

                  {categorizedMedia.commonAreaMedia.length > 0 ? (
                    <div className="space-y-1.5">
                      {categorizedMedia.commonAreaMedia.map(renderMediaCard)}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-stone-50 border border-dashed border-stone-300 text-[11px] text-slate-600">
                      Ortak alan veya masterplan dosyası henüz eklenmemiş.
                    </div>
                  )}
                </div>

                {categorizedMedia.allKitItems.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Bu proje için medya yüklenmemiş.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX PREVIEW MODAL */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            <div className="px-4 py-3 bg-[#101926] text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-[#D8B46A] font-semibold">
                  {activeProject?.name} · {getRoleDisplayLabel(previewItem.media_role)}
                </div>
                <div className="text-sm font-bold truncate">{previewItem.name}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 flex-1 overflow-auto flex items-center justify-center min-h-[280px]">
              {(() => {
                const rawUrl = String(previewItem.url || "").trim();
                const ytEmbed = getYouTubeEmbedUrl(rawUrl, true);
                if (ytEmbed) {
                  return (
                    <iframe
                      src={ytEmbed}
                      title={previewItem.name}
                      className="w-full aspect-video rounded-lg"
                      allowFullScreen
                    />
                  );
                }
                if (
                  isDirectVideoFileUrl(rawUrl) ||
                  ((rawUrl.startsWith("/api/storage/") || rawUrl.startsWith("/uploads/")) &&
                    previewItem.type === "video")
                ) {
                  return (
                    <video
                      src={rawUrl}
                      controls
                      autoPlay
                      className="max-h-[60vh] w-auto rounded-lg"
                    />
                  );
                }
                const drivePrev =
                  previewItem.type === "video" ? getGoogleDrivePreviewUrl(rawUrl) : null;
                if (drivePrev) {
                  return (
                    <iframe
                      src={drivePrev}
                      title={previewItem.name}
                      className="w-full aspect-video rounded-lg"
                      allowFullScreen
                    />
                  );
                }
                if (rawUrl.toLowerCase().includes(".pdf")) {
                  return (
                    <iframe
                      src={rawUrl}
                      title={previewItem.name}
                      className="w-full h-[60vh] rounded-lg bg-white"
                    />
                  );
                }
                return (
                  <img
                    src={previewItem.thumb || rawUrl}
                    alt={previewItem.name}
                    className="max-h-[65vh] w-auto object-contain rounded-lg"
                  />
                );
              })()}
            </div>

            <div className="px-4 py-3 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B8924A]" />
                <span>{previewItem.category || "Proje Medyası"}</span>
              </div>
              <div className="flex items-center gap-2">
                {isDownloadableAssetUrl(previewItem.url) && (
                  <button
                    type="button"
                    onClick={() => triggerSingleDownload(previewItem)}
                    title="Dosyayı İndir"
                    aria-label="Dosyayı İndir"
                    className="w-9 h-9 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  title="Kapat"
                  aria-label="Kapat"
                  className="w-9 h-9 rounded-lg bg-white hover:bg-stone-100 text-slate-800 border border-stone-300 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
              <button
                type="button"
                onClick={() => setOptionUnitModal(null)}
                title="Kapat"
                aria-label="Kapat"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="bg-stone-50 border border-stone-200 rounded-lg p-2.5 flex justify-between items-center">
                <div>
                  <div className="font-bold text-slate-950">
                    {activeProject?.name} · {optionUnitModal.unit_type}
                  </div>
                  <div className="text-slate-600">
                    {optionUnitModal.block_name} · {optionUnitModal.floor_level}
                  </div>
                </div>
                <div className="font-mono font-bold text-slate-950">
                  {formatInSelectedCurrency(optionUnitModal.price, currency)}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Talep Türü
                </label>
                <select
                  value={optionForm.request_type}
                  onChange={(e) =>
                    setOptionForm((p) => ({ ...p, request_type: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="unit_option">72 Saatlik Ünite Opsiyon Talebi</option>
                  <option value="lead_protection">
                    60 Günlük Müşteri Zimmetleme (Lead Protection)
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Yatırımcı Ad Soyad *
                </label>
                <input
                  required
                  value={optionForm.investor_name}
                  onChange={(e) =>
                    setOptionForm((p) => ({ ...p, investor_name: e.target.value }))
                  }
                  placeholder="Örn: David Miller"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Uyruk / Ülke
                  </label>
                  <input
                    value={optionForm.investor_nationality}
                    onChange={(e) =>
                      setOptionForm((p) => ({ ...p, investor_nationality: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Maskeli Telefon
                  </label>
                  <input
                    value={optionForm.investor_phone_masked}
                    onChange={(e) =>
                      setOptionForm((p) => ({ ...p, investor_phone_masked: e.target.value }))
                    }
                    placeholder="+44 7700 *** 123"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Not / Ziyaret Tarihi
                </label>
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
                  title="İptal"
                  aria-label="İptal"
                  className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  disabled={submittingOption}
                  title={submittingOption ? "Gönderiliyor..." : "Geliştiriciye Gönder"}
                  aria-label={submittingOption ? "Gönderiliyor..." : "Geliştiriciye Gönder"}
                  className="w-9 h-9 rounded-lg bg-[#101926] hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                >
                  {submittingOption ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#D8B46A]" />
                  ) : (
                    <Send className="w-4 h-4 text-[#D8B46A]" />
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
