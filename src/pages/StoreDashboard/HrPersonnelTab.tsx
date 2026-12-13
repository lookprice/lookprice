import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Users,
  QrCode,
  Wallet,
  Calendar,
  FileText,
  Plus,
  X,
  Copy,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { DomainId, resolveDomainId } from "../../utils/sectorCapability";
import { printCheckpointQrPoster } from "../../utils/hrPrintHelpers";
import {
  EmployeeFormModal,
  CheckpointGpsModal,
  PayrollPaymentModal,
  DocumentUploadModal,
  EmployeeDetailDrawer,
} from "./HrPersonnelModals";
import { HrSubTab, fmtDate, fmtTime, getAuthHeaders } from "./hrPersonnel/hrUtils";
import { HrAttendanceSection } from "./hrPersonnel/HrAttendanceSection";
import { HrEmployeesSection } from "./hrPersonnel/HrEmployeesSection";
import { HrPayrollSection } from "./hrPersonnel/HrPayrollSection";
import { HrLeavesSection, HrDossierSection } from "./hrPersonnel/HrLeavesAndDossierSections";
import {
  HrManualAttendanceModal,
  HrQuickLeaveModal,
  HrQuickAssetModal,
} from "./hrPersonnel/HrQuickModals";

export default function HrPersonnelTab({
  storeId,
  branding,
  users = [],
  domainId,
  isViewer = false,
}: {
  storeId: number;
  branding?: any;
  users?: any[];
  domainId?: DomainId;
  isViewer?: boolean;
}) {
  const resolvedDomain: DomainId = domainId || resolveDomainId(branding);
  const storeName = branding?.store_name || branding?.name || "İşletme";

  const [subTab, setSubTab] = useState<HrSubTab>("attendance");
  const [loading, setLoading] = useState(true);

  // Core HR data states
  const [overview, setOverview] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [payrollData, setPayrollData] = useState<any>(null);
  const [leavesData, setLeavesData] = useState<{ leaves: any[]; balances: any[] }>({ leaves: [], balances: [] });
  const [documents, setDocuments] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [attendanceMode, setAttendanceMode] = useState<"day" | "month">("day");
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [leaveSubView, setLeaveSubView] = useState<"requests" | "balances">("requests");
  const [dossierSubView, setDossierSubView] = useState<"documents" | "assets">("documents");

  // Modals & Drawers
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any | null>(null);
  const [pinBanner, setPinBanner] = useState<{ name: string; phone: string; pin: string } | null>(null);
  const [detailEmployeeId, setDetailEmployeeId] = useState<number | null>(null);
  const [editingCheckpoint, setEditingCheckpoint] = useState<any | null>(null);
  const [showPayrollModal, setShowPayrollModal] = useState(false);
  const [payrollPrefill, setPayrollPrefill] = useState<any | null>(null);
  const [showDocModal, setShowDocModal] = useState(false);

  // Inline quick modals (Manual attendance, Leave create, Asset create)
  const [showManualAttModal, setShowManualAttModal] = useState(false);
  const [manualAttForm, setManualAttForm] = useState({
    employee_id: "",
    work_date: new Date().toISOString().slice(0, 10),
    check_in_time: "09:00",
    check_out_time: "18:00",
    break_minutes: "60",
    notes: "",
  });

  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    employee_id: "",
    leave_type: "annual",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });

  const [showAssetModal, setShowAssetModal] = useState(false);
  const [assetForm, setAssetForm] = useState({
    employee_id: "",
    asset_name: "",
    category: "phone",
    serial_no: "",
    assigned_date: new Date().toISOString().slice(0, 10),
    condition_note: "",
  });

  // Hidden QR SVG refs for printing crisp A4 posters
  const qrContainerRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const storeSlug = overview?.store_slug || branding?.slug || "";
  const portalBaseUrl = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return storeSlug ? `${origin}/personel/${storeSlug}` : `${origin}/personel`;
  }, [storeSlug]);

  const fetchOverviewAndEmployees = useCallback(async () => {
    if (!storeId) return;
    try {
      const [ovRes, empRes] = await Promise.all([
        fetch(`/api/store/hr/overview?storeId=${storeId}`, { headers: getAuthHeaders() }),
        fetch(`/api/store/hr/employees?storeId=${storeId}`, { headers: getAuthHeaders() }),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (empRes.ok) setEmployees(await empRes.json());
    } catch (err) {
      console.error("HR overview load error:", err);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  const fetchAttendance = useCallback(async () => {
    if (!storeId) return;
    const qs = new URLSearchParams({ storeId: String(storeId) });
    if (attendanceMode === "day") qs.set("date", attendanceDate);
    else qs.set("month", selectedMonth);
    if (branchFilter !== "all") qs.set("branch_id", branchFilter);
    const res = await fetch(`/api/store/hr/attendance?${qs.toString()}`, { headers: getAuthHeaders() });
    if (res.ok) setAttendanceLogs(await res.json());
  }, [storeId, attendanceMode, attendanceDate, selectedMonth, branchFilter]);

  const fetchPayroll = useCallback(async () => {
    if (!storeId) return;
    const res = await fetch(`/api/store/hr/payroll?storeId=${storeId}&period=${selectedMonth}`, {
      headers: getAuthHeaders(),
    });
    if (res.ok) setPayrollData(await res.json());
  }, [storeId, selectedMonth]);

  const fetchLeaves = useCallback(async () => {
    if (!storeId) return;
    const res = await fetch(`/api/store/hr/leaves?storeId=${storeId}`, { headers: getAuthHeaders() });
    if (res.ok) setLeavesData(await res.json());
  }, [storeId]);

  const fetchDossier = useCallback(async () => {
    if (!storeId) return;
    const [dRes, aRes] = await Promise.all([
      fetch(`/api/store/hr/documents?storeId=${storeId}`, { headers: getAuthHeaders() }),
      fetch(`/api/store/hr/assets?storeId=${storeId}`, { headers: getAuthHeaders() }),
    ]);
    if (dRes.ok) setDocuments(await dRes.json());
    if (aRes.ok) setAssets(await aRes.json());
  }, [storeId]);

  useEffect(() => {
    fetchOverviewAndEmployees();
  }, [fetchOverviewAndEmployees]);

  useEffect(() => {
    if (subTab === "attendance") fetchAttendance();
    else if (subTab === "payroll") fetchPayroll();
    else if (subTab === "leaves") fetchLeaves();
    else if (subTab === "dossier") fetchDossier();
  }, [subTab, fetchAttendance, fetchPayroll, fetchLeaves, fetchDossier]);

  const checkpoints: any[] = overview?.checkpoints || [];
  const activeEmployees = useMemo(() => employees.filter((e) => e.status === "active"), [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (branchFilter !== "all" && String(e.branch_id) !== branchFilter) return false;
      if (q && !`${e.full_name} ${e.phone} ${e.role_title} ${e.department}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [employees, statusFilter, branchFilter, searchQuery]);

  const handlePrintQr = (cp: any) => {
    const svgEl = qrContainerRefs.current[cp.qr_token]?.querySelector("svg");
    const svgMarkup = svgEl ? svgEl.outerHTML : "";
    const doorUrl = `${portalBaseUrl}?token=${encodeURIComponent(cp.qr_token)}`;
    printCheckpointQrPoster({
      storeName,
      checkpointLabel: cp.label,
      branchType: cp.branch_type || "STORE",
      portalUrl: doorUrl,
      qrSvgMarkup: svgMarkup,
      radiusMeters: cp.radius_meters || 150,
      hasGps: cp.latitude !== null && cp.longitude !== null,
      workStart: cp.work_start,
      workEnd: cp.work_end,
    });
  };

  const handleRotateQr = async (cp: any) => {
    if (isViewer) {
      toast.error("Bu modülde sadece inceleme yetkiniz var.");
      return;
    }
    const res = await fetch(`/api/store/hr/checkpoints/${cp.branch_id}/rotate-qr?storeId=${storeId}`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      toast.success(`${cp.label} için yeni kapı QR kodu üretildi. Yeni afişi yazdırın.`);
      fetchOverviewAndEmployees();
    } else {
      toast.error("QR yenilenemedi.");
    }
  };

  const handleExportAttendanceExcel = () => {
    const rows = attendanceLogs.map((a) => ({
      Tarih: fmtDate(a.work_date),
      Personel: a.full_name,
      Lokasyon: a.checkpoint_label || a.branch_name || "Merkez",
      Giriş: fmtTime(a.check_in_at),
      Çıkış: fmtTime(a.check_out_at),
      "Çalışma (dk)": a.worked_minutes || 0,
      "Gecikme (dk)": a.late_minutes || 0,
      "Fazla Mesai (dk)": a.overtime_minutes || 0,
      "GPS Mesafe (m)": a.check_in_distance_m ?? "-",
      Doğrulama: a.verification_status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Puantaj");
    XLSX.writeFile(wb, `puantaj_${attendanceMode === "day" ? attendanceDate : selectedMonth}.xlsx`);
  };

  const handleExportPayrollExcel = () => {
    const rows = (payrollData?.sheet || []).map((r: any) => ({
      Personel: r.full_name,
      Görev: r.role_title,
      Şube: r.branch_name,
      "Çalışılan Gün": r.worked_days,
      "Sabit Maaş": r.base_salary,
      "Yol+Yemek": r.meal_transport,
      "Verilen Avans": r.paid_advances,
      "Ödenen Maaş": r.paid_salary,
      "Ödenen Prim": r.paid_bonuses,
      "SGK": r.paid_sgk,
      "Ücretsiz İzin Kesintisi": r.unpaid_deduction,
      "Kalan Net Ödenecek": r.remaining_net_payable,
      "Para Birimi": r.currency,
      IBAN: r.iban,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bordro");
    XLSX.writeFile(wb, `bordro_${selectedMonth}.xlsx`);
  };

  const handleManualAttSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error("Bu modülde sadece inceleme yetkiniz var.");
      return;
    }
    const res = await fetch(`/api/store/hr/attendance/manual?storeId=${storeId}`, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(manualAttForm),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Kayıt eklenemedi.");
    toast.success("Manuel puantaj kaydı eklendi.");
    setShowManualAttModal(false);
    fetchAttendance();
    fetchOverviewAndEmployees();
  };

  const handleCreateLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error("Bu modülde sadece inceleme yetkiniz var.");
      return;
    }
    const res = await fetch(`/api/store/hr/leaves?storeId=${storeId}`, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ ...leaveForm, status: "approved" }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "İzin kaydedilemedi.");
    toast.success("İzin kaydı oluşturuldu.");
    setShowLeaveModal(false);
    fetchLeaves();
    fetchOverviewAndEmployees();
  };

  const handleLeaveStatus = async (id: number, status: "approved" | "rejected") => {
    if (isViewer) {
      toast.error("Bu modülde sadece inceleme yetkiniz var.");
      return;
    }
    const res = await fetch(`/api/store/hr/leaves/${id}/status?storeId=${storeId}`, {
      method: "PUT",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(status === "approved" ? "İzin onaylandı." : "İzin reddedildi.");
      fetchLeaves();
      fetchOverviewAndEmployees();
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) {
      toast.error("Bu modülde sadece inceleme yetkiniz var.");
      return;
    }
    const res = await fetch(`/api/store/hr/assets?storeId=${storeId}`, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(assetForm),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Zimmet eklenemedi.");
    toast.success("Zimmet kaydı oluşturuldu.");
    setShowAssetModal(false);
    setAssetForm((p) => ({ ...p, asset_name: "", serial_no: "", condition_note: "" }));
    fetchDossier();
    fetchOverviewAndEmployees();
  };

  const handleReturnAsset = async (assetId: number) => {
    if (isViewer) {
      toast.error("Bu modülde sadece inceleme yetkiniz var.");
      return;
    }
    const res = await fetch(`/api/store/hr/assets/${assetId}?storeId=${storeId}`, {
      method: "PUT",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status: "returned" }),
    });
    if (res.ok) {
      toast.success("Zimmet iade alındı olarak işaretlendi.");
      fetchDossier();
      fetchOverviewAndEmployees();
    }
  };

  const handleDownloadDoc = async (docId: number, fileName: string) => {
    try {
      const res = await fetch(`/api/store/hr/documents/${docId}/download?storeId=${storeId}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Dosya indirilemedi.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || `belge-${docId}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const kpis = overview?.kpis || {
    active_employees: 0,
    on_site_now: 0,
    late_today: 0,
    not_checked_in: 0,
    pending_leaves: 0,
    pending_advances: 0,
    expiring_documents: 0,
  };
  const totalPendingRequests = Number(kpis.pending_leaves || 0) + Number(kpis.pending_advances || 0);

  return (
    <div className="space-y-4">
      {/* Hidden QR SVGs for Crisp A4 Poster Printing */}
      <div className="hidden" aria-hidden="true">
        {checkpoints.map((cp) => (
          <div
            key={cp.qr_token}
            ref={(el) => {
              qrContainerRefs.current[cp.qr_token] = el;
            }}
          >
            <QRCodeSVG value={`${portalBaseUrl}?token=${encodeURIComponent(cp.qr_token)}`} size={320} level="M" />
          </div>
        ))}
      </div>

      {/* Single Unified Module Header (AGENTS.md Rule 12) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Personel & İK
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Şube/depo kadrosu · QR+GPS puantaj · Maaş & avans bordrosu · İzin & özlük
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {storeSlug && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(portalBaseUrl);
                toast.success("Personel mobil giriş linki kopyalandı.");
              }}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Mobil Portal Linki</span>
            </button>
          )}
          {!isViewer && (
            <button
              type="button"
              onClick={() => {
                setEditingEmployee(null);
                setShowEmployeeModal(true);
              }}
              className="h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Personel</span>
            </button>
          )}
        </div>
      </div>

      {/* One-time generated PIN notification banner */}
      {pinBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-emerald-900 dark:text-emerald-200">
            <strong>{pinBanner.name}</strong> için mobil self-servis PIN: <span className="font-mono font-bold text-sm">{pinBanner.pin}</span>
            <span className="text-emerald-700 dark:text-emerald-400"> · Telefon: {pinBanner.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${storeName} Personel Giriş\nLink: ${portalBaseUrl}\nTelefon: ${pinBanner.phone}\nPIN: ${pinBanner.pin}`);
                toast.success("Giriş bilgileri kopyalandı.");
              }}
              className="px-2.5 py-1 rounded-md bg-emerald-700 text-white font-medium cursor-pointer"
            >
              Bilgileri Kopyala
            </button>
            <button type="button" onClick={() => setPinBanner(null)} className="p-1 text-emerald-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4-Column Flat Hairline KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] text-slate-500">Şu An İşyerinde</p>
          <p className="text-xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
            {kpis.on_site_now} <span className="text-xs font-normal text-slate-500">/ {kpis.active_employees} aktif</span>
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] text-slate-500">Bugün Geç / Girişsiz</p>
          <p className="text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            <span className={kpis.late_today > 0 ? "text-amber-600" : ""}>{kpis.late_today} geç</span>
            <span className="text-slate-300 dark:text-slate-700 mx-1.5">·</span>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{kpis.not_checked_in} girişsiz</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSubTab(kpis.pending_advances > 0 ? "payroll" : "leaves")}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
        >
          <p className="text-[11px] text-slate-500">Bekleyen Mobil Talepler</p>
          <p className={`text-xl font-semibold tabular-nums mt-0.5 ${totalPendingRequests > 0 ? "text-amber-600" : "text-slate-900 dark:text-slate-100"}`}>
            {totalPendingRequests} <span className="text-xs font-normal text-slate-500">({kpis.pending_leaves} izin · {kpis.pending_advances} avans)</span>
          </p>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("dossier")}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
        >
          <p className="text-[11px] text-slate-500">Belge Süresi Uyarısı (30 gün)</p>
          <p className={`text-xl font-semibold tabular-nums mt-0.5 ${kpis.expiring_documents > 0 ? "text-red-600" : "text-slate-900 dark:text-slate-100"}`}>
            {kpis.expiring_documents} <span className="text-xs font-normal text-slate-500">belge</span>
          </p>
        </button>
      </div>

      {/* 5-Tab Segmented Navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-x-auto">
        {[
          { id: "attendance" as HrSubTab, label: "Canlı & Puantaj", icon: QrCode },
          { id: "employees" as HrSubTab, label: `Kadro (${kpis.active_employees})`, icon: Users },
          { id: "payroll" as HrSubTab, label: "Maaş & Avans", icon: Wallet, count: kpis.pending_advances },
          { id: "leaves" as HrSubTab, label: "İzinler", icon: Calendar, count: kpis.pending_leaves },
          { id: "dossier" as HrSubTab, label: "Özlük & Zimmet", icon: FileText, count: kpis.expiring_documents },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.count ? <span className="text-[11px] font-semibold text-amber-600 tabular-nums">({tab.count})</span> : null}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB SECTIONS ==================== */}
      {subTab === "attendance" && (
        <HrAttendanceSection
          isViewer={isViewer}
          storeId={storeId}
          storeSlug={storeSlug}
          portalBaseUrl={portalBaseUrl}
          checkpoints={checkpoints}
          overview={overview}
          attendanceLogs={attendanceLogs}
          attendanceMode={attendanceMode}
          setAttendanceMode={setAttendanceMode}
          attendanceDate={attendanceDate}
          setAttendanceDate={setAttendanceDate}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          branchFilter={branchFilter}
          setBranchFilter={setBranchFilter}
          setEditingCheckpoint={(cp) => {
            if (isViewer) return;
            setEditingCheckpoint(cp);
          }}
          handlePrintQr={handlePrintQr}
          handleRotateQr={handleRotateQr}
          onOpenManualAttendance={() => {
            if (isViewer) return;
            setManualAttForm((p) => ({ ...p, employee_id: activeEmployees[0]?.id ? String(activeEmployees[0].id) : "" }));
            setShowManualAttModal(true);
          }}
          handleExportAttendanceExcel={handleExportAttendanceExcel}
          fetchAttendance={fetchAttendance}
          fetchOverviewAndEmployees={fetchOverviewAndEmployees}
        />
      )}

      {subTab === "employees" && (
        <HrEmployeesSection
          isViewer={isViewer}
          storeName={storeName}
          loading={loading}
          checkpoints={checkpoints}
          filteredEmployees={filteredEmployees}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          branchFilter={branchFilter}
          setBranchFilter={setBranchFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          setDetailEmployeeId={setDetailEmployeeId}
          onAddFirstEmployee={() => {
            if (isViewer) return;
            setEditingEmployee(null);
            setShowEmployeeModal(true);
          }}
          onEditEmployee={(emp) => {
            if (isViewer) return;
            setEditingEmployee(emp);
            setShowEmployeeModal(true);
          }}
        />
      )}

      {subTab === "payroll" && (
        <HrPayrollSection
          isViewer={isViewer}
          storeId={storeId}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          payrollData={payrollData}
          onOpenPayrollModal={(prefill) => {
            if (isViewer) return;
            setPayrollPrefill(prefill);
            setShowPayrollModal(true);
          }}
          handleExportPayrollExcel={handleExportPayrollExcel}
          fetchPayroll={fetchPayroll}
          fetchOverviewAndEmployees={fetchOverviewAndEmployees}
        />
      )}

      {subTab === "leaves" && (
        <HrLeavesSection
          isViewer={isViewer}
          storeId={storeId}
          storeName={storeName}
          leaveSubView={leaveSubView}
          setLeaveSubView={setLeaveSubView}
          leavesData={leavesData}
          onOpenLeaveModal={() => {
            if (isViewer) return;
            setLeaveForm((p) => ({ ...p, employee_id: activeEmployees[0]?.id ? String(activeEmployees[0].id) : "" }));
            setShowLeaveModal(true);
          }}
          handleLeaveStatus={handleLeaveStatus}
          fetchLeaves={fetchLeaves}
        />
      )}

      {subTab === "dossier" && (
        <HrDossierSection
          isViewer={isViewer}
          storeId={storeId}
          storeName={storeName}
          overview={overview}
          dossierSubView={dossierSubView}
          setDossierSubView={setDossierSubView}
          documents={documents}
          assets={assets}
          onOpenDocModal={() => {
            if (isViewer) return;
            setShowDocModal(true);
          }}
          onOpenAssetModal={() => {
            if (isViewer) return;
            setAssetForm((p) => ({ ...p, employee_id: activeEmployees[0]?.id ? String(activeEmployees[0].id) : "" }));
            setShowAssetModal(true);
          }}
          handleDownloadDoc={handleDownloadDoc}
          handleReturnAsset={handleReturnAsset}
          fetchDossier={fetchDossier}
          fetchOverviewAndEmployees={fetchOverviewAndEmployees}
        />
      )}

      {/* ==================== MODALS & DRAWERS ==================== */}
      {showEmployeeModal && (
        <EmployeeFormModal
          storeId={storeId}
          branches={checkpoints.length > 0 ? checkpoints : [{ branch_id: storeId, label: storeName, branch_type: "STORE" }]}
          users={users}
          employee={editingEmployee}
          onClose={() => setShowEmployeeModal(false)}
          onSaved={(pin, name, phone) => {
            setShowEmployeeModal(false);
            if (pin && name && phone) setPinBanner({ pin, name, phone });
            fetchOverviewAndEmployees();
          }}
        />
      )}

      {editingCheckpoint && (
        <CheckpointGpsModal
          storeId={storeId}
          checkpoint={editingCheckpoint}
          onClose={() => setEditingCheckpoint(null)}
          onSaved={() => {
            setEditingCheckpoint(null);
            fetchOverviewAndEmployees();
          }}
        />
      )}

      {showPayrollModal && (
        <PayrollPaymentModal
          storeId={storeId}
          employees={activeEmployees}
          accounts={payrollData?.accounts || []}
          period={selectedMonth}
          prefill={payrollPrefill}
          onClose={() => setShowPayrollModal(false)}
          onSaved={() => {
            setShowPayrollModal(false);
            fetchPayroll();
            fetchOverviewAndEmployees();
          }}
        />
      )}

      {showDocModal && (
        <DocumentUploadModal
          storeId={storeId}
          employees={employees}
          domainId={resolvedDomain}
          onClose={() => setShowDocModal(false)}
          onSaved={() => {
            setShowDocModal(false);
            fetchDossier();
            fetchOverviewAndEmployees();
          }}
        />
      )}

      {detailEmployeeId && (
        <EmployeeDetailDrawer
          storeId={storeId}
          storeName={storeName}
          portalBaseUrl={portalBaseUrl}
          employeeId={detailEmployeeId}
          onClose={() => setDetailEmployeeId(null)}
          onEdit={(emp) => {
            if (isViewer) {
              toast.error("Bu modülde sadece inceleme yetkiniz var.");
              return;
            }
            setDetailEmployeeId(null);
            setEditingEmployee(emp);
            setShowEmployeeModal(true);
          }}
          onRefreshParent={fetchOverviewAndEmployees}
        />
      )}

      {showManualAttModal && (
        <HrManualAttendanceModal
          activeEmployees={activeEmployees}
          form={manualAttForm}
          setForm={setManualAttForm}
          onSubmit={handleManualAttSubmit}
          onClose={() => setShowManualAttModal(false)}
        />
      )}

      {showLeaveModal && (
        <HrQuickLeaveModal
          activeEmployees={activeEmployees}
          form={leaveForm}
          setForm={setLeaveForm}
          onSubmit={handleCreateLeave}
          onClose={() => setShowLeaveModal(false)}
        />
      )}

      {showAssetModal && (
        <HrQuickAssetModal
          activeEmployees={activeEmployees}
          form={assetForm}
          setForm={setAssetForm}
          onSubmit={handleCreateAsset}
          onClose={() => setShowAssetModal(false)}
        />
      )}
    </div>
  );
}
