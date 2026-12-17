import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Camera,
  Check,
  AlertCircle,
  SwitchCamera,
  Upload,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import { compressImageToWebP, normalizeImageUrl } from "../../../utils/imageUtils";

interface ServiceLiveCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceLabel?: string;
  isTr: boolean;
  onPhotoAdded: (uploadedUrl: string) => void;
}

export const ServiceLiveCameraModal: React.FC<ServiceLiveCameraModalProps> = ({
  isOpen,
  onClose,
  deviceLabel,
  isTr,
  onPhotoAdded,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackFileInputRef = useRef<HTMLInputElement>(null);

  const [hasStream, setHasStream] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [flash, setFlash] = useState(false);
  const [capturedCount, setCapturedCount] = useState(0);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHasStream(false);
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setErrorMsg(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg(
          isTr
            ? "Tarayıcınız canlı kamera akışını desteklemiyor. Cihaz kamerası ile çekim yapabilirsiniz."
            : "Your browser does not support live camera streaming. You can capture using the device camera."
        );
        return;
      }

      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        streamRef.current = newStream;
        setHasStream(true);
        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
          videoRef.current.play().catch((e) => console.warn("Video play error:", e));
        }
      } catch {
        try {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          streamRef.current = fallbackStream;
          setHasStream(true);
          if (videoRef.current) {
            videoRef.current.srcObject = fallbackStream;
            videoRef.current.play().catch(() => {});
          }
        } catch {
          setErrorMsg(
            isTr
              ? "Kamera başlatılamadı veya izin verilmedi. Cihaz kamerasını ya da galeri seçeneğini kullanabilirsiniz."
              : "Could not start camera or permission was denied. You can use the device camera or gallery fallback."
          );
        }
      }
    },
    [isTr, stopCamera]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setCapturedCount(0);
      return;
    }
    startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode, startCamera, stopCamera]);

  const uploadCapturedFile = async (rawFile: File) => {
    let fileToUpload = rawFile;
    try {
      fileToUpload = await compressImageToWebP(rawFile, 1600, 1600, 0.84);
    } catch (err) {
      console.warn("Image compression warning:", err);
    }

    const formData = new FormData();
    formData.append("file", fileToUpload);
    const res = await api.uploadFile(formData);
    if (res?.url) {
      const cleanUrl = normalizeImageUrl(res.url) || res.url;
      onPhotoAdded(cleanUrl);
      setCapturedCount((prev) => prev + 1);
      toast.success(
        isTr ? "Cihaz fotoğrafı çekildi ve eklendi." : "Device photo captured and added."
      );
    } else {
      throw new Error(res?.error || (isTr ? "Fotoğraf yüklenemedi" : "Upload failed"));
    }
  };

  const takeSnapshot = async () => {
    if (!videoRef.current || isProcessing) return;
    setIsProcessing(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 180);

    try {
      const video = videoRef.current;
      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      ctx.drawImage(video, 0, 0, width, height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
      );
      if (!blob) throw new Error(isTr ? "Kare yakalanamadı" : "Failed to capture frame");

      const file = new File([blob], `service-device-${Date.now()}.jpg`, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
      await uploadCapturedFile(file);
    } catch (err: any) {
      console.error("Service snapshot error:", err);
      toast.error(
        isTr
          ? "Fotoğraf çekilirken hata oluştu: " + (err?.message || "")
          : "Photo capture failed: " + (err?.message || "")
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNativeCameraFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      await uploadCapturedFile(file);
    } catch (err: any) {
      toast.error(err?.message || (isTr ? "Fotoğraf eklenemedi" : "Could not add photo"));
    } finally {
      setIsProcessing(false);
      if (fallbackFileInputRef.current) fallbackFileInputRef.current.value = "";
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1050] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/85 backdrop-blur-xs select-none overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border-0 sm:border border-slate-200 dark:border-slate-700 rounded-none sm:rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[100dvh] sm:max-h-[92dvh]">
        {/* Top bar */}
        <div className="bg-slate-900 text-white px-3 sm:px-4 py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-2.5 flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-cyan-400 shrink-0" />
              <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                {isTr ? "Canlı Cihaz Fotoğrafı Çek" : "Live Device Camera"}
              </h3>
              <span className="bg-emerald-500 text-slate-950 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">
                {isTr ? "CANLI" : "LIVE"}
              </span>
            </div>
            {deviceLabel && (
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                {isTr ? "Cihaz:" : "Device:"}{" "}
                <strong className="text-cyan-300 font-semibold">{deviceLabel}</strong>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() =>
                setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))
              }
              type="button"
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg transition flex items-center gap-1 text-[11px] font-medium cursor-pointer"
              title={isTr ? "Ön/Arka Kamera Değiştir" : "Switch Camera"}
            >
              <SwitchCamera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isTr ? "Kamera Çevir" : "Flip"}</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              disabled={isProcessing}
              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              <X className="w-4 h-4" />
              <span>{isTr ? "Kapat" : "Close"}</span>
            </button>
          </div>
        </div>

        {/* Viewfinder */}
        <div className="relative aspect-[4/3] sm:aspect-video bg-slate-950 flex items-center justify-center overflow-hidden">
          <input
            ref={fallbackFileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleNativeCameraFallback}
          />

          {errorMsg ? (
            <div className="p-5 text-center max-w-md bg-white m-3 rounded-xl border border-slate-200 shadow-lg text-slate-900">
              <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-800">{errorMsg}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-3.5">
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  {isTr ? "Tekrar Dene" : "Retry"}
                </button>
                <button
                  type="button"
                  onClick={() => fallbackFileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isTr ? "Cihaz Kamerası / Galeri" : "Device Camera / Gallery"}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {flash && (
                <div className="absolute inset-0 bg-white opacity-80 pointer-events-none transition-opacity duration-150" />
              )}

              {capturedCount > 0 && (
                <div className="absolute top-3 right-3 bg-emerald-600 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg shadow flex items-center gap-1 pointer-events-none">
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {capturedCount} {isTr ? "Fotoğraf Eklendi" : "Photos Added"}
                  </span>
                </div>
              )}

              {isProcessing && (
                <div className="absolute inset-0 bg-slate-950/50 flex items-center justify-center pointer-events-none">
                  <div className="bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 flex items-center gap-2 text-xs font-medium shadow-xl">
                    <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                    <span>{isTr ? "Yükleniyor..." : "Uploading..."}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Shutter Controls */}
        <div className="p-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5 items-center shrink-0">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              if (hasStream) {
                takeSnapshot();
              } else {
                fallbackFileInputRef.current?.click();
              }
            }}
            className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-semibold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Camera className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">
              {isProcessing
                ? isTr
                  ? "Kaydediliyor..."
                  : "Saving..."
                : isTr
                  ? "Fotoğraf Çek"
                  : "Capture Photo"}
            </span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">
              {isTr ? "Tamamla" : "Done"} {capturedCount > 0 ? `(${capturedCount})` : ""}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
