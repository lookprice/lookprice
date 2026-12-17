import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Wrench,
  Plus,
  XCircle,
  ChevronRight,
  Trash2,
  Package,
  User,
  Smartphone,
  Save,
  Camera,
  Upload,
  Loader2,
  X,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { AutocompleteSelect } from "../../../components/AutocompleteSelect";
import { Product } from "../../../types";
import { api } from "../../../services/api";
import { compressImageToWebP, normalizeImageUrl } from "../../../utils/imageUtils";
import { ServiceLiveCameraModal } from "./ServiceLiveCameraModal";
import type { ServiceItem, ServiceRecord } from "./serviceTypesAndPdf";

interface ServiceEditModalProps {
  showModal: boolean;
  onClose: () => void;
  t: any;
  isTr: boolean;
  lang: string;
  storeInfo: any;
  editingRecord: Partial<ServiceRecord> | null;
  setEditingRecord: React.Dispatch<React.SetStateAction<Partial<ServiceRecord> | null>>;
  serviceItems: ServiceItem[];
  totalServiceAmount: number;
  customers: any[];
  companies: any[];
  products: Product[];
  onAddItem: (type: "part" | "labor") => void;
  onUpdateItem: (index: number, updates: Partial<ServiceItem>) => void;
  onRemoveItem: (index: number) => void;
  onSaveRecord: () => void;
  onOpenQuickCustomer: (search: string) => void;
  onOpenQuickProduct: (search: string, type: "part" | "labor", index: number) => void;
}

export const ServiceEditModal: React.FC<ServiceEditModalProps> = ({
  showModal,
  onClose,
  t,
  isTr,
  lang,
  storeInfo,
  editingRecord,
  setEditingRecord,
  serviceItems,
  totalServiceAmount,
  customers,
  companies,
  products,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onSaveRecord,
  onOpenQuickCustomer,
  onOpenQuickProduct,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [showLiveCamera, setShowLiveCamera] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const devicePhotos = Array.isArray(editingRecord?.photos) ? editingRecord.photos : [];

  const handleAppendPhotos = (newUrls: string[]) => {
    if (!newUrls.length) return;
    setEditingRecord((prev) => {
      if (!prev) return prev;
      const existing = Array.isArray(prev.photos) ? prev.photos : [];
      const merged = [...existing];
      for (const u of newUrls) {
        if (u && !merged.includes(u) && merged.length < 20) {
          merged.push(u);
        }
      }
      return { ...prev, photos: merged };
    });
  };

  const handleUploadFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const remainingSlots = Math.max(0, 20 - devicePhotos.length);
    if (remainingSlots === 0) {
      toast.error(
        isTr
          ? "En fazla 20 adet cihaz fotoğrafı eklenebilir."
          : "Maximum 20 device photos allowed."
      );
      return;
    }

    setIsUploadingPhotos(true);
    const uploadedUrls: string[] = [];

    try {
      for (const rawFile of fileArray.slice(0, remainingSlots)) {
        if (!rawFile.type.startsWith("image/") && !/\.(heic|heif|jpe?g|png|webp|bmp|gif)$/i.test(rawFile.name)) {
          continue;
        }
        let fileToUpload = rawFile;
        try {
          fileToUpload = await compressImageToWebP(rawFile, 1600, 1600, 0.84);
        } catch (err) {
          console.warn("Service photo compression warning:", err);
        }

        if (fileToUpload.size > 10 * 1024 * 1024) {
          toast.error(
            isTr
              ? `"${rawFile.name}" boyutu çok yüksek olduğu için yüklenemedi.`
              : `"${rawFile.name}" is too large to upload.`
          );
          continue;
        }

        const formData = new FormData();
        formData.append("file", fileToUpload);
        const res = await api.uploadFile(formData);
        if (res?.url) {
          uploadedUrls.push(normalizeImageUrl(res.url) || res.url);
        } else if (res?.error) {
          toast.error(isTr ? `Yükleme hatası: ${res.error}` : `Upload error: ${res.error}`);
        }
      }

      if (uploadedUrls.length > 0) {
        handleAppendPhotos(uploadedUrls);
        toast.success(
          isTr
            ? `${uploadedUrls.length} cihaz fotoğrafı eklendi.`
            : `${uploadedUrls.length} device photo(s) added.`
        );
      }
    } catch (err) {
      console.error("Service photo upload error:", err);
      toast.error(isTr ? "Fotoğraf yüklenirken hata oluştu." : "Failed to upload photos.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
      setIsUploadingPhotos(false);
    }
  };

  const handleRemovePhoto = (indexToRemove: number) => {
    setEditingRecord((prev) => {
      if (!prev) return prev;
      const existing = Array.isArray(prev.photos) ? prev.photos : [];
      return {
        ...prev,
        photos: existing.filter((_, idx) => idx !== indexToRemove),
      };
    });
  };

  const modalContent = (
    <AnimatePresence>
      {showModal && (
        <div className="fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-xs overflow-hidden">
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            className="bg-white dark:bg-slate-900 border-0 sm:border border-slate-200/90 dark:border-slate-800 rounded-none sm:rounded-2xl shadow-2xl w-full max-w-6xl h-[100dvh] max-h-[100dvh] sm:h-[88dvh] sm:max-h-[840px] sm:min-h-[540px] flex flex-col overflow-hidden font-sans"
          >
            {/* Futuristic Minimalist Header */}
            <div className="px-3 sm:px-5 py-2.5 sm:py-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 bg-slate-950 text-white border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                  <Wrench className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <h3 className="text-xs sm:text-sm font-semibold tracking-tight text-white uppercase truncate">
                      {editingRecord?.id
                        ? t.service_tab.editServiceRecord
                        : t.service_tab.newRecord}
                    </h3>
                    <span className="hidden sm:inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold tracking-wider shrink-0">
                      Service Core
                    </span>
                  </div>
                  <p className="hidden sm:block text-[11px] text-slate-400 truncate">
                    {isTr
                      ? "Hızlı teknik servis kabul, arıza teşhis ve parça/işçilik kaydı"
                      : "Fast technical service intake, diagnosis & parts tracking"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                  <span className="text-slate-400">{isTr ? "Kalem:" : "Items:"}</span>
                  <span className="font-mono font-medium text-indigo-400">
                    {serviceItems.length}
                  </span>
                  <span className="text-slate-700">|</span>
                  <span className="text-slate-400">{isTr ? "Toplam:" : "Total:"}</span>
                  <span className="font-mono font-medium text-emerald-400">
                    {totalServiceAmount.toLocaleString("tr-TR", {
                      style: "currency",
                      currency: (
                        editingRecord?.currency ||
                        storeInfo?.default_currency ||
                        "TRY"
                      ).toUpperCase(),
                    })}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                >
                  <X className="h-4 w-4 shrink-0" />
                  <span>{isTr ? "Kapat" : "Close"}</span>
                </button>
              </div>
            </div>

            {/* Body - Responsive Mobile Scroll / Desktop Split */}
            <div className="flex-1 min-h-0 grid grid-cols-12 overflow-y-auto lg:overflow-hidden overscroll-contain bg-slate-50/50 dark:bg-slate-950/40">
              {/* Left Column (5 Cols) - Customer, Device, Diagnosis & Photos */}
              <div className="col-span-12 lg:col-span-5 flex flex-col p-2.5 sm:p-3.5 lg:border-r border-b lg:border-b-0 border-slate-200/80 dark:border-slate-800/80 lg:overflow-y-auto space-y-2.5">
                {/* Box 1: Customer Info */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-3 shadow-xs space-y-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-500" />
                    {t.service_tab.customerInfo}
                  </span>

                  <div className="space-y-2">
                    <AutocompleteSelect
                      label={t.service_tab.customerName + " *"}
                      items={[
                        ...customers.map((c) => ({
                          ...c,
                          display: c.name || c.customer_name,
                          type: "customer",
                        })),
                        ...companies.map((c) => ({
                          ...c,
                          display: c.title || c.company_title,
                          type: "company",
                        })),
                      ]}
                      displayField="display"
                      secondaryField="phone"
                      type="all-accounts"
                      lang={lang as "tr" | "en"}
                      value={editingRecord?.customer_name || ""}
                      placeholder={t.service_tab.fullName}
                      onSelect={(item) => {
                        if (item) {
                          setEditingRecord((prev) => ({
                            ...prev!,
                            customer_name: item.display,
                            customer_phone:
                              item.phone || item.company_phone || prev?.customer_phone || "",
                          }));
                        } else {
                          setEditingRecord((prev) => ({ ...prev!, customer_name: "" }));
                        }
                      }}
                      onQuickAdd={(search) => onOpenQuickCustomer(search)}
                    />

                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {t.service_tab.phone}
                      </label>
                      <input
                        type="text"
                        value={editingRecord?.customer_phone || ""}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({
                            ...prev!,
                            customer_phone: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 outline-none"
                        placeholder={t.service_tab.phonePlaceholder}
                      />
                    </div>
                  </div>
                </div>

                {/* Box 2: Device & Status */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-3 shadow-xs space-y-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-500" />
                    {t.service_tab.deviceInfo}
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {t.service_tab.deviceModel} *
                      </label>
                      <input
                        type="text"
                        value={editingRecord?.device_model || ""}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({
                            ...prev!,
                            device_model: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 outline-none"
                        placeholder={t.service_tab.example_device}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {t.service_tab.serialImei}
                      </label>
                      <input
                        type="text"
                        value={editingRecord?.device_serial || ""}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({
                            ...prev!,
                            device_serial: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 outline-none font-mono"
                        placeholder={t.service_tab.serialPlaceholder}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {t.service_tab.status}
                      </label>
                      <select
                        value={editingRecord?.status || "received"}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({
                            ...prev!,
                            status: e.target.value as any,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 outline-none"
                      >
                        <option value="received">{t.service_tab.statuses.received}</option>
                        <option value="diagnosing">{t.service_tab.statuses.diagnosing}</option>
                        <option value="waiting_approval">
                          {t.service_tab.statuses.waitingApproval}
                        </option>
                        <option value="repairing">{t.service_tab.statuses.repairing}</option>
                        <option value="ready">{t.service_tab.statuses.ready}</option>
                        <option value="delivered">{t.service_tab.statuses.delivered}</option>
                        <option value="cancelled">{t.service_tab.statuses.cancelled}</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {isTr ? "Para Birimi" : "Currency"}
                      </label>
                      <select
                        value={editingRecord?.currency || storeInfo?.default_currency || "TRY"}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({ ...prev!, currency: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-emerald-600 dark:text-emerald-400 outline-none"
                      >
                        <option value="TRY">TRY (₺)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Box 3: Issue Description & Internal Notes */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-2.5 shadow-xs space-y-1.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {t.service_tab.issueDescription}
                      </label>
                      <textarea
                        value={editingRecord?.issue_description || ""}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({
                            ...prev!,
                            issue_description: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 outline-none resize-none h-14"
                        placeholder={t.service_tab.issuePlaceholder}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                        {t.service_tab.notesInternal}
                      </label>
                      <textarea
                        value={editingRecord?.notes || ""}
                        onChange={(e) =>
                          setEditingRecord((prev) => ({ ...prev!, notes: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 outline-none resize-none h-14"
                        placeholder={t.service_tab.notesPlaceholder}
                      />
                    </div>
                  </div>
                </div>

                {/* Box 4: Device Photos (File Upload + Live Camera) */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(false);
                    handleUploadFiles(e.dataTransfer.files);
                  }}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-2.5 shadow-xs space-y-2 transition-colors ${
                    isDraggingOver
                      ? "border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20"
                      : "border-slate-200/90 dark:border-slate-800"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleUploadFiles(e.target.files)}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Camera className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
                        {isTr ? "Cihaz Fotoğrafları" : "Device Photos"}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                        {devicePhotos.length}/20
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isUploadingPhotos || devicePhotos.length >= 20}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-1 px-2 py-1 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 rounded-lg text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingPhotos ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Upload className="w-3 h-3" />
                        )}
                        <span>{isTr ? "Dosyadan" : "From File"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isUploadingPhotos || devicePhotos.length >= 20}
                        onClick={() => setShowLiveCamera(true)}
                        className="flex items-center gap-1 px-2 py-1 bg-cyan-50 dark:bg-cyan-950/50 hover:bg-cyan-100 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/60 rounded-lg text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Camera className="w-3 h-3" />
                        <span>{isTr ? "Canlı Çek" : "Live Camera"}</span>
                      </button>
                    </div>
                  </div>

                  {devicePhotos.length > 0 ? (
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 pt-0.5">
                      {devicePhotos.map((photoUrl, idx) => {
                        const resolvedUrl = normalizeImageUrl(photoUrl) || photoUrl;
                        return (
                          <div
                            key={`${photoUrl}-${idx}`}
                            className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                          >
                            <img
                              src={resolvedUrl}
                              alt={`${isTr ? "Cihaz fotoğrafı" : "Device photo"} ${idx + 1}`}
                              className="w-full h-full object-cover cursor-pointer"
                              onClick={() => setPreviewPhotoUrl(resolvedUrl)}
                            />
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoUrl(resolvedUrl)}
                              className="absolute bottom-1 left-1 p-1 rounded bg-slate-950/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title={isTr ? "Büyüt" : "Zoom"}
                            >
                              <ZoomIn className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(idx)}
                              className="absolute top-1 right-1 p-0.5 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white shadow cursor-pointer"
                              title={isTr ? "Fotoğrafı Kaldır" : "Remove Photo"}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug">
                      {isTr
                        ? "Dosyadan sürükleyip bırakabilir veya canlı kamera ile cihazın kabul fotoğraflarını ekleyebilirsiniz."
                        : "Drag & drop files, pick from gallery, or capture live photos of the serviced device."}
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column (7 Cols) - Parts & Labor Grid */}
              <div className="col-span-12 lg:col-span-7 flex flex-col justify-between p-2.5 sm:p-3.5 lg:overflow-hidden min-h-0">
                {/* Top Bar Actions */}
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-indigo-500" />
                    <h4 className="text-xs font-medium uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                      {t.service_tab.partsAndLabor}
                    </h4>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                      {serviceItems.length} {isTr ? "kalem" : "items"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAddItem("part")}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-cyan-50 dark:bg-cyan-950/50 hover:bg-cyan-100 text-cyan-700 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-800/50 rounded-lg text-xs font-medium transition-all shadow-xs"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{t.service_tab.addPart}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddItem("labor")}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/50 rounded-lg text-xs font-medium transition-all shadow-xs"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{t.service_tab.addLabor}</span>
                    </button>
                  </div>
                </div>

                {/* High-Density Service Items Table */}
                <div className="flex-1 my-2 overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col">
                  <div className="sticky top-0 bg-slate-100/90 dark:bg-slate-800/90 backdrop-blur-xs border-b border-slate-200 dark:border-slate-700/80 px-3 py-1.5 grid grid-cols-12 text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 z-10">
                    <span className="col-span-2">{isTr ? "Tür" : "Type"}</span>
                    <span className="col-span-4">{isTr ? "Kalem / İşlem Adı" : "Item / Service"}</span>
                    <span className="col-span-1 text-center">{isTr ? "Miktar" : "Qty"}</span>
                    <span className="col-span-2 text-right">{isTr ? "B.Fiyat" : "Price"}</span>
                    <span className="col-span-1 text-center">{isTr ? "KDV" : "VAT"}</span>
                    <span className="col-span-2 text-right pr-6">{isTr ? "Tutar" : "Total"}</span>
                  </div>

                  <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/60 overflow-y-auto">
                    {serviceItems.map((item, index) => (
                      <div
                        key={index}
                        className="px-3 py-2 grid grid-cols-12 items-center text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors gap-2"
                      >
                        {/* Type Pill */}
                        <div className="col-span-2">
                          <span
                            className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-md inline-block ${
                              item.type === "part"
                                ? "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20"
                                : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"
                            }`}
                          >
                            {item.type === "part"
                              ? isTr
                                ? "PARÇA"
                                : "PART"
                              : isTr
                                ? "İŞÇİLİK"
                                : "LABOR"}
                          </span>
                        </div>

                        {/* Autocomplete Selector */}
                        <div className="col-span-4 min-w-0">
                          {item.type === "part" ? (
                            <AutocompleteSelect
                              items={products.filter(
                                (p) => !p.product_type || p.product_type !== "service"
                              )}
                              displayField="name"
                              secondaryField="barcode"
                              type="product"
                              lang={lang as "tr" | "en"}
                              value={item.item_name}
                              placeholder={t.service_tab.selectPart}
                              onSelect={(p) => {
                                if (p) {
                                  onUpdateItem(index, {
                                    item_name: p.name,
                                    product_id: p.id,
                                    unit_price: p.price,
                                  });
                                } else {
                                  onUpdateItem(index, { item_name: "", product_id: null });
                                }
                              }}
                              onQuickAdd={(search) => onOpenQuickProduct(search, "part", index)}
                            />
                          ) : (
                            <AutocompleteSelect
                              items={products.filter((p) => p.product_type === "service")}
                              displayField="name"
                              type="product"
                              lang={lang as "tr" | "en"}
                              value={item.item_name}
                              placeholder={t.service_tab.laborDescriptionPlaceholder}
                              onSelect={(p) => {
                                if (p) {
                                  onUpdateItem(index, {
                                    item_name: p.name,
                                    product_id: p.id,
                                    unit_price: p.price,
                                  });
                                } else {
                                  onUpdateItem(index, { item_name: "", product_id: null });
                                }
                              }}
                              onQuickAdd={(search) => onOpenQuickProduct(search, "labor", index)}
                            />
                          )}
                        </div>

                        {/* Quantity */}
                        <div className="col-span-1 text-center">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={item.quantity}
                            onKeyDown={(e) => {
                              if (e.key === "." || e.key === ",") e.preventDefault();
                            }}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, "");
                              onUpdateItem(index, { quantity: val });
                            }}
                            className="w-12 px-1.5 py-1 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-medium text-center text-slate-800 dark:text-slate-200 outline-none"
                          />
                        </div>

                        {/* Unit Price */}
                        <div className="col-span-2 text-right">
                          <input
                            type="text"
                            value={item.unit_price}
                            onChange={(e) => onUpdateItem(index, { unit_price: e.target.value })}
                            className="w-20 px-1.5 py-1 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-medium text-right text-slate-800 dark:text-slate-200 outline-none"
                          />
                        </div>

                        {/* VAT */}
                        <div className="col-span-1 text-center">
                          <input
                            type="text"
                            value={Math.floor(Number(item.tax_rate) || 0)}
                            onChange={(e) => onUpdateItem(index, { tax_rate: e.target.value })}
                            className="w-10 px-1 py-1 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-mono text-center text-slate-700 dark:text-slate-300 outline-none"
                          />
                        </div>

                        {/* Total & Delete */}
                        <div className="col-span-2 flex items-center justify-end gap-1.5">
                          <span className="font-mono font-medium text-slate-900 dark:text-slate-100 text-xs">
                            {item.total_price.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(index)}
                            className="p-1 text-slate-400 hover:text-red-500 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {serviceItems.length === 0 && (
                      <div className="h-full min-h-[160px] flex flex-col items-center justify-center p-6 text-center">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                          <Package className="h-5 w-5" />
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {t.service_tab.noRecordsFound}
                        </p>
                        <p className="text-[11px] text-slate-400 max-w-xs mt-0.5">
                          {isTr
                            ? "Yukarıdaki butonları kullanarak servis parçası veya işçilik kalemi ekleyin."
                            : "Add parts or labor items using the buttons above."}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Cockpit */}
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      {t.service_tab.totalAmount}:
                    </span>
                    <span className="text-xl font-mono font-medium text-slate-900 dark:text-white leading-none">
                      {totalServiceAmount.toLocaleString("tr-TR", {
                        style: "currency",
                        currency: (
                          editingRecord?.currency ||
                          storeInfo?.default_currency ||
                          "TRY"
                        ).toUpperCase(),
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-medium text-xs transition-all cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={onSaveRecord}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer group"
                    >
                      <Save className="w-4 h-4" />
                      <span>{t.save}</span>
                      <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <ServiceLiveCameraModal
        isOpen={showLiveCamera}
        onClose={() => setShowLiveCamera(false)}
        deviceLabel={editingRecord?.device_model || ""}
        isTr={isTr}
        onPhotoAdded={(url) => handleAppendPhotos([url])}
      />

      {previewPhotoUrl && (
        <div
          className="fixed inset-0 z-[1010] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm"
          onClick={() => setPreviewPhotoUrl(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewPhotoUrl(null)}
            className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{isTr ? "Kapat" : "Close"}</span>
          </button>
          <img
            src={previewPhotoUrl}
            alt={isTr ? "Cihaz Fotoğrafı" : "Device Photo"}
            className="max-w-full max-h-[88dvh] rounded-xl shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </AnimatePresence>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
};
