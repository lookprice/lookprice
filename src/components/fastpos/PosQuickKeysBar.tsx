import React from "react";
import { Plus, Settings2 } from "lucide-react";

export type QuickKeysPlacement = "grid_top" | "grid_bottom" | "cart_top" | "hidden";
export type QuickKeyColor = "indigo" | "emerald" | "amber" | "rose" | "sky" | "slate";

export interface PosQuickKey {
  id: string;
  label: string;
  price: number;
  askPrice?: boolean;
  tax_rate: number;
  color: QuickKeyColor;
  productId?: number | null;
  unitLabel?: string;
}

export const QUICK_KEY_COLOR_MAP: Record<
  QuickKeyColor,
  { bg: string; hover: string; border: string; text: string; badge: string }
> = {
  indigo: {
    bg: "bg-indigo-50",
    hover: "hover:bg-indigo-100",
    border: "border-indigo-200",
    text: "text-indigo-950",
    badge: "bg-indigo-600 text-white",
  },
  emerald: {
    bg: "bg-emerald-50",
    hover: "hover:bg-emerald-100",
    border: "border-emerald-200",
    text: "text-emerald-950",
    badge: "bg-emerald-600 text-white",
  },
  amber: {
    bg: "bg-amber-50",
    hover: "hover:bg-amber-100",
    border: "border-amber-300",
    text: "text-amber-950",
    badge: "bg-amber-600 text-white",
  },
  rose: {
    bg: "bg-rose-50",
    hover: "hover:bg-rose-100",
    border: "border-rose-200",
    text: "text-rose-950",
    badge: "bg-rose-600 text-white",
  },
  sky: {
    bg: "bg-sky-50",
    hover: "hover:bg-sky-100",
    border: "border-sky-200",
    text: "text-sky-950",
    badge: "bg-sky-600 text-white",
  },
  slate: {
    bg: "bg-slate-100",
    hover: "hover:bg-slate-200",
    border: "border-slate-300",
    text: "text-slate-900",
    badge: "bg-slate-800 text-white",
  },
};

export const QUICK_KEY_PRESETS: Record<string, { label: string; keys: PosQuickKey[] }> = {
  stationery: {
    label: "Kırtasiye",
    keys: [
      { id: "qk_photocopy", label: "Fotokopi", price: 3, askPrice: false, tax_rate: 20, color: "indigo", unitLabel: "Sayfa" },
      { id: "qk_color_print", label: "Renkli Çıktı", price: 10, askPrice: false, tax_rate: 20, color: "sky", unitLabel: "Sayfa" },
      { id: "qk_spiral", label: "Spiral Cilt", price: 45, askPrice: false, tax_rate: 20, color: "amber", unitLabel: "Adet" },
      { id: "qk_bag", label: "Alışveriş Poşeti", price: 0.5, askPrice: false, tax_rate: 20, color: "slate", unitLabel: "Adet" },
      { id: "qk_open_item", label: "Açık Kırtasiye Tutarı", price: 0, askPrice: true, tax_rate: 20, color: "emerald", unitLabel: "Tutar" },
    ],
  },
  bakery_grocery: {
    label: "Fırın & Manav",
    keys: [
      { id: "qk_bread", label: "Ekmek", price: 12.5, askPrice: false, tax_rate: 1, color: "amber", unitLabel: "Adet" },
      { id: "qk_simit", label: "Simit / Poğaça", price: 20, askPrice: false, tax_rate: 10, color: "rose", unitLabel: "Adet" },
      { id: "qk_greens", label: "Yeşillik / Demet", price: 15, askPrice: false, tax_rate: 1, color: "emerald", unitLabel: "Demet" },
      { id: "qk_weight_open", label: "Açık Tartı / Manav", price: 0, askPrice: true, tax_rate: 1, color: "sky", unitLabel: "Tutar" },
      { id: "qk_bag_bakery", label: "Poşet", price: 0.5, askPrice: false, tax_rate: 20, color: "slate", unitLabel: "Adet" },
    ],
  },
  cafe_buffet: {
    label: "Kafe & Büfe",
    keys: [
      { id: "qk_food_bev", label: "Yiyecek & İçecek", price: 0, askPrice: true, tax_rate: 10, color: "indigo", unitLabel: "Tutar" },
      { id: "qk_tea", label: "Çay", price: 25, askPrice: false, tax_rate: 10, color: "amber", unitLabel: "Bardak" },
      { id: "qk_water", label: "Su 0.5L", price: 15, askPrice: false, tax_rate: 1, color: "sky", unitLabel: "Adet" },
      { id: "qk_package", label: "Paket / Servis", price: 20, askPrice: false, tax_rate: 10, color: "emerald", unitLabel: "Adet" },
    ],
  },
};

interface PosQuickKeysBarProps {
  lang: string;
  quickKeys: PosQuickKey[];
  placement: QuickKeysPlacement;
  compact?: boolean;
  onTriggerKey: (key: PosQuickKey) => void;
  onOpenManager: () => void;
}

export const PosQuickKeysBar: React.FC<PosQuickKeysBarProps> = ({
  lang,
  quickKeys,
  placement,
  compact = false,
  onTriggerKey,
  onOpenManager,
}) => {
  if (placement === "hidden") return null;

  return (
    <div
      className={
        compact
          ? "w-full max-w-full min-w-0 px-1 py-0.5 shrink-0 overflow-hidden"
          : "w-full max-w-full min-w-0 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs shrink-0 overflow-hidden"
      }
    >
      <div
        className={`flex flex-wrap items-center gap-1 sm:gap-1.5 w-full max-w-full min-w-0 ${
          compact
            ? "max-h-[54px] sm:max-h-[68px] overflow-y-auto custom-scrollbar pr-0.5"
            : "max-h-20 sm:max-h-24 overflow-y-auto custom-scrollbar pr-0.5"
        }`}
      >
        {quickKeys.map((qk) => {
          const theme = QUICK_KEY_COLOR_MAP[qk.color || "indigo"] || QUICK_KEY_COLOR_MAP.indigo;
          return (
            <button
              key={qk.id}
              type="button"
              onClick={() => onTriggerKey(qk)}
              className={`${
                compact
                  ? "px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md sm:rounded-lg"
                  : "px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl"
              } border ${theme.bg} ${theme.hover} ${theme.border} ${theme.text} flex items-center gap-1 sm:gap-1.5 text-left transition-all active:scale-95 cursor-pointer shadow-2xs max-w-full min-w-0`}
            >
              <span
                className={`${
                  compact ? "text-[10px] sm:text-[11px]" : "text-[11px] sm:text-xs"
                } font-semibold leading-none truncate max-w-[110px] sm:max-w-[130px]`}
              >
                {qk.label}
              </span>
              <span
                className={`px-1 sm:px-1.5 py-0.5 rounded-md ${
                  compact ? "text-[9px] sm:text-[9.5px]" : "text-[9.5px] sm:text-[10px]"
                } font-semibold leading-none tabular-nums shrink-0 ${theme.badge}`}
              >
                {qk.askPrice ? (lang === "tr" ? "Tutar Sor" : "Ask ₺") : `${Number(qk.price || 0).toFixed(2)} ₺`}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenManager}
          title={lang === "tr" ? "Hızlı Tuşları Yönet & Konumu Ayarla" : "Manage Quick Keys"}
          className={`${
            quickKeys.length > 0 ? "hidden sm:flex" : "flex"
          } ${
            compact ? "px-1.5 py-1 rounded-lg" : "px-2 py-1.5 rounded-xl"
          } bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold items-center gap-1 cursor-pointer transition-all shrink-0`}
        >
          {quickKeys.length === 0 ? (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === "tr" ? "Hızlı Tuş Ekle" : "Add Quick Keys"}</span>
            </>
          ) : (
            <Settings2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
};
