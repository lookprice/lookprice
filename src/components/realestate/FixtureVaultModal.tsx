import React, { useState, useRef } from "react";
import {
  X,
  Download,
  Share2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { RealEstateProperty, FixturePhotoItem } from "@/types";
import { toast } from "sonner";
import { LiveCameraCaptureModal } from "./LiveCameraCaptureModal";
import { formatPhoneForWhatsApp } from "@/utils/formatUtils";
import {
  FIXTURE_ROOM_CATEGORIES,
  FixtureRoomCategory,
  PRESET_FIXTURE_NAMES,
  FIXTURE_CONDITIONS,
  getBaseFixtureName,
  getFixtureRoomCategory,
  getShortFixtureLabel,
  stampImageWithDateAndMetadata,
  groupFixturesByItem,
  buildCompactFixtureReportHtml,
  downloadFixturePdfReport,
} from "./fixtureVault/fixtureVaultHelpers";
import { FixtureControlBar } from "./fixtureVault/FixtureControlBar";
import { FixtureGalleryAndTable } from "./fixtureVault/FixtureGalleryAndTable";

export {
  FIXTURE_ROOM_CATEGORIES,
  PRESET_FIXTURE_NAMES,
  FIXTURE_CONDITIONS,
  getBaseFixtureName,
  getFixtureRoomCategory,
  getShortFixtureLabel,
  stampImageWithDateAndMetadata,
  groupFixturesByItem,
  buildCompactFixtureReportHtml,
};
export type { FixtureRoomCategory };

interface FixtureVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: RealEstateProperty;
  onUpdateFixtures?: (updatedPhotos: FixturePhotoItem[]) => Promise<void> | void;
}

export const FixtureVaultModal: React.FC<FixtureVaultModalProps> = ({
  isOpen,
  onClose,
  property,
  onUpdateFixtures,
}) => {
  const initialPhotos: FixturePhotoItem[] = React.useMemo(() => {
    const raw = property?.fixture_photos || (property as any)?.sector_data?.fixture_photos;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    }
    return [];
  }, [property]);

  const [photos, setPhotos] = useState<FixturePhotoItem[]>(initialPhotos);
  const [presetList, setPresetList] = useState<string[]>(() => {
    const existingNames = initialPhotos.map((p) => getBaseFixtureName(p.name)).filter(Boolean);
    return Array.from(new Set([...PRESET_FIXTURE_NAMES, ...existingNames]));
  });
  const [selectedName, setSelectedName] = useState<string>(PRESET_FIXTURE_NAMES[0]);
  const [activeRoom, setActiveRoom] = useState<FixtureRoomCategory>("Salon");
  const [selectedCondition, setSelectedCondition] = useState<string>(FIXTURE_CONDITIONS[0]);
  const [filterMode, setFilterMode] = useState<"selected" | "all">("selected");
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [editingNameValue, setEditingNameValue] = useState<string>("");
  const [isAddingNew, setIsAddingNew] = useState<boolean>(false);
  const [newItemNameValue, setNewItemNameValue] = useState<string>("");
  const [isApprovalInfoOpen, setIsApprovalInfoOpen] = useState<boolean>(false);
  const [isRoomItemsOpen, setIsRoomItemsOpen] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [inspectPhoto, setInspectPhoto] = useState<FixturePhotoItem | null>(null);
  const [isLiveCameraOpen, setIsLiveCameraOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setPhotos(initialPhotos);
    const existingNames = initialPhotos.map((p) => getBaseFixtureName(p.name)).filter(Boolean);
    setPresetList((prev) => Array.from(new Set([...prev, ...existingNames])));
  }, [initialPhotos]);

  if (!isOpen) return null;

  const propertyRef = property.reference_no || `LP-${property.id}`;
  const currentItemName = selectedName;

  const roomItems = presetList.filter((name) => getFixtureRoomCategory(name) === activeRoom);

  const selectedItemPhotos = photos.filter(
    (p) => getBaseFixtureName(p.name).toLowerCase() === selectedName.toLowerCase()
  );
  const groupedInventory = groupFixturesByItem(photos);

  const approvalStatus =
    property.fixture_approval_status || (property as any)?.sector_data?.fixture_approval_status;
  const approvalNote =
    property.fixture_approval_note || (property as any)?.sector_data?.fixture_approval_note;
  const approvalBy =
    property.fixture_approved_by || (property as any)?.sector_data?.fixture_approved_by;
  const approvalDate =
    property.fixture_approval_date || (property as any)?.sector_data?.fixture_approval_date;

  const saveToDatabase = async (updatedPhotos: FixturePhotoItem[]) => {
    setIsSaving(true);
    try {
      if (onUpdateFixtures) {
        await onUpdateFixtures(updatedPhotos);
      } else {
        const token = localStorage.getItem("token");
        const res = await fetch(`/api/real-estate/properties/${property.id}/fixtures`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            fixture_photos: updatedPhotos,
            store_id: property.store_id,
          }),
        });
        if (!res.ok) {
          throw new Error("Sunucu güncelleme hatası: " + res.statusText);
        }
      }
    } catch (err: any) {
      console.error("Failed to save fixture photos:", err);
      toast.error("Kayıt güncellenemedi: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRenameSelected = async () => {
    const trimmed = editingNameValue.trim();
    if (!trimmed) {
      setIsEditingName(false);
      return;
    }
    const oldName = selectedName;
    const updatedPresets = presetList.map((item) => (item === oldName ? trimmed : item));
    if (!updatedPresets.includes(trimmed)) updatedPresets.push(trimmed);
    setPresetList(updatedPresets);
    setSelectedName(trimmed);
    setActiveRoom(getFixtureRoomCategory(trimmed));
    setIsEditingName(false);

    const hasMatchingPhotos = photos.some(
      (p) => getBaseFixtureName(p.name).toLowerCase() === oldName.toLowerCase()
    );
    if (hasMatchingPhotos) {
      const updatedPhotos = photos.map((p) => {
        if (getBaseFixtureName(p.name).toLowerCase() === oldName.toLowerCase()) {
          const suffixMatch = p.name.match(/\s*(\(#\d+\))\s*$/);
          return {
            ...p,
            name: suffixMatch ? `${trimmed} ${suffixMatch[1]}` : trimmed,
          };
        }
        return p;
      });
      setPhotos(updatedPhotos);
      await saveToDatabase(updatedPhotos);
    }
    toast.success(`Eşya adı "${trimmed}" olarak güncellendi.`);
  };

  const handleAddNewItem = () => {
    setIsEditingName(false);
    const defaultPrefix = activeRoom === "Balkon / Genel" ? "Genel - " : `${activeRoom} - `;
    setNewItemNameValue(defaultPrefix);
    setIsAddingNew(true);
  };

  const handleConfirmAddNewItem = () => {
    const raw = newItemNameValue.trim();
    if (!raw) {
      setIsAddingNew(false);
      return;
    }
    const defaultPrefix = activeRoom === "Balkon / Genel" ? "Genel" : activeRoom;
    const formatted = raw.includes(" - ") ? raw : `${defaultPrefix} - ${raw}`;
    if (!presetList.includes(formatted)) {
      setPresetList([...presetList, formatted]);
    }
    setSelectedName(formatted);
    setActiveRoom(getFixtureRoomCategory(formatted));
    setFilterMode("selected");
    setIsAddingNew(false);
    toast.success(`"${formatted}" eklendi ve seçildi.`);
  };

  const handleDeleteSelectedItemName = () => {
    if (presetList.length <= 1) {
      toast.error("En az bir eşya seçeneği kalmalıdır.");
      return;
    }
    const remaining = presetList.filter((name) => name !== selectedName);
    setPresetList(remaining);
    const sameRoomRemaining = remaining.filter((n) => getFixtureRoomCategory(n) === activeRoom);
    const nextSelected = sameRoomRemaining[0] || remaining[0];
    setSelectedName(nextSelected);
    setActiveRoom(getFixtureRoomCategory(nextSelected));
    toast.success(`"${selectedName}" listeden kaldırıldı.`);
  };

  const handleLiveCaptured = async (stampedDataUrl: string, timestampStr: string, isoDate: string) => {
    const existingForThisItem = photos.filter(
      (p) => getBaseFixtureName(p.name).toLowerCase() === currentItemName.toLowerCase()
    ).length;
    const effectiveName =
      existingForThisItem > 0 ? `${currentItemName} (#${existingForThisItem + 1})` : currentItemName;

    const newItem: FixturePhotoItem = {
      id: `fix-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      url: stampedDataUrl,
      name: effectiveName,
      condition: selectedCondition,
      timestamp_str: timestampStr,
      captured_at: isoDate,
    };
    const updated = [newItem, ...photos];
    setPhotos(updated);
    await saveToDatabase(updated);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    const newItems: FixturePhotoItem[] = [];
    const existingCount = photos.filter(
      (p) => getBaseFixtureName(p.name).toLowerCase() === currentItemName.toLowerCase()
    ).length;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const rawDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const totalIdx = existingCount + i + 1;
        const effectiveName =
          totalIdx > 1 || files.length > 1
            ? `${currentItemName} (#${totalIdx})`
            : currentItemName;

        const { stampedDataUrl, timestampStr, isoDate } = await stampImageWithDateAndMetadata(
          rawDataUrl,
          effectiveName,
          propertyRef,
          selectedCondition
        );

        newItems.push({
          id: `fix-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          url: stampedDataUrl,
          name: effectiveName,
          condition: selectedCondition,
          timestamp_str: timestampStr,
          captured_at: isoDate,
        });
      }

      const updated = [...newItems, ...photos];
      setPhotos(updated);
      toast.success(`${newItems.length} adet eşya fotoğrafı damgalanarak 7. Eşyalar bölümüne kaydedildi.`);
      await saveToDatabase(updated);
    } catch (err: any) {
      console.error("Fixture upload error:", err);
      toast.error("Fotoğraf işlenirken hata oluştu: " + err.message);
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeletePhoto = async (id: string) => {
    const updated = photos.filter((p) => p.id !== id);
    setPhotos(updated);
    if (inspectPhoto?.id === id) setInspectPhoto(null);
    await saveToDatabase(updated);
    toast.success("Eşya fotoğrafı silindi.");
  };

  const handleDownloadPdfReport = async () => {
    if (photos.length === 0) {
      toast.error("Önce en az bir eşya fotoğrafı ekleyin.");
      return;
    }
    setIsGeneratingPdf(true);
    const saved = await downloadFixturePdfReport(
      propertyRef,
      photos,
      approvalStatus,
      approvalBy,
      approvalDate
    );
    if (saved) {
      toast.success("PDF Eşya Tutanağı indirildi.");
    }
    setIsGeneratingPdf(false);
  };

  const handleSendWhatsAppToTenant = () => {
    const tenantName = window.prompt("Kiralayacak Müşterinin Adı Soyadı:", "Sayın Kiracı") || "Sayın Müşterimiz";
    const tenantPhone = window.prompt("Müşterinin WhatsApp Telefon Numarası (Örn: 0533...):", "");
    if (!tenantPhone || !tenantPhone.trim()) return;

    const formattedPhone = formatPhoneForWhatsApp(tenantPhone.trim());
    const sym = property.currency === "GBP" ? "£" : property.currency === "USD" ? "$" : property.currency === "EUR" ? "€" : "₺";
    const depVal = Number(property.deposit) > 0 ? `${property.deposit} ${sym}` : "";
    const depositQuery = depVal ? `&depositAmount=${encodeURIComponent(depVal)}` : "";
    const signUrl = `${window.location.origin}/contract/sign/${property.id}?client=${encodeURIComponent(
      tenantName.trim()
    )}&phone=${encodeURIComponent(tenantPhone.trim())}&templateId=rental_agreement${depositQuery}`;

    const summaryLines = groupedInventory
      .map((g, i) => `${i + 1}. ${g.name} (${g.condition}) - [${g.photos.length} Fotoğraf]`)
      .join("\n");

    const msg = `Sayın *${tenantName.trim()}*,\n\n*Ref: ${propertyRef}* kodlu kiralık mülkümüzün *Kira Sözleşmesi, Eşya/Demirbaş Teslim Listesi ve Zaman Damgalı Eşya Fotoğrafları* incelemeniz ve dijital onayınız için hazırlanmıştır.\n\n*Kayıtlı Eşya Listesi (${groupedInventory.length} Kalem / ${photos.length} Fotoğraf):*\n${
      summaryLines || "Eşya listesi ektedir."
    }\n\nSözleşmeyi, eşya listesini ve mühürlü fotoğrafları telefonunuzdan inceleyerek *ONAYLAMAK* veya *DÜZELTME TALEP ETMEK* için aşağıdaki güvenli bağlantıya tıklayınız:\n\n${signUrl}`;

    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-1 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-hidden animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border-2 border-slate-300 rounded-2xl w-full max-w-4xl h-[98vh] sm:h-[92vh] max-h-[98dvh] sm:max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl relative text-slate-950">
        {/* Header */}
        <div className="bg-slate-900 text-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center justify-between shrink-0 border-b border-slate-800 select-none">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] sm:text-xs font-black font-mono tracking-tight rounded-md shadow-2xs whitespace-nowrap">
              Ref: {propertyRef}
            </span>
            {approvalStatus === "approved" && (
              <span className="hidden sm:inline-block bg-emerald-500 text-slate-950 text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded uppercase whitespace-nowrap">
                Kiracı Onaylı
              </span>
            )}
            {approvalStatus === "rejected" && (
              <span className="hidden sm:inline-block bg-rose-500 text-white text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded uppercase whitespace-nowrap">
                Düzeltme Talebi
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
            {photos.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={handleDownloadPdfReport}
                  className="p-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-lg transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center"
                  title={isGeneratingPdf ? "PDF hazırlanıyor..." : "Satır Satır PDF Tutanak İndir"}
                >
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSendWhatsAppToTenant}
                  className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-lg transition-colors shadow-xs cursor-pointer flex items-center justify-center"
                  title="Sözleşme, Eşya Listesi ve Resimleri WhatsApp ile Gönder"
                >
                  <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              title="Kapat"
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Client Approval / Rejection Status Banner (Collapsible, Default Closed) */}
        {approvalStatus && (
          <div
            className={`border-b shrink-0 transition-all ${
              approvalStatus === "approved"
                ? "bg-emerald-50 text-emerald-950 border-emerald-300"
                : "bg-rose-50 text-rose-950 border-rose-300"
            }`}
          >
            <button
              type="button"
              onClick={() => setIsApprovalInfoOpen((prev) => !prev)}
              className="w-full px-3 py-1.5 text-[11px] font-black flex items-center justify-between gap-2 cursor-pointer text-left"
            >
              <span className="truncate">
                {approvalStatus === "approved"
                  ? `✔ Müşteri Onayı (${(approvalBy || "Kiracı").split("•")[0].trim()})`
                  : `✖ Müşteri Red / Düzeltme Talebi (${(approvalBy || "Kiracı").split("•")[0].trim()})`}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded bg-white/80 border border-current/20 shrink-0">
                <span>{isApprovalInfoOpen ? "Gizle" : "Müşteri Bilgisi"}</span>
                {isApprovalInfoOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </span>
            </button>
            {isApprovalInfoOpen && (
              <div className="px-3 pb-2 pt-0.5 text-[11px] font-bold border-t border-emerald-200/70 leading-snug">
                {approvalStatus === "approved"
                  ? `✔ Müşteri Onayı (${approvalBy || "Kiracı"} - ${approvalDate || ""}): ${approvalNote || "Eşya listesi ve fotoğraflar onaylandı."}`
                  : `✖ Müşteri Red / Düzeltme Talebi (${approvalBy || "Kiracı"} - ${approvalDate || ""}): ${approvalNote || ""}`}
              </div>
            )}
          </div>
        )}

        <FixtureControlBar
          photos={photos}
          presetList={presetList}
          activeRoom={activeRoom}
          setActiveRoom={setActiveRoom}
          selectedName={selectedName}
          setSelectedName={setSelectedName}
          selectedCondition={selectedCondition}
          setSelectedCondition={setSelectedCondition}
          selectedItemPhotos={selectedItemPhotos}
          roomItems={roomItems}
          setFilterMode={setFilterMode}
          isEditingName={isEditingName}
          setIsEditingName={setIsEditingName}
          editingNameValue={editingNameValue}
          setEditingNameValue={setEditingNameValue}
          isAddingNew={isAddingNew}
          setIsAddingNew={setIsAddingNew}
          newItemNameValue={newItemNameValue}
          setNewItemNameValue={setNewItemNameValue}
          isRoomItemsOpen={isRoomItemsOpen}
          setIsRoomItemsOpen={setIsRoomItemsOpen}
          isProcessing={isProcessing}
          fileInputRef={fileInputRef}
          onRenameSelected={handleRenameSelected}
          onAddNewItem={handleAddNewItem}
          onConfirmAddNewItem={handleConfirmAddNewItem}
          onDeleteSelectedItemName={handleDeleteSelectedItemName}
          onFileUpload={handleFileUpload}
          onOpenLiveCamera={() => setIsLiveCameraOpen(true)}
        />

        <FixtureGalleryAndTable
          propertyRef={propertyRef}
          photos={photos}
          selectedName={selectedName}
          selectedItemPhotos={selectedItemPhotos}
          groupedInventory={groupedInventory}
          filterMode={filterMode}
          setFilterMode={setFilterMode}
          setSelectedName={setSelectedName}
          isSaving={isSaving}
          inspectPhoto={inspectPhoto}
          setInspectPhoto={setInspectPhoto}
          onDeletePhoto={handleDeletePhoto}
          onOpenLiveCamera={() => setIsLiveCameraOpen(true)}
          onOpenFilePicker={() => fileInputRef.current?.click()}
        />

        {/* Clean High-Contrast Footer */}
        <div className="p-2.5 sm:px-4 bg-white border-t-2 border-slate-300 shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-1 bg-slate-100 border border-slate-300 rounded-lg text-[11px] font-black text-slate-900">
              Toplam: {groupedInventory.length} Eşya ({photos.length} Fotoğraf)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl transition cursor-pointer shadow-sm shrink-0"
          >
            Tamamla & Kapat
          </button>
        </div>

        {/* Live Interactive Camera Capture Modal */}
        <LiveCameraCaptureModal
          isOpen={isLiveCameraOpen}
          onClose={() => setIsLiveCameraOpen(false)}
          itemName={currentItemName}
          itemCondition={selectedCondition}
          propertyRef={propertyRef}
          propertyTitle={property.title || "Kiralık Eşyalı Mülk"}
          onPhotoCaptured={handleLiveCaptured}
        />
      </div>
    </div>
  );
};
