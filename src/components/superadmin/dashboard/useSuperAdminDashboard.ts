import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { api } from "../../../services/api";
import { formatDateTR, formatFileDateTR } from "../../../utils/formatUtils";
import { StoreSegmentType } from "../SuperAdminStoresTable";
import {
  Store,
  Lead,
  EnrakipsizSettings,
  EnrakipsizSlide,
  EnrakipsizAd,
} from "../../../types/superadmin";

export type SuperAdminTabId =
  | "dashboard"
  | "requests"
  | "marketing"
  | "references"
  | "agency_pool"
  | "pharmacy_pool"
  | "enrakipsiz"
  | "videos"
  | "integrator"
  | "audit"
  | "profile";

const VALID_SUPERADMIN_TABS: SuperAdminTabId[] = [
  "dashboard",
  "requests",
  "marketing",
  "references",
  "agency_pool",
  "pharmacy_pool",
  "enrakipsiz",
  "videos",
  "integrator",
  "audit",
  "profile",
];

const createDefaultNewStore = () => ({
  name: "",
  slug: "",
  address: "",
  contact_person: "",
  phone: "",
  country: "TR",
  email: "",
  admin_email: "",
  admin_password: "",
  subscription_end: new Date(
    new Date().setFullYear(new Date().getFullYear() + 1)
  )
    .toISOString()
    .split("T")[0],
  default_currency: "TRY",
  language: "tr",
  plan: "free",
  parent_id: "",
  store_type: "product",
  sub_sector: undefined,
  status: "approved",
  is_approved: true,
  max_products: 100,
  max_properties: 20,
  max_vehicles: 20,
  max_users: 5,
  max_customers: 5000,
});

export function useSuperAdminDashboard(lang: string) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<any[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [stats, setStats] = useState<any>({
    totalStores: 0,
    activeStores: 0,
    totalScans: 0,
    scansLast24h: 0,
  });
  const [supabaseStatus, setSupabaseStatus] = useState<any>(null);
  const [checkingSupabase, setCheckingSupabase] = useState<boolean>(false);
  const [drive5TBStatus, setDrive5TBStatus] = useState<any>(null);
  const [backingUpDrive5TB, setBackingUpDrive5TB] = useState<boolean>(false);
  const [archivingDrive5TB, setArchivingDrive5TB] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [editingStore, setEditingStore] = useState<any>(null);
  const [selectedStore, setSelectedStore] = useState<any>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [storeToDelete, setStoreToDelete] = useState<any>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingStore, setDeletingStore] = useState(false);
  const [deleteStoreError, setDeleteStoreError] = useState<string | null>(null);
  const [storeSearchTerm, setStoreSearchTerm] = useState("");
  const [leadSearchTerm, setLeadSearchTerm] = useState("");
  const [storeFilter, setStoreFilter] = useState<
    "all" | "active" | "expiring_soon" | "expired"
  >("all");
  const [leadFilter, setLeadFilter] = useState<
    "all" | "new" | "contacted" | "converted"
  >("all");
  const [storeSegment, setStoreSegment] = useState<StoreSegmentType>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("superAdminStoreSegment");
      if (saved && ["commercial", "branches", "demos", "all"].includes(saved)) {
        return saved as StoreSegmentType;
      }
    }
    return "commercial";
  });

  const [activeTab, setActiveTab] = useState<SuperAdminTabId>(() => {
    if (typeof window !== "undefined") {
      const urlTab = new URLSearchParams(window.location.search).get("saTab");
      if (urlTab && VALID_SUPERADMIN_TABS.includes(urlTab as SuperAdminTabId)) {
        return urlTab as SuperAdminTabId;
      }
      const saved = localStorage.getItem("superAdminActiveTab");
      if (saved && VALID_SUPERADMIN_TABS.includes(saved as SuperAdminTabId)) {
        return saved as SuperAdminTabId;
      }
    }
    return "dashboard";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("superAdminActiveTab", activeTab);
      if (window.history && window.history.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.set("saTab", activeTab);
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [activeTab]);

  const mainScrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  // Enrakipsiz states
  const [enrakipsizSettings, setEnrakipsizSettings] =
    useState<EnrakipsizSettings>({
      portal_title: "",
      portal_description: "",
      announcement: "",
      primary_color: "#ea580c",
      footer_text: "",
      portal_domain: "",
      theme_style: "dark_gold",
      font_family: "Inter",
      layout_sections:
        '["hero","announcement","sponsors","vehicles","properties"]',
      custom_css: "",
      seo_title: "",
      seo_description: "",
      seo_keywords: "",
      google_analytics_id: "",
      google_tag_manager_id: "",
      google_search_console_id: "",
    });
  const [enrakipsizSlides, setEnrakipsizSlides] = useState<EnrakipsizSlide[]>(
    []
  );
  const [enrakipsizAds, setEnrakipsizAds] = useState<EnrakipsizAd[]>([]);
  const [loadingEnrakipsiz, setLoadingEnrakipsiz] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [editingSlide, setEditingSlide] = useState<any | null>(null);
  const [editingAd, setEditingAd] = useState<any | null>(null);
  const [showSlideModal, setShowSlideModal] = useState(false);
  const [showAdModal, setShowAdModal] = useState(false);
  const [featuredSearchTerm, setFeaturedSearchTerm] = useState("");
  const [showOnlySponsors, setShowOnlySponsors] = useState(false);
  const [savingFeaturedStoreId, setSavingFeaturedStoreId] = useState<
    number | null
  >(null);
  const [newStore, setNewStore] = useState<any>(createDefaultNewStore);

  const fetchEnrakipsizData = async () => {
    try {
      setLoadingEnrakipsiz(true);
      const res = await api.getEnrakipsizSettings();
      if (res && !res.error) {
        const storedLogo = localStorage.getItem("enrakipsiz_portal_logo");
        const storedFavicon = localStorage.getItem("enrakipsiz_portal_favicon");

        const settingsData = res.settings || {
          portal_title: "Seçkin Mağazalardan Rakipsiz Teklifler & İlanlar",
          portal_description:
            "Oto galeri, emlak ofisleri ve premium e-ticaret markalarının en güncel, doğrulanmış ilanlarını tek bir ekranda canlı olarak inceleyin.",
          announcement:
            "Sadece portal müşterilerine lüks gayrimenkul ve araç alımlarında 12 ila 36 ay vadede kişiye özel oranlı prestij kredisi ve takas desteği.",
          primary_color: "#ea580c",
          footer_text: "© 2026 Enrakipsiz.com. Tüm hakları saklıdır.",
          portal_domain: "enrakipsiz.com",
          theme_style: "dark_gold",
          font_family: "Inter",
          layout_sections:
            '["hero","announcement","sponsors","vehicles","properties"]',
          custom_css: "",
          seo_title: "",
          seo_description: "",
          seo_keywords: "",
          portal_logo_url: storedLogo || "",
          favicon_url: storedFavicon || "",
          google_analytics_id: "",
          google_tag_manager_id: "",
          google_search_console_id: "",
        };

        if (storedLogo && !settingsData.portal_logo_url) {
          settingsData.portal_logo_url = storedLogo;
        }
        if (storedFavicon && !settingsData.favicon_url) {
          settingsData.favicon_url = storedFavicon;
        }

        setEnrakipsizSettings(settingsData);
        setEnrakipsizSlides(res.slides || []);
        setEnrakipsizAds(res.ads || []);
      }
    } catch (err) {
      console.error("Enrakipsiz data fetch err:", err);
    } finally {
      setLoadingEnrakipsiz(false);
    }
  };

  useEffect(() => {
    if (activeTab === "enrakipsiz") {
      fetchEnrakipsizData();
    }
  }, [activeTab]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      if (enrakipsizSettings.portal_logo_url) {
        localStorage.setItem(
          "enrakipsiz_portal_logo",
          enrakipsizSettings.portal_logo_url
        );
      } else {
        localStorage.removeItem("enrakipsiz_portal_logo");
      }
      if (enrakipsizSettings.favicon_url) {
        localStorage.setItem(
          "enrakipsiz_portal_favicon",
          enrakipsizSettings.favicon_url
        );
        const link: HTMLLinkElement | null =
          document.querySelector("link[rel*='icon']");
        if (link) {
          link.href = enrakipsizSettings.favicon_url;
        }
      } else {
        localStorage.removeItem("enrakipsiz_portal_favicon");
      }

      const res = await api.saveEnrakipsizSettings(enrakipsizSettings);
      if (res && !res.error) {
        alert(
          lang === "tr"
            ? "Ayarlar ve Logo/Favicon başarıyla kaydedildi!"
            : "Settings saved successfully!"
        );
        fetchEnrakipsizData();
      } else {
        alert(res.error || "Hata oluştu");
      }
    } catch {
      alert("Hata oluştu");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveStoreFeatured = async (
    storeId: number,
    isFeatured: boolean,
    order: number,
    title: string
  ) => {
    try {
      setSavingFeaturedStoreId(storeId);
      const res = await api.updateStoreEnrakipsizFeatured(storeId, {
        is_enrakipsiz_featured: isFeatured,
        enrakipsiz_featured_order: order,
        enrakipsiz_featured_title: title,
      });
      if (res && !res.error) {
        const updatedStores = await api.getStores();
        if (Array.isArray(updatedStores)) setStores(updatedStores);
        alert(
          lang === "tr"
            ? "Mağaza sponsor vitrin ayarları başarıyla kaydedildi!"
            : "Store sponsor showcase settings saved successfully!"
        );
      } else {
        alert("Hata: " + (res?.error || "Ayarlar güncellenemedi."));
      }
    } catch (err: any) {
      console.error(err);
      alert("Hata: " + err.message);
    } finally {
      setSavingFeaturedStoreId(null);
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.saveEnrakipsizSlide(editingSlide);
      if (res && !res.error) {
        setShowSlideModal(false);
        setEditingSlide(null);
        fetchEnrakipsizData();
      } else {
        alert(res.error || "Hata oluştu");
      }
    } catch {
      alert("Hata oluştu");
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.saveEnrakipsizAd(editingAd);
      if (res && !res.error) {
        setShowAdModal(false);
        setEditingAd(null);
        fetchEnrakipsizData();
      } else {
        alert(res.error || "Hata oluştu");
      }
    } catch {
      alert("Hata oluştu");
    }
  };

  const exportStoresToExcel = async () => {
    const XLSX = await import("xlsx");
    const exportData = stores.map((s) => ({
      "Mağaza Adı": s.name,
      Slug: s.slug,
      "Admin Email": s.admin_email,
      "İletişim Kişisi": s.contact_person || "N/A",
      Telefon: s.phone || "N/A",
      Email: s.email || "N/A",
      Adres: s.address || "N/A",
      Ülke: s.country,
      Plan: s.plan,
      "Bitiş Tarihi": formatDateTR(s.subscription_end),
      Durum:
        new Date(s.subscription_end) > new Date() ? "Aktif" : "Süresi Dolmuş",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mağazalar");
    XLSX.writeFile(wb, `magazalar_listesi_${formatFileDateTR()}.xlsx`);
  };

  const fetchDrive5TBStatus = async () => {
    try {
      const res = await api.getGoogleDrive5TBStatus();
      if (res && !res.error) {
        setDrive5TBStatus(res);
      }
    } catch (err) {
      console.error("5 TB Google Drive status error:", err);
    }
  };

  const fetchSupabaseStatus = async (force = false) => {
    try {
      setCheckingSupabase(true);
      const [res] = await Promise.all([
        api.getSupabaseStatus(force),
        fetchDrive5TBStatus(),
      ]);
      if (res && res.success) {
        setSupabaseStatus(res);
      }
    } catch (err) {
      console.error("Supabase status error:", err);
    } finally {
      setCheckingSupabase(false);
    }
  };

  const handleConnectDrive5TB = async () => {
    try {
      const res = await api.getGoogleDrive5TBAuthUrl();
      if (res?.url) {
        const width = 560;
        const height = 680;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;
        window.open(
          res.url,
          "GoogleDrive5TBAuth",
          `width=${width},height=${height},left=${left},top=${top}`
        );
      }
    } catch (err: any) {
      console.error("Drive 5TB auth url error:", err);
    }
  };

  const handleTriggerDrive5TBBackup = async () => {
    try {
      setBackingUpDrive5TB(true);
      const res = await api.triggerGoogleDrive5TBBackup();
      if (res?.success) {
        await fetchDrive5TBStatus();
      }
    } catch (err: any) {
      console.error("Drive 5TB backup error:", err);
    } finally {
      setBackingUpDrive5TB(false);
    }
  };

  const handleTriggerDrive5TBArchive = async () => {
    try {
      setArchivingDrive5TB(true);
      const res = await api.triggerGoogleDrive5TBArchive();
      if (res?.success) {
        await fetchSupabaseStatus(true);
      }
    } catch (err: any) {
      console.error("Drive 5TB archive error:", err);
    } finally {
      setArchivingDrive5TB(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [leadsRes, registrationRes, storesRes, statsRes] =
        await Promise.allSettled([
          api.getLeads(),
          api.getRegistrationRequests(),
          api.getStores(),
          api.getAdminStats(),
        ]);

      const authFailed = [leadsRes, registrationRes, storesRes, statsRes].some(
        (r) =>
          r.status === "fulfilled" &&
          (r.value?.error === "Invalid token" || r.value?.error === "Unauthorized")
      );
      if (authFailed) {
        setLeads([]);
        setRegistrationRequests([]);
        setStores([]);
        return;
      }

      if (leadsRes.status === "fulfilled" && Array.isArray(leadsRes.value)) {
        setLeads(leadsRes.value);
      } else {
        setLeads([]);
      }
      if (
        registrationRes.status === "fulfilled" &&
        Array.isArray(registrationRes.value)
      ) {
        setRegistrationRequests(registrationRes.value);
      } else {
        setRegistrationRequests([]);
      }
      if (storesRes.status === "fulfilled" && Array.isArray(storesRes.value)) {
        setStores(storesRes.value);
      } else {
        setStores([]);
      }
      if (
        statsRes.status === "fulfilled" &&
        statsRes.value &&
        !statsRes.value.error
      ) {
        setStats(statsRes.value);
      }
      fetchSupabaseStatus();
    } catch (error) {
      console.error("Fetch error in SuperAdmin:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "google_drive_5tb_connected") {
        fetchDrive5TBStatus();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const handleUpdateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateLead(selectedLead.id, {
        status: selectedLead.status,
        probability: selectedLead.probability,
        notes: selectedLead.notes,
      });
      setSelectedLead(null);
      fetchData();
    } catch {
      alert("Hata oluştu");
    }
  };

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...newStore,
        parent_id:
          newStore.parent_id === "" ? null : Number(newStore.parent_id),
      };
      const res = await api.addStore(payload);
      if (res && res.error) {
        alert(res.error);
        return;
      }
      setShowAdd(false);
      setNewStore(createDefaultNewStore());
      await fetchData();
      alert(
        `"${payload.name}" mağazası başarıyla oluşturuldu ve sisteme kaydedildi!`
      );
    } catch (error: any) {
      alert(
        error?.message || "Mağaza oluşturulurken bir hata meydana geldi."
      );
    }
  };

  const handleUpdateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...editingStore,
        parent_id:
          editingStore.parent_id === "" ? null : Number(editingStore.parent_id),
      };
      const res = await api.updateStore(editingStore.id, payload);
      if (res && res.error) {
        alert(res.error);
        return;
      }
      setEditingStore(null);
      await fetchData();
      alert("Mağaza bilgileri başarıyla güncellendi.");
    } catch (error: any) {
      alert(error?.message || "Güncelleme sırasında hata oluştu.");
    }
  };

  const handleToggleHotel = async (store: any) => {
    const newStatus = !Boolean(store.hotel_module_enabled);
    try {
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id ? { ...s, hotel_module_enabled: newStatus } : s
        )
      );
      const res = await api.toggleStoreHotel(store.id, newStatus);
      if (res && res.success) {
        alert(
          lang === "tr"
            ? `"${store.name}" mağazası için Otel & Oda Konsepti ${newStatus ? "AKTİF EDİLDİ" : "PASİFE ALINDI"}.`
            : `Hotel module ${newStatus ? "ACTIVATED" : "DEACTIVATED"} for "${store.name}".`
        );
      }
      fetchData();
    } catch (err: any) {
      alert("İşlem başarısız: " + (err?.message || err));
      fetchData();
    }
  };

  const handleToggleBookstore = async (store: any) => {
    const newStatus = !Boolean(store.bookstore_module_enabled);
    try {
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? { ...s, bookstore_module_enabled: newStatus }
            : s
        )
      );
      const res = await api.toggleStoreBookstore(store.id, newStatus);
      if (res && res.success) {
        alert(
          lang === "tr"
            ? `"${store.name}" mağazası için Kitap Konsepti ${newStatus ? "AKTİF EDİLDİ" : "PASİFE ALINDI"}.`
            : `Bookstore module ${newStatus ? "ACTIVATED" : "DEACTIVATED"} for "${store.name}".`
        );
      }
      fetchData();
    } catch (err: any) {
      alert("İşlem başarısız: " + (err?.message || err));
      fetchData();
    }
  };

  const handleTogglePharmacyPool = async (store: any) => {
    const newStatus = !Boolean(store.pharmacy_pool_enabled);
    try {
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? { ...s, pharmacy_pool_enabled: newStatus, pharmacy_license_enabled: newStatus }
            : s
        )
      );
      const res = await api.toggleStorePharmacyPool(store.id, newStatus);
      if (res && res.success) {
        toast.success(
          lang === "tr"
            ? `"${store.name}" mağazası için Eczacılar Deposu ${newStatus ? "AÇIK" : "KAPALI"} konuma alındı.`
            : `Pharmacy Directory ${newStatus ? "ENABLED" : "DISABLED"} for "${store.name}".`
        );
      } else if (res?.error) {
        toast.error(res.error);
      }
      fetchData();
    } catch (err: any) {
      toast.error("İşlem başarısız: " + (err?.message || err));
      fetchData();
    }
  };

  const handleDeleteStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeToDelete || deletingStore) return;
    setDeletingStore(true);
    setDeleteStoreError(null);
    try {
      const res = await api.deleteStore(storeToDelete.id, deletePassword);
      if (!res || res.error || res.success === false) {
        setDeleteStoreError(
          res?.error ||
            (lang === "tr"
              ? "Şifre hatalı veya mağaza silinemedi."
              : "Incorrect password or store could not be deleted.")
        );
        return;
      }
      setStoreToDelete(null);
      setDeletePassword("");
      setDeleteStoreError(null);
      fetchData();
    } catch (error: any) {
      setDeleteStoreError(
        error?.message ||
          (lang === "tr"
            ? "Şifre hatalı veya mağaza silinemedi."
            : "Incorrect password or store could not be deleted.")
      );
    } finally {
      setDeletingStore(false);
    }
  };

  const handleApproveRegistration = async (id: number) => {
    if (
      !confirm(
        lang === "tr"
          ? "Bu başvuruyu onaylamak ve mağazayı oluşturmak istediğinize emin misiniz?"
          : "Are you sure you want to approve this request and create the store?"
      )
    )
      return;
    try {
      const res = await api.approveRegistration(id);
      if (res.error) throw new Error(res.error);
      alert(
        lang === "tr"
          ? `Mağaza başarıyla oluşturuldu: /dashboard/${res.slug}`
          : `Store created successfully: /dashboard/${res.slug}`
      );
      fetchData();
    } catch (error: any) {
      alert(error.message || "Hata oluştu");
    }
  };

  const handleRejectRegistration = async (id: number) => {
    if (
      !confirm(
        lang === "tr"
          ? "Bu başvuruyu reddetmek istediğinize emin misiniz?"
          : "Are you sure you want to reject this request?"
      )
    )
      return;
    try {
      await api.rejectRegistration(id);
      fetchData();
    } catch {
      alert("Hata oluştu");
    }
  };

  const handleDeleteRegistrationRequest = async (id: number) => {
    if (
      !confirm(
        lang === "tr"
          ? "Bu başvuruyu tamamen silmek istediğinize emin misiniz?"
          : "Are you sure you want to delete this registration request?"
      )
    )
      return;
    try {
      await api.deleteRegistrationRequest(id);
      fetchData();
    } catch {
      alert(
        lang === "tr"
          ? "Silme işlemi sırasında hata oluştu"
          : "Error during deletion"
      );
    }
  };

  const handleDeleteLead = async (id: number) => {
    if (
      !confirm(
        lang === "tr"
          ? "Bu talebi tamamen silmek istediğinize emin misiniz?"
          : "Are you sure you want to delete this lead request?"
      )
    )
      return;
    try {
      await api.deleteLead(id);
      fetchData();
    } catch {
      alert(
        lang === "tr"
          ? "Silme işlemi sırasında hata oluştu"
          : "Error during deletion"
      );
    }
  };

  const handleSelectSegment = (seg: StoreSegmentType) => {
    setStoreSegment(seg);
    if (typeof window !== "undefined") {
      localStorage.setItem("superAdminStoreSegment", seg);
    }
  };

  return {
    leads,
    registrationRequests,
    stores,
    stats,
    supabaseStatus,
    checkingSupabase,
    drive5TBStatus,
    backingUpDrive5TB,
    archivingDrive5TB,
    loading,
    selectedLead,
    setSelectedLead,
    editingStore,
    setEditingStore,
    selectedStore,
    setSelectedStore,
    showAdd,
    setShowAdd,
    storeToDelete,
    setStoreToDelete,
    deletePassword,
    setDeletePassword,
    deletingStore,
    deleteStoreError,
    setDeleteStoreError,
    storeSearchTerm,
    setStoreSearchTerm,
    leadSearchTerm,
    setLeadSearchTerm,
    storeFilter,
    setStoreFilter,
    leadFilter,
    setLeadFilter,
    storeSegment,
    handleSelectSegment,
    activeTab,
    setActiveTab,
    mainScrollRef,
    enrakipsizSettings,
    setEnrakipsizSettings,
    enrakipsizSlides,
    enrakipsizAds,
    loadingEnrakipsiz,
    savingSettings,
    editingSlide,
    setEditingSlide,
    editingAd,
    setEditingAd,
    showSlideModal,
    setShowSlideModal,
    showAdModal,
    setShowAdModal,
    featuredSearchTerm,
    setFeaturedSearchTerm,
    showOnlySponsors,
    setShowOnlySponsors,
    savingFeaturedStoreId,
    newStore,
    setNewStore,
    fetchSupabaseStatus,
    handleConnectDrive5TB,
    handleTriggerDrive5TBBackup,
    handleTriggerDrive5TBArchive,
    handleSaveSettings,
    handleSaveStoreFeatured,
    handleSaveSlide,
    handleSaveAd,
    exportStoresToExcel,
    handleUpdateLead,
    handleAddStore,
    handleUpdateStore,
    handleToggleHotel,
    handleToggleBookstore,
    handleTogglePharmacyPool,
    handleDeleteStore,
    handleApproveRegistration,
    handleRejectRegistration,
    handleDeleteRegistrationRequest,
    handleDeleteLead,
  };
}
