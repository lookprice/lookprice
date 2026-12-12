import React from "react";
import { motion } from "motion/react";
import {
  Check,
  PenTool,
  RotateCcw,
  CheckCircle,
  User,
  Building,
  Lock,
  Smartphone,
  CreditCard,
  XCircle,
  ZoomIn,
} from "lucide-react";
import { sanitizeContractHtml } from "../../utils/sanitizeHtml";

interface ContractSigningFormProps {
  id?: string;
  itemData: any;
  isVehicle: boolean;
  isSellerMode: boolean;
  isBilateralContract: boolean;
  isOwnerAuthContract: boolean;
  isFurnishedRental: boolean;
  effectiveTemplateId: string;
  dynamicContractTitle: string;
  firstSignerLabel: string;
  secondSignerLabel: string;
  storeName: string;
  renderedContractHtml: string;
  fixturePhotosList: any[];
  signed: boolean;
  sellerSigned: boolean;
  clientName: string;
  setClientName: (v: string) => void;
  clientIdentity: string;
  setClientIdentity: (v: string) => void;
  clientPhone: string;
  setClientPhone: (v: string) => void;
  ownerName: string;
  setOwnerName: (v: string) => void;
  resolvedOwnerName: string;
  sellerIdentity: string;
  setSellerIdentity: (v: string) => void;
  ownerPhone: string;
  setOwnerPhone: (v: string) => void;
  resolvedOwnerPhone: string;
  fixtureAccepted: boolean;
  setFixtureAccepted: (v: boolean) => void;
  generatedOtp: string;
  enteredOtp: string;
  setEnteredOtp: (v: string) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isSigningActive: boolean;
  startDrawing: (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => void;
  draw: (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => void;
  stopDrawing: () => void;
  clearCanvas: () => void;
  showRejectBox: boolean;
  setShowRejectBox: (v: boolean) => void;
  rejectionReason: string;
  setRejectionReason: (v: string) => void;
  onApprove: () => void;
  onReject: () => void;
  onInspectPhoto: (photo: { url: string; name: string; timestamp?: string }) => void;
}

export const ContractSigningForm: React.FC<ContractSigningFormProps> = ({
  id,
  itemData,
  isVehicle,
  isSellerMode,
  isBilateralContract,
  isOwnerAuthContract,
  isFurnishedRental,
  effectiveTemplateId,
  dynamicContractTitle,
  firstSignerLabel,
  secondSignerLabel,
  storeName,
  renderedContractHtml,
  fixturePhotosList,
  signed,
  sellerSigned,
  clientName,
  setClientName,
  clientIdentity,
  setClientIdentity,
  clientPhone,
  setClientPhone,
  ownerName,
  setOwnerName,
  resolvedOwnerName,
  sellerIdentity,
  setSellerIdentity,
  ownerPhone,
  setOwnerPhone,
  resolvedOwnerPhone,
  fixtureAccepted,
  setFixtureAccepted,
  generatedOtp,
  enteredOtp,
  setEnteredOtp,
  canvasRef,
  isSigningActive,
  startDrawing,
  draw,
  stopDrawing,
  clearCanvas,
  showRejectBox,
  setShowRejectBox,
  rejectionReason,
  setRejectionReason,
  onApprove,
  onReject,
  onInspectPhoto,
}) => {
  return (
    <motion.div
      key="sign-flow"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="w-full max-w-6xl bg-white border-2 border-slate-300 rounded-2xl overflow-hidden shadow-2xl flex flex-col lg:flex-row"
    >
      {/* Left Column: Contract & Fixture Inventory Viewer */}
      <div className="lg:w-7/12 p-4 sm:p-6 flex flex-col justify-between border-b-2 lg:border-b-0 lg:border-r-2 border-slate-300 bg-slate-50">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="bg-slate-900 text-white text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded flex items-center gap-1">
              <Lock className="w-3 h-3 text-amber-400" />
              {isSellerMode
                ? `2. ADIM: ${secondSignerLabel.toUpperCase()} FİNAL ONAY & DİJİTAL İMZA`
                : `1. ADIM (ÖNCELİKLİ): ${firstSignerLabel.toUpperCase()} DİJİTAL İMZA`}
            </span>
            <span className="text-xs bg-amber-400 text-slate-950 px-2 py-0.5 rounded font-mono font-black">
              Ref: {itemData.reference_no || `LP-${id}`}
            </span>
          </div>

          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-950 mb-3">
            {dynamicContractTitle}
          </h1>

          {/* Signing Priority Status Bar for Bilateral Contracts */}
          {isBilateralContract && (
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div
                className={`p-2.5 rounded-xl border-2 flex items-center justify-between ${
                  signed
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950"
                    : "bg-indigo-50 border-indigo-500 text-indigo-950"
                }`}
              >
                <div>
                  <span className="block text-[9px] font-black uppercase">
                    1. İmza (Öncelikli: {firstSignerLabel})
                  </span>
                  <span className="text-xs font-black truncate block">
                    {clientName || firstSignerLabel}
                  </span>
                </div>
                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${
                    signed ? "bg-emerald-600 text-white" : "bg-indigo-600 text-white"
                  }`}
                >
                  {signed ? "✔ İMZALANDI" : "BEKLİYOR"}
                </span>
              </div>
              <div
                className={`p-2.5 rounded-xl border-2 flex items-center justify-between ${
                  sellerSigned
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950"
                    : signed
                    ? "bg-amber-50 border-amber-500 text-amber-950"
                    : "bg-slate-100 border-slate-300 text-slate-600"
                }`}
              >
                <div>
                  <span className="block text-[9px] font-black uppercase">
                    2. İmza (Final: {secondSignerLabel})
                  </span>
                  <span className="text-xs font-black truncate block">{resolvedOwnerName}</span>
                </div>
                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${
                    sellerSigned
                      ? "bg-emerald-600 text-white"
                      : signed
                      ? `SIRA ${secondSignerLabel.toUpperCase()}`
                      : `ÖNCE ${firstSignerLabel.toUpperCase()}`
                  }`}
                >
                  {sellerSigned
                    ? "✔ FİNALLENDİ"
                    : signed
                    ? `SIRA ${secondSignerLabel.toUpperCase()}`
                    : `ÖNCE ${firstSignerLabel.toUpperCase()}`}
                </span>
              </div>
            </div>
          )}

          {/* Summary Bar */}
          <div className="grid grid-cols-2 gap-2.5 mb-4 bg-white p-3 rounded-xl border-2 border-slate-300">
            <div className="flex items-start gap-2">
              {isVehicle ? (
                <Smartphone className="w-4 h-4 text-slate-700 mt-0.5" />
              ) : (
                <Building className="w-4 h-4 text-slate-700 mt-0.5" />
              )}
              <div className="truncate">
                <span className="block text-[9px] font-black text-slate-600 uppercase leading-none mb-0.5">
                  Portföy
                </span>
                <span className="text-xs font-black text-slate-950 block truncate">
                  {isVehicle ? `${itemData.brand} ${itemData.model}` : itemData.title}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <User className="w-4 h-4 text-slate-700 mt-0.5" />
              <div className="truncate">
                <span className="block text-[9px] font-black text-slate-600 uppercase leading-none mb-0.5">
                  Yetkili Ofis
                </span>
                <span className="text-xs font-black text-slate-950 block truncate">{storeName}</span>
              </div>
            </div>
          </div>

          {/* Furnished Rental Fixture Photo Strip (Interactive Zoom for Tenant) */}
          {isFurnishedRental && fixturePhotosList.length > 0 && (
            <div className="mb-4 bg-white border-2 border-indigo-600 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-slate-950 uppercase">
                  Teslim Edilen Eşyalar ({fixturePhotosList.length} Fotoğraf)
                </span>
                <span className="text-[10px] font-bold text-indigo-700">
                  Büyütmek için resme dokunun
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[190px] overflow-y-auto pr-1">
                {fixturePhotosList.map((fp: any, idx: number) => (
                  <div
                    key={fp.id || idx}
                    onClick={() =>
                      onInspectPhoto({ url: fp.url, name: fp.name, timestamp: fp.timestamp_str })
                    }
                    className="border border-slate-300 rounded-lg p-1.5 bg-slate-50 hover:border-indigo-600 cursor-pointer flex items-center gap-2"
                  >
                    <img
                      src={fp.url}
                      alt={fp.name}
                      className="w-12 h-10 object-cover rounded border border-slate-300 shrink-0 bg-slate-950"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-black text-slate-950 truncate">{fp.name}</p>
                      <p className="text-[9px] font-bold text-indigo-700 truncate">
                        {fp.condition || "Sağlam"}
                      </p>
                      <p className="text-[8px] font-mono text-slate-600 truncate">
                        {fp.timestamp_str}
                      </p>
                    </div>
                    <ZoomIn className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contract Full HTML Preview */}
          {renderedContractHtml ? (
            <div className="bg-white border-2 border-slate-300 rounded-xl p-3 max-h-[380px] overflow-y-auto text-slate-950 leading-relaxed font-sans">
              <div dangerouslySetInnerHTML={{ __html: sanitizeContractHtml(renderedContractHtml) }} />
            </div>
          ) : null}
        </div>

        <div className="mt-3 pt-2 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-700 font-bold">
          <span>Güvenli Çift Taraflı Dijital Sözleşme Protokolü</span>
          <span className="flex items-center gap-1 text-emerald-700 font-black">
            <CheckCircle className="w-3.5 h-3.5" /> Hukuki Delil Statüsündedir
          </span>
        </div>
      </div>

      {/* Right Column: Approval / Signature / Rejection Form */}
      <div className="lg:w-5/12 p-4 sm:p-6 flex flex-col justify-between bg-white">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-1.5 text-slate-950 font-black text-xs uppercase tracking-wider">
              <PenTool className="w-4 h-4 text-indigo-600" />
              <span>
                {isSellerMode
                  ? `2. ADIM: ${secondSignerLabel.toUpperCase()} FİNAL İMZA PANELİ`
                  : `1. ADIM (ÖNCELİKLİ): ${firstSignerLabel.toUpperCase()} İMZA PANELİ`}
              </span>
            </div>
          </div>

          {/* 1st-signer priority guard when 2nd signer opens before 1st signer signs */}
          {isSellerMode && isBilateralContract && !signed && (
            <div className="p-3 bg-amber-50 border-2 border-amber-400 rounded-xl text-xs font-bold text-amber-950 space-y-1">
              <div className="font-black uppercase text-amber-900">
                ⚠️ İmza Önceliği {firstSignerLabel} Tarafındadır
              </div>
              <p>
                Bu sözleşme tipinde önce {firstSignerLabel} tarafından imzalanması, ardından{" "}
                {secondSignerLabel} tarafından imzalanarak finallenmesi gerekmektedir.
              </p>
            </div>
          )}

          {/* Input Fields based on Role */}
          {isSellerMode ? (
            <div className="space-y-2.5">
              <div>
                <label className="block text-[10px] font-black text-slate-900 uppercase mb-1">
                  {isOwnerAuthContract
                    ? "İŞLETME YETKİLİSİ / BROKER ADI SOYADI *"
                    : "SATICI / MÜLK SAHİBİ ADI SOYADI *"}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder={`${secondSignerLabel} Adı Soyadı`}
                    value={ownerName || resolvedOwnerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-300 focus:border-indigo-600 rounded-xl py-2 pl-9 pr-3 text-xs font-black text-slate-950 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black text-slate-900 uppercase mb-1">
                    {isOwnerAuthContract ? "YETKİLİ KİMLİK NO" : "SATICI KİMLİK / PASAPORT NO *"}
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Örn: 1170237140"
                      value={sellerIdentity}
                      onChange={(e) => setSellerIdentity(e.target.value)}
                      className="w-full bg-slate-50 border-2 border-slate-300 focus:border-indigo-600 rounded-xl py-2 pl-9 pr-3 text-xs font-black text-slate-950 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-900 uppercase mb-1">
                    {isOwnerAuthContract ? "OFİS / YETKİLİ TELEFON NUMARASI" : "SATICI TELEFON NUMARASI"}
                  </label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="tel"
                      placeholder="+90 533 ..."
                      value={ownerPhone || resolvedOwnerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      className="w-full bg-slate-50 border-2 border-slate-300 focus:border-indigo-600 rounded-xl py-2 pl-9 pr-3 text-xs font-black text-slate-950 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div>
                <label className="block text-[10px] font-black text-slate-900 uppercase mb-1">
                  {isOwnerAuthContract
                    ? "MÜLK SAHİBİ ADI SOYADI *"
                    : effectiveTemplateId === "rental_agreement" ||
                      effectiveTemplateId === "eviction_undertaking"
                    ? "KİRACI ADI SOYADI *"
                    : "ALICI / MÜŞTERİ ADI SOYADI *"}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Adınız Soyadınız"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-300 focus:border-indigo-600 rounded-xl py-2 pl-9 pr-3 text-xs font-black text-slate-950 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black text-slate-900 uppercase mb-1">
                    {isOwnerAuthContract ? "MÜLK SAHİBİ KİMLİK / PASAPORT NO" : "KİMLİK / PASAPORT NO *"}
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Kimlik / Pasaport No"
                      value={clientIdentity}
                      onChange={(e) => setClientIdentity(e.target.value)}
                      className="w-full bg-slate-50 border-2 border-slate-300 focus:border-indigo-600 rounded-xl py-2 pl-9 pr-3 text-xs font-black text-slate-950 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-900 uppercase mb-1">
                    {isOwnerAuthContract ? "MÜLK SAHİBİ TELEFON NUMARASI *" : "TELEFON NUMARANIZ *"}
                  </label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      type="tel"
                      placeholder="+90 533 ..."
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full bg-slate-50 border-2 border-slate-300 focus:border-indigo-600 rounded-xl py-2 pl-9 pr-3 text-xs font-black text-slate-950 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mandatory Fixture Acceptance Checkbox for Furnished Rentals */}
          {isFurnishedRental && !isSellerMode && (
            <label className="flex items-start gap-2.5 p-2.5 bg-amber-50 border-2 border-amber-300 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={fixtureAccepted}
                onChange={(e) => setFixtureAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-indigo-600 shrink-0"
              />
              <span className="text-[11px] font-black text-slate-950 leading-snug">
                Sözleşmeyi, EK-1 Eşya Listesini ve zaman damgalı eşya fotoğraflarını inceledim, sağlam
                ve eksiksiz teslim aldığımı onaylıyorum.
              </span>
            </label>
          )}

          {/* SMS / WhatsApp 6-Digit OTP Verification & IP Timestamp Seal */}
          <div className="p-2.5 bg-indigo-50/90 border-2 border-indigo-200 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-[10px] font-black text-indigo-950 uppercase flex items-center gap-1">
                <Lock className="w-3 h-3 text-indigo-700" />
                <span>6 Haneli SMS / WhatsApp OTP Doğrulama Kodu</span>
              </label>
              <button
                type="button"
                onClick={() => setEnteredOtp(generatedOtp)}
                className="text-[9px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded cursor-pointer hover:bg-indigo-700"
              >
                Tek Kullanımlık Kod: #{generatedOtp} (Aktar)
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={6}
                placeholder={`Örn: ${generatedOtp}`}
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ""))}
                className="w-32 bg-white border-2 border-indigo-300 focus:border-indigo-600 rounded-lg py-1.5 px-2.5 text-xs font-mono font-black text-slate-950 tracking-widest outline-none"
              />
              <span className="text-[10px] text-indigo-900 font-bold leading-tight">
                İmzanız IP adresiniz, zaman damgası ve OTP doğrulama kodunuzla hukuki olarak
                mühürlenir.
              </span>
            </div>
          </div>

          {/* Canvas Signature Box */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="block text-[10px] font-black text-slate-900 uppercase">
                {isSellerMode
                  ? `${secondSignerLabel.toUpperCase()} OLARAK BURAYA İMZALAYIN (FİNAL ONAY)`
                  : `${firstSignerLabel.toUpperCase()} OLARAK BURAYA İMZALAYIN (1. ÖNCELİK)`}
              </label>
              <button
                onClick={clearCanvas}
                type="button"
                className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1 uppercase cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Temizle
              </button>
            </div>

            <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-slate-50 relative">
              <canvas
                ref={canvasRef}
                width={320}
                height={150}
                className="w-full h-[140px] cursor-crosshair block touch-none bg-white"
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
                  <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
                    PARMAĞINIZLA BURAYA İMZA ÇİZİN
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Optional Rejection / Correction Box */}
          {showRejectBox && (
            <div className="p-3 bg-rose-50 border-2 border-rose-300 rounded-xl space-y-2">
              <label className="block text-[10px] font-black text-rose-900 uppercase">
                Red / Düzeltme Talebi Açıklamanız *
              </label>
              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Sözleşme maddeleri veya bilgilerle ilgili düzeltme talebinizi yazınız..."
                className="w-full p-2 bg-white border border-rose-300 rounded-lg text-xs font-bold text-slate-950 focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onReject}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-lg uppercase cursor-pointer"
                >
                  Düzeltme Talebini Gönder
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="px-3 py-2 bg-white border border-slate-300 text-slate-800 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Vazgeç
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Submit Approval or Reject Triggers */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onApprove}
            disabled={isSellerMode && isBilateralContract && !signed}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs rounded-xl tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {isSellerMode
              ? `${secondSignerLabel.toUpperCase()} OLARAK İMZALA VE SÖZLEŞMEYİ FİNALLE`
              : `${firstSignerLabel.toUpperCase()} OLARAK ONAYLA VE İMZALA`}
          </button>

          {!isVehicle && !showRejectBox && (
            <button
              type="button"
              onClick={() => setShowRejectBox(true)}
              className="w-full py-2.5 bg-white hover:bg-rose-50 text-rose-700 border-2 border-rose-300 font-black text-xs rounded-xl uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-4 h-4" /> Reddet / Düzeltme İste
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
