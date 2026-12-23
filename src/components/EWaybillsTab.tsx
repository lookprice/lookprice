import React, { useState, useEffect, useDeferredValue } from "react";
import { 
  Plus, 
  FileDown, 
  Truck, 
  CheckCircle2,
  Sliders,
  Hash,
  ShieldCheck,
  AlertCircle,
  X,
  Check,
  Globe,
  RefreshCw,
  ChevronDown
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import * as XLSX from 'xlsx';
import { formatDateTR, formatFileDateTR } from "../utils/formatUtils";
import { QuickProductModal } from "./dashboard/invoices/sales/QuickProductModal";
import { QuickCariModal } from "./dashboard/invoices/sales/QuickCariModal";

// Modular Components
import { WaybillTable } from "./ewaybills/WaybillTable";
import { WaybillFormModal } from "./ewaybills/WaybillFormModal";
import { WaybillDetailsModal } from "./ewaybills/WaybillDetailsModal";
import { WaybillHtmlModal } from "./ewaybills/WaybillHtmlModal";
import { WaybillConvertModal } from "./ewaybills/WaybillConvertModal";

const INCOTERMS_LIST = [
  { code: "CFR", labelTr: "CFR - Masraflar ve Navlun", labelEn: "CFR - Cost and Freight" },
  { code: "CIF", labelTr: "CIF - Masraflar, Sigorta ve Navlun", labelEn: "CIF - Cost, Insurance and Freight" },
  { code: "CIP", labelTr: "CIP - Taşıma ve Sigorta Ödenmiş Olarak", labelEn: "CIP - Carriage and Insurance Paid To" },
  { code: "CPT", labelTr: "CPT - Taşıma Ödenmiş Olarak", labelEn: "CPT - Carriage Paid To" },
  { code: "DAF", labelTr: "DAF - Sınırda Teslim", labelEn: "DAF - Delivered At Frontier" },
  { code: "DAP", labelTr: "DAP - Belirlenen Yerde Teslim", labelEn: "DAP - Delivered At Place" },
  { code: "DAT", labelTr: "DAT - Terminalde Teslim", labelEn: "DAT - Delivered At Terminal" },
  { code: "DDP", labelTr: "DDP - Gümrük Vergileri Ödenmiş Olarak", labelEn: "DDP - Delivered Duty Paid" },
  { code: "DDU", labelTr: "DDU - Gümrük Resmi Ödenmemiş Olarak Teslim", labelEn: "DDU - Delivered Duty Unpaid" },
  { code: "DEQ", labelTr: "DEQ - Rıhtımda Teslim (Gümrük Vergi ve Harçları Dahil)", labelEn: "DEQ - Delivered Ex Quay" },
  { code: "DES", labelTr: "DES - Gemide Teslim", labelEn: "DES - Delivered Ex Ship" },
  { code: "DPU", labelTr: "DPU - Belirlenen Yerde Boşaltılmış Olarak Teslim", labelEn: "DPU - Delivered at Place Unloaded" },
  { code: "EXW", labelTr: "EXW - İşyerinde Teslim", labelEn: "EXW - Ex Works" },
  { code: "FAS", labelTr: "FAS - Gemi Doğrultusunda Masrafsız", labelEn: "FAS - Free Alongside Ship" },
  { code: "FCA", labelTr: "FCA - Taşıyıcıya Masrafsız", labelEn: "FCA - Free Carrier" },
  { code: "FOB", labelTr: "FOB - Gemide Masrafsız", labelEn: "FOB - Free On Board" }
];

export default function EWaybillsTab({ storeId: propStoreId, lang, api, branding }: any) {
  const isTr = lang === 'tr';
  const storeId = Number(propStoreId || branding?.id || 0) || undefined;

  // Data states
  const [waybills, setWaybills] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // E-Waybill Series & Provider Info
  const [seriesInfo, setSeriesInfo] = useState<any>(null);
  const [showSeriesModal, setShowSeriesModal] = useState(false);
  const [newStartSeq, setNewStartSeq] = useState("");
  const [newPrefix, setNewPrefix] = useState("IRS");
  const [savingSeries, setSavingSeries] = useState(false);
  const [showMobileToolbar, setShowMobileToolbar] = useState(false);

  // Filter/Search states
  const [search, setSearch] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlQ = urlParams.get('q') || urlParams.get('search');
      if (urlQ) return urlQ;
      return localStorage.getItem(`waybills_search_${storeId || 'default'}`) || "";
    } catch {
      return "";
    }
  });
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    try {
      if (search) {
        localStorage.setItem(`waybills_search_${storeId || 'default'}`, search);
      } else {
        localStorage.removeItem(`waybills_search_${storeId || 'default'}`);
      }
    } catch {}
  }, [search, storeId]);

  // Selection states (for bulk invoice conversion)
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // UI Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);

  // HTML Viewer
  const [previewContent, setPreviewContent] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [selectedWaybill, setSelectedWaybill] = useState<any>(null);

  // Invoice Conversion settings
  const [convertForm, setConvertForm] = useState({
    invoiceProfile: "TICARIFATURA",
    giInvoiceType: "SATIS",
    paymentMethod: "cash",
    notes: "",
    currency: "TRY"
  });

  // Waybill Form States
  const [formId, setFormId] = useState<number | null>(null);
  const [companyId, setCompanyId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [waybillDate, setWaybillDate] = useState(new Date().toISOString().split('T')[0]);
  const [waybillTime, setWaybillTime] = useState("12:00:00");
  const [actualDate, setActualDate] = useState(new Date().toISOString().split('T')[0]);
  const [actualTime, setActualTime] = useState("12:00:00");
  const [prefix, setPrefix] = useState("IRS");
  const [scenario, setScenario] = useState("TEMEL IRSALİYE");
  const [waybillType, setWaybillType] = useState("SEVK");
  const [driverName, setDriverName] = useState("");
  const [driverSurname, setDriverSurname] = useState("");
  const [driverVkn, setDriverVkn] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [trailerPlate, setTrailerPlate] = useState("");
  const [notes, setNotes] = useState("");
  const [currency, setCurrency] = useState("TRY");
  const [exchangeRate, setExchangeRate] = useState("1");
  const [items, setItems] = useState<any[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const [drivers, setDrivers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);

  const [isCargoShipment, setIsCargoShipment] = useState(false);
  const [deliveryTerm, setDeliveryTerm] = useState("CFR");
  const [transportMode, setTransportMode] = useState("1");
  const [cargoCarrier, setCargoCarrier] = useState("Aras Kargo");
  const [carrierVkn, setCarrierVkn] = useState("");
  const [cargoNo, setCargoNo] = useState("");

  const [orderNumber, setOrderNumber] = useState("");
  const [orderDate, setOrderDate] = useState("");
  const [matbuNumber, setMatbuNumber] = useState("");
  const [matbuDate, setMatbuDate] = useState("");
  const [driverPhone, setDriverPhone] = useState("");

  const getStoreDefaultTaxRate = () => {
    const raw = branding?.default_tax_rate ?? branding?.branding?.default_tax_rate;
    if (raw !== undefined && raw !== null && String(raw).trim() !== "" && !isNaN(Number(raw))) {
      return String(Number(raw));
    }
    return "20";
  };
  const [showProductDropdown, setShowProductDropdown] = useState<number | null>(null);
  const [showQuickProductModal, setShowQuickProductModal] = useState(false);
  const [quickProductRowIdx, setQuickProductRowIdx] = useState<number | null>(null);
  const [quickProductForm, setQuickProductForm] = useState<any>(() => ({
    name: "", category: "", sub_category: "", barcode: "", tax_rate: getStoreDefaultTaxRate(), price: "", currency: branding?.default_currency || "TRY"
  }));
  const handleOpenQuickProductForWaybill = (open: boolean) => {
    if (open) {
      const rowName = quickProductRowIdx !== null ? String(items[quickProductRowIdx]?.product_name || "").trim() : "";
      const isBarcode = /^\d{8,14}$/.test(rowName);
      setQuickProductForm({
        name: rowName,
        category: "",
        sub_category: "",
        barcode: isBarcode ? rowName : "",
        tax_rate: getStoreDefaultTaxRate(),
        price: "",
        currency: currency || branding?.default_currency || "TRY"
      });
    } else {
      setQuickProductForm({
        name: "", category: "", sub_category: "", barcode: "", tax_rate: getStoreDefaultTaxRate(), price: "", currency: currency || branding?.default_currency || "TRY"
      });
    }
    setShowQuickProductModal(open);
  };

  useEffect(() => {
    if (!showQuickProductModal) return;
    const rowName = quickProductRowIdx !== null ? String(items[quickProductRowIdx]?.product_name || "").trim() : "";
    const isBarcode = /^\d{8,14}$/.test(rowName);
    setQuickProductForm((prev: any) => ({
      ...prev,
      name: rowName,
      barcode: isBarcode ? rowName : "",
      tax_rate: getStoreDefaultTaxRate(),
      price: "",
      currency: currency || branding?.default_currency || "TRY"
    }));
  }, [showQuickProductModal, quickProductRowIdx]);

  const [customerSearch, setCustomerSearch] = useState("");
  const [showQuickCariModal, setShowQuickCariModal] = useState(false);
  const [quickCariSearchInitial, setQuickCariSearchInitial] = useState("");

  const fetchWaybillsOnly = async () => {
    const activeStoreId = Number(storeId || branding?.id || 0);
    if (!activeStoreId || isNaN(activeStoreId) || activeStoreId <= 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const statusParam = statusFilter === "all" ? "" : encodeURIComponent(statusFilter);
      const searchParam = encodeURIComponent(deferredSearch || "");

      const [waybillRes, sRes] = await Promise.all([
        fetch(`/api/independent-waybills?storeId=${activeStoreId}&search=${searchParam}&status=${statusParam}`, {
          headers,
        }),
        fetch(`/api/independent-waybills/series-info?storeId=${activeStoreId}`, {
          headers,
        }).catch(() => null),
      ]);

      if (waybillRes.ok) {
        const rows = await waybillRes.json();
        setWaybills(Array.isArray(rows) ? rows : []);
      } else {
        setWaybills([]);
      }

      if (sRes && sRes.ok) {
        const sData = await sRes.json();
        setSeriesInfo(sData);
        setNewStartSeq(String(sData.startSequence || ""));
        setNewPrefix(sData.prefix || "IRS");
      }
    } catch (err) {
      toast.error(isTr ? "İrsaliyeler yüklenirken bir hata oluştu." : "Error loading waybills.");
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxiliaryFormData = async () => {
    const activeStoreId = Number(storeId || branding?.id || 0);
    if (!activeStoreId || isNaN(activeStoreId) || activeStoreId <= 0) return;

    Promise.allSettled([
      api.getCompanies(false, activeStoreId),
      api.getCustomers(activeStoreId),
      api.getProducts("", activeStoreId),
      api.getDrivers(activeStoreId),
      api.getVehicles(activeStoreId),
    ]).then(([compRes, custRes, prodRes, drvRes, vehRes]) => {
      if (compRes.status === "fulfilled" && Array.isArray(compRes.value)) setCompanies(compRes.value);
      if (custRes.status === "fulfilled" && Array.isArray(custRes.value)) setCustomers(custRes.value);
      if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value)) setProducts(prodRes.value);
      if (drvRes.status === "fulfilled" && Array.isArray(drvRes.value)) setDrivers(drvRes.value);
      if (vehRes.status === "fulfilled" && Array.isArray(vehRes.value)) setVehicles(vehRes.value);
    });
  };

  const fetchData = async () => {
    await fetchWaybillsOnly();
  };

  const handleSaveSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeStoreId = Number(storeId || branding?.id || 0);
    if (!activeStoreId) return;
    setSavingSeries(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/independent-waybills/series-info", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ storeId: activeStoreId, startSequence: newStartSeq, prefix: newPrefix })
      });
      if (res.ok) {
        toast.success(isTr ? "E-İrsaliye seri ve sayaç bilgisi başarıyla güncellendi." : "Series settings updated.");
        setShowSeriesModal(false);
        fetchWaybillsOnly();
      } else {
        const d = await res.json();
        toast.error(d.error || "Update failed.");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingSeries(false);
    }
  };

  useEffect(() => {
    const activeStoreId = Number(storeId || branding?.id || 0);
    if (activeStoreId > 0) {
      fetchWaybillsOnly();
    }
  }, [storeId, branding?.id, deferredSearch, statusFilter]);

  useEffect(() => {
    const activeStoreId = Number(storeId || branding?.id || 0);
    if (activeStoreId > 0) {
      fetchAuxiliaryFormData();
    }
  }, [storeId, branding?.id]);

  const handleOpenCreateNew = () => {
    setFormId(null); setCompanyId(""); setCustomerId(""); setCustomerSearch("");
    setWaybillDate(new Date().toISOString().split('T')[0]);
    setWaybillTime(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
    setActualDate(new Date().toISOString().split('T')[0]);
    setActualTime(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
    setPrefix("IRS"); setScenario("TEMEL IRSALİYE"); setWaybillType("SEVK");
    setDriverName(""); setDriverSurname(""); setDriverVkn(""); setPlateNumber(""); setTrailerPlate("");
    setNotes(""); setCurrency(branding?.default_currency || "TRY"); setExchangeRate("1"); setDeliveryAddress("");
    setIsCargoShipment(false); setDeliveryTerm("CFR"); setTransportMode("1"); setCargoCarrier("Aras Kargo"); setCargoNo("");
    setOrderNumber(""); setOrderDate(""); setMatbuNumber(""); setMatbuDate(""); setCarrierVkn(""); setDriverPhone("");
    setItems([{ tempId: Date.now(), product_id: "", product_name: "", barcode: "", quantity: 1, unit_code: "Adet", unit_price: 0, tax_rate: 20 }]);
    setShowFormModal(true);
  };

  const handleOpenEdit = async (waybill: any) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/independent-waybills/${waybill.id}?storeId=${storeId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      setFormId(data.id);
      const cId = data.company_id ? String(data.company_id) : "";
      const cuId = data.customer_id ? String(data.customer_id) : "";
      setCompanyId(cId); setCustomerId(cuId);
      let initialSearch = "";
      if (cId) {
        const c = companies.find(x => String(x.id) === cId);
        if (c) initialSearch = c.title || c.name || "";
      } else if (cuId) {
        const cu = customers.find(x => String(x.id) === cuId);
        if (cu) initialSearch = `${cu.name || ""} ${cu.surname || ""}`.trim();
      }
      setCustomerSearch(initialSearch);
      setWaybillDate(new Date(data.waybill_date).toISOString().split('T')[0]);
      setWaybillTime(data.waybill_time || "12:00:00");
      setActualDate(new Date(data.actual_date).toISOString().split('T')[0]);
      setActualTime(data.actual_time || "12:00:00");
      setPrefix(data.prefix || "IRS"); setScenario(data.scenario || "TEMEL IRSALİYE"); setWaybillType(data.waybill_type || "SEVK");
      setDriverName(data.driver_name || ""); setDriverSurname(data.driver_surname || ""); setDriverVkn(data.driver_vkn || "");
      setPlateNumber(data.plate_number || ""); setTrailerPlate(data.trailer_plate || ""); setNotes(data.notes || "");
      setCurrency(data.currency || "TRY"); setExchangeRate(String(data.exchange_rate || 1)); setDeliveryAddress(data.delivery_address || "");
      setIsCargoShipment(!!data.is_cargo_shipment); setDeliveryTerm(data.delivery_term || "CFR");
      setTransportMode(data.transport_mode || "1"); setCargoCarrier(data.carrier_name || "Aras Kargo"); setCargoNo(data.tracking_number || "");
      setOrderNumber(data.order_number || ""); setOrderDate(data.order_date ? new Date(data.order_date).toISOString().split('T')[0] : "");
      setMatbuNumber(data.matbu_number || ""); setMatbuDate(data.matbu_date ? new Date(data.matbu_date).toISOString().split('T')[0] : "");
      setCarrierVkn(data.carrier_vkn || ""); setDriverPhone(data.driver_phone || "");
      const lItems = (data.items || []).map((i: any) => ({ ...i, tempId: i.id }));
      setItems(lItems.length > 0 ? lItems : [{ tempId: Date.now(), product_id: "", product_name: "", barcode: "", quantity: 1, unit_code: "Adet", unit_price: 0, tax_rate: 20 }]);
      setShowFormModal(true);
    } catch (err: any) { toast.error(isTr ? "İrsaliye detayları alınamadı" : "Error reading details"); }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(isTr ? "Bu irsaliyi silmek istediğinizden emin misiniz?" : "Are you sure?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/independent-waybills/${id}?storeId=${storeId}`, {
        method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) { toast.success(isTr ? "İrsaliye silindi." : "Deleted."); fetchData(); setSelectedIds(prev => prev.filter(x => x !== id)); }
    } catch (err: any) { toast.error(err.message); }
  };

  const handleSaveWaybill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId && !customerId) { toast.error(isTr ? "Alıcı seçin." : "Select receiver."); return; }
    if (!isCargoShipment && !plateNumber.trim()) { toast.error(isTr ? "Plaka zorunludur." : "Plate is mandatory."); return; }
    const cleaned = items.filter(it => it.product_name.trim());
    if (cleaned.length === 0) { toast.error(isTr ? "Ürün ekleyin." : "Add items."); return; }
    const payload = {
      storeId: Number(storeId), company_id: companyId ? Number(companyId) : null, customer_id: customerId ? Number(customerId) : null,
      waybill_date: waybillDate, waybill_time: waybillTime, actual_date: actualDate, actual_time: actualTime,
      prefix, scenario, waybill_type: waybillType, driver_name: isCargoShipment ? "" : driverName, driver_surname: isCargoShipment ? "" : driverSurname,
      driver_vkn: isCargoShipment ? "" : driverVkn, plate_number: isCargoShipment ? "" : plateNumber, trailer_plate: isCargoShipment ? "" : trailerPlate,
      notes, currency, exchange_rate: Number(exchangeRate) || 1, delivery_address: deliveryAddress, items: cleaned,
      delivery_term: isCargoShipment ? deliveryTerm : null, transport_mode: isCargoShipment ? transportMode : null,
      carrier_name: isCargoShipment ? cargoCarrier : null, tracking_number: isCargoShipment ? cargoNo : null, is_cargo_shipment: isCargoShipment,
      order_number: orderNumber, order_date: orderDate || null, matbu_number: matbuNumber, matbu_date: matbuDate || null,
      carrier_vkn: isCargoShipment ? carrierVkn : null, driver_phone: isCargoShipment ? "" : driverPhone
    };
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(formId ? `/api/independent-waybills/${formId}` : '/api/independent-waybills', {
        method: formId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload)
      });
      if (res.ok) { toast.success(isTr ? "Kaydedildi." : "Saved."); setShowFormModal(false); fetchData(); }
      else { const d = await res.json(); toast.error(d.error || "Save failed."); }
    } catch (err: any) { toast.error(err.message); }
  };

  const handleSendToMysoft = async (id: number) => {
    const lid = toast.loading(isTr ? "İletiliyor..." : "Transmitting...");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/independent-waybills/${id}/send?storeId=${storeId}`, {
        method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) { toast.success(isTr ? "İletildi!" : "Sent!", { id: lid }); fetchData(); }
      else { const d = await res.json(); toast.error(d.error || "Failed.", { id: lid }); }
    } catch (err: any) { toast.error(err.message, { id: lid }); }
  };

  const handleCheckStatus = async (id: number) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/independent-waybills/${id}/status?storeId=${storeId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const d = await res.json();
      if (res.ok) { toast.success(`${isTr ? 'Durum' : 'Status'}: ${d.message || d.status}`); fetchData(); }
    } catch (err: any) { toast.error(err.message); }
  };

  const handleCheckSchema = async (id: number) => {
    const lid = toast.loading(isTr ? "Şema/Şematron kontrolü yapılıyor..." : "Checking schema/schematron...");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/independent-waybills/${id}/control?storeId=${storeId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const d = await res.json();
      if (res.ok && d.isSuccess) {
        toast.success(d.message || (isTr ? "Kontrol başarılı!" : "Validation successful!"), { id: lid });
      } else {
        toast.error(d.message || (isTr ? "Kontrol başarısız." : "Validation failed."), { id: lid });
      }
    } catch (err: any) {
      toast.error(err.message, { id: lid });
    }
  };

  const handlePrintView = async (waybill: any) => {
    setSelectedWaybill(waybill); setPreviewLoading(true); setPreviewContent(""); setShowHtmlModal(true);
    try {
      const token = localStorage.getItem("token");
      const statusLower = (waybill.status || "").toLowerCase();
      const isDraft = statusLower === 'draft' || statusLower === 'error' || !waybill.ettn;
      const endpoint = isDraft ? 'preview-html' : 'html';
      const res = await fetch(`/api/independent-waybills/${waybill.id}/${endpoint}?storeId=${storeId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const html = await res.text();
        setPreviewContent(html);
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || (isTr ? "Görsel yüklenemedi." : "Failed to load preview."));
      }
    } catch (err: any) { toast.error(err.message); setShowHtmlModal(false); } finally { setPreviewLoading(false); }
  };

  const handleViewDetails = async (waybill: any) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/independent-waybills/${waybill.id}?storeId=${storeId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) { setSelectedWaybill(await res.json()); setShowDetailsModal(true); }
    } catch (err: any) { toast.error(err.message); }
  };

  const handleAddItemRow = () => setItems(prev => [...prev, { tempId: Date.now(), product_id: "", product_name: "", barcode: "", quantity: 1, unit_code: "Adet", unit_price: 0, tax_rate: 20 }]);
  const handleRemoveItemRow = (idx: number) => { if (items.length > 1) setItems(prev => prev.filter((_, i) => i !== idx)); };
  const handleUpdateItem = (idx: number, key: string, value: any) => setItems(prev => { const c = [...prev]; c[idx] = { ...c[idx], [key]: value }; return c; });
  const selectProductForLine = (idx: number, p: any) => {
    setItems(prev => {
      const c = [...prev];
      c[idx] = { ...c[idx], product_id: String(p.id), product_name: p.name, barcode: p.barcode || "", unit_price: Number(p.price) || 0, unit_code: p.unit_code || "Adet" };
      return c;
    });
    setShowProductDropdown(null);
  };

  const handleQuickProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rawTax = quickProductForm.tax_rate;
      const tax =
        rawTax !== undefined && rawTax !== null && String(rawTax).trim() !== "" && !isNaN(Number(rawTax))
          ? Number(rawTax)
          : Number(getStoreDefaultTaxRate());
      const n = await api.addProduct({
        ...quickProductForm,
        name: String(quickProductForm.name || "").trim(),
        price: String(quickProductForm.price || "").replace(",", "."),
        tax_rate: tax,
        stock_quantity: 0,
        status: 'active'
      }, storeId);
      if (!n || n.error || !n.id) {
        throw new Error(n?.error || (isTr ? "Ürün kaydedilemedi." : "Failed to save product."));
      }
      setProducts(prev => [...prev, n]);
      if (quickProductRowIdx !== null) selectProductForLine(quickProductRowIdx, n);
      else handleAddItemRow();
      toast.success(isTr ? "Ürün kaydedildi." : "Product saved.");
      handleOpenQuickProductForWaybill(false);
      setQuickProductRowIdx(null);
    } catch (err: any) { toast.error(err?.message || "Error"); }
  };

  const handleQuickCariSubmit = async (data: any) => {
    try {
      if (data.type === 'company') {
        const n = await api.addCompany({ title: data.title, phone: data.phone, email: data.email, tax_office: data.tax_office, tax_number: data.tax_number, currency: data.currency, address: data.address, status: 'active' }, storeId);
        if (!n || n.error || !n.id) throw new Error(n?.error || (isTr ? "Cari kaydedilemedi" : "Failed to save company"));
        setCompanies(prev => [...prev, n]); setCompanyId(String(n.id)); setCustomerId(""); setCustomerSearch(n.title || "");
        if (n.address) setDeliveryAddress(n.address);
      } else {
        const n = await api.addCustomer({ name: data.title, phone: data.phone, email: data.email, currency: data.currency, address: data.address, status: 'active' }, storeId);
        if (!n || n.error || !n.id) throw new Error(n?.error || (isTr ? "Müşteri kaydedilemedi" : "Failed to save customer"));
        setCustomers(prev => [...prev, n]); setCustomerId(String(n.id)); setCompanyId(""); setCustomerSearch(n.name || "");
        if (n.address) setDeliveryAddress(n.address);
      }
      setShowQuickCariModal(false); toast.success(isTr ? "Kaydedildi" : "Saved");
    } catch (err: any) { toast.error(err.message); }
  };

  const handleSaveAlternativeAddress = async (newAddress: string) => {
    if (!newAddress.trim()) return;
    try {
      const token = localStorage.getItem("token");
      if (companyId) {
        const comp = companies.find(c => String(c.id) === String(companyId));
        if (!comp) return;
        const res = await fetch(`/api/companies/${companyId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ ...comp, storeId: Number(storeId), delivery_address: newAddress.trim() })
        });
        if (res.ok) {
          setCompanies(prev => prev.map(c => String(c.id) === String(companyId) ? { ...c, delivery_address: newAddress.trim() } : c));
          toast.success(isTr ? "Alternatif sevk adresi cari kartına kaydedildi." : "Alternative shipment address saved to account.");
        }
      } else if (customerId) {
        const cust = customers.find(c => String(c.id) === String(customerId));
        if (!cust) return;
        const res = await fetch(`/api/customers/${customerId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ ...cust, storeId: Number(storeId), address: newAddress.trim() })
        });
        if (res.ok) {
          setCustomers(prev => prev.map(c => String(c.id) === String(customerId) ? { ...c, address: newAddress.trim() } : c));
          toast.success(isTr ? "Sevk adresi müşteri kartına kaydedildi." : "Shipment address saved to customer.");
        }
      }
    } catch (err: any) {
      toast.error(err.message || (isTr ? "Adres kaydedilemedi." : "Failed to save address."));
    }
  };

  const handleBulkConversionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    const lid = toast.loading(isTr ? "Dönüştürülüyor..." : "Converting...");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/independent-waybills/convert-to-invoice", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ storeId: Number(storeId), waybillIds: selectedIds, ...convertForm })
      });
      const d = await res.json();
      if (res.ok) { toast.success(isTr ? `Fatura #${d.invoiceNumber} oluşturuldu!` : `Bill #${d.invoiceNumber} created!`, { id: lid }); setShowConvertModal(false); setSelectedIds([]); fetchData(); }
      else toast.error(d.error || "Failed", { id: lid });
    } catch (err: any) { toast.error(err.message, { id: lid }); }
  };

  const handleExportExcel = () => {
    const clean = waybills.map(w => ({
      ID: w.id,
      [isTr ? "No" : "No"]: w.waybill_number,
      [isTr ? "Tarih" : "Date"]: formatDateTR(w.waybill_date),
      [isTr ? "Alıcı" : "Receiver"]: w.company_title || w.company_name || `${w.customer_name || ''} ${w.customer_surname || ''}`,
      [isTr ? "Plaka" : "Plate"]: w.plate_number,
      [isTr ? "Durum" : "Status"]: w.status
    }));
    const ws = XLSX.utils.json_to_sheet(clean);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "e-İrsaliyeler");
    XLSX.writeFile(wb, `E_Irsaliyeler_${formatFileDateTR()}.xlsx`);
  };

  return (
    <div className="space-y-3">
      <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <Truck className="h-5 w-5 text-indigo-600 shrink-0" />
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap">
              {isTr ? "E-İrsaliye" : "E-Waybill"}
            </h1>
          </div>

          {/* Mobile Collapsible Toggle Button (Default Hidden) */}
          <button
            type="button"
            onClick={() => setShowMobileToolbar(!showMobileToolbar)}
            className={`md:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer select-none ${
              showMobileToolbar
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>{isTr ? "Seri & İşlemler" : "Series & Actions"}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${showMobileToolbar ? 'rotate-180 text-indigo-600' : ''}`} />
          </button>

          {/* Desktop Single-Row Series & Action Bar */}
          <div className="hidden md:flex items-center gap-2 flex-nowrap overflow-x-auto no-scrollbar ml-auto">
            <div className="bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl text-xs flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">{isTr ? "Seri & Yıl" : "Series"}</span>
              <span className="font-mono font-semibold text-slate-800">{seriesInfo?.prefix || 'IRS'} • {seriesInfo?.year || '2026'}</span>
            </div>

            <div className="bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl text-xs flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">{isTr ? "Son Kesilen İrsaliye" : "Last Issued"}</span>
              <span className="font-mono font-medium text-slate-700">{seriesInfo?.lastNumber || "-"}</span>
            </div>

            <div className="bg-indigo-50/70 border border-indigo-200 px-2.5 py-1 rounded-xl text-xs flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] text-indigo-500 uppercase tracking-wider font-medium">{isTr ? "Sıradaki Otomatik No" : "Next No"}</span>
              <span className="font-mono font-bold text-indigo-700">{seriesInfo?.nextNumber || "-"}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowSeriesModal(true)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap"
              title={isTr ? "E-İrsaliye Seri ve Sayaç Ayarları" : "Configure Series Counter"}
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{isTr ? "Seri / Sayaç Ayarla" : "Configure Series"}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreateNew}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition flex items-center justify-center gap-1.5 text-xs shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>{isTr ? "Yeni" : "New"}</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              title={isTr ? "Excel Çıktısı" : "Export Excel"}
              className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition flex items-center justify-center cursor-pointer shrink-0"
            >
              <FileDown className="h-4 w-4 text-emerald-600" />
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Single-Row Toolbar (Default Hidden) */}
        <AnimatePresence>
          {showMobileToolbar && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden"
            >
              <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap">
                <div className="bg-slate-50 border border-slate-200 px-2 py-1 rounded-xl text-[11px] flex items-center gap-1 shrink-0">
                  <span className="text-[9px] text-slate-400 uppercase font-medium">{isTr ? "Seri:" : "Series:"}</span>
                  <span className="font-mono font-semibold text-slate-800">{seriesInfo?.prefix || 'IRS'}•{seriesInfo?.year || '2026'}</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 px-2 py-1 rounded-xl text-[11px] flex items-center gap-1 shrink-0">
                  <span className="text-[9px] text-slate-400 uppercase font-medium">{isTr ? "Son:" : "Last:"}</span>
                  <span className="font-mono font-medium text-slate-700">{seriesInfo?.lastNumber || "-"}</span>
                </div>

                <div className="bg-indigo-50/70 border border-indigo-200 px-2 py-1 rounded-xl text-[11px] flex items-center gap-1 shrink-0">
                  <span className="text-[9px] text-indigo-500 uppercase font-medium">{isTr ? "Sıradaki:" : "Next:"}</span>
                  <span className="font-mono font-bold text-indigo-700">{seriesInfo?.nextNumber || "-"}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSeriesModal(true)}
                  className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition flex items-center gap-1 text-[11px] font-medium cursor-pointer shrink-0 whitespace-nowrap"
                  title={isTr ? "E-İrsaliye Seri ve Sayaç Ayarları" : "Configure Series Counter"}
                >
                  <Sliders className="w-3 h-3 text-indigo-600 shrink-0" />
                  <span>{isTr ? "Seri / Sayaç Ayarla" : "Series"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenCreateNew}
                  className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition flex items-center justify-center gap-1 text-[11px] shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>{isTr ? "Yeni" : "New"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  title={isTr ? "Excel Çıktısı" : "Export Excel"}
                  className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition flex items-center justify-center cursor-pointer shrink-0"
                >
                  <FileDown className="h-3.5 w-3.5 text-emerald-600" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {selectedIds.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600"><Plus className="h-5 w-5" /></div>
            <div>
              <h3 className="text-sm font-semibold text-indigo-900">{isTr ? `${selectedIds.length} İrsaliye Seçildi` : `${selectedIds.length} Selected`}</h3>
              <p className="text-xs text-indigo-700">{isTr ? "Seçtiğiniz irsaliyeleri faturaya dönüştürebilirsiniz." : "Convert selected waybills to invoice."}</p>
            </div>
          </div>
          <button onClick={() => { setConvertForm(p => ({ ...p, notes: isTr ? "Seçilen sevk irsaliyelerinden otomatik birleştirilmiştir." : "Automatically consolidated." })); setShowConvertModal(true); }} className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="h-4 w-4" /> {isTr ? "Birleştirip Faturaya Dönüştür" : "Consolidate to Bill"}
          </button>
        </motion.div>
      )}

      <WaybillTable
        isTr={isTr} waybills={waybills} loading={loading} search={search} setSearch={setSearch}
        statusFilter={statusFilter} setStatusFilter={setStatusFilter} selectedIds={selectedIds}
        toggleSelectAll={() => { const un = waybills.filter(w => !w.is_invoiced); setSelectedIds(selectedIds.length === un.length ? [] : un.map(w => w.id)); }}
        toggleSelectId={(id) => setSelectedIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])}
        handleCheckStatus={handleCheckStatus} handleSendToMysoft={handleSendToMysoft}
        handleCheckSchema={handleCheckSchema}
        handlePrintView={handlePrintView} handleOpenEdit={handleOpenEdit}
        handleViewDetails={handleViewDetails} handleDelete={handleDelete}
      />

      <AnimatePresence>
        {showFormModal && (
          <WaybillFormModal
            isOpen={showFormModal} onClose={() => setShowFormModal(false)} isTr={isTr} formId={formId}
            companies={companies} customers={customers} products={products} drivers={drivers} vehicles={vehicles}
            companyId={companyId} setCompanyId={setCompanyId} customerId={customerId} setCustomerId={setCustomerId}
            customerSearch={customerSearch} setCustomerSearch={setCustomerSearch} waybillDate={waybillDate}
            setWaybillDate={setWaybillDate} waybillTime={waybillTime} setWaybillTime={setWaybillTime}
            actualDate={actualDate} setActualDate={setActualDate} actualTime={actualTime} setActualTime={setActualTime}
            prefix={prefix} setPrefix={setPrefix} scenario={scenario} setScenario={setScenario}
            waybillType={waybillType} setWaybillType={setWaybillType} driverName={driverName} setDriverName={setDriverName}
            driverSurname={driverSurname} setDriverSurname={setDriverSurname} driverVkn={driverVkn} setDriverVkn={setDriverVkn}
            plateNumber={plateNumber} setPlateNumber={setPlateNumber} trailerPlate={trailerPlate} setTrailerPlate={setTrailerPlate}
            notes={notes} setNotes={setNotes} currency={currency} setCurrency={setCurrency}
            exchangeRate={exchangeRate} setExchangeRate={setExchangeRate} deliveryAddress={deliveryAddress}
            setDeliveryAddress={setDeliveryAddress} isCargoShipment={isCargoShipment} setIsCargoShipment={setIsCargoShipment}
            deliveryTerm={deliveryTerm} setDeliveryTerm={setDeliveryTerm} transportMode={transportMode}
            setTransportMode={setTransportMode} cargoCarrier={cargoCarrier} setCargoCarrier={setCargoCarrier}
            carrierVkn={carrierVkn} setCarrierVkn={setCarrierVkn}
            cargoNo={cargoNo} setCargoNo={setCargoNo} items={items} handleUpdateItem={handleUpdateItem}
            handleAddItemRow={handleAddItemRow} handleRemoveItemRow={handleRemoveItemRow}
            selectProductForLine={selectProductForLine} showProductDropdown={showProductDropdown}
            setShowProductDropdown={setShowProductDropdown} handleSaveWaybill={handleSaveWaybill}
            setShowQuickProductModal={handleOpenQuickProductForWaybill} setQuickProductRowIdx={setQuickProductRowIdx}
            setShowQuickCariModal={setShowQuickCariModal} setQuickCariSearchInitial={setQuickCariSearchInitial}
            orderNumber={orderNumber} setOrderNumber={setOrderNumber} orderDate={orderDate} setOrderDate={setOrderDate}
            matbuNumber={matbuNumber} setMatbuNumber={setMatbuNumber} matbuDate={matbuDate} setMatbuDate={setMatbuDate}
            driverPhone={driverPhone} setDriverPhone={setDriverPhone}
            onSaveAlternativeAddress={handleSaveAlternativeAddress}
            INCOTERMS_LIST={INCOTERMS_LIST}
            seriesInfo={seriesInfo}
          />
        )}
      </AnimatePresence>

      {/* E-İRSALİYE SERİ & SAYAÇ AYARLAMA MODALI */}
      {showSeriesModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-100">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                {isTr ? "E-İrsaliye Seri & Sayaç Ayarı" : "E-Waybill Series & Counter"}
              </h3>
              <button onClick={() => setShowSeriesModal(false)} className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSeries} className="p-4 space-y-3.5 text-xs">
              <div className="bg-indigo-50/70 border border-indigo-100 p-3 rounded-xl text-indigo-900 text-[11px] leading-relaxed">
                {isTr ? "MySoft portalı üzerinden doğrudan düzenlenmiş son irsaliye sayacını girerek sistemin kaldığı yerden ardışık devam etmesini sağlayabilirsiniz (Örn: 37 girildiğinde bir sonraki irsaliye IRS2026000000038 olacaktır)." : "Specify the last sequence issued directly on the integrator portal so subsequent waybills continue seamlessly."}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider block">
                  {isTr ? "Seri Ön Eki (3 Harf)" : "Prefix (3 Chars)"}
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={newPrefix}
                  onChange={(e) => setNewPrefix(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono font-bold uppercase text-xs outline-none focus:border-indigo-500"
                  placeholder="IRS"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider block">
                  {isTr ? "Son Düzenlenen İrsaliye Sayacı / Başlangıç Numarası" : "Last Issued Counter"}
                </label>
                <input
                  type="number"
                  min="0"
                  value={newStartSeq}
                  onChange={(e) => setNewStartSeq(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs outline-none focus:border-indigo-500"
                  placeholder="37"
                />
                <span className="text-[10px] text-slate-400 block">
                  {isTr ? `Sıradaki atanacak numara: ${newPrefix}${new Date().getFullYear()}${(Number(newStartSeq || 0) + 1).toString().padStart(9, '0')}` : ""}
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSeriesModal(false)}
                  className="px-4 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  {isTr ? "Vazgeç" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={savingSeries}
                  className="px-5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium cursor-pointer flex items-center gap-1.5"
                >
                  {savingSeries ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  {isTr ? "Kaydet & Uygula" : "Save"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <WaybillDetailsModal isOpen={showDetailsModal} onClose={() => setShowDetailsModal(false)} isTr={isTr} selectedWaybill={selectedWaybill} />
      <WaybillHtmlModal isOpen={showHtmlModal} onClose={() => setShowHtmlModal(false)} isTr={isTr} selectedWaybill={selectedWaybill} previewLoading={previewLoading} previewContent={previewContent} />
      <WaybillConvertModal isOpen={showConvertModal} onClose={() => setShowConvertModal(false)} isTr={isTr} selectedIds={selectedIds} convertForm={convertForm} setConvertForm={setConvertForm} handleBulkConversionSubmit={handleBulkConversionSubmit} />

      <QuickProductModal 
        isOpen={showQuickProductModal} onClose={() => { handleOpenQuickProductForWaybill(false); setQuickProductRowIdx(null); }}
        isTr={isTr} products={products} branding={branding} quickProductForm={quickProductForm} setQuickProductForm={setQuickProductForm} handleQuickProductSubmit={handleQuickProductSubmit}
      />

      <QuickCariModal isOpen={showQuickCariModal} onClose={() => setShowQuickCariModal(false)} isTr={isTr} initialValue={quickCariSearchInitial} onSubmit={handleQuickCariSubmit} />
    </div>
  );
}
