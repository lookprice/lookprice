import React, { useRef, useState } from "react";
import {
  CheckCircle,
  Eye,
  FileCheck,
  Printer,
  RotateCcw,
  Save,
  Send,
  Share2,
  X,
} from "lucide-react";
import { sanitizeContractHtml } from "../../utils/sanitizeHtml";

interface SignatureCenterProps {
  isFurnishedRental?: boolean;
  fixturePhotosCount: number;
  customClauses: string;
  setCustomClauses: (v: string) => void;
  isBilateralContract: boolean;
  isOwnerAuthContract: boolean;
  firstSignerLabel: string;
  secondSignerLabel: string;
  clientName: string;
  ownerName: string;
  resolvedOwnerName: string;
  // 1st signature state
  signed: boolean;
  setSigned: (v: boolean) => void;
  signingName: string;
  setSigningName: (v: string) => void;
  signatureImage: string;
  setSignatureImage: (v: string) => void;
  // 2nd signature state
  sellerSigned: boolean;
  setSellerSigned: (v: boolean) => void;
  sellerSigningName: string;
  setSellerSigningName: (v: string) => void;
  sellerSignatureImage: string;
  setSellerSignatureImage: (v: string) => void;
  // Actions
  onPersistSignature: (overrideFlags: {
    buyerSigned?: boolean;
    buyerSigImg?: string;
    sellerSigned?: boolean;
    sellerSigImg?: string;
    silent?: boolean;
  }) => Promise<any>;
  handleShareBuyerWhatsApp: () => void;
  handleShareSellerWhatsApp: () => void;
  handleSendFinalizedWhatsApp: (recipient: "buyer" | "seller") => void;
  onSaveContract?: (contractDoc: any, prePortfolioMeta?: any) => Promise<any>;
  handleSaveContract: () => void;
  saving: boolean;
}

const getCanvasEventPos = (
  e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement
) => {
  const rect = canvas.getBoundingClientRect();
  if ("touches" in e) {
    if (e.touches.length === 0) return { x: 0, y: 0 };
    return {
      x: e.touches[0].clientX - rect.left,
      y: e.touches[0].clientY - rect.top,
    };
  }
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
};

export const SignatureCenter: React.FC<SignatureCenterProps> = ({
  isFurnishedRental,
  fixturePhotosCount,
  customClauses,
  setCustomClauses,
  isBilateralContract,
  isOwnerAuthContract,
  firstSignerLabel,
  secondSignerLabel,
  clientName,
  ownerName,
  resolvedOwnerName,
  signed,
  setSigned,
  signingName,
  setSigningName,
  signatureImage,
  setSignatureImage,
  sellerSigned,
  setSellerSigned,
  sellerSigningName,
  setSellerSigningName,
  sellerSignatureImage,
  setSellerSignatureImage,
  onPersistSignature,
  handleShareBuyerWhatsApp,
  handleShareSellerWhatsApp,
  handleSendFinalizedWhatsApp,
  onSaveContract,
  handleSaveContract,
  saving,
}) => {
  const [isSigningActive, setIsSigningActive] = useState<boolean>(false);
  const [isSellerSigningActive, setIsSellerSigningActive] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef<boolean>(false);

  const sellerCanvasRef = useRef<HTMLCanvasElement>(null);
  const isSellerDrawing = useRef<boolean>(false);

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    isDrawing.current = true;
    const pos = getCanvasEventPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getCanvasEventPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    setIsSigningActive(true);
  };

  const stopDrawing = () => {
    isDrawing.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureImage("");
    setIsSigningActive(false);
  };

  const startSellerDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    const canvas = sellerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    isSellerDrawing.current = true;
    const pos = getCanvasEventPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const drawSeller = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isSellerDrawing.current) return;
    e.preventDefault();
    const canvas = sellerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getCanvasEventPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#064e3b";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    setIsSellerSigningActive(true);
  };

  const stopSellerDrawing = () => {
    isSellerDrawing.current = false;
  };

  const clearSellerCanvas = () => {
    const canvas = sellerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSellerSignatureImage("");
    setIsSellerSigningActive(false);
  };

  return (
    <>
      {isFurnishedRental && (
        <div className="p-2.5 bg-amber-50 border-2 border-amber-300 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-950 text-xs font-black">
            <span>EK-1 Eşya Listesi</span>
            <span className="bg-slate-900 text-white px-2 py-0.5 rounded text-[10px] font-black">
              {fixturePhotosCount} Fotoğraf
            </span>
          </div>
        </div>
      )}

      {/* Özel Şartlar / Serbest Madde */}
      <div className="p-3 bg-white border-2 border-slate-300 rounded-xl space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-900">
            Özel Şartlar / Serbest Madde (Bu Sözleşmeye Özel)
          </label>
          {customClauses.trim() && (
            <button
              type="button"
              onClick={() => setCustomClauses("")}
              className="text-[9px] font-black text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
        <textarea
          rows={2}
          className="w-full bg-slate-50 border-2 border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:border-indigo-600 resize-y"
          placeholder="Sadece bu sözleşmeye eklenecek özel maddeleri her satıra bir madde gelecek şekilde yazabilirsiniz..."
          value={customClauses}
          onChange={(e) => setCustomClauses(e.target.value)}
        />
      </div>

      {/* SEQUENTIAL DUAL DIGITAL SIGNATURE CENTER */}
      <div className="p-3.5 bg-white border-2 border-slate-900 rounded-2xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-1.5">
            <FileCheck className="w-4 h-4 text-indigo-600" />
            <span className="text-[11px] font-black uppercase text-slate-950 tracking-wider">
              {isBilateralContract
                ? `Sıralı Çift Dijital İmza (1. ${firstSignerLabel} ➔ 2. ${secondSignerLabel})`
                : "Dijital İmza"}
            </span>
          </div>
          <span
            className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${
              signed && (!isBilateralContract || sellerSigned)
                ? "bg-emerald-600 text-white"
                : signed
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-200 text-slate-800"
            }`}
          >
            {signed && (!isBilateralContract || sellerSigned)
              ? "FİNAL İMZALI"
              : signed
              ? `1/2 ${firstSignerLabel.toUpperCase()} İMZALADI`
              : "İMZA BEKLİYOR"}
          </span>
        </div>

        {/* STEP 1: 1ST PRIORITY SIGNATURE */}
        <div className="p-2.5 bg-slate-50 border-2 border-indigo-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-indigo-950">
              1. Adım (İmza Önceliği): {firstSignerLabel} İmzası
            </span>
            {signed && (
              <button
                type="button"
                onClick={() => {
                  setSigned(false);
                  setSignatureImage("");
                  setIsSigningActive(false);
                  setSellerSigned(false);
                  setSellerSignatureImage("");
                }}
                className="text-[10px] text-rose-600 hover:text-rose-700 font-black uppercase cursor-pointer"
              >
                Sıfırla
              </button>
            )}
          </div>

          {signed ? (
            <div className="bg-emerald-50 border border-emerald-400 p-2 rounded-lg flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-emerald-950">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>1. İmza Tamam ({signingName || clientName})</span>
              </div>
              {signatureImage && (
                <img
                  src={signatureImage}
                  alt={`${firstSignerLabel} İmzası`}
                  className="h-8 bg-white px-1.5 py-0.5 rounded border border-emerald-300"
                />
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-700">
                  İmzalayan: {clientName || firstSignerLabel}
                </span>
                <button
                  onClick={clearCanvas}
                  type="button"
                  className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 uppercase cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Temizle
                </button>
              </div>
              <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-white relative">
                <canvas
                  ref={canvasRef}
                  width={300}
                  height={100}
                  className="w-full h-[95px] cursor-crosshair block touch-none"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
                {!isSigningActive && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                    <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                      1. ÖNCELİK: {firstSignerLabel.toUpperCase()} BURAYA İMZALAR
                    </span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    if (!clientName.trim()) {
                      return alert(
                        `Lütfen önce ${firstSignerLabel} Adı Soyadı bilgisini giriniz!`
                      );
                    }
                    const canvas = canvasRef.current;
                    if (!canvas || !isSigningActive) {
                      return alert(`Lütfen ${firstSignerLabel} imza kutusuna imza çiziniz!`);
                    }
                    const dataUrl = canvas.toDataURL("image/png");
                    setSigningName(clientName.trim());
                    setSignatureImage(dataUrl);
                    setSigned(true);
                    try {
                      await onPersistSignature({
                        buyerSigned: true,
                        buyerSigImg: dataUrl,
                        silent: true,
                      });
                    } catch {
                      // ignore
                    }
                  }}
                  className="py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black uppercase rounded-lg transition-all cursor-pointer"
                >
                  1. {firstSignerLabel} İmzasını Onayla
                </button>
                <button
                  type="button"
                  onClick={handleShareBuyerWhatsApp}
                  className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black uppercase rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />{" "}
                  {isOwnerAuthContract ? "Mülk Sahibine Gönder (WA)" : "Alıcıya Gönder (WA)"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* STEP 2: 2ND SIGNATURE */}
        {isBilateralContract && (
          <div
            className={`p-2.5 rounded-xl border-2 space-y-2 transition-all ${
              signed ? "bg-amber-50/70 border-amber-400" : "bg-slate-100 border-slate-300 opacity-75"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-slate-900">
                2. Adım (Final Onay): {secondSignerLabel} İmzası
              </span>
              {sellerSigned && (
                <button
                  type="button"
                  onClick={() => {
                    setSellerSigned(false);
                    setSellerSignatureImage("");
                    setIsSellerSigningActive(false);
                  }}
                  className="text-[10px] text-rose-600 hover:text-rose-700 font-black uppercase cursor-pointer"
                >
                  Düzenle
                </button>
              )}
            </div>

            {!signed ? (
              <div className="p-2 bg-white border border-slate-300 rounded-lg text-[11px] font-bold text-slate-700 text-center">
                İmza önceliği <strong>{firstSignerLabel}</strong> tarafındadır.{" "}
                {firstSignerLabel} imzaladıktan sonra {secondSignerLabel} imzası aktifleşir.
              </div>
            ) : sellerSigned ? (
              <div className="bg-emerald-100 border border-emerald-500 p-2 rounded-lg flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-emerald-950">
                  <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    2. {secondSignerLabel} İmzası Tamam (
                    {sellerSigningName || resolvedOwnerName})
                  </span>
                </div>
                {sellerSignatureImage && (
                  <img
                    src={sellerSignatureImage}
                    alt={`${secondSignerLabel} İmzası`}
                    className="h-8 bg-white px-1.5 py-0.5 rounded border border-emerald-400"
                  />
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-800">
                    {secondSignerLabel}: {resolvedOwnerName}
                  </span>
                  <button
                    onClick={clearSellerCanvas}
                    type="button"
                    className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 uppercase cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Temizle
                  </button>
                </div>
                <div className="border-2 border-amber-400 rounded-xl overflow-hidden bg-white relative">
                  <canvas
                    ref={sellerCanvasRef}
                    width={300}
                    height={100}
                    className="w-full h-[95px] cursor-crosshair block touch-none"
                    onMouseDown={startSellerDrawing}
                    onMouseMove={drawSeller}
                    onMouseUp={stopSellerDrawing}
                    onMouseLeave={stopSellerDrawing}
                    onTouchStart={startSellerDrawing}
                    onTouchMove={drawSeller}
                    onTouchEnd={stopSellerDrawing}
                  />
                  {!isSellerSigningActive && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                      <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                        2. FİNAL ONAY: {secondSignerLabel.toUpperCase()} BURAYA İMZALAR
                      </span>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const sCanvas = sellerCanvasRef.current;
                      if (!sCanvas || !isSellerSigningActive) {
                        return alert(`Lütfen ${secondSignerLabel} imza kutusuna imza çiziniz!`);
                      }
                      const sDataUrl = sCanvas.toDataURL("image/png");
                      const resolvedSName = (
                        ownerName ||
                        resolvedOwnerName ||
                        secondSignerLabel
                      ).trim();
                      setSellerSigningName(resolvedSName);
                      setSellerSignatureImage(sDataUrl);
                      setSellerSigned(true);
                      try {
                        await onPersistSignature({
                          buyerSigned: true,
                          buyerSigImg: signatureImage,
                          sellerSigned: true,
                          sellerSigImg: sDataUrl,
                          silent: true,
                        });
                      } catch {
                        // ignore
                      }
                    }}
                    className="py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 text-[11px] font-black uppercase rounded-lg transition-all cursor-pointer"
                  >
                    2. {secondSignerLabel} İmzasını Onayla (Finalle)
                  </button>
                  <button
                    type="button"
                    onClick={handleShareSellerWhatsApp}
                    className="py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 text-[11px] font-black uppercase rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />{" "}
                    {isOwnerAuthContract ? "Yetkiliye Gönder (WA)" : "Satıcıya Gönder (WA)"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FINALIZED CONTRACT DELIVERY TO BOTH PARTIES */}
        {signed && (!isBilateralContract || sellerSigned) && (
          <div className="p-2.5 bg-emerald-950 text-white rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                ✔ Sözleşme Finallendi • Taraflara Son Halini İlet
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleSendFinalizedWhatsApp("buyer")}
                className="py-2 px-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Share2 className="w-3.5 h-3.5" /> Son Halini{" "}
                {isOwnerAuthContract ? "Mülk Sahibine" : "Alıcıya"} İlet
              </button>
              {isBilateralContract && (
                <button
                  type="button"
                  onClick={() => handleSendFinalizedWhatsApp("seller")}
                  className="py-2 px-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Send className="w-3.5 h-3.5" /> Son Halini{" "}
                  {isOwnerAuthContract ? "Yetkiliye" : "Satıcıya"} İlet
                </button>
              )}
            </div>
          </div>
        )}

        {onSaveContract && (
          <button
            type="button"
            onClick={handleSaveContract}
            disabled={saving}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving
              ? "Kaydediliyor..."
              : signed && sellerSigned
              ? "Final İmzalı Sözleşmeyi Arşive Kaydet"
              : "Sözleşmeyi Kaydet"}
          </button>
        )}
      </div>
    </>
  );
};

interface ContractPreviewPaneProps {
  activeMobileTab: "params" | "preview";
  html: string;
  onSaveContract?: (contractDoc: any, prePortfolioMeta?: any) => Promise<any>;
  handleSaveContract: () => void;
  saving: boolean;
  handlePrint: () => void;
  handleShareBuyerWhatsApp: () => void;
  handleShareSellerWhatsApp: () => void;
  handleSendFinalizedWhatsApp: (recipient: "buyer" | "seller") => void;
  isOwnerAuthContract: boolean;
  isBilateralContract: boolean;
  firstSignerLabel: string;
  secondSignerLabel: string;
  signed: boolean;
  sellerSigned: boolean;
  onClose: () => void;
}

export const ContractPreviewPane: React.FC<ContractPreviewPaneProps> = ({
  activeMobileTab,
  html,
  onSaveContract,
  handleSaveContract,
  saving,
  handlePrint,
  handleShareBuyerWhatsApp,
  handleShareSellerWhatsApp,
  handleSendFinalizedWhatsApp,
  isOwnerAuthContract,
  isBilateralContract,
  firstSignerLabel,
  secondSignerLabel,
  signed,
  sellerSigned,
  onClose,
}) => {
  return (
    <div
      className={`w-full flex-1 min-w-0 min-h-0 h-full bg-white flex-col justify-between overflow-hidden ${
        activeMobileTab === "preview" ? "flex" : "hidden md:flex"
      }`}
    >
      {/* Top action bar */}
      <div className="px-3 py-2.5 sm:px-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-2.5 py-1.5 rounded-xl border border-indigo-200 text-xs font-black shrink-0">
          <Eye className="w-4 h-4 text-indigo-600" />
          <span className="hidden xl:inline text-[11px] uppercase tracking-tight">
            Canlı Sözleşme
          </span>
        </div>

        <div className="flex items-center justify-end gap-1.5 flex-wrap min-w-0">
          {onSaveContract && (
            <button
              onClick={handleSaveContract}
              disabled={saving}
              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl transition-all flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer shadow-xs active:scale-95"
              title="Sisteme Kaydet"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="text-[11px] font-black">{saving ? "..." : "Kaydet"}</span>
            </button>
          )}
          <button
            onClick={handlePrint}
            className="px-2.5 py-1.5 bg-white text-slate-900 border-2 border-slate-300 hover:bg-slate-100 rounded-xl transition-all flex items-center gap-1.5 text-xs font-black shrink-0 cursor-pointer active:scale-95"
            title="Yazdır / PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="text-[11px]">Yazdır / PDF</span>
          </button>
          <button
            onClick={handleShareBuyerWhatsApp}
            className="px-2.5 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl transition-all flex items-center gap-1.5 text-xs font-black shrink-0 cursor-pointer active:scale-95"
            title={`1. Öncelik: ${firstSignerLabel} İmza İçin Gönder`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="text-[11px]">
              1. {isOwnerAuthContract ? "Mülk Sahibi İmza" : "Alıcıya İmza"}
            </span>
          </button>
          {isBilateralContract && (
            <button
              onClick={handleShareSellerWhatsApp}
              className={`px-2.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 text-xs font-black shrink-0 cursor-pointer active:scale-95 ${
                signed
                  ? "bg-amber-400 text-slate-950 hover:bg-amber-500"
                  : "bg-slate-200 text-slate-600 hover:bg-slate-300"
              }`}
              title={`2. Adım: ${secondSignerLabel} Final İmza İçin Gönder`}
            >
              <Send className="w-3.5 h-3.5" />
              <span className="text-[11px]">
                2. {isOwnerAuthContract ? "Yetkili İmza" : "Satıcıya İmza"}
              </span>
            </button>
          )}
          {signed && (!isBilateralContract || sellerSigned) && (
            <>
              <button
                onClick={() => handleSendFinalizedWhatsApp("buyer")}
                className="px-2.5 py-1.5 bg-slate-900 text-emerald-400 hover:bg-slate-800 rounded-xl transition-all flex items-center gap-1 text-[11px] font-black shrink-0 cursor-pointer"
                title={`Son Halini ${firstSignerLabel} Tarafına İlet`}
              >
                <span>Final ➔ {firstSignerLabel}</span>
              </button>
              {isBilateralContract && (
                <button
                  onClick={() => handleSendFinalizedWhatsApp("seller")}
                  className="px-2.5 py-1.5 bg-slate-900 text-amber-400 hover:bg-slate-800 rounded-xl transition-all flex items-center gap-1 text-[11px] font-black shrink-0 cursor-pointer"
                  title={`Son Halini ${secondSignerLabel} Tarafına İlet`}
                >
                  <span>Final ➔ {secondSignerLabel}</span>
                </button>
              )}
            </>
          )}
        </div>

        <button
          onClick={onClose}
          className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border-2 border-rose-200 rounded-xl transition-all shrink-0 cursor-pointer active:scale-95 ml-1 z-10"
          title="Kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* RENDERED CONTENT */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 md:p-8 bg-slate-100/50">
        <div className="bg-white shadow-lg rounded-3xl border border-slate-200/80 overflow-hidden mx-auto max-w-3xl">
          <div dangerouslySetInnerHTML={{ __html: sanitizeContractHtml(html) }} />
        </div>
      </div>
    </div>
  );
};
