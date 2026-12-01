import { toast } from 'sonner';
import { useState } from "react";
import { api } from "../services/api";

export const useSaleActions = (
  user: any, 
  currentStoreId: number | undefined, 
  sales: any[],
  branding: any, 
  lang: string, 
  fetchData: () => void,
  fetchSales: () => void,
  selectedSale: any,
  setSelectedSale: (val: any) => void,
  setShowSaleDetailsModal: (val: boolean) => void,
  setCompletingSale: (val: boolean) => void,
  posPaymentMethod: string,
  selectedQuotation: any,
  setSelectedQuotation: (val: any) => void,
  setShowSaleModal: (val: boolean) => void,
  setIsConfirmingSale: (val: boolean) => void,
  paymentMethod: string,
  dueDate: string,
  saleNotes: string,
  createCompanyFromSale: boolean,
  setCreateCompanyFromSale: (val: boolean) => void
) => {

  const getConvertedPrice = (amount: number, fromCurrency: string, toCurrency: string) => {
    if (fromCurrency === toCurrency) return amount;
    const rates = branding?.currency_rates || { "USD": 45.0, "EUR": 48.5, "GBP": 56.2 };
    
    if (toCurrency === 'TRY') {
      const rate = rates[fromCurrency as keyof typeof rates] || 1;
      return amount * rate;
    }
    
    if (fromCurrency === 'TRY') {
      const rate = rates[toCurrency as keyof typeof rates] || 1;
      return amount / rate;
    }
    
    const fromRate = rates[fromCurrency as keyof typeof rates] || 1;
    const toRate = rates[toCurrency as keyof typeof rates] || 1;
    return (amount * fromRate) / toRate;
  };

  const handleUpdateSaleItem = (idx: number, field: 'quantity' | 'unit_price', value: string) => {
    if (!selectedSale) return;
    const newItems = [...(selectedSale.items || [])];
    
    const val = value === '' ? 0 : Number(String(value).replace(',', '.'));
    
    newItems[idx] = { 
      ...newItems[idx], 
      [field]: value,
      total_price: field === 'quantity' ? val * (Number(String(newItems[idx].unit_price).replace(',', '.')) || 0) : (Number(String(newItems[idx].quantity).replace(',', '.')) || 0) * val
    };
    
    const newTotal = newItems.reduce((acc: number, curr: any) => {
      const itemTotal = Number(curr.total_price);
      const converted = getConvertedPrice(itemTotal, curr.currency || selectedSale.currency, selectedSale.currency);
      return acc + converted;
    }, 0);
    setSelectedSale({ ...selectedSale, items: newItems, total_amount: newTotal });
  };

  const handleRemoveSaleItem = (idx: number) => {
    if (!selectedSale) return;
    const newItems = (selectedSale.items || []).filter((_: any, i: number) => i !== idx);
    const newTotal = newItems.reduce((acc: number, curr: any) => {
      const itemTotal = Number(curr.total_price);
      const converted = getConvertedPrice(itemTotal, curr.currency || selectedSale.currency, selectedSale.currency);
      return acc + converted;
    }, 0);
    setSelectedSale({ ...selectedSale, items: newItems, total_amount: newTotal });
  };

  const handleCancelPendingSale = async (saleId: number, reason: string) => {
    
    const cancelPromise = (async () => {
      setCompletingSale(true);
      const res = await api.cancelSale(saleId, { reason }, currentStoreId);
      if (res.success) {
        setShowSaleDetailsModal(false);
        fetchSales();
      } else {
        throw new Error(res.error || "Error cancelling sale");
      }
      return res;
    })();

    toast.promise(cancelPromise, {
      loading: lang === 'tr' ? "İptal ediliyor..." : "Cancelling...",
      success: lang === 'tr' ? "İptal edildi" : "Cancelled",
      error: (err) => err.message,
      finally: () => setCompletingSale(false)
    });
  };

  const handleShipSale = async (saleId: number, carrier: string, trackingNumber: string) => {
    const shipPromise = (async () => {
      setCompletingSale(true);
      const res = await api.shipSale(saleId, { carrier, trackingNumber }, currentStoreId);
      if (res.success) {
        setShowSaleDetailsModal(false);
        fetchSales();
      } else {
        throw new Error(res.error || "Error shipping sale");
      }
      return res;
    })();

    toast.promise(shipPromise, {
      loading: lang === 'tr' ? "Sevk ediliyor..." : "Shipping...",
      success: lang === 'tr' ? "Sipariş sevk edildi" : "Order shipped",
      error: (err) => err.message,
      finally: () => setCompletingSale(false)
    });
  };

  const handleDeliverSale = async (saleId: number) => {
    const deliverPromise = (async () => {
      setCompletingSale(true);
      const res = await api.deliverSale(saleId, currentStoreId);
      if (res.success) {
        setShowSaleDetailsModal(false);
        fetchSales();
      } else {
        throw new Error(res.error || "Error delivering sale");
      }
      return res;
    })();

    toast.promise(deliverPromise, {
      loading: lang === 'tr' ? "Teslim ediliyor..." : "Delivering...",
      success: lang === 'tr' ? "Sipariş teslim edildi" : "Order delivered",
      error: (err) => err.message,
      finally: () => setCompletingSale(false)
    });
  };

  const handleCompletePendingSale = async (saleId: number) => {
    const completePromise = (async () => {
      setCompletingSale(true);
      const res = await api.completeSale(saleId, {
        paymentMethod: posPaymentMethod,
        items: selectedSale.items
      }, currentStoreId);
      
      if (res.success) {
        setShowSaleDetailsModal(false);
        fetchSales();
      } else {
        throw new Error(res.error || "Error completing sale");
      }
      return res;
    })();

    toast.promise(completePromise, {
      loading: lang === 'tr' ? "Tamamlanıyor..." : "Completing...",
      success: (res: any) => {
        let msg = lang === 'tr' ? "Satış tamamlandı" : "Sale completed";
        if (res.fiscal) {
          msg += `\n${lang === 'tr' ? 'Mali fiş oluşturuldu' : 'Fiscal receipt generated'}\n${lang === 'tr' ? 'Fiş No' : 'Receipt No'}: ${res.fiscal.receiptNo}`;
        }
        return msg;
      },
      error: (err) => err.message,
      finally: () => setCompletingSale(false)
    });
  };

  const handleConvertToSale = (quotation: any) => {
    setSelectedQuotation(quotation);
    setShowSaleModal(true);
  };

  const handleConfirmSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuotation) return;
    const targetStoreId = user.role === 'superadmin' ? currentStoreId : undefined;

    const confirmPromise = (async () => {
      setIsConfirmingSale(true);
      let companyId = selectedQuotation.company_id;

      if (createCompanyFromSale && !companyId) {
        const newCompany = await api.addCompany({
          title: selectedQuotation.customer_title || selectedQuotation.customer_name,
          email: selectedQuotation.customer_email || '',
          phone: selectedQuotation.customer_phone || '',
          address: selectedQuotation.customer_address || '',
          tax_office: selectedQuotation.tax_office || '',
          tax_number: selectedQuotation.tax_number || ''
        }, targetStoreId);
        if (!newCompany || newCompany.error || !newCompany.id) {
          throw new Error(newCompany?.error || (lang === 'tr' ? "Cari hesap oluşturulamadı" : "Failed to create company"));
        }
        companyId = newCompany.id;
        
        await api.updateQuotation(selectedQuotation.id, {
          ...selectedQuotation,
          company_id: companyId
        }, targetStoreId);
      }

      const saleData = {
        payment_method: paymentMethod,
        due_date: paymentMethod === 'term' ? dueDate : null,
        notes: saleNotes
      };

      await api.approveQuotation(selectedQuotation.id, saleData, targetStoreId);
      
      setCreateCompanyFromSale(false);
      fetchData();
      return true;
    })();

    setShowSaleModal(false);
    setSelectedQuotation(null);

    toast.promise(confirmPromise, {
      loading: lang === 'tr' ? "Satış kaydediliyor..." : "Recording sale...",
      success: lang === 'tr' ? "Satış başarıyla kaydedildi" : "Sale recorded successfully",
      error: (err) => err.message || (lang === 'tr' ? "Hata oluştu" : "An error occurred"),
      finally: () => setIsConfirmingSale(false)
    });
  };

  const handleDeleteSale = async (id: number) => {
    // This is now restricted to superadmin via API, but we keep this function for the UI.
    // The UI should now ask for a reason and call handleCancelPendingSale, 
    // unless it's a superadmin trying to delete, but for the requirement:
    // "kasiyer ve garsonların sadece - iptal sebebini belirterek- iptal edebilmeleri"
    // I will just disable this function or rename it to facilitate cancellation.
    alert(lang === 'tr' ? "Lütfen iptal seçeneğini kullanın." : "Please use the cancel option.");
  };

  const handleExportSales = async (salesStartDate: string, salesEndDate: string) => {
    const exportPromise = api.exportSales(salesStartDate, salesEndDate, currentStoreId, lang);
    
    toast.promise(exportPromise, {
      loading: lang === 'tr' ? "Rapor hazırlanıyor..." : "Preparing report...",
      success: lang === 'tr' ? "Rapor indirildi" : "Report downloaded",
      error: lang === 'tr' ? "Rapor indirilemedi" : "Could not download report"
    });
  };

  return { handleUpdateSaleItem, handleRemoveSaleItem, handleCancelPendingSale, handleShipSale, handleDeliverSale, handleCompletePendingSale, handleConvertToSale, handleConfirmSale, handleDeleteSale, handleExportSales, getConvertedPrice };
};
