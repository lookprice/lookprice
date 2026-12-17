import React, { useState, useEffect, useRef } from "react";
import { api } from "../../services/api";
import { formatDateTR } from "../../utils/formatUtils";
import {
  Wrench,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  FileText,
  Loader2,
  Download,
  Camera,
} from "lucide-react";
import { translations } from "../../translations";
import { useLanguage } from "../../contexts/LanguageContext";
import { Product } from "../../types";
import {
  ServiceItem,
  ServiceRecord,
  getServiceStatusColor,
  exportServiceRecordsToExcel,
  downloadServiceRecordPdf,
} from "./service/serviceTypesAndPdf";
import { ServiceEditModal } from "./service/ServiceEditModal";
import { ServiceDetailsAndQuickModals } from "./service/ServiceDetailsAndQuickModals";

export const ServiceTab: React.FC<{
  storeId?: number;
  isViewer?: boolean;
  products: Product[];
  role?: string;
  onTabChange: (tab: string) => void;
}> = ({ storeId, isViewer, products, onTabChange }) => {
  const { lang } = useLanguage();
  const isTr = lang === "tr";
  const t = translations[lang].dashboard;
  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Partial<ServiceRecord> | null>(null);
  const [serviceItems, setServiceItems] = useState<ServiceItem[]>([]);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showConversionModal, setShowConversionModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [selectedRecord, setSelectedRecord] = useState<ServiceRecord | null>(null);
  const [page, setPage] = useState(1);
  const [storeInfo, setStoreInfo] = useState<any>(null);
  const itemsPerPage = 15;
  const [isSubmittingQuickCustomer, setIsSubmittingQuickCustomer] = useState(false);
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [quickCustomerForm, setQuickCustomerForm] = useState({ name: "", phone: "" });

  const [isSubmittingQuickProduct, setIsSubmittingQuickProduct] = useState(false);
  const [showQuickProductModal, setShowQuickProductModal] = useState(false);
  const [quickProductForm, setQuickProductForm] = useState({
    name: "",
    price: "",
    tax_rate: "20",
    category: "",
    sub_category: "",
    type: "part",
    index: 0,
  });

  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchStoreInfo = async () => {
      try {
        const info = await api.getBranding(storeId);
        setStoreInfo(info);
      } catch (err) {
        console.error("Error fetching store info:", err);
      }
    };
    fetchStoreInfo();
  }, [storeId]);

  const fetchCustomersAndCompanies = async () => {
    try {
      const [custRes, compRes] = await Promise.all([
        api.getCustomers(storeId),
        api.getCompanies(true, storeId),
      ]);
      setCustomers(Array.isArray(custRes) ? custRes : []);
      setCompanies(Array.isArray(compRes) ? compRes : []);
    } catch (err) {
      console.error("Error fetching customers/companies:", err);
      setCustomers([]);
      setCompanies([]);
    }
  };

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await api.getServiceRecords(storeId);
      setRecords(data);
    } catch (err) {
      console.error("Error fetching service records:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
    fetchCustomersAndCompanies();
  }, [storeId]);

  const handleQuickCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCustomerForm.name) return;
    setIsSubmittingQuickCustomer(true);
    try {
      await api.addCustomer(
        {
          name: quickCustomerForm.name,
          phone: quickCustomerForm.phone,
          type: "retail",
          store_id: storeId,
        },
        storeId
      );
      await fetchCustomersAndCompanies();
      setEditingRecord((prev) => ({
        ...prev!,
        customer_name: quickCustomerForm.name,
        customer_phone: quickCustomerForm.phone,
      }));
      setShowQuickCustomerModal(false);
      setQuickCustomerForm({ name: "", phone: "" });
    } catch (err) {
      console.error(err);
      alert(isTr ? "Müşteri kaydedilemedi." : "Customer save failed.");
    } finally {
      setIsSubmittingQuickCustomer(false);
    }
  };

  const handleQuickProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickProductForm.name) return;
    setIsSubmittingQuickProduct(true);
    try {
      await api.addProduct(
        {
          name: quickProductForm.name,
          price: quickProductForm.price,
          price_2: quickProductForm.price,
          stock_quantity: 0,
          unit: "Adet",
          tax_rate: quickProductForm.tax_rate,
          currency: "TRY",
          store_id: storeId,
          product_type: quickProductForm.type === "labor" ? "service" : "ready",
        },
        storeId
      );

      const newItems = [...serviceItems];
      newItems[quickProductForm.index] = {
        ...newItems[quickProductForm.index],
        item_name: quickProductForm.name,
        unit_price: Number(quickProductForm.price),
        tax_rate: Number(quickProductForm.tax_rate),
        total_price:
          Number(quickProductForm.price) *
          (newItems[quickProductForm.index].quantity
            ? Number(newItems[quickProductForm.index].quantity)
            : 1),
      };
      setServiceItems(newItems);

      setShowQuickProductModal(false);
      setQuickProductForm({
        name: "",
        price: "",
        tax_rate: "20",
        category: "",
        sub_category: "",
        type: "part",
        index: 0,
      });
    } catch (err) {
      console.error(err);
      alert(isTr ? "Ürün/Hizmet kaydedilemedi." : "Item save failed.");
    } finally {
      setIsSubmittingQuickProduct(false);
    }
  };

  const handleDownloadServicePDF = async (record: ServiceRecord) => {
    try {
      await downloadServiceRecordPdf(record, storeId, storeInfo, isTr);
    } catch (err) {
      console.error("Error generating PDF:", err);
    }
  };

  const handleSaveRecord = async () => {
    if (!editingRecord?.customer_name || !editingRecord?.device_model) {
      alert(t.service_tab.fillRequiredFields);
      return;
    }

    const data = {
      ...editingRecord,
      photos: Array.isArray(editingRecord.photos) ? editingRecord.photos : [],
      items: serviceItems.map((item) => ({
        ...item,
        quantity: Number(String(item.quantity).replace(",", ".")) || 0,
        unit_price: Number(String(item.unit_price).replace(",", ".")) || 0,
        tax_rate: Number(String(item.tax_rate).replace(",", ".")) || 0,
        total_price: Number(String(item.total_price).replace(",", ".")) || 0,
      })),
    };

    try {
      if (editingRecord.id) {
        await api.updateServiceRecord(editingRecord.id, data, storeId);
        if (data.status === "waiting_approval") {
          alert(
            isTr
              ? "Teknik servis durumu 'Onay Bekliyor' olarak güncellendi ve otomatik olarak bir teklif oluşturuldu. İşlemlere 'Teklifler/Satış' bölümünden devam edebilirsiniz."
              : "Service status updated to 'Waiting Approval' and a quotation has been automatically created. You can continue the process from the 'Quotations/Sales' section."
          );
        }
      } else {
        await api.addServiceRecord(data, storeId);
      }
      setShowModal(false);
      setEditingRecord(null);
      setServiceItems([]);
      fetchRecords();
    } catch (err) {
      console.error("Error saving service record:", err);
    }
  };

  const handleDeleteRecord = async (id: number) => {
    if (!window.confirm(t.service_tab.deleteServiceConfirm)) return;
    try {
      await api.deleteServiceRecord(id, storeId);
      fetchRecords();
    } catch (err) {
      console.error("Error deleting service record:", err);
    }
  };

  const handleEdit = async (record: ServiceRecord) => {
    try {
      const fullRecord = await api.getServiceRecord(record.id, storeId);
      setEditingRecord({
        ...fullRecord,
        currency: fullRecord.currency || storeInfo?.default_currency || "TRY",
        photos: Array.isArray(fullRecord.photos) ? fullRecord.photos : [],
      });
      setServiceItems(
        (fullRecord.items || []).map((item: any) => ({
          ...item,
          quantity: Math.floor(Number(item.quantity) || 0),
          unit_price: Number(item.unit_price),
          tax_rate: Math.floor(Number(item.tax_rate) || 0),
          total_price: Number(item.total_price),
        }))
      );
      setShowModal(true);
    } catch (err) {
      console.error("Error fetching full record:", err);
    }
  };

  const handleViewDetails = async (record: ServiceRecord) => {
    try {
      const fullRecord = await api.getServiceRecord(record.id, storeId);
      setSelectedRecord({
        ...fullRecord,
        photos: Array.isArray(fullRecord.photos) ? fullRecord.photos : [],
        items: (fullRecord.items || []).map((item: any) => ({
          ...item,
          quantity: Math.floor(Number(item.quantity) || 0),
          unit_price: Number(item.unit_price),
          tax_rate: Number(item.tax_rate),
          total_price: Number(item.total_price),
        })),
      });
      setShowDetailsModal(true);
    } catch (err) {
      console.error("Error fetching full record:", err);
    }
  };

  const addItem = (type: "part" | "labor") => {
    const newItem: ServiceItem = {
      item_name: type === "labor" ? t.service_tab.laborCost : "",
      quantity: 1,
      unit_price: 0,
      tax_rate: storeInfo?.default_tax_rate ?? 20,
      total_price: 0,
      type,
    };
    setServiceItems([...serviceItems, newItem]);
  };

  const updateItem = (index: number, updates: Partial<ServiceItem>) => {
    const newItems = [...serviceItems];
    const item = { ...newItems[index], ...updates };

    if ("tax_rate" in updates) {
      item.tax_rate = String(updates.tax_rate)
        .replace(/[^0-9]/g, "")
        .substring(0, 2);
    }

    if (updates.product_id) {
      const product = products.find((p) => p.id === Number(updates.product_id));
      if (product) {
        item.item_name = product.name;
        const taxRate = Number(product.tax_rate) || 20;
        if (product.price_2 && Number(product.price_2) > 0) {
          item.unit_price = Number(product.price_2) * (1 + taxRate / 100);
        } else {
          item.unit_price = Number(product.price);
        }
      }
    }

    const qty = Math.floor(Number(String(item.quantity).replace(",", ".")) || 0);
    const price = Number(String(item.unit_price).replace(",", ".")) || 0;

    item.total_price = Number((qty * price).toFixed(2));
    newItems[index] = item;
    setServiceItems(newItems);
  };

  const removeItem = (index: number) => {
    setServiceItems(serviceItems.filter((_, i) => i !== index));
  };

  const getStatusLabel = (status: ServiceRecord["status"]) =>
    t.service_tab.statuses[status] || status;

  const filteredRecords = records.filter((r) => {
    const searchTerms = searchTerm.toLowerCase().split(" ").filter(Boolean);
    const matchesSearch =
      searchTerms.length === 0 ||
      searchTerms.every(
        (term) =>
          r.customer_name.toLowerCase().includes(term) ||
          r.device_model.toLowerCase().includes(term) ||
          r.device_serial?.toLowerCase().includes(term)
      );
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const paginatedRecords = filteredRecords.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );
  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
  const totalServiceAmount = serviceItems.reduce((sum, item) => sum + item.total_price, 0);

  const handleConvertToSale = async () => {
    if (!selectedRecord) return;

    if (selectedRecord.is_converted_to_sale) {
      alert(
        isTr
          ? "Bu kayıt zaten satışa dönüştürülmüş."
          : "This record has already been converted to a sale."
      );
      setShowConversionModal(false);
      return;
    }

    if (selectedRecord.quotation_id) {
      setShowConversionModal(false);
      setShowDetailsModal(false);
      onTabChange("quotations");
      return;
    }

    try {
      await api.updateServiceRecord(
        selectedRecord.id,
        { ...selectedRecord, status: "waiting_approval" },
        storeId
      );

      await fetchRecords();
      setShowConversionModal(false);
      setShowDetailsModal(false);
      onTabChange("quotations");

      alert(
        isTr
          ? "Teklif oluşturuldu. 'Teklifler/Satış' bölümüne yönlendiriliyorsunuz."
          : "Quotation created. Redirecting to 'Quotations/Sales' section."
      );
    } catch (err: any) {
      console.error("Error converting to sale:", err);
      alert(
        isTr
          ? "İşlem sırasında bir hata oluştu: " + (err.message || err)
          : "An error occurred during the process: " + (err.message || err)
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-medium text-gray-900">{t.service_tab.title}</h2>
          <p className="text-gray-500">{t.service_tab.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportServiceRecordsToExcel(records, statusFilter, t)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-lg shadow-green-200"
          >
            <FileText className="w-4 h-4" />
            {t.service_tab.excelReport}
          </button>
          {!isViewer && (
            <button
              onClick={() => {
                setEditingRecord({
                  status: "received",
                  currency: storeInfo?.default_currency || "TRY",
                  photos: [],
                });
                setServiceItems([]);
                setShowModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
            >
              <Plus className="w-4 h-4" />
              {t.service_tab.newRecord}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={t.service_tab.searchPlaceholderService}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
          >
            <option value="all">{t.service_tab.allStatuses}</option>
            {Object.entries(t.service_tab.statuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label as string}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t.service_tab.deviceCustomer}
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t.service_tab.status}
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t.service_tab.amount}
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {t.service_tab.date}
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">
                  {t.service_tab.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
                  </td>
                </tr>
              ) : paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Wrench className="w-12 h-12 opacity-20" />
                      <p>{t.service_tab.noRecordsFound}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-gray-900">{record.device_model}</span>
                          {Array.isArray(record.photos) && record.photos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleViewDetails(record)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200 text-[10px] font-medium hover:bg-cyan-100 transition-colors cursor-pointer"
                              title={isTr ? "Cihaz fotoğraflarını görüntüle" : "View device photos"}
                            >
                              <Camera className="w-3 h-3" />
                              <span>{record.photos.length}</span>
                            </button>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">{record.customer_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getServiceStatusColor(record.status)}`}
                      >
                        {getStatusLabel(record.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900 font-mono tabular-nums">
                        {Number(record.total_amount).toLocaleString("tr-TR", {
                          style: "currency",
                          currency: record.currency,
                        })}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatDateTR(record.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownloadServicePDF(record)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-indigo-200 cursor-pointer"
                          title={t.downloadPDF}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleViewDetails(record)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-indigo-200 cursor-pointer"
                          title={t.details}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {!isViewer && (
                          <>
                            <button
                              onClick={() => handleEdit(record)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-amber-200 cursor-pointer"
                              title={t.service_tab.edit}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(record.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all border border-slate-200/60 bg-slate-50/50 hover:border-rose-200 cursor-pointer"
                              title={t.service_tab.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <p className="text-xs font-medium text-gray-500">
              {filteredRecords.length} {t.service_tab.records}
            </p>
            <div className="flex items-center space-x-3">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 disabled:opacity-50 hover:bg-gray-50 transition-colors"
              >
                {t.service_tab.prev}
              </button>
              <div className="text-xs font-medium text-gray-600 tabular-nums">
                {page} <span className="text-gray-300 mx-1">/</span> {totalPages}
              </div>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 disabled:opacity-50 hover:bg-gray-50 transition-colors"
              >
                {t.service_tab.next}
              </button>
            </div>
          </div>
        )}
      </div>

      <ServiceEditModal
        showModal={showModal}
        onClose={() => setShowModal(false)}
        t={t}
        isTr={isTr}
        lang={lang}
        storeInfo={storeInfo}
        editingRecord={editingRecord}
        setEditingRecord={setEditingRecord}
        serviceItems={serviceItems}
        totalServiceAmount={totalServiceAmount}
        customers={customers}
        companies={companies}
        products={products}
        onAddItem={addItem}
        onUpdateItem={updateItem}
        onRemoveItem={removeItem}
        onSaveRecord={handleSaveRecord}
        onOpenQuickCustomer={(search) => {
          setQuickCustomerForm((prev) => ({ ...prev, name: search }));
          setShowQuickCustomerModal(true);
        }}
        onOpenQuickProduct={(search, type, index) => {
          setQuickProductForm({
            name: search,
            price: "",
            tax_rate: "20",
            category: "",
            sub_category: "",
            type,
            index,
          });
          setShowQuickProductModal(true);
        }}
      />

      <ServiceDetailsAndQuickModals
        t={t}
        isTr={isTr}
        storeInfo={storeInfo}
        printRef={printRef}
        selectedRecord={selectedRecord}
        getStatusLabel={getStatusLabel}
        showConversionModal={showConversionModal}
        setShowConversionModal={setShowConversionModal}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        onConvertToSale={handleConvertToSale}
        showDetailsModal={showDetailsModal}
        setShowDetailsModal={setShowDetailsModal}
        onDownloadPDF={handleDownloadServicePDF}
        showQuickCustomerModal={showQuickCustomerModal}
        setShowQuickCustomerModal={setShowQuickCustomerModal}
        quickCustomerForm={quickCustomerForm}
        setQuickCustomerForm={setQuickCustomerForm}
        isSubmittingQuickCustomer={isSubmittingQuickCustomer}
        onQuickCustomerSubmit={handleQuickCustomerSubmit}
        showQuickProductModal={showQuickProductModal}
        setShowQuickProductModal={setShowQuickProductModal}
        quickProductForm={quickProductForm}
        setQuickProductForm={setQuickProductForm}
        isSubmittingQuickProduct={isSubmittingQuickProduct}
        onQuickProductSubmit={handleQuickProductSubmit}
      />
    </div>
  );
};
