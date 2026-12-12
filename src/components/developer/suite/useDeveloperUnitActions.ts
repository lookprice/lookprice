import React, { useState } from "react";
import { toast } from "sonner";
import {
  createDefaultBatchForm,
  createDefaultNewUnitForm,
  getDeveloperAuthHeaders,
} from "./developerSuiteSelectors";

interface UseDeveloperUnitActionsParams {
  storeId?: number;
  user?: any;
  activeProjectId: number;
  setUnits: React.Dispatch<React.SetStateAction<any[]>>;
  droneTargetUnit: any | null;
  setDroneTargetUnit: React.Dispatch<React.SetStateAction<any | null>>;
  fetchOverview: () => Promise<void>;
}

export function useDeveloperUnitActions({
  storeId,
  user,
  activeProjectId,
  setUnits,
  droneTargetUnit,
  setDroneTargetUnit,
  fetchOverview,
}: UseDeveloperUnitActionsParams) {
  const [isAddUnitOpen, setIsAddUnitOpen] = useState(false);
  const [isBatchGeneratorOpen, setIsBatchGeneratorOpen] = useState(false);
  const [generatingBatch, setGeneratingBatch] = useState(false);

  const [newUnitForm, setNewUnitForm] = useState(() => createDefaultNewUnitForm());
  const [batchForm, setBatchForm] = useState(() => createDefaultBatchForm());

  const [customBlocksByProject, setCustomBlocksByProject] = useState<Record<number, string[]>>({});
  const [isAddingCustomBlock, setIsAddingCustomBlock] = useState<boolean>(false);
  const [newCustomBlockName, setNewCustomBlockName] = useState<string>("");

  const [revisingUnit, setRevisingUnit] = useState<any | null>(null);
  const [savingUnitRevision, setSavingUnitRevision] = useState(false);
  const [revisingGroup, setRevisingGroup] = useState<any | null>(null);
  const [editingUnitPrices, setEditingUnitPrices] = useState<Record<number, number>>({});

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch("/api/developer-projects/units", {
        method: "POST",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ ...newUnitForm, project_id: activeProjectId, store_id: sid }),
      });
      if (res.ok) {
        const created = await res.json();
        setUnits((prev) => [created, ...prev]);
        setIsAddUnitOpen(false);
        toast.success(
          `${created.block_name} / ${created.unit_number} eklendi ve canlı envantere işlendi.`
        );
      }
    } catch {
      toast.error("Ünite eklenemedi.");
    }
  };

  const handleBatchGenerateUnits = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setGeneratingBatch(true);
      const sid = storeId || user?.store_id || 1;
      const res = await fetch("/api/developer-projects/units/batch-generate", {
        method: "POST",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ ...batchForm, project_id: activeProjectId, store_id: sid }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsBatchGeneratorOpen(false);
        toast.success(
          `${data.createdCount} adet bağımsız bölüm üretildi ve canlı envantere işlendi.`
        );
        await fetchOverview();
      } else {
        toast.error(data.error || "Toplu seri üretimi başarısız.");
      }
    } catch {
      toast.error("Toplu bağımsız bölüm üretilirken hata oluştu.");
    } finally {
      setGeneratingBatch(false);
    }
  };

  const handleSaveUnitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisingUnit?.id) return;
    try {
      setSavingUnitRevision(true);
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/units/${revisingUnit.id}`, {
        method: "PATCH",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({
          store_id: sid,
          project_id: revisingUnit.project_id,
          block_name: revisingUnit.block_name,
          floor_level: revisingUnit.floor_level,
          unit_number: revisingUnit.unit_number,
          unit_type: revisingUnit.unit_type,
          gross_sqm: Number(revisingUnit.gross_sqm) || 80,
          net_sqm: Number(revisingUnit.net_sqm) || 64,
          terrace_sqm: Number(revisingUnit.terrace_sqm) || 16,
          view_direction: revisingUnit.view_direction,
          facade_orientation: revisingUnit.facade_orientation,
          position_tag: revisingUnit.position_tag,
          price: Number(revisingUnit.price) || 150000,
          status: revisingUnit.status,
          optioned_client_name: revisingUnit.optioned_client_name || "",
          closing_stage: revisingUnit.closing_stage || "",
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUnits((prev) => prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)));
        if (droneTargetUnit?.id === updated.id)
          setDroneTargetUnit({ ...droneTargetUnit, ...updated });
        setRevisingUnit(null);
        toast.success(
          `${updated.block_name} • Kapı No: ${updated.unit_number} revize edildi ve canlı web vitrinine işlendi.`
        );
      } else {
        toast.error("Ünite revizyonu kaydedilemedi.");
      }
    } catch {
      toast.error("Ünite revizyonu sırasında hata oluştu.");
    } finally {
      setSavingUnitRevision(false);
    }
  };

  const handleSaveGroupBulkRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisingGroup || revisingGroup.unitIds.length === 0) return;
    try {
      setSavingUnitRevision(true);
      const sid = storeId || user?.store_id || 1;
      const res = await fetch("/api/developer-projects/units/bulk-group-revise", {
        method: "POST",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({
          store_id: sid,
          unitIds: revisingGroup.unitIds,
          new_block_name: revisingGroup.block_name || undefined,
          new_unit_type: revisingGroup.unit_type || undefined,
          new_view_direction: revisingGroup.view_direction || undefined,
          new_floor_level: revisingGroup.floor_level || undefined,
          new_status: revisingGroup.status || undefined,
          new_price: revisingGroup.price ? Number(revisingGroup.price) : undefined,
          gross_sqm: revisingGroup.gross_sqm ? Number(revisingGroup.gross_sqm) : undefined,
          net_sqm: revisingGroup.net_sqm ? Number(revisingGroup.net_sqm) : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRevisingGroup(null);
        toast.success(
          `${data.updatedCount} adet bağımsız bölüm toplu revize edildi ve canlı vitrine yansıtıldı.`
        );
        await fetchOverview();
      } else {
        toast.error(data.error || "Toplu grup revizyonu başarısız.");
      }
    } catch {
      toast.error("Grup revizyonu kaydedilemedi.");
    } finally {
      setSavingUnitRevision(false);
    }
  };

  const handleDeleteUnit = async (unitId: number, unitNoLabel?: string) => {
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/units/${unitId}?store_id=${sid}`, {
        method: "DELETE",
        headers: getDeveloperAuthHeaders(),
      });
      if (res.ok) {
        setUnits((prev) => prev.filter((u) => Number(u.id) !== Number(unitId)));
        if (revisingUnit && Number(revisingUnit.id) === Number(unitId)) setRevisingUnit(null);
        toast.success(
          unitNoLabel
            ? `Bağımsız bölüm Kapı No ${unitNoLabel} portföyden kaldırıldı.`
            : "Bağımsız bölüm kapı numarası portföyden kaldırıldı."
        );
      } else {
        toast.error("Bağımsız bölüm silinemedi.");
      }
    } catch {
      toast.error("Bağımsız bölüm silinemedi.");
    }
  };

  const handleDeleteUnitGroup = async (unitIds: number[], groupLabel: string) => {
    if (!Array.isArray(unitIds) || unitIds.length === 0) return;
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch("/api/developer-projects/units/bulk-delete", {
        method: "POST",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ store_id: sid, unitIds }),
      });
      if (res.ok) {
        const idSet = new Set(unitIds.map((id) => Number(id)));
        setUnits((prev) => prev.filter((u) => !idSet.has(Number(u.id))));
        if (revisingUnit && idSet.has(Number(revisingUnit.id))) setRevisingUnit(null);
        if (revisingGroup) setRevisingGroup(null);
        toast.success(
          `${groupLabel} grubundaki ${unitIds.length} adet bağımsız bölüm kapı numarası silindi.`
        );
      } else {
        toast.error("Grup kapı numaraları silinemedi.");
      }
    } catch {
      toast.error("Toplu kapı numarası silme sırasında hata oluştu.");
    }
  };

  const handleUnitStatusChange = async (unitId: number, newStatus: string) => {
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/units/${unitId}`, {
        method: "PATCH",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ store_id: sid, status: newStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUnits((prev) => prev.map((u) => (u.id === unitId ? { ...u, ...updated } : u)));
        if (droneTargetUnit?.id === unitId) {
          setDroneTargetUnit((prev: any) => (prev ? { ...prev, ...updated } : prev));
        }
        toast.success(
          `Kapı No ${updated.unit_number} statüsü güncellendi ve canlı portföye işlendi.`
        );
      }
    } catch {
      toast.error("Ünite durumu güncellenemedi.");
    }
  };

  const handleUnitPriceSave = async (unitId: number) => {
    const newPrice = editingUnitPrices[unitId];
    if (newPrice === undefined || newPrice <= 0) return;
    try {
      const sid = storeId || user?.store_id || 1;
      const res = await fetch(`/api/developer-projects/units/${unitId}`, {
        method: "PATCH",
        headers: getDeveloperAuthHeaders(),
        body: JSON.stringify({ store_id: sid, price: newPrice }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUnits((prev) => prev.map((u) => (u.id === unitId ? { ...u, ...updated } : u)));
        setEditingUnitPrices((prev) => {
          const copy = { ...prev };
          delete copy[unitId];
          return copy;
        });
        toast.success(
          `Kapı No ${updated.unit_number} fiyatı £${new Intl.NumberFormat("tr-TR").format(newPrice)} olarak güncellendi.`
        );
      }
    } catch {
      toast.error("Fiyat güncellenemedi.");
    }
  };

  const handleConfirmAddCustomBlock = (
    targetProjId: number,
    onSelectBlock?: (blk: string) => void
  ) => {
    const clean = newCustomBlockName.trim();
    if (!clean) {
      toast.error("Lütfen eklenecek blok adını yazın.");
      return;
    }
    setCustomBlocksByProject((prev) => ({
      ...prev,
      [targetProjId]: Array.from(new Set([clean, ...(prev[targetProjId] || [])])),
    }));
    if (onSelectBlock) onSelectBlock(clean);
    setNewCustomBlockName("");
    setIsAddingCustomBlock(false);
    toast.success(`"${clean}" blok listesine eklendi ve seçildi.`);
  };

  return {
    isAddUnitOpen,
    setIsAddUnitOpen,
    isBatchGeneratorOpen,
    setIsBatchGeneratorOpen,
    generatingBatch,
    newUnitForm,
    setNewUnitForm,
    batchForm,
    setBatchForm,
    customBlocksByProject,
    isAddingCustomBlock,
    setIsAddingCustomBlock,
    newCustomBlockName,
    setNewCustomBlockName,
    revisingUnit,
    setRevisingUnit,
    savingUnitRevision,
    revisingGroup,
    setRevisingGroup,
    editingUnitPrices,
    setEditingUnitPrices,
    handleAddUnit,
    handleBatchGenerateUnits,
    handleSaveUnitRevision,
    handleSaveGroupBulkRevision,
    handleDeleteUnit,
    handleDeleteUnitGroup,
    handleUnitStatusChange,
    handleUnitPriceSave,
    handleConfirmAddCustomBlock,
  };
}
