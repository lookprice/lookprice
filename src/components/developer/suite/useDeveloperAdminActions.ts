import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import { compressImageFile, extractFacilityItems } from "../developerProjectUtils";
import { ProjectFormState } from "../DeveloperProjectForms";
import { resolveTechnicalSectionsForProject } from "../developerTechnicalSpecs";
import { EventFormState } from "../DeveloperEventsTab";
import { StaffFormState } from "../DeveloperStaffTab";
import {
  createDefaultEventForm,
  createDefaultProjectForm,
  createDefaultStaffForm,
  getDeveloperAuthHeaders,
} from "./developerSuiteSelectors";

interface UseDeveloperAdminActionsParams {
  storeId?: number;
  user?: any;
  projects: any[];
  setProjects: React.Dispatch<React.SetStateAction<any[]>>;
  activeProjectDetail: any | null;
  setActiveProjectDetail: React.Dispatch<React.SetStateAction<any | null>>;
  setInternalStaff: React.Dispatch<React.SetStateAction<any[]>>;
  setEvents: React.Dispatch<React.SetStateAction<any[]>>;
  onProjectCreated: (saved: any) => void;
}

export function useDeveloperAdminActions({
  storeId,
  user,
  projects,
  setProjects,
  activeProjectDetail,
  setActiveProjectDetail,
  setInternalStaff,
  setEvents,
  onProjectCreated,
}: UseDeveloperAdminActionsParams) {
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [projectForm, setProjectForm] = useState<ProjectFormState>(() =>
    createDefaultProjectForm()
  );

  const [, setIsAddCommonSpecOpen] = useState(false);
  const [newCommonSpecForm, setNewCommonSpecForm] = useState({
    facility_group: "wellness_spa",
    spec_text: "",
  });

  const [staffDeptFilter, setStaffDeptFilter] = useState<string>("all");
  const [isNewStaffOpen, setIsNewStaffOpen] = useState(false);
  const [newStaffForm, setNewStaffForm] = useState<StaffFormState>(() =>
    createDefaultStaffForm()
  );

  const [isNewEventOpen, setIsNewEventOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [uploadingEventMedia, setUploadingEventMedia] = useState(false);
  const eventImageInputRef = useRef<HTMLInputElement | null>(null);
  const eventVideoInputRef = useRef<HTMLInputElement | null>(null);
  const [newEventForm, setNewEventForm] = useState<EventFormState>(() =>
    createDefaultEventForm()
  );

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.name.trim()) {
      toast.error("Proje adı zorunludur.");
      return;
    }
    try {
      const sid = storeId || user?.store_id || 1;
      const method = editingProjectId ? "PUT" : "POST";
      const url = editingProjectId
        ? `/api/developer-projects/projects/${editingProjectId}`
        : "/api/developer-projects/projects";
      const res = await fetch(url, {
        method,
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ ...projectForm, store_id: sid }),
      });
      if (res.ok) {
        const saved = await res.json();
        if (editingProjectId) {
          setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
          if (activeProjectDetail?.id === saved.id) setActiveProjectDetail(saved);
          toast.success(`${saved.name} güncellendi.`);
        } else {
          setProjects((prev) => [...prev, saved]);
          onProjectCreated(saved);
          toast.success(`${saved.name} projesi oluşturuldu.`);
        }
        setIsProjectFormOpen(false);
        setEditingProjectId(null);
      }
    } catch {
      toast.error("Proje kaydedilemedi.");
    }
  };

  const openCreateProject = () => {
    setEditingProjectId(null);
    setProjectForm(
      createDefaultProjectForm(`${projects.length + 1}. Yeni Proje`, {
        concept_tagline: "Özel Havuzlu & Panoramik Deniz Manzaralı Sahil Rezidansları",
        construction_progress: 25,
        available_units: 120,
        starting_price: 159000,
      })
    );
    setIsProjectFormOpen(true);
  };

  const openEditProject = (proj: any) => {
    setEditingProjectId(proj.id);
    setProjectForm({
      name: proj.name || "",
      folder_prefix: proj.folder_prefix || "",
      region: proj.region || "Girne",
      sub_region: proj.sub_region || "Esentepe",
      concept_tagline: proj.concept_tagline || "",
      completion_date: proj.completion_date || "Q4 2027",
      construction_progress: Number(proj.construction_progress) || 50,
      total_units: Number(proj.total_units) || 120,
      available_units: Number(proj.available_units) || 40,
      starting_price: Number(proj.starting_price) || 150000,
      down_payment_percent: Number(proj.payment_plan?.down_payment_percent) || 35,
      installment_months: Number(proj.payment_plan?.installment_months) || 36,
      annual_rental_yield_percent:
        Number(proj.investment_metrics?.annual_rental_yield_percent) || 10,
      capital_appreciation_percent:
        Number(proj.investment_metrics?.capital_appreciation_percent) || 45,
      cover_image: proj.cover_image || "",
      sketch_image_url: proj.sketch_image_url || "",
      latitude: proj.latitude !== null && proj.latitude !== undefined ? String(proj.latitude) : "",
      longitude: proj.longitude !== null && proj.longitude !== undefined ? String(proj.longitude) : "",
      map_embed_url: proj.map_embed_url || "",
      payment_notes: proj.payment_plan?.notes || "",
      technical_specs_sections: resolveTechnicalSectionsForProject(proj),
    });
    setIsProjectFormOpen(true);
  };

  const handleAddCommonAreaSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProjectDetail || !newCommonSpecForm.spec_text.trim()) return;
    try {
      const sid = storeId || user?.store_id || 1;
      const text = newCommonSpecForm.spec_text.trim();
      const group = newCommonSpecForm.facility_group;
      const payload: any = { store_id: sid };
      if (group === "architectural_specs") {
        payload.architectural_specs = [
          ...extractFacilityItems(activeProjectDetail.architectural_specs),
          text,
        ];
      } else {
        const rawFac = activeProjectDetail.lifestyle_facilities;
        const curFac =
          rawFac && typeof rawFac === "object" && !Array.isArray(rawFac)
            ? { ...rawFac }
            : { beach_marina: extractFacilityItems(rawFac) };
        const groupList = extractFacilityItems(curFac[group]);
        payload.lifestyle_facilities = { ...curFac, [group]: [...groupList, text] };
      }
      const res = await fetch(`/api/developer-projects/projects/${activeProjectDetail.id}`, {
        method: "PUT",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const saved = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        setActiveProjectDetail(saved);
        setNewCommonSpecForm((prev) => ({ ...prev, spec_text: "" }));
        setIsAddCommonSpecOpen(false);
        toast.success("Ortak alan verisi projeye eklendi.");
      }
    } catch {
      toast.error("Ortak alan verisi kaydedilemedi.");
    }
  };

  const handleDeleteCommonAreaSpec = async (specText: string) => {
    if (!activeProjectDetail || !specText) return;
    const targetNorm = String(specText).trim();
    try {
      const sid = storeId || user?.store_id || 1;
      let removed = false;

      const curArch = extractFacilityItems(activeProjectDetail.architectural_specs);
      const nextArch = curArch.filter((item) => {
        if (!removed && String(item).trim() === targetNorm) {
          removed = true;
          return false;
        }
        return true;
      });

      const rawFac = activeProjectDetail.lifestyle_facilities;
      let nextFac: any = rawFac;
      if (Array.isArray(rawFac)) {
        nextFac = extractFacilityItems(rawFac).filter((item) => {
          if (!removed && String(item).trim() === targetNorm) {
            removed = true;
            return false;
          }
          return true;
        });
      } else if (rawFac && typeof rawFac === "object") {
        const objCopy: Record<string, any> = { ...rawFac };
        for (const key of Object.keys(objCopy)) {
          const items = extractFacilityItems(objCopy[key]);
          const nextItems = items.filter((item) => {
            if (!removed && String(item).trim() === targetNorm) {
              removed = true;
              return false;
            }
            return true;
          });
          objCopy[key] = nextItems;
        }
        nextFac = objCopy;
      }

      const res = await fetch(`/api/developer-projects/projects/${activeProjectDetail.id}`, {
        method: "PUT",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({
          store_id: sid,
          architectural_specs: nextArch,
          lifestyle_facilities: nextFac,
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        setActiveProjectDetail(saved);
        toast.success("Ortak alan özelliği kaldırıldı.");
      } else {
        toast.error("Ortak alan özelliği silinemedi.");
      }
    } catch {
      toast.error("Ortak alan özelliği silinemedi.");
    }
  };

  const handleCreateInternalStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffForm.full_name.trim()) {
      toast.error("Ad soyad zorunludur.");
      return;
    }
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch("/api/developer-projects/internal-staff", {
        method: "POST",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ ...newStaffForm, store_id: sid }),
      });
      if (res.ok) {
        const created = await res.json();
        setInternalStaff((prev) => [...prev, created]);
        setIsNewStaffOpen(false);
        setNewStaffForm(createDefaultStaffForm());
        toast.success(`${created.full_name} şirket ekibine eklendi.`);
      }
    } catch {
      toast.error("Kullanıcı eklenemedi.");
    }
  };

  const handleToggleStaffPermission = async (
    staffMember: any,
    permKey: "can_manage_projects" | "can_upload_media" | "can_manage_prices" | "can_manage_users"
  ) => {
    const currentPerms = staffMember.permissions || {
      can_manage_projects:
        staffMember.department === "Yönetim" || staffMember.department === "Teknik & Mimari",
      can_upload_media: true,
      can_manage_prices: staffMember.department === "Yönetim" || staffMember.department === "Satış",
      can_manage_users: staffMember.department === "Yönetim",
    };
    const nextPerms = { ...currentPerms, [permKey]: !currentPerms[permKey] };
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/internal-staff/${staffMember.id}`, {
        method: "PATCH",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ store_id: sid, permissions: nextPerms }),
      });
      if (res.ok) {
        const updated = await res.json();
        setInternalStaff((prev) => prev.map((s) => (s.id === staffMember.id ? updated : s)));
        toast.success(`${staffMember.full_name} yetkileri güncellendi.`);
      }
    } catch {
      toast.error("Yetki güncellenemedi.");
    }
  };

  const handleDeleteInternalStaff = async (id: number) => {
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/internal-staff/${id}?store_id=${sid}`, {
        method: "DELETE",
        headers: getDeveloperAuthHeaders(),
      });
      if (res.ok) {
        setInternalStaff((prev) => prev.filter((s) => s.id !== id));
        toast.success("Kullanıcı silindi.");
      }
    } catch {
      toast.error("Silinemedi.");
    }
  };

  const handleEventMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mediaKind: "image" | "video"
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingEventMedia(true);
    try {
      const uploadedItems: Array<{
        id: string;
        name: string;
        url: string;
        type: "image" | "video";
      }> = [];
      for (let i = 0; i < files.length; i++) {
        let f = files[i];
        const isImg = f.type.startsWith("image/") || mediaKind === "image";
        if (isImg && f.type.startsWith("image/") && !f.type.includes("svg")) {
          try {
            f = await compressImageFile(f, 1600, 0.84);
          } catch {}
        }
        const fd = new FormData();
        fd.append("file", f);
        const res = await api.upload("/api/upload", fd);
        if (res && res.url) {
          uploadedItems.push({
            id: `ev_media_${Date.now()}_${i}`,
            name: files[i].name,
            url: res.url,
            type:
              isImg && !files[i].name.toLowerCase().match(/\.(mp4|mov|webm)$/)
                ? "image"
                : "video",
          });
        }
      }
      if (uploadedItems.length > 0) {
        setNewEventForm((prev) => {
          const nextGallery = [...prev.media_gallery, ...uploadedItems];
          const firstImage = nextGallery.find((m) => m.type === "image")?.url || prev.cover_image;
          const firstVideo = nextGallery.find((m) => m.type === "video")?.url || prev.video_url;
          return {
            ...prev,
            cover_image: prev.cover_image || firstImage || "",
            video_url: prev.video_url || firstVideo || "",
            media_preview_url:
              prev.media_preview_url || firstVideo || firstImage || uploadedItems[0].name,
            media_gallery: nextGallery,
          };
        });
        toast.success(`${uploadedItems.length} etkinlik medyası eklendi.`);
      }
    } catch {
      toast.error("Etkinlik medyası yüklenemedi.");
    } finally {
      setUploadingEventMedia(false);
      if (eventImageInputRef.current) eventImageInputRef.current.value = "";
      if (eventVideoInputRef.current) eventVideoInputRef.current.value = "";
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventForm.title.trim()) {
      toast.error("Etkinlik başlığı zorunludur.");
      return;
    }
    try {
      const sid = storeId || user?.store_id || 1;
      const method = editingEventId ? "PUT" : "POST";
      const url = editingEventId
        ? `/api/developer-projects/events/${editingEventId}`
        : "/api/developer-projects/events";
      const res = await fetch(url, {
        method,
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ ...newEventForm, store_id: sid }),
      });
      if (res.ok) {
        const saved = await res.json();
        if (editingEventId) {
          setEvents((prev) => prev.map((ev) => (ev.id === saved.id ? saved : ev)));
          toast.success("Etkinlik ve medya galerisi güncellendi.");
        } else {
          setEvents((prev) => [saved, ...prev]);
          toast.success("Etkinlik görsel ve videolarıyla oluşturuldu.");
        }
        setIsNewEventOpen(false);
        setEditingEventId(null);
      }
    } catch {
      toast.error("Etkinlik kaydedilemedi.");
    }
  };

  const handleOpenEditEvent = (ev: any) => {
    setEditingEventId(ev.id);
    setNewEventForm({
      title: ev.title || "",
      event_type: ev.event_type || "launch_party",
      project_name: ev.project_name || projects[0]?.name || "Mykonos Homes",
      event_date: ev.event_date || "2026-07-10 19:30",
      location: ev.location || "",
      target_regions: ev.target_regions || "Yönetim, Satış ve PR Ekibi",
      media_preview_url: ev.media_preview_url || "",
      cover_image: ev.cover_image || "",
      video_url: ev.video_url || "",
      media_gallery: Array.isArray(ev.media_gallery) ? ev.media_gallery : [],
      max_capacity: Number(ev.max_capacity) || 200,
      description: ev.description || "",
    });
    setIsNewEventOpen(true);
  };

  const handleDeleteEvent = async (eventId: number) => {
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/events/${eventId}?store_id=${sid}`, {
        method: "DELETE",
        headers: getDeveloperAuthHeaders(),
      });
      if (res.ok) {
        setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
        toast.success("Etkinlik silindi.");
      }
    } catch {
      toast.error("Etkinlik silinemedi.");
    }
  };

  return {
    isProjectFormOpen,
    setIsProjectFormOpen,
    editingProjectId,
    setEditingProjectId,
    projectForm,
    setProjectForm,
    newCommonSpecForm,
    setNewCommonSpecForm,
    staffDeptFilter,
    setStaffDeptFilter,
    isNewStaffOpen,
    setIsNewStaffOpen,
    newStaffForm,
    setNewStaffForm,
    isNewEventOpen,
    setIsNewEventOpen,
    editingEventId,
    setEditingEventId,
    uploadingEventMedia,
    eventImageInputRef,
    eventVideoInputRef,
    newEventForm,
    setNewEventForm,
    handleSaveProject,
    openCreateProject,
    openEditProject,
    handleAddCommonAreaSpec,
    handleDeleteCommonAreaSpec,
    handleCreateInternalStaff,
    handleToggleStaffPermission,
    handleDeleteInternalStaff,
    handleEventMediaUpload,
    handleSaveEvent,
    handleOpenEditEvent,
    handleDeleteEvent,
  };
}
