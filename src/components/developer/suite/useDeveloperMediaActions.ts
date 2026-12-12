import React, { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import {
  DEFAULT_FOLDER_CATEGORIES,
  MediaRoleType,
  compressImageFile,
  inferMediaType,
  isDownloadableAssetUrl,
  isYouTubeUrl,
} from "../developerProjectUtils";
import { ProjectFormState } from "../DeveloperProjectForms";
import { SectionUploadOptions } from "../DeveloperVisualSyncPanels";
import { getDeveloperAuthHeaders } from "./developerSuiteSelectors";

interface UseDeveloperMediaActionsParams {
  storeId?: number;
  user?: any;
  activeProjectDetail: any | null;
  setActiveProjectDetail: React.Dispatch<React.SetStateAction<any | null>>;
  setProjects: React.Dispatch<React.SetStateAction<any[]>>;
  setProjectForm: React.Dispatch<React.SetStateAction<ProjectFormState>>;
  previewAsset: any | null;
  setPreviewAsset: React.Dispatch<React.SetStateAction<any | null>>;
}

export function useDeveloperMediaActions({
  storeId,
  user,
  activeProjectDetail,
  setActiveProjectDetail,
  setProjects,
  setProjectForm,
  previewAsset,
  setPreviewAsset,
}: UseDeveloperMediaActionsParams) {
  const [isAddMediaOpen, setIsAddMediaOpen] = useState(false);
  const [uploadingLocalFile, setUploadingLocalFile] = useState(false);
  const [uploadingSectionMedia, setUploadingSectionMedia] = useState(false);
  const [uploadingCoverImage, setUploadingCoverImage] = useState(false);
  const [uploadingSketchImage, setUploadingSketchImage] = useState(false);
  const [pendingBatchFiles, setPendingBatchFiles] = useState<
    Array<{ name: string; url: string; type: string }>
  >([]);
  const [isCustomFolderMode, setIsCustomFolderMode] = useState(false);
  const [customFolderName, setCustomFolderName] = useState("");
  const [duplicateConflictMode, setDuplicateConflictMode] = useState<"overwrite" | "new_version">(
    "overwrite"
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newMediaForm, setNewMediaForm] = useState<{
    name: string;
    type: string;
    category: string;
    url: string;
    unit_type_match: string;
    media_role: MediaRoleType;
  }>({
    name: "",
    type: "masterplan",
    category: "Teknik & Mimari Planlar",
    url: "",
    unit_type_match: "__COMMON_AREA__",
    media_role: "photo",
  });

  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [downloadingMedia, setDownloadingMedia] = useState<boolean>(false);

  const availableProjectFolders = useMemo(() => {
    const set = new Set<string>(DEFAULT_FOLDER_CATEGORIES);
    const list: any[] = activeProjectDetail?.media_vault || [];
    list.forEach((item) => {
      if (item?.category && String(item.category).trim()) set.add(String(item.category).trim());
    });
    return Array.from(set);
  }, [activeProjectDetail]);

  const existingDuplicateFile = useMemo(() => {
    if (!activeProjectDetail || !newMediaForm.name.trim()) return null;
    const target = newMediaForm.name.trim().toLowerCase();
    const list: any[] = activeProjectDetail.media_vault || [];
    return list.find((m: any) => String(m?.name || "").trim().toLowerCase() === target) || null;
  }, [activeProjectDetail, newMediaForm.name]);

  const handleDeviceFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setUploadingLocalFile(true);
      const resolvedFolder =
        isCustomFolderMode && customFolderName.trim()
          ? customFolderName.trim()
          : newMediaForm.category;
      const uploadedBatch: Array<{ name: string; url: string; type: string }> = [];

      for (let i = 0; i < files.length; i++) {
        const rawFile = files[i];
        let fileToUpload: File = rawFile;
        if (rawFile.type.startsWith("image/") && !rawFile.type.includes("svg")) {
          try {
            fileToUpload = await compressImageFile(rawFile, 1600, 0.84);
          } catch {
            fileToUpload = rawFile;
          }
        }
        const formData = new FormData();
        formData.append("file", fileToUpload);
        const uploadRes = await api.upload("/api/upload", formData);
        if (uploadRes && uploadRes.url) {
          uploadedBatch.push({
            name: rawFile.name,
            url: uploadRes.url,
            type: inferMediaType(rawFile.name, resolvedFolder, newMediaForm.media_role),
          });
        }
      }

      if (uploadedBatch.length > 0) {
        setPendingBatchFiles((prev) => [...prev, ...uploadedBatch]);
        const first = uploadedBatch[0];
        setNewMediaForm((prev) => ({
          ...prev,
          name: prev.name.trim() ? prev.name : first.name,
          url: first.url,
          type: first.type,
        }));
        toast.success(
          uploadedBatch.length === 1
            ? `"${first.name}" yüklendi.`
            : `${uploadedBatch.length} adet dosya sıraya alındı.`
        );
      } else {
        toast.error("Dosya yüklenemedi.");
      }
    } catch {
      toast.error("Dosya yükleme sırasında hata oluştu.");
    } finally {
      setUploadingLocalFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleUploadProjectCoverFile = async (file: File) => {
    try {
      setUploadingCoverImage(true);
      let fileToUpload: File = file;
      if (file.type.startsWith("image/") && !file.type.includes("svg")) {
        try {
          fileToUpload = await compressImageFile(file, 1600, 0.85);
        } catch {
          fileToUpload = file;
        }
      }
      const fd = new FormData();
      fd.append("file", fileToUpload);
      const res = await api.upload("/api/upload", fd);
      if (res?.url) {
        setProjectForm((prev) => ({ ...prev, cover_image: res.url }));
        toast.success("Kapak görseli yüklendi.");
      } else {
        toast.error(res?.error || "Kapak görseli yüklenemedi.");
      }
    } catch {
      toast.error("Kapak görseli yüklenemedi.");
    } finally {
      setUploadingCoverImage(false);
    }
  };

  const handleUploadProjectSketchFile = async (file: File) => {
    try {
      setUploadingSketchImage(true);
      let fileToUpload: File = file;
      const isStaticRaster =
        file.type.startsWith("image/") &&
        !file.type.includes("svg") &&
        !file.type.includes("gif");
      if (isStaticRaster) {
        try {
          fileToUpload = await compressImageFile(file, 1600, 0.85);
        } catch {
          fileToUpload = file;
        }
      }
      const fd = new FormData();
      fd.append("file", fileToUpload);
      const res = await api.upload("/api/upload", fd);
      if (res?.url) {
        setProjectForm((prev) => ({ ...prev, sketch_image_url: res.url }));
        toast.success("Mimari eskiz dosyası projeye eklendi.");
      } else {
        toast.error(res?.error || "Eskiz dosyası yüklenemedi.");
      }
    } catch {
      toast.error("Eskiz dosyası yüklenemedi.");
    } finally {
      setUploadingSketchImage(false);
    }
  };

  const handleSetProjectCoverImage = async (coverUrl: string) => {
    if (!activeProjectDetail || !coverUrl) return;
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/projects/${activeProjectDetail.id}`, {
        method: "PUT",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ store_id: sid, cover_image: coverUrl }),
      });
      if (res.ok) {
        const saved = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        setActiveProjectDetail(saved);
        toast.success(`${saved.name} projesinin ana kapak görseli güncellendi.`);
      } else {
        toast.error("Kapak görseli güncellenemedi.");
      }
    } catch {
      toast.error("Kapak görseli güncellenemedi.");
    }
  };

  const handleBatchUploadSectionMedia = async (
    files: FileList,
    options: SectionUploadOptions
  ) => {
    if (!activeProjectDetail || !files || files.length === 0) return;
    try {
      setUploadingSectionMedia(true);
      const sid = storeId || user?.store_id || 1;
      const itemsToSave: any[] = [];
      for (let i = 0; i < files.length; i++) {
        const rawFile = files[i];
        let fileToUpload: File = rawFile;
        if (rawFile.type.startsWith("image/") && !rawFile.type.includes("svg")) {
          try {
            fileToUpload = await compressImageFile(rawFile, 1600, 0.85);
          } catch {
            fileToUpload = rawFile;
          }
        }
        const fd = new FormData();
        fd.append("file", fileToUpload);
        const upRes = await api.upload("/api/upload", fd);
        if (upRes?.url) {
          itemsToSave.push({
            name: rawFile.name,
            type: inferMediaType(
              rawFile.name,
              options.category || "4K Görsel & Render Paketi",
              options.media_role
            ),
            category: options.category || "4K Görsel & Render Paketi",
            url: upRes.url,
            unit_type_match: options.unit_type_match,
            unit_number_match: options.unit_number_match || "",
            media_role: options.media_role,
          });
        }
      }

      if (itemsToSave.length === 0) {
        toast.error("Görseller yüklenemedi.");
        return;
      }

      const res = await fetch(
        `/api/developer-projects/projects/${activeProjectDetail.id}/media/batch`,
        {
          method: "POST",
          headers: getDeveloperAuthHeaders(),
          body: JSON.stringify({
            store_id: sid,
            items: itemsToSave,
            setFirstAsCover: Boolean(options.setFirstAsCover),
          }),
        }
      );
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        setActiveProjectDetail(updatedProj);
        toast.success(
          `${itemsToSave.length} adet görsel projeye eklendi ve web vitrinine senkronize edildi.`
        );
      } else {
        toast.error("Görseller projeye kaydedilemedi.");
      }
    } catch {
      toast.error("Çoklu görsel yükleme sırasında hata oluştu.");
    } finally {
      setUploadingSectionMedia(false);
    }
  };

  const handleBatchAddUrlsSectionMedia = async (
    rawUrls: string,
    options: SectionUploadOptions
  ) => {
    if (!activeProjectDetail || !rawUrls.trim()) return;
    const urls = rawUrls
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/"));
    if (urls.length === 0) {
      toast.error("Geçerli bir görsel URL'si girin.");
      return;
    }
    try {
      setUploadingSectionMedia(true);
      const sid = storeId || user?.store_id || 1;
      const itemsToSave = urls.map((u, idx) => {
        const tail = u.split("?")[0].split("/").pop() || `${options.media_role}-${idx + 1}.jpg`;
        return {
          name: tail.length > 4 ? tail : `${options.media_role}-${idx + 1}.jpg`,
          type: inferMediaType(
            tail,
            options.category || "4K Görsel & Render Paketi",
            options.media_role
          ),
          category: options.category || "4K Görsel & Render Paketi",
          url: u,
          unit_type_match: options.unit_type_match,
          unit_number_match: options.unit_number_match || "",
          media_role: options.media_role,
        };
      });
      const res = await fetch(
        `/api/developer-projects/projects/${activeProjectDetail.id}/media/batch`,
        {
          method: "POST",
          headers: getDeveloperAuthHeaders(),
          body: JSON.stringify({
            store_id: sid,
            items: itemsToSave,
            setFirstAsCover: Boolean(options.setFirstAsCover),
          }),
        }
      );
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        setActiveProjectDetail(updatedProj);
        toast.success(`${itemsToSave.length} görsel bağlantısı web vitrinine eklendi.`);
      } else {
        toast.error("URL görselleri kaydedilemedi.");
      }
    } catch {
      toast.error("URL ekleme sırasında hata oluştu.");
    } finally {
      setUploadingSectionMedia(false);
    }
  };

  const handleAddMediaToProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProjectDetail) return;

    const finalCategory =
      isCustomFolderMode && customFolderName.trim()
        ? customFolderName.trim()
        : newMediaForm.unit_type_match === "__COMMON_AREA__" &&
          newMediaForm.category === "Teknik & Mimari Planlar"
        ? "Ortak Alanlar & Sosyal Tesisler"
        : newMediaForm.category || "Teknik & Mimari Planlar";

    const sid = storeId || user?.store_id || 1;

    if (pendingBatchFiles.length > 0) {
      try {
        const items = pendingBatchFiles.map((bf) => ({
          name:
            pendingBatchFiles.length === 1 && newMediaForm.name.trim()
              ? newMediaForm.name.trim()
              : bf.name,
          type: inferMediaType(bf.name, finalCategory, newMediaForm.media_role),
          category: finalCategory,
          url: bf.url,
          unit_type_match: newMediaForm.unit_type_match,
          media_role: newMediaForm.media_role,
        }));
        const res = await fetch(
          `/api/developer-projects/projects/${activeProjectDetail.id}/media/batch`,
          {
            method: "POST",
            headers: getDeveloperAuthHeaders(),
            body: JSON.stringify({
              store_id: sid,
              items,
              setFirstAsCover:
                newMediaForm.media_role === "masterplan" && !activeProjectDetail.cover_image,
            }),
          }
        );
        if (res.ok) {
          const updatedProj = await res.json();
          setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
          setActiveProjectDetail(updatedProj);
          setPendingBatchFiles([]);
          setIsAddMediaOpen(false);
          setIsCustomFolderMode(false);
          setCustomFolderName("");
          setNewMediaForm((prev) => ({ ...prev, name: "", url: "" }));
          toast.success(`${items.length} dosya eşleştirilerek projeye eklendi.`);
        } else {
          toast.error("Dosyalar eklenemedi.");
        }
      } catch {
        toast.error("Dosyalar eklenemedi.");
      }
      return;
    }

    const trimmedUrl = newMediaForm.url.trim();
    const isYt = isYouTubeUrl(trimmedUrl);
    if (!newMediaForm.name.trim() && !isYt) {
      toast.error("Lütfen bir dosya seçin veya dosya adını/YouTube linkini girin.");
      return;
    }

    const resolvedName =
      newMediaForm.name.trim() ||
      (isYt ? `${activeProjectDetail.name} — YouTube Tanıtım Videosu` : "Yeni Medya");
    const finalType = inferMediaType(
      resolvedName,
      finalCategory,
      newMediaForm.media_role,
      trimmedUrl
    );
    try {
      const res = await fetch(`/api/developer-projects/projects/${activeProjectDetail.id}/media`, {
        method: "POST",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({
          name: resolvedName,
          type: finalType,
          category:
            isYt && finalCategory === "Teknik & Mimari Planlar"
              ? "Sosyal Medya & Tanıtım Videoları"
              : finalCategory,
          url: trimmedUrl || activeProjectDetail.cover_image,
          unit_type_match: newMediaForm.unit_type_match,
          media_role: isYt ? "video" : newMediaForm.media_role,
          conflictMode: duplicateConflictMode,
          store_id: sid,
        }),
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        setActiveProjectDetail(updatedProj);
        setIsAddMediaOpen(false);
        setIsCustomFolderMode(false);
        setCustomFolderName("");
        setNewMediaForm((prev) => ({ ...prev, name: "", url: "" }));
        if (updatedProj.resolutionAction === "overwritten") {
          toast.success("Aynı isimli eski dosyanın üzerine yazılarak güncellendi.");
        } else if (updatedProj.resolutionAction === "versioned") {
          toast.success("Eski dosya korundu ve yeni versiyon olarak kaydedildi.");
        } else {
          toast.success(
            isYt
              ? "YouTube videosu projeye eklendi; web vitrininde ve paydaş paylaşımında aktif."
              : "Medya / teknik çizim eşleştirilerek projeye eklendi."
          );
        }
      }
    } catch {
      toast.error("Dosya eklenemedi.");
    }
  };

  const openUploadForTarget = (
    targetMatch: string,
    role: MediaRoleType,
    defaultCategory?: string
  ) => {
    const resolvedCategory =
      defaultCategory ||
      (role === "video"
        ? "Sosyal Medya & Tanıtım Videoları"
        : role === "masterplan"
        ? "Masterplan & Kat Planları"
        : role === "lifestyle" || targetMatch === "COMMON_AREAS" || targetMatch === "__COMMON_AREA__"
        ? "Ortak Alanlar & Sosyal Tesisler"
        : role === "floorplan"
        ? "Teknik & Mimari Planlar"
        : "4K Görsel & Render Paketi");
    setPendingBatchFiles([]);
    setNewMediaForm({
      name: "",
      type: role === "video" ? "video" : role === "floorplan" ? "masterplan" : "photos",
      category: resolvedCategory,
      url: "",
      unit_type_match: targetMatch === "COMMON_AREAS" ? "__COMMON_AREA__" : targetMatch,
      media_role: role,
    });
    setIsCustomFolderMode(false);
    setIsAddMediaOpen(true);
  };

  const handleDirectLocalDownload = async (
    url?: string,
    rawFileName?: string,
    fallbackCover?: string
  ) => {
    const effectiveUrl = String(
      url || fallbackCover || activeProjectDetail?.cover_image || ""
    ).trim();
    if (!effectiveUrl) {
      toast.error("İndirilecek dosya bağlantısı bulunamadı.");
      return;
    }
    if (!isDownloadableAssetUrl(effectiveUrl)) {
      toast.info(
        "YouTube ve klasör bağlantıları yerel bilgisayara indirilemez; önizlemeden izleyebilir veya paydaşlarla link olarak paylaşabilirsiniz."
      );
      return;
    }
    let safeFileName = String(rawFileName || "proje-dosyasi.jpg")
      .replace(/[/\\?%*:|"<>]/g, "-")
      .trim();
    if (!safeFileName.match(/\.(jpg|jpeg|png|webp|mp4|mov|pdf|zip)$/i)) {
      safeFileName = `${safeFileName}.jpg`;
    }
    try {
      setDownloadingMedia(true);
      let blob: Blob | null = null;
      if (effectiveUrl.startsWith("/api/storage/") || effectiveUrl.startsWith("/uploads/")) {
        const directRes = await fetch(effectiveUrl);
        if (directRes.ok) blob = await directRes.blob();
      }
      if (!blob) {
        const proxyUrl = `/api/developer-projects/download-asset?url=${encodeURIComponent(
          effectiveUrl
        )}&name=${encodeURIComponent(safeFileName)}&fallback=${encodeURIComponent(
          fallbackCover || activeProjectDetail?.cover_image || ""
        )}`;
        const proxyRes = await fetch(proxyUrl);
        if (proxyRes.ok) blob = await proxyRes.blob();
      }
      if (blob) {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = safeFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
        toast.success(`"${safeFileName}" yerel dosyalara indirildi.`);
      } else {
        toast.error("Dosya yerel bilgisayara indirilemedi.");
      }
    } catch {
      toast.error("İndirme sırasında hata oluştu.");
    } finally {
      setDownloadingMedia(false);
    }
  };

  const handleBulkDownloadMedia = async (items: any[], archiveName?: string) => {
    if (!Array.isArray(items) || items.length === 0) {
      toast.error("Lütfen indirilecek en az bir dosya seçin.");
      return;
    }
    const downloadable = items.filter((item) =>
      isDownloadableAssetUrl(item?.url || activeProjectDetail?.cover_image)
    );
    if (downloadable.length === 0) {
      toast.info(
        "Seçili medyalar YouTube veya klasör bağlantısı olduğu için arşivlenemez; paydaş paylaşım butonlarını kullanabilirsiniz."
      );
      return;
    }
    if (downloadable.length === 1) {
      const single = downloadable[0];
      await handleDirectLocalDownload(
        single.url || activeProjectDetail?.cover_image,
        single.name || "proje-dosyasi.jpg",
        activeProjectDetail?.cover_image
      );
      return;
    }

    const zipTitle =
      archiveName ||
      `${String(activeProjectDetail?.name || "proje").trim()}-medya-paketi.zip`;
    try {
      setDownloadingMedia(true);
      toast.info(`${downloadable.length} adet dosya ZIP paketi olarak hazırlanıyor...`);
      const res = await fetch("/api/developer-projects/download-zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: zipTitle,
          items: downloadable.map((item, idx) => ({
            name: item?.name || `dosya-${idx + 1}.jpg`,
            url: item?.url || activeProjectDetail?.cover_image,
          })),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "ZIP paketi oluşturulamadı.");
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = zipTitle.toLowerCase().endsWith(".zip") ? zipTitle : `${zipTitle}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
      toast.success(`${downloadable.length} dosya tek ZIP arşivi olarak indirildi.`);
    } catch (err: any) {
      toast.error(err?.message || "Toplu ZIP indirme sırasında hata oluştu.");
    } finally {
      setDownloadingMedia(false);
    }
  };

  const handleDeleteMediaFromProject = async (mediaId: string, mediaName?: string) => {
    if (!activeProjectDetail) return;
    try {
      const sid = storeId || user?.store_id || 1;
      const nameParam = mediaName ? `&name=${encodeURIComponent(mediaName)}` : "";
      const res = await fetch(
        `/api/developer-projects/projects/${activeProjectDetail.id}/media/${encodeURIComponent(
          mediaId || "by_name"
        )}?store_id=${sid}${nameParam}`,
        { method: "DELETE", headers: getDeveloperAuthHeaders() }
      );
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        setActiveProjectDetail(updatedProj);
        setSelectedPhotoIds((prev) => prev.filter((id) => id !== String(mediaId)));
        if (
          previewAsset &&
          (previewAsset.id === mediaId || previewAsset.name?.includes(mediaName || ""))
        ) {
          setPreviewAsset(null);
        }
        toast.success("Görsel / dosya projeden silindi.");
      } else {
        toast.error("Dosya silinemedi.");
      }
    } catch {
      toast.error("Dosya silinemedi.");
    }
  };

  const handleBulkDeleteMediaFromProject = async (items: any[]) => {
    if (!activeProjectDetail || !Array.isArray(items) || items.length === 0) return;
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(
        `/api/developer-projects/projects/${activeProjectDetail.id}/media/bulk-delete?store_id=${sid}`,
        {
          method: "POST",
          headers: getDeveloperAuthHeaders(),
          body: JSON.stringify({
            store_id: sid,
            mediaIds: items.map((m) => String(m.id || "")).filter(Boolean),
            mediaNames: items.map((m) => String(m.name || "")).filter(Boolean),
          }),
        }
      );
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        setActiveProjectDetail(updatedProj);
        setSelectedPhotoIds([]);
        toast.success(`${items.length} adet seçili görsel silindi.`);
      }
    } catch {
      toast.error("Toplu silme sırasında hata oluştu.");
    }
  };

  return {
    isAddMediaOpen,
    setIsAddMediaOpen,
    uploadingLocalFile,
    uploadingSectionMedia,
    uploadingCoverImage,
    uploadingSketchImage,
    pendingBatchFiles,
    setPendingBatchFiles,
    isCustomFolderMode,
    setIsCustomFolderMode,
    customFolderName,
    setCustomFolderName,
    duplicateConflictMode,
    setDuplicateConflictMode,
    fileInputRef,
    newMediaForm,
    setNewMediaForm,
    selectedPhotoIds,
    setSelectedPhotoIds,
    downloadingMedia,
    availableProjectFolders,
    existingDuplicateFile,
    handleDeviceFileSelect,
    handleUploadProjectCoverFile,
    handleUploadProjectSketchFile,
    handleSetProjectCoverImage,
    handleBatchUploadSectionMedia,
    handleBatchAddUrlsSectionMedia,
    handleAddMediaToProject,
    openUploadForTarget,
    handleDirectLocalDownload,
    handleBulkDownloadMedia,
    handleDeleteMediaFromProject,
    handleBulkDeleteMediaFromProject,
  };
}
