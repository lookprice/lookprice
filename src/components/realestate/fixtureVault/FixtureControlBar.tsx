import React from "react";
import {
  Camera,
  Upload,
  Trash2,
  Plus,
  Edit3,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { FixturePhotoItem } from "@/types";
import {
  FIXTURE_CONDITIONS,
  FIXTURE_ROOM_CATEGORIES,
  FixtureRoomCategory,
  getBaseFixtureName,
  getFixtureRoomCategory,
  getShortFixtureLabel,
} from "./fixtureVaultHelpers";

interface FixtureControlBarProps {
  photos: FixturePhotoItem[];
  presetList: string[];
  activeRoom: FixtureRoomCategory;
  setActiveRoom: (room: FixtureRoomCategory) => void;
  selectedName: string;
  setSelectedName: (name: string) => void;
  selectedCondition: string;
  setSelectedCondition: (cond: string) => void;
  selectedItemPhotos: FixturePhotoItem[];
  roomItems: string[];
  setFilterMode: (mode: "selected" | "all") => void;
  isEditingName: boolean;
  setIsEditingName: (val: boolean) => void;
  editingNameValue: string;
  setEditingNameValue: (val: string) => void;
  isAddingNew: boolean;
  setIsAddingNew: (val: boolean) => void;
  newItemNameValue: string;
  setNewItemNameValue: (val: string) => void;
  isRoomItemsOpen: boolean;
  setIsRoomItemsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isProcessing: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onRenameSelected: () => void;
  onAddNewItem: () => void;
  onConfirmAddNewItem: () => void;
  onDeleteSelectedItemName: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenLiveCamera: () => void;
}

export const FixtureControlBar: React.FC<FixtureControlBarProps> = ({
  photos,
  presetList,
  activeRoom,
  setActiveRoom,
  selectedName,
  setSelectedName,
  selectedCondition,
  setSelectedCondition,
  selectedItemPhotos,
  roomItems,
  setFilterMode,
  isEditingName,
  setIsEditingName,
  editingNameValue,
  setEditingNameValue,
  isAddingNew,
  setIsAddingNew,
  newItemNameValue,
  setNewItemNameValue,
  isRoomItemsOpen,
  setIsRoomItemsOpen,
  isProcessing,
  fileInputRef,
  onRenameSelected,
  onAddNewItem,
  onConfirmAddNewItem,
  onDeleteSelectedItemName,
  onFileUpload,
  onOpenLiveCamera,
}) => {
  return (
    <div className="p-2.5 sm:px-4 bg-slate-100 border-b-2 border-slate-300 shrink-0 space-y-2 w-full min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <label className="text-[11px] font-black text-slate-950 uppercase tracking-tight">
          1. Bölüm & Eşya Seçimi
        </label>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsAddingNew(false);
              setEditingNameValue(selectedName);
              setIsEditingName(!isEditingName);
            }}
            className="px-2 py-1 bg-white hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-md text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Seçili eşyanın adını değiştir"
          >
            <Edit3 className="w-3 h-3 text-indigo-600" />
            <span>Adı Değiştir</span>
          </button>
          <button
            type="button"
            onClick={onAddNewItem}
            className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-[10px] font-black flex items-center gap-0.5 cursor-pointer shadow-2xs"
            title="Seçili bölüme yeni eşya ekle"
          >
            <Plus className="w-3 h-3" />
            <span>Ekle</span>
          </button>
          <button
            type="button"
            onClick={onDeleteSelectedItemName}
            className="px-2 py-1 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-md text-[10px] font-black flex items-center gap-0.5 cursor-pointer shadow-2xs"
            title="Seçili eşyayı listeden sil"
          >
            <Trash2 className="w-3 h-3" />
            <span>Sil</span>
          </button>
        </div>
      </div>

      {/* Step 1: Room Category Tabs */}
      <div className="grid grid-cols-5 gap-1 w-full min-w-0">
        {FIXTURE_ROOM_CATEGORIES.map((room) => {
          const isRoomActive = activeRoom === room;
          const roomPhotoCount = photos.filter(
            (p) => getFixtureRoomCategory(p.name) === room
          ).length;
          const shortRoomTitle =
            room === "Yatak Odası"
              ? "Y. Odası"
              : room === "Balkon / Genel"
              ? "Genel"
              : room;
          return (
            <button
              key={room}
              type="button"
              onClick={() => {
                if (activeRoom === room) {
                  setIsRoomItemsOpen((prev) => !prev);
                } else {
                  setActiveRoom(room);
                  const firstInRoom = presetList.find(
                    (n) => getFixtureRoomCategory(n) === room
                  );
                  if (firstInRoom) {
                    setSelectedName(firstInRoom);
                  }
                  setIsRoomItemsOpen(true);
                }
                setFilterMode("selected");
              }}
              className={`px-1.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-black border transition flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 min-w-0 cursor-pointer ${
                isRoomActive
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span className="truncate max-w-full">{shortRoomTitle}</span>
              <span
                className={`px-1 py-0.2 rounded text-[9px] font-black leading-tight shrink-0 ${
                  isRoomActive
                    ? roomPhotoCount > 0
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-700 text-slate-200"
                    : roomPhotoCount > 0
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {roomPhotoCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Rename Bar when "Adı Değiştir" is clicked */}
      {isEditingName && (
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-lg border-2 border-indigo-600 w-full min-w-0">
          <input
            type="text"
            value={editingNameValue}
            onChange={(e) => setEditingNameValue(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1 text-xs font-black text-slate-950 bg-slate-50 border border-slate-300 rounded focus:outline-none"
            placeholder="Eşya adını düzenleyin..."
            autoFocus
          />
          <button
            type="button"
            onClick={onRenameSelected}
            className="px-2.5 py-1 bg-indigo-600 text-white text-xs font-black rounded cursor-pointer shrink-0"
          >
            Kaydet
          </button>
          <button
            type="button"
            onClick={() => setIsEditingName(false)}
            className="px-2 py-1 bg-slate-200 text-slate-800 text-xs font-bold rounded cursor-pointer shrink-0"
          >
            İptal
          </button>
        </div>
      )}

      {/* Inline Add New Item Bar when "+ Ekle" is clicked */}
      {isAddingNew && (
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-lg border-2 border-indigo-600 w-full min-w-0">
          <input
            type="text"
            value={newItemNameValue}
            onChange={(e) => setNewItemNameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onConfirmAddNewItem();
              }
            }}
            className="flex-1 min-w-0 px-2 py-1 text-xs font-black text-slate-950 bg-slate-50 border border-slate-300 rounded focus:outline-none"
            placeholder={`${activeRoom} - Yeni Eşya Adı...`}
            autoFocus
          />
          <button
            type="button"
            onClick={onConfirmAddNewItem}
            className="px-2.5 py-1 bg-indigo-600 text-white text-xs font-black rounded cursor-pointer shrink-0"
          >
            Ekle
          </button>
          <button
            type="button"
            onClick={() => setIsAddingNew(false)}
            className="px-2 py-1 bg-slate-200 text-slate-800 text-xs font-bold rounded cursor-pointer shrink-0"
          >
            İptal
          </button>
        </div>
      )}

      {/* Step 2: Items inside Selected Room (Collapsible, Default Closed) */}
      <div className="bg-white border border-slate-300 rounded-lg w-full min-w-0 max-w-full overflow-hidden">
        <button
          type="button"
          onClick={() => setIsRoomItemsOpen((prev) => !prev)}
          className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <span className="uppercase tracking-wider font-black text-slate-800 truncate">
            {activeRoom} Eşyaları ({roomItems.length})
          </span>
          <span className="inline-flex items-center gap-1 text-indigo-700 font-black truncate shrink-0">
            <span className="truncate">Seçili: {getShortFixtureLabel(selectedName)}</span>
            {isRoomItemsOpen ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </span>
        </button>
        {isRoomItemsOpen && (
          <div className="px-2 pb-2 pt-1 border-t border-slate-200 flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {roomItems.map((name) => {
              const count = photos.filter(
                (p) => getBaseFixtureName(p.name).toLowerCase() === name.toLowerCase()
              ).length;
              const isSelected = selectedName === name;
              const shortLabel = getShortFixtureLabel(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setSelectedName(name);
                    setFilterMode("selected");
                    setIsRoomItemsOpen(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition flex items-center gap-1.5 max-w-full min-w-0 cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-700 shadow-xs"
                      : count > 0
                      ? "bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100"
                      : "bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span className="truncate">{shortLabel}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[9px] font-black shrink-0 ${
                      isSelected
                        ? "bg-white text-indigo-700"
                        : count > 0
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: Condition & Camera / Gallery Upload Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center w-full min-w-0">
        <div className="sm:col-span-5 flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white border-2 border-slate-300 overflow-hidden shrink-0 flex items-center justify-center relative shadow-2xs">
            {selectedItemPhotos.length > 0 ? (
              <img
                src={selectedItemPhotos[0].url}
                alt={selectedName}
                className="w-full h-full object-cover"
              />
            ) : (
              <Camera className="w-4 h-4 text-slate-400" />
            )}
            <span
              className={`absolute -top-1 -right-1 text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow ${
                selectedItemPhotos.length > 0
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-300 text-slate-800"
              }`}
            >
              {selectedItemPhotos.length}
            </span>
          </div>

          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="flex-1 min-w-0 bg-white border-2 border-slate-300 rounded-lg px-2 py-1.5 text-[11px] text-slate-950 font-bold focus:outline-none focus:border-indigo-600 cursor-pointer shadow-2xs truncate"
            title="Eşya Niteliği / Durumu"
          >
            {FIXTURE_CONDITIONS.map((cond) => (
              <option key={cond} value={cond} className="text-[11px]">
                Durum: {cond}
              </option>
            ))}
          </select>
        </div>

        {/* Action Buttons: Canlı Foto Çek & Yükle */}
        <div className="sm:col-span-7 grid grid-cols-2 gap-1.5 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={onFileUpload}
          />

          <button
            type="button"
            disabled={isProcessing}
            onClick={onOpenLiveCamera}
            className="flex items-center justify-center gap-1 px-2.5 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-black text-xs rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer min-w-0"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Canlı Foto Çek</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1 px-2.5 py-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-black text-xs rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer min-w-0"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Galeriden Yükle</span>
          </button>
        </div>
      </div>
    </div>
  );
};
