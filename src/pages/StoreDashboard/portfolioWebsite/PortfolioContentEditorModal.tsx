import React from "react";
import { Type, X } from "lucide-react";
import { LiteRichEditor } from "../../../components/LiteRichEditor";
import { EditingLinkInfo, FooterLinkItem } from "./portfolioWebsiteTypes";

interface PortfolioContentEditorModalProps {
  lang: string;
  isOpen: boolean;
  editingLinkInfo: EditingLinkInfo | null;
  quickLinks: FooterLinkItem[];
  corporateLinks: FooterLinkItem[];
  setQuickLinks: React.Dispatch<React.SetStateAction<FooterLinkItem[]>>;
  setCorporateLinks: React.Dispatch<React.SetStateAction<FooterLinkItem[]>>;
  onClose: () => void;
}

export const PortfolioContentEditorModal: React.FC<
  PortfolioContentEditorModalProps
> = ({
  lang,
  isOpen,
  editingLinkInfo,
  quickLinks,
  corporateLinks,
  setQuickLinks,
  setCorporateLinks,
  onClose,
}) => {
  if (!isOpen || !editingLinkInfo) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Type className="w-5 h-5 text-indigo-500" />
            {lang === "tr" ? "İçerik Editörü" : "Content Editor"}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-0 flex-1 bg-white">
          <LiteRichEditor
            value={
              (editingLinkInfo.list === "quick" ? quickLinks : corporateLinks)[
                editingLinkInfo.index
              ].content || ""
            }
            onChange={(newContent) => {
              if (editingLinkInfo.list === "quick") {
                setQuickLinks((prev) =>
                  prev.map((l, i) =>
                    i === editingLinkInfo.index
                      ? { ...l, content: newContent }
                      : l,
                  ),
                );
              } else {
                setCorporateLinks((prev) =>
                  prev.map((l, i) =>
                    i === editingLinkInfo.index
                      ? { ...l, content: newContent }
                      : l,
                  ),
                );
              }
            }}
            minHeight="400px"
            placeholder="Sayfa içeriğini buraya giriniz..."
          />
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-sm"
          >
            {lang === "tr" ? "Kaydet & Kapat" : "Save & Close"}
          </button>
        </div>
      </div>
    </div>
  );
};
