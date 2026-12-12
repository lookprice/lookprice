import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeftRight,
  Loader2,
  Send,
  ArrowDownLeft
} from 'lucide-react';
import { api } from '../../services/api';
import { Product } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { BranchStockInspectorPanel } from './stockTransfer/BranchStockInspectorPanel';
import { TransferHistoryTable } from './stockTransfer/TransferHistoryTable';
import { NewStockTransferModal } from './stockTransfer/NewStockTransferModal';
import { DispatchNoteModal } from './stockTransfer/DispatchNoteModal';

interface StockTransferTabProps {
  storeId: number;
  products: Product[];
  isViewer?: boolean;
  includeBranches?: boolean;
  onUpdate?: () => void;
  branding?: any;
}

export default function StockTransferTab({ storeId, products, isViewer, includeBranches = true, onUpdate }: StockTransferTabProps) {
  const { lang } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<any[]>([]);
  const [allStores, setAllStores] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);

  // Modal state
  const [showNewTransferModal, setShowNewTransferModal] = useState(false);
  const [transferMode, setTransferMode] = useState<'shipment' | 'request'>('shipment');

  // Store selection for transfer
  const [sourceStoreId, setSourceStoreId] = useState<number>(storeId);
  const [targetStoreId, setTargetStoreId] = useState<number>(0);
  const [notes, setNotes] = useState('');

  // Source store inventory loading for transfer modal
  const [sourceProducts, setSourceProducts] = useState<any[]>([]);
  const [loadingSourceProducts, setLoadingSourceProducts] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [transferItems, setTransferItems] = useState<any[]>([]);

  // Filtering & Pagination for history table
  const [historyFilter, setHistoryFilter] = useState<'all' | 'outgoing' | 'incoming' | 'pending'>('all');
  const [searchHistory, setSearchHistory] = useState('');
  const [page, setPage] = useState(1);
  const itemsPerPage = 15;

  // Selected Branch for Stock Inspection Panel
  const [inspectedBranchId, setInspectedBranchId] = useState<number | null>(null);
  const [inspectedBranchStock, setInspectedBranchStock] = useState<any[]>([]);
  const [loadingInspectedStock, setLoadingInspectedStock] = useState(false);
  const [inspectedSearch, setInspectedSearch] = useState('');

  // Dispatch note modal
  const [showDispatchNote, setShowDispatchNote] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, [storeId, includeBranches]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [branchesRes, transfersRes, brandingRes] = await Promise.all([
        api.getBranches(storeId),
        api.getStockTransfers(storeId, true),
        api.getBranding(storeId)
      ]);

      const branchesList = Array.isArray(branchesRes) ? branchesRes : [];
      setBranches(branchesList);

      // Build full store family list (Current Store + Branches)
      const currentStoreObj = {
        id: storeId,
        name: brandingRes?.store_name || brandingRes?.name || (lang === 'tr' ? 'Ana Mağaza / Merkez' : 'Main Store'),
        address: brandingRes?.address || '',
        is_main: true
      };

      const fullList = [currentStoreObj, ...branchesList.map(b => ({ ...b, is_main: false }))];
      setAllStores(fullList);

      // Default target store to first available branch if present
      if (branchesList.length > 0) {
        setTargetStoreId(branchesList[0].id);
        if (!inspectedBranchId) {
          setInspectedBranchId(branchesList[0].id);
          fetchBranchStock(branchesList[0].id);
        }
      }

      setTransfers(Array.isArray(transfersRes) ? transfersRes : []);
    } catch (error) {
      console.error("Error fetching stock transfer data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load products for the selected Source Store in transfer modal
  const fetchSourceStoreProducts = async (srcId: number) => {
    if (!srcId) return;
    try {
      setLoadingSourceProducts(true);
      if (srcId === storeId && products.length > 0) {
        setSourceProducts(products);
      } else {
        const res = await api.getProducts("", srcId);
        setSourceProducts(Array.isArray(res) ? res : []);
      }
    } catch (error) {
      console.error("Error loading source store products:", error);
    } finally {
      setLoadingSourceProducts(false);
    }
  };

  // Load products for side inspection panel
  const fetchBranchStock = async (bId: number) => {
    try {
      setLoadingInspectedStock(true);
      setInspectedBranchId(bId);
      const stockRes = await api.getProducts("", bId);
      setInspectedBranchStock(Array.isArray(stockRes) ? stockRes : []);
    } catch (error) {
      console.error("Error fetching branch stock:", error);
    } finally {
      setLoadingInspectedStock(false);
    }
  };

  // Switch mode inside transfer modal
  const handleToggleMode = (mode: 'shipment' | 'request') => {
    setTransferMode(mode);
    setTransferItems([]);
    if (mode === 'shipment') {
      setSourceStoreId(storeId);
      fetchSourceStoreProducts(storeId);
      if (branches.length > 0) {
        setTargetStoreId(branches[0].id);
      }
    } else {
      if (branches.length > 0) {
        setSourceStoreId(branches[0].id);
        fetchSourceStoreProducts(branches[0].id);
      }
      setTargetStoreId(storeId);
    }
  };

  // Handle source store dropdown change in modal
  const handleSourceStoreChange = (newSourceId: number) => {
    setSourceStoreId(newSourceId);
    setTransferItems([]);
    fetchSourceStoreProducts(newSourceId);
    if (targetStoreId === newSourceId) {
      const remaining = allStores.find(s => s.id !== newSourceId);
      if (remaining) setTargetStoreId(remaining.id);
    }
  };

  // Open transfer modal with defaults
  const handleOpenTransferModal = (mode: 'shipment' | 'request', presetBranchId?: number) => {
    setTransferMode(mode);
    setTransferItems([]);
    setNotes('');
    setProductSearch('');

    if (mode === 'shipment') {
      setSourceStoreId(storeId);
      fetchSourceStoreProducts(storeId);
      const target = presetBranchId || (branches.length > 0 ? branches[0].id : 0);
      setTargetStoreId(target);
    } else {
      const source = presetBranchId || (branches.length > 0 ? branches[0].id : 0);
      setSourceStoreId(source);
      fetchSourceStoreProducts(source);
      setTargetStoreId(storeId);
    }

    setShowNewTransferModal(true);
  };

  // Add item to transfer table
  const handleAddProductToTransfer = (prod: any) => {
    setTransferItems(prev => {
      const existing = prev.find(i => i.product_id === prod.id || (i.barcode && i.barcode === prod.barcode));
      if (existing) {
        return prev.map(i => {
          if (i.product_id === prod.id || (i.barcode && i.barcode === prod.barcode)) {
            const maxAvail = Math.floor(Number(prod.stock_quantity || 99999));
            const newQty = Math.min(i.quantity + 1, maxAvail > 0 ? maxAvail : 99999);
            return { ...i, quantity: newQty };
          }
          return i;
        });
      }
      return [
        ...prev,
        {
          product_id: prod.id,
          barcode: prod.barcode || '',
          product_name: prod.name,
          quantity: 1,
          stock_quantity: prod.stock_quantity || 0,
          product_type: prod.product_type || 'product'
        }
      ];
    });
    setProductSearch('');
  };

  // Submit transfer
  const handleSubmitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceStoreId || !targetStoreId || transferItems.length === 0) {
      alert(lang === 'tr' ? "Lütfen mağazaları seçin ve en az 1 ürün ekleyin." : "Please select stores and add at least 1 product.");
      return;
    }

    if (sourceStoreId === targetStoreId) {
      alert(lang === 'tr' ? "Çıkış ve varış mağazası aynı olamaz." : "Source and target store cannot be the same.");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        from_store_id: sourceStoreId,
        to_store_id: targetStoreId,
        notes,
        status: transferMode === 'shipment' ? 'shipped' : 'pending',
        items: transferItems
      };

      const res = await api.createStockTransfer(payload, storeId);

      if (res.error) {
        alert(res.error);
        return;
      }

      setShowNewTransferModal(false);
      setTransferItems([]);
      fetchInitialData();
      if (onUpdate) onUpdate();

      const msg = transferMode === 'shipment'
        ? (lang === 'tr' ? "🚀 Sevkiyat başarıyla başlatıldı ve stoklar güncellendi!" : "Shipment created and stock updated!")
        : (lang === 'tr' ? "📋 Transfer talebi gönderildi, onay bekleniyor." : "Transfer request sent, pending approval.");
      alert(msg);
    } catch (error) {
      console.error("Transfer error:", error);
      alert(lang === 'tr' ? "İşlem sırasında bir hata oluştu." : "An error occurred during transfer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update status
  const handleUpdateStatus = async (transferId: number, newStatus: string) => {
    try {
      const res = await api.updateStockTransferStatus(transferId, newStatus, storeId, lang);
      if (res.error) {
        alert(res.error);
        return;
      }
      fetchInitialData();
      if (onUpdate) onUpdate();
    } catch {
      alert(lang === 'tr' ? "Durum güncellenirken hata oluştu." : "Error updating status.");
    }
  };

  // Delete transfer
  const handleDeleteTransfer = async (transferId: number) => {
    if (!window.confirm(lang === 'tr' ? "Bu transfer kaydını silmek istediğinize emin misiniz?" : "Delete this transfer record?")) return;
    try {
      const res = await api.deleteStockTransfer(transferId, storeId);
      if (res.error) {
        alert(res.error);
        return;
      }
      fetchInitialData();
      if (onUpdate) onUpdate();
    } catch {
      alert(lang === 'tr' ? "Silme işlemi sırasında hata oluştu." : "Error deleting record.");
    }
  };

  // Filter transfers for display
  const filteredTransfers = useMemo(() => {
    return transfers.filter(tItem => {
      const isOutgoing = Number(tItem.from_store_id) === Number(storeId);
      const isIncoming = Number(tItem.to_store_id) === Number(storeId);

      if (historyFilter === 'outgoing' && !isOutgoing) return false;
      if (historyFilter === 'incoming' && !isIncoming) return false;
      if (historyFilter === 'pending' && tItem.status !== 'pending' && tItem.status !== 'preparing') return false;

      if (searchHistory.trim()) {
        const query = searchHistory.toLowerCase();
        const matchesId = String(tItem.id).includes(query);
        const matchesFrom = tItem.from_store_name?.toLowerCase().includes(query);
        const matchesTo = tItem.to_store_name?.toLowerCase().includes(query);
        const matchesItems = tItem.items?.some((i: any) => i.product_name?.toLowerCase().includes(query) || i.barcode?.toLowerCase().includes(query));
        return matchesId || matchesFrom || matchesTo || matchesItems;
      }

      return true;
    });
  }, [transfers, storeId, historyFilter, searchHistory]);

  const paginatedTransfers = useMemo(() => {
    return filteredTransfers.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  }, [filteredTransfers, page]);

  const totalPages = Math.ceil(filteredTransfers.length / itemsPerPage);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-50/50 rounded-2xl border border-slate-200/80">
        <Loader2 className="h-7 w-7 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* High-Density Header Toolbar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-medium text-slate-900 tracking-tight">
                {lang === 'tr' ? 'Şubeler Arası Stok Transferi & Sevkiyat' : 'Inter-Branch Stock Transfers & Shipments'}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                {allStores.length} {lang === 'tr' ? 'Lokasyon' : 'Locations'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'tr' ? 'Ana mağaza ve şubeler arasında çift taraflı ürün sevk edin veya stok talep edin.' : 'Ship items directly or request stock bi-directionally across stores.'}
            </p>
          </div>
        </div>

        {!isViewer && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenTransferModal('request')}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200/80 text-slate-800 rounded-xl font-medium text-xs transition-all cursor-pointer active:scale-95 border border-slate-200"
            >
              <ArrowDownLeft className="h-3.5 w-3.5 text-indigo-600" />
              <span>{lang === 'tr' ? 'Stok Talebi İsteyin' : 'Request Stock'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenTransferModal('shipment')}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-xs shadow-xs transition-all cursor-pointer active:scale-95"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{lang === 'tr' ? 'Doğrudan Sevkiyat Yap' : 'Direct Ship Items'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: Left Branch Quick Inspection & Right Transfer History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BranchStockInspectorPanel
          storeId={storeId}
          lang={lang}
          isViewer={isViewer}
          allStores={allStores}
          inspectedBranchId={inspectedBranchId}
          setInspectedBranchId={setInspectedBranchId}
          inspectedBranchStock={inspectedBranchStock}
          loadingInspectedStock={loadingInspectedStock}
          inspectedSearch={inspectedSearch}
          setInspectedSearch={setInspectedSearch}
          fetchBranchStock={fetchBranchStock}
          onOpenTransferModal={handleOpenTransferModal}
          onQuickRequestProduct={(branchId, item) => {
            handleOpenTransferModal('request', branchId);
            handleAddProductToTransfer(item);
          }}
        />

        <TransferHistoryTable
          storeId={storeId}
          lang={lang}
          isViewer={isViewer}
          transfersCount={transfers.length}
          filteredTransfersCount={filteredTransfers.length}
          paginatedTransfers={paginatedTransfers}
          historyFilter={historyFilter}
          setHistoryFilter={setHistoryFilter}
          searchHistory={searchHistory}
          setSearchHistory={setSearchHistory}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          onUpdateStatus={handleUpdateStatus}
          onDeleteTransfer={handleDeleteTransfer}
          onShowDispatchNote={setShowDispatchNote}
        />
      </div>

      <NewStockTransferModal
        isOpen={showNewTransferModal}
        lang={lang}
        transferMode={transferMode}
        allStores={allStores}
        sourceStoreId={sourceStoreId}
        targetStoreId={targetStoreId}
        setTargetStoreId={setTargetStoreId}
        sourceProducts={sourceProducts}
        loadingSourceProducts={loadingSourceProducts}
        productSearch={productSearch}
        setProductSearch={setProductSearch}
        transferItems={transferItems}
        setTransferItems={setTransferItems}
        notes={notes}
        setNotes={setNotes}
        isSubmitting={isSubmitting}
        onClose={() => setShowNewTransferModal(false)}
        onToggleMode={handleToggleMode}
        onSourceStoreChange={handleSourceStoreChange}
        onAddProduct={handleAddProductToTransfer}
        onSubmit={handleSubmitTransfer}
      />

      <DispatchNoteModal
        dispatchNote={showDispatchNote}
        lang={lang}
        onClose={() => setShowDispatchNote(null)}
      />
    </div>
  );
}
