import React, { useState } from "react";
import {
  X,
  Building2,
  Bed,
  Receipt,
  Camera,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { HotelRoom } from "../HotelRoomManagement";
import { RoomGeneralTab } from "./roomEdit/RoomGeneralTab";
import { RoomPricingTab } from "./roomEdit/RoomPricingTab";
import { RoomSpecialDatesTab } from "./roomEdit/RoomSpecialDatesTab";
import { RoomMediaTab } from "./roomEdit/RoomMediaTab";

interface HotelRoomEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingRoom: HotelRoom | null;
  roomForm: any;
  setRoomForm: React.Dispatch<React.SetStateAction<any>>;
  bedConfig: any;
  setBedConfig: React.Dispatch<React.SetStateAction<any>>;
  handleSubmitRoom: (e: React.FormEvent) => void;
  handleImageFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  formatThousand: (val: any) => string;
  parseThousand: (val: string) => number;
  isTr: boolean;
}

export const HotelRoomEditModal: React.FC<HotelRoomEditModalProps> = ({
  isOpen,
  onClose,
  editingRoom,
  roomForm,
  setRoomForm,
  bedConfig,
  setBedConfig,
  handleSubmitRoom,
  handleImageFileUpload,
  formatThousand,
  parseThousand,
}) => {
  const [activeTab, setActiveTab] = useState<"general" | "pricing" | "special_dates" | "media">("general");

  if (!isOpen) return null;

  const syncBedSummary = (nextConfig: any) => {
    const parts: string[] = [];
    if (nextConfig.doubleBeds > 0) parts.push(`${nextConfig.doubleBeds} Çift Kişilik Yatak`);
    if (nextConfig.singleBeds > 0) parts.push(`${nextConfig.singleBeds} Tek Kişilik Yatak`);
    if (nextConfig.bunkBeds > 0) parts.push(`${nextConfig.bunkBeds} Ranza`);
    if (nextConfig.extraBeds > 0) parts.push(`${nextConfig.extraBeds} Ekstra Yatak`);
    if (nextConfig.floorMattress > 0) parts.push(`${nextConfig.floorMattress} Yer Yatağı`);
    if (nextConfig.babyCribs > 0) parts.push(`${nextConfig.babyCribs} Bebek Beşiği`);
    if (nextConfig.sofaBeds > 0) parts.push(`${nextConfig.sofaBeds} Çekyat`);

    const stdCapacity =
      nextConfig.doubleBeds * 2 +
      nextConfig.singleBeds +
      nextConfig.bunkBeds * 2 +
      nextConfig.extraBeds +
      nextConfig.floorMattress +
      nextConfig.sofaBeds;
    const suggestedCap = Math.max(1, stdCapacity);

    setRoomForm((rf: any) => ({
      ...rf,
      bed_info: parts.join(", "),
      capacity: suggestedCap,
      max_adults: suggestedCap,
      max_children: nextConfig.babyCribs > 0 ? nextConfig.babyCribs : suggestedCap > 2 ? 1 : 0,
    }));
  };

  const updateBedItem = (key: string, delta: number) => {
    const current = bedConfig[key] || 0;
    const nextVal = Math.max(0, current + delta);
    const nextConfig = { ...bedConfig, [key]: nextVal };
    setBedConfig(nextConfig);
    syncBedSummary(nextConfig);
  };

  const applyBedTemplate = (template: {
    d: number;
    s: number;
    b: number;
    ex: number;
    fl: number;
    cb: number;
    sf: number;
  }) => {
    const nextConfig = {
      doubleBeds: template.d,
      singleBeds: template.s,
      bunkBeds: template.b,
      extraBeds: template.ex,
      floorMattress: template.fl,
      babyCribs: template.cb,
      sofaBeds: template.sf,
    };
    setBedConfig(nextConfig);
    syncBedSummary(nextConfig);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[94vh] overflow-hidden text-slate-900 dark:text-slate-100">

        {/* COMPACT CORPORATE ILLUMINATED HEADER */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black border border-indigo-200 dark:border-indigo-800/60">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  {editingRoom ? `Oda #${editingRoom.room_number}` : "Yeni Oda Tanımla"}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                  {editingRoom ? "Düzenle & Güncelle" : "Oluştur"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* CORPORATE SEGMENTED TAB SELECTOR */}
        <div className="px-4 pt-2.5 pb-2 bg-slate-50/50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: "general", label: "Temel & Yatak", icon: <Bed className="h-3.5 w-3.5" /> },
            { id: "pricing", label: "Pansiyon Fiyatları", icon: <Receipt className="h-3.5 w-3.5" /> },
            { id: "special_dates", label: "Özel Sezon & Blokaj", icon: <Sparkles className="h-3.5 w-3.5" /> },
            { id: "media", label: "Galeri & Detay", icon: <Camera className="h-3.5 w-3.5" /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all text-xs cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* FORM CONTAINER - HIGH INFORMATION DENSITY */}
        <form onSubmit={handleSubmitRoom} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/30 dark:bg-slate-900/60">
          {activeTab === "general" && (
            <RoomGeneralTab
              roomForm={roomForm}
              setRoomForm={setRoomForm}
              bedConfig={bedConfig}
              onUpdateBedItem={updateBedItem}
              onApplyBedTemplate={applyBedTemplate}
            />
          )}

          {activeTab === "pricing" && (
            <RoomPricingTab
              roomForm={roomForm}
              setRoomForm={setRoomForm}
              formatThousand={formatThousand}
              parseThousand={parseThousand}
            />
          )}

          {activeTab === "special_dates" && (
            <RoomSpecialDatesTab
              roomForm={roomForm}
              setRoomForm={setRoomForm}
              formatThousand={formatThousand}
              parseThousand={parseThousand}
            />
          )}

          {activeTab === "media" && (
            <RoomMediaTab
              roomForm={roomForm}
              setRoomForm={setRoomForm}
              handleImageFileUpload={handleImageFileUpload}
            />
          )}

          {/* FOOTER ACTIONS */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{editingRoom ? "Güncelle & Kaydet" : "Odayı Ekle"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
