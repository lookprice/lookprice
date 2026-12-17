import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Wrench,
  CheckCircle2,
  XCircle,
  Package,
  User,
  FileText,
  Loader2,
  Check,
  Download,
  Camera,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
} from "lucide-react";
import { formatDateTR } from "../../../utils/formatUtils";
import { normalizeImageUrl } from "../../../utils/imageUtils";
import type { ServiceRecord } from "./serviceTypesAndPdf";

interface ServiceDetailsAndQuickModalsProps {
  t: any;
  isTr: boolean;
  storeInfo: any;
  printRef: React.RefObject<HTMLDivElement | null>;
  selectedRecord: ServiceRecord | null;
  getStatusLabel: (status: ServiceRecord["status"]) => string;
  showConversionModal: boolean;
  setShowConversionModal: (v: boolean) => void;
  paymentMethod: string;
  setPaymentMethod: (v: string) => void;
  onConvertToSale: () => void;
  showDetailsModal: boolean;
  setShowDetailsModal: (v: boolean) => void;
  onDownloadPDF: (record: ServiceRecord) => void;
  showQuickCustomerModal: boolean;
  setShowQuickCustomerModal: (v: boolean) => void;
  quickCustomerForm: { name: string; phone: string };
  setQuickCustomerForm: React.Dispatch<React.SetStateAction<{ name: string; phone: string }>>;
  isSubmittingQuickCustomer: boolean;
  onQuickCustomerSubmit: (e: React.FormEvent) => void;
  showQuickProductModal: boolean;
  setShowQuickProductModal: (v: boolean) => void;
  quickProductForm: {
    name: string;
    price: string;
    tax_rate: string;
    category: string;
    sub_category: string;
    type: string;
    index: number;
  };
  setQuickProductForm: React.Dispatch<
    React.SetStateAction<{
      name: string;
      price: string;
      tax_rate: string;
      category: string;
      sub_category: string;
      type: string;
      index: number;
    }>
  >;
  isSubmittingQuickProduct: boolean;
  onQuickProductSubmit: (e: React.FormEvent) => void;
}

export const ServiceDetailsAndQuickModals: React.FC<ServiceDetailsAndQuickModalsProps> = ({
  t,
  isTr,
  storeInfo,
  printRef,
  selectedRecord,
  getStatusLabel,
  showConversionModal,
  setShowConversionModal,
  paymentMethod,
  setPaymentMethod,
  onConvertToSale,
  showDetailsModal,
  setShowDetailsModal,
  onDownloadPDF,
  showQuickCustomerModal,
  setShowQuickCustomerModal,
  quickCustomerForm,
  setQuickCustomerForm,
  isSubmittingQuickCustomer,
  onQuickCustomerSubmit,
  showQuickProductModal,
  setShowQuickProductModal,
  quickProductForm,
  setQuickProductForm,
  isSubmittingQuickProduct,
  onQuickProductSubmit,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const recordPhotos = Array.isArray(selectedRecord?.photos) ? selectedRecord.photos : [];

  return (
    <>
      {/* Conversion Modal */}
      <AnimatePresence>
        {showConversionModal && selectedRecord && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-medium text-slate-900">
                  {t.service_tab.convertToSale}
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t.service_tab.paymentMethod}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="cash">{t.service_tab.cash}</option>
                    <option value="credit_card">{t.service_tab.creditCard}</option>
                    <option value="bank_transfer">{t.service_tab.bankTransfer}</option>
                    <option value="company">{t.service_tab.currentAccount}</option>
                  </select>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    onClick={() => setShowConversionModal(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    {t.cancel}
                  </button>
                  <button
                    onClick={onConvertToSale}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                  >
                    {t.service_tab.confirm}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedRecord && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xl font-medium text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  {t.service_tab.details} #{selectedRecord.id}
                </h2>
                <div className="flex items-center gap-2">
                  {selectedRecord.quotation_id && (
                    <div className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5" />
                      {isTr
                        ? `Teklif #${selectedRecord.quotation_id}`
                        : `Quotation #${selectedRecord.quotation_id}`}
                    </div>
                  )}
                  {selectedRecord.status === "delivered" &&
                    !selectedRecord.is_converted_to_sale &&
                    !selectedRecord.quotation_id && (
                      <button
                        onClick={() => setShowConversionModal(true)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        {t.service_tab.convertToSale}
                      </button>
                    )}
                  {selectedRecord.is_converted_to_sale && (
                    <div className="px-4 py-2 bg-slate-100 text-slate-500 rounded-lg text-sm font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      {t.service_tab.statuses.converted_to_sale}
                    </div>
                  )}
                  <button
                    onClick={() => onDownloadPDF(selectedRecord)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors text-indigo-600"
                    title={t.downloadPDF}
                  >
                    <Download className="h-6 w-6" />
                  </button>
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <XCircle className="h-6 w-6 text-slate-400" />
                  </button>
                </div>
              </div>
              <div
                ref={printRef}
                className="p-6 max-h-[75vh] overflow-y-auto print:max-h-none print:overflow-visible print:p-6 print:bg-white text-slate-900 font-sans text-[10px]"
              >
                {/* Top Border */}
                <div className="border-t-2 border-slate-900 mb-3"></div>

                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div className="w-1/2 space-y-0.5 pr-4">
                    <h1 className="font-medium text-xs uppercase">
                      {storeInfo?.store_name || storeInfo?.name || "Teknik Servis"}
                    </h1>
                    <p className="leading-tight">{storeInfo?.address}</p>
                    <p>Tel: {storeInfo?.phone}</p>
                    <p>E-Posta: {storeInfo?.email}</p>
                  </div>
                  <div className="w-1/2 flex justify-end items-start">
                    <div className="text-center mr-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-full mx-auto mb-1 flex items-center justify-center border border-slate-200">
                        <Wrench className="w-6 h-6 text-slate-400" />
                      </div>
                      <span className="font-medium text-base uppercase tracking-widest">
                        {isTr ? "TEKNİK SERVİS FORMU" : "SERVICE FORM"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Middle Border */}
                <div className="border-t-2 border-slate-900 mb-3"></div>

                {/* Customer & Service Info */}
                <div className="flex justify-between items-start mb-4">
                  <div className="w-1/2 space-y-0.5 pr-4">
                    <p className="font-medium border-b border-slate-900 pb-0.5 mb-1 text-[11px]">
                      {isTr ? "MÜŞTERİ BİLGİLERİ" : "CUSTOMER INFO"}
                    </p>
                    <p className="font-medium text-[11px]">
                      {selectedRecord.customer_name || "-"}
                    </p>
                    <p>Tel: {selectedRecord.customer_phone || "-"}</p>
                  </div>
                  <div className="w-1/2 pl-4">
                    <table className="w-full border-collapse border border-slate-900 text-[9px]">
                      <tbody>
                        <tr>
                          <td className="border border-slate-900 p-0.5 font-medium w-1/3">
                            {isTr ? "Kayıt No:" : "Record No:"}
                          </td>
                          <td className="border border-slate-900 p-0.5">
                            #{selectedRecord.id.toString().padStart(6, "0")}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-900 p-0.5 font-medium">
                            {isTr ? "Tarih:" : "Date:"}
                          </td>
                          <td className="border border-slate-900 p-0.5">
                            {formatDateTR(selectedRecord.created_at)}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-900 p-0.5 font-medium">
                            {isTr ? "Durum:" : "Status:"}
                          </td>
                          <td className="border border-slate-900 p-0.5 uppercase">
                            {getStatusLabel(selectedRecord.status)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Device Info */}
                <div className="mb-4">
                  <p className="font-medium border-b border-slate-900 pb-0.5 mb-1 text-[11px]">
                    {isTr
                      ? "CİHAZ / ARAÇ BİLGİLERİ & AÇIKLAMA"
                      : "DEVICE/VEHICLE INFO & DESCRIPTION"}
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p>
                        <span className="font-medium">
                          {isTr ? "Cihaz / Araç Modeli:" : "Device/Vehicle Model:"}
                        </span>{" "}
                        {selectedRecord.device_model}
                      </p>
                      <p>
                        <span className="font-medium">
                          {isTr ? "Seri, Şasi veya Plaka:" : "Serial, Chassis or Plate:"}
                        </span>{" "}
                        {selectedRecord.device_serial || "-"}
                      </p>
                    </div>
                    <div>
                      <p>
                        <span className="font-medium">
                          {isTr ? "Açıklama:" : "Description:"}
                        </span>{" "}
                        {selectedRecord.issue_description || "-"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Device Photos Gallery */}
                {recordPhotos.length > 0 && (
                  <div className="mb-4">
                    <p className="font-medium border-b border-slate-900 pb-0.5 mb-2 text-[11px] flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-indigo-600" />
                      <span>
                        {isTr
                          ? `CİHAZ FOTOĞRAFLARI (${recordPhotos.length})`
                          : `DEVICE PHOTOS (${recordPhotos.length})`}
                      </span>
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                      {recordPhotos.map((photoUrl, idx) => {
                        const resolvedUrl = normalizeImageUrl(photoUrl) || photoUrl;
                        return (
                          <button
                            key={`${photoUrl}-${idx}`}
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <img
                              src={resolvedUrl}
                              alt={`${isTr ? "Cihaz fotoğrafı" : "Device photo"} ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/30 transition-colors flex items-center justify-center print:hidden">
                              <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Items Table */}
                <table className="w-full border-collapse border border-slate-900 text-xs mb-4">
                  <thead>
                    <tr className="bg-slate-100 print:bg-slate-100">
                      <th className="border border-slate-900 p-2 text-center w-12">
                        {isTr ? "Sıra No" : "No"}
                      </th>
                      <th className="border border-slate-900 p-2 text-left">
                        {isTr ? "Parça / İşçilik" : "Part / Labor"}
                      </th>
                      <th className="border border-slate-900 p-2 text-center w-20">
                        {isTr ? "Miktar" : "Qty"}
                      </th>
                      <th className="border border-slate-900 p-2 text-right w-24">
                        {isTr ? "Birim Fiyat" : "Unit Price"}
                      </th>
                      <th className="border border-slate-900 p-2 text-right w-28">
                        {isTr ? "Toplam" : "Total"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedRecord.items || []).map((item: any, idx: number) => {
                      const unitPrice = Number(item.unit_price) || 0;
                      const qty = Number(item.quantity) || 0;
                      const lineTotal = unitPrice * qty;

                      return (
                        <tr key={idx}>
                          <td className="border border-slate-900 p-2 text-center">{idx + 1}</td>
                          <td className="border border-slate-900 p-2">
                            <div className="font-medium">{item.item_name}</div>
                            <div className="text-[10px] text-slate-500 uppercase">
                              {item.type === "part"
                                ? isTr
                                  ? "Yedek Parça"
                                  : "Spare Part"
                                : isTr
                                  ? "İşçilik"
                                  : "Labor"}
                            </div>
                          </td>
                          <td className="border border-slate-900 p-2 text-center">
                            {Math.floor(qty)}
                          </td>
                          <td className="border border-slate-900 p-2 text-right">
                            {unitPrice.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {selectedRecord.currency}
                          </td>
                          <td className="border border-slate-900 p-2 text-right">
                            {lineTotal.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {selectedRecord.currency}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="flex justify-end mb-4">
                  <table className="w-1/2 border-collapse border border-slate-900 text-[9px]">
                    <tbody>
                      <tr className="bg-slate-50">
                        <td className="border border-slate-900 p-1 font-medium text-right text-[10px]">
                          {isTr ? "Genel Toplam" : "Grand Total"}
                        </td>
                        <td className="border border-slate-900 p-1 text-right font-medium w-32 text-[10px]">
                          {Number(selectedRecord.total_amount).toLocaleString("tr-TR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {selectedRecord.currency}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="p-6 bg-slate-50 flex justify-end gap-3">
                <button
                  onClick={() => onDownloadPDF(selectedRecord)}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-100 transition-all"
                >
                  <Download className="w-4 h-4" /> {t.downloadPDF}
                </button>
                {!selectedRecord.is_converted_to_sale && (
                  <button
                    onClick={onConvertToSale}
                    className="px-6 py-2 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition-all"
                  >
                    {t.service_tab.convertToSale}
                  </button>
                )}
                {selectedRecord.is_converted_to_sale && (
                  <div className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-medium border border-emerald-100 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />{" "}
                    {t.service_tab.statuses.converted_to_sale}
                  </div>
                )}
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all"
                >
                  {t.close}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox Viewer */}
      {lightboxIndex !== null && recordPhotos[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <div className="absolute top-4 right-4 flex items-center gap-3">
            <span className="text-xs font-mono text-white bg-slate-800/90 px-2.5 py-1 rounded-lg">
              {lightboxIndex + 1} / {recordPhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {recordPhotos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === null ? 0 : (prev - 1 + recordPhotos.length) % recordPhotos.length
                );
              }}
              className="absolute left-3 sm:left-6 p-2.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-white cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <img
            src={normalizeImageUrl(recordPhotos[lightboxIndex]) || recordPhotos[lightboxIndex]}
            alt={`${isTr ? "Cihaz fotoğrafı" : "Device photo"} ${lightboxIndex + 1}`}
            className="max-w-full max-h-[85vh] rounded-xl shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          {recordPhotos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === null ? 0 : (prev + 1) % recordPhotos.length
                );
              }}
              className="absolute right-3 sm:right-6 p-2.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-white cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}

      {/* Quick Add Customer Modal */}
      <AnimatePresence>
        {showQuickCustomerModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
              onClick={() => setShowQuickCustomerModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-medium text-slate-900 flex items-center gap-2">
                  <User className="h-5 w-5 text-indigo-600" />
                  {isTr ? "Hızlı Müşteri Ekle" : "Quick Add Customer"}
                </h3>
                <button
                  onClick={() => setShowQuickCustomerModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={onQuickCustomerSubmit} className="p-6 space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1.5">
                    {t.service_tab.customerName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={quickCustomerForm.name}
                    onChange={(e) =>
                      setQuickCustomerForm({ ...quickCustomerForm, name: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1.5">
                    {t.service_tab.phone}
                  </label>
                  <input
                    type="text"
                    value={quickCustomerForm.phone}
                    onChange={(e) =>
                      setQuickCustomerForm({ ...quickCustomerForm, phone: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowQuickCustomerModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingQuickCustomer}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {isSubmittingQuickCustomer ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      t.save
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Add Product Modal */}
      <AnimatePresence>
        {showQuickProductModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
              onClick={() => setShowQuickProductModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-medium text-slate-900 flex items-center gap-2">
                  <Package className="h-5 w-5 text-indigo-600" />
                  {isTr ? "Hızlı Ekle" : "Quick Add"}
                </h3>
                <button
                  onClick={() => setShowQuickProductModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={onQuickProductSubmit} className="p-6 space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1.5">
                    {isTr ? "Adı" : "Name"} *
                  </label>
                  <input
                    type="text"
                    required
                    value={quickProductForm.name}
                    onChange={(e) =>
                      setQuickProductForm({ ...quickProductForm, name: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-sm font-medium text-slate-700 block mb-1.5">
                      {isTr ? "KDV %" : "Tax %"}
                    </label>
                    <input
                      type="number"
                      value={quickProductForm.tax_rate}
                      onChange={(e) =>
                        setQuickProductForm({ ...quickProductForm, tax_rate: e.target.value })
                      }
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div className="flex-[2]">
                    <label className="text-sm font-medium text-slate-700 block mb-1.5">
                      {t.service_tab.unitPrice} *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={quickProductForm.price}
                      onChange={(e) =>
                        setQuickProductForm({ ...quickProductForm, price: e.target.value })
                      }
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowQuickProductModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingQuickProduct}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {isSubmittingQuickProduct ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      t.save
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
