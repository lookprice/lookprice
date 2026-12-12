import React, { useEffect, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSignature,
  Globe,
  Loader2,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  CONTRACT_LANGUAGE_PAIRS,
  ContractLanguagePair,
  buildBilingualContractContent,
  printBilingualContractPdf,
} from "./bilingualContractTemplates";

export default function B2BAgencyContractSignPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState<any | null>(null);
  const [langPair, setLangPair] = useState<ContractLanguagePair>("TR-EN");
  const [signerName, setSignerName] = useState("");
  const [signerTitle, setSignerTitle] = useState("Yetkili Broker / Managing Director");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signedResult, setSignedResult] = useState<{ agency: any; portalPath: string } | null>(null);

  // Canvas signature pad
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!token) {
        setError("Geçersiz sözleşme bağlantısı.");
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/developer-projects/public-contract/${encodeURIComponent(token)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Sözleşme bulunamadı.");
        setPayload(data);
        const pair = (data.agency?.contract_language_pair || "TR-EN") as ContractLanguagePair;
        setLangPair(CONTRACT_LANGUAGE_PAIRS.some((p) => p.code === pair) ? pair : "TR-EN");
        setSignerName(data.agency?.contract_signer_name || data.agency?.broker_name || "");
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    drawingRef.current = true;
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setHasDrawnSignature(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSignature(false);
  };

  const handleSignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName.trim()) {
      toast.error("Lütfen imzalayan yetkili adını girin.");
      return;
    }
    if (!acceptedTerms) {
      toast.error("Lütfen iki dildeki tüm maddeleri onayladığınızı işaretleyin.");
      return;
    }
    if (!hasDrawnSignature) {
      toast.error("Lütfen dijital imza alanına imzanızı çizin.");
      return;
    }

    setIsSubmitting(true);
    try {
      const signatureData = canvasRef.current?.toDataURL("image/png") || "";
      const res = await fetch(`/api/developer-projects/public-contract/${encodeURIComponent(token || "")}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signer_name: signerName.trim(),
          signer_title: signerTitle.trim(),
          signature_data: signatureData,
          language_pair: langPair,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sözleşme imzalanamadı.");
      setSignedResult({ agency: data.agency, portalPath: data.portalPath });
      setPayload((prev: any) => (prev ? { ...prev, agency: data.agency } : prev));
      toast.success("Çift dilli sözleşme dijital olarak mühürlendi! B2B Veri Odası erişiminiz açıldı.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6">
        <div className="text-sm font-semibold text-slate-700">Çift dilli sözleşme yükleniyor...</div>
      </div>
    );
  }

  if (error || !payload?.agency) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md w-full text-center space-y-3">
          <Lock className="w-8 h-8 text-rose-600 mx-auto" />
          <h1 className="text-base font-bold text-slate-950">Sözleşme Bağlantısı Geçersiz</h1>
          <p className="text-xs text-slate-600">{error || "Bağlantı süresi dolmuş olabilir."}</p>
        </div>
      </div>
    );
  }

  const agency = signedResult?.agency || payload.agency;
  const companyName = payload.company?.company_name || payload.store?.name || "Atoll Development";
  const companyAddress = payload.company?.headquarters_region || payload.store?.address || "Girne, KKTC";
  const companyPhone = payload.company?.phone || payload.store?.phone || "+90 548 870 10 00";
  const storeSlug = payload.store?.slug || "atoll-construction";
  const isAlreadySigned = agency.contract_status === "signed";

  const contractDoc = buildBilingualContractContent({
    pair: langPair,
    companyName,
    companyAddress,
    companyPhone,
    agencyName: agency.company_name,
    brokerName: agency.broker_name,
    agencyCountry: agency.country,
    agencyEmail: agency.email,
    commissionRate: Number(agency.commission_rate) || 8,
    bonusRate: Number(agency.bonus_commission_rate) || 2,
    leadProtectionDays: Number(payload.company?.lead_protection_days) || 60,
    optionHoldHours: Number(payload.company?.option_hold_hours) || 72,
    contractNumber: agency.contract_number || `B2B-${agency.id}`,
    validUntil: agency.contract_valid_until || "2027-12-31",
  });

  const handlePrintPdf = () => {
    printBilingualContractPdf({
      pair: langPair,
      companyName,
      companyAddress,
      companyPhone,
      agencyName: agency.company_name,
      brokerName: agency.broker_name,
      agencyCountry: agency.country,
      agencyEmail: agency.email,
      commissionRate: Number(agency.commission_rate) || 8,
      bonusRate: Number(agency.bonus_commission_rate) || 2,
      leadProtectionDays: Number(payload.company?.lead_protection_days) || 60,
      optionHoldHours: Number(payload.company?.option_hold_hours) || 72,
      contractNumber: agency.contract_number || `B2B-${agency.id}`,
      validUntil: agency.contract_valid_until || "2027-12-31",
      signedAt: agency.contract_signed_at,
      signerName: agency.contract_signer_name,
      signerIp: agency.contract_signed_ip,
      signatureData: agency.contract_signature_data,
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-slate-900 py-6 px-4">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Top Corporate Bar */}
        <header className="bg-[#101926] text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 border border-slate-800">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#D8B46A] font-semibold">
              Uluslararası Çift Dilli Dijital Sözleşme / International Bilingual Contract
            </div>
            <h1 className="text-xl font-bold tracking-tight mt-0.5">{companyName}</h1>
            <div className="text-xs text-slate-300 mt-0.5">
              {companyAddress} · {companyPhone}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/s/${storeSlug}`}
              title="Web Sitesine Dön"
              aria-label="Web Sitesine Dön"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1.5 rounded-lg border border-white/15">
              <Globe className="w-3.5 h-3.5 text-[#D8B46A]" />
              <select
                value={langPair}
                onChange={(e) => setLangPair(e.target.value as ContractLanguagePair)}
                disabled={isAlreadySigned}
                className="bg-transparent text-xs font-semibold text-white outline-none cursor-pointer"
              >
                {CONTRACT_LANGUAGE_PAIRS.map((p) => (
                  <option key={p.code} value={p.code} className="text-slate-900 bg-white">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handlePrintPdf}
              title="PDF İndir / Yazdır"
              aria-label="PDF İndir / Yazdır"
              className="w-9 h-9 rounded-lg bg-[#C49B5F] hover:bg-[#b58b4e] text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Key Terms Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Yetkili Acente / Agency</div>
            <div className="text-sm font-bold text-slate-950 truncate mt-0.5">{agency.company_name}</div>
            <div className="text-[11px] text-slate-600">{agency.country} · {agency.broker_name}</div>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Komisyon / Commission</div>
            <div className="text-sm font-bold text-emerald-800 font-mono tabular-nums mt-0.5">
              %{agency.commission_rate || 8} + %{agency.bonus_commission_rate || 2} Bonus
            </div>
            <div className="text-[11px] text-slate-600">Net satış / Net sales basis</div>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Müşteri Koruma / Protection</div>
            <div className="text-sm font-bold text-slate-950 font-mono tabular-nums mt-0.5">
              {payload.company?.lead_protection_days || 60} Gün / Days
            </div>
            <div className="text-[11px] text-slate-600">72s Opsiyon / 72h Option</div>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="text-[10px] uppercase font-semibold text-slate-500">Sözleşme No / Contract Status</div>
            <div className="text-sm font-bold text-slate-950 font-mono tabular-nums mt-0.5">
              {agency.contract_number || `B2B-${agency.id}`}
            </div>
            <div className={`text-[11px] font-semibold ${isAlreadySigned ? "text-emerald-700" : "text-amber-700"}`}>
              {isAlreadySigned ? "İmzalı & Aktif / Signed & Active" : "İmza Bekliyor / Awaiting Signature"}
            </div>
          </div>
        </div>

        {/* Dual-Column Side-by-Side Binding Contract */}
        <section className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 bg-slate-50 border-b border-stone-200">
            <div className="p-4 border-b md:border-b-0 md:border-r border-stone-200">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">TÜRKÇE RESMİ METİN (ESAS METİN)</div>
              <h2 className="text-sm font-bold text-slate-950 mt-1">{contractDoc.documentTitleTr}</h2>
            </div>
            <div
              className="p-4"
              dir={contractDoc.isRtlSecond ? "rtl" : "ltr"}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                {contractDoc.counterpartSectionBadge}
              </div>
              <h2 className="text-sm font-bold text-slate-950 mt-1">{contractDoc.documentTitleSecond}</h2>
            </div>
          </div>

          <div className="divide-y divide-stone-200">
            {contractDoc.clauses.map((clause) => (
              <div key={clause.trArticleNo} className="grid grid-cols-1 md:grid-cols-2">
                <div className="p-4 border-b md:border-b-0 md:border-r border-stone-200">
                  <div className="text-xs font-bold text-slate-950 mb-1">
                    {clause.trArticleNo} · {clause.trTitle}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{clause.trBody}</p>
                </div>
                <div className="p-4 bg-stone-50/40" dir={contractDoc.isRtlSecond ? "rtl" : "ltr"}>
                  <div className="text-xs font-bold text-slate-950 mb-1">
                    {clause.secondArticleNo} · {clause.secondTitle}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{clause.secondBody}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Signed Confirmation OR Digital Signature Pad */}
        {isAlreadySigned ? (
          <section className="bg-emerald-950 text-white rounded-xl p-6 border border-emerald-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Sözleşme Dijital Olarak Mühürlendi / Digitally Executed</span>
              </div>
              <h3 className="text-lg font-bold">
                {agency.company_name} — B2B Canlı Veri Odası Erişiminiz Aktif!
              </h3>
              <p className="text-xs text-emerald-100/90">
                İmzalayan: <strong>{agency.contract_signer_name || agency.broker_name}</strong> ·{" "}
                Tarih: {agency.contract_signed_at ? new Date(agency.contract_signed_at).toLocaleString("tr-TR") : "Bugün"} ·{" "}
                IP: {agency.contract_signed_ip || "Doğrulandı"}
              </p>
              <div className="pt-1 flex flex-wrap gap-3 text-xs font-mono">
                <span className="bg-white/10 px-2.5 py-1 rounded border border-white/15">
                  Acente Kodu: <strong>{agency.agency_code}</strong>
                </span>
                <span className="bg-white/10 px-2.5 py-1 rounded border border-white/15">
                  Erişim PIN: <strong>{agency.access_pin}</strong>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrintPdf}
                title="İmzalı PDF İndir"
                aria-label="İmzalı PDF İndir"
                className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/b2b-portal/${storeSlug}?code=${encodeURIComponent(agency.agency_code)}&pin=${encodeURIComponent(
                      agency.access_pin
                    )}&from=${encodeURIComponent(`/s/${storeSlug}`)}`
                  )
                }
                title="Canlı B2B Veri Odasına Gir"
                aria-label="Canlı B2B Veri Odasına Gir"
                className="w-10 h-10 rounded-lg bg-[#C49B5F] hover:bg-[#b58b4e] text-slate-950 flex items-center justify-center cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSignSubmit} className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                  <FileSignature className="w-4 h-4 text-amber-700" />
                  <span>Uzaktan Dijital İmza & Anında Yetkilendirme / Remote Digital Execution</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Ofise gelmeden sözleşmeyi imzalayın; anında IP & zaman damgası ile mühürlensin ve Canlı Veri Odası erişiminiz açılsın.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    İmzalayan Yetkili Ad Soyad / Signatory Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-950 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Unvan / Title
                  </label>
                  <input
                    type="text"
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-950 bg-white"
                  />
                </div>
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-slate-900"
                  />
                  <span className="text-xs text-slate-700 leading-snug">
                    Yukarıdaki çift dilli ({langPair}) sözleşmenin tüm maddelerini okudum, <strong>{agency.company_name}</strong> adına hukuken bağlayıcı olarak kabul ve imza ediyorum.
                  </span>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-800">
                    Islak İmza Çizim Alanı / Draw Signature *
                  </label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    title="İmza Çizimini Temizle"
                    aria-label="İmza Çizimini Temizle"
                    className="w-7 h-7 rounded-md bg-stone-100 hover:bg-stone-200 text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
                <canvas
                  ref={canvasRef}
                  width={480}
                  height={160}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className="w-full h-40 bg-[#FAF9F6] border-2 border-dashed border-slate-300 rounded-xl touch-none cursor-crosshair"
                />
                <div className="text-[11px] text-slate-500 mt-1">
                  Mouse veya dokunmatik ekranla yukarıdaki alana imzanızı çizin.
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-stone-200">
              <span className="text-xs font-medium text-slate-600">
                {isSubmitting ? "Mühürleniyor..." : "Çift Dilli Sözleşmeyi İmzala & Veri Odasını Aç"}
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                title="Çift Dilli Sözleşmeyi İmzala & Veri Odasını Aç"
                aria-label="Çift Dilli Sözleşmeyi İmzala ve Veri Odasını Aç"
                className="w-10 h-10 rounded-lg bg-[#101926] hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer disabled:opacity-60 shrink-0"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin text-[#D8B46A]" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-[#D8B46A]" />
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
