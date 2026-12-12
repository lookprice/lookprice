import React from 'react';
import {
  ChevronDown,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckCircle2,
  Menu,
  Archive,
  Sparkles,
  Eye,
  FileText
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';

export interface OfferLetterTargetPayload {
  property: any;
  initialOfferPrice?: string;
  initialClientName?: string;
  initialViewingDate?: string;
}

interface RealEstateCalendarListViewProps {
  listFilter: 'recent' | 'pending' | 'archived' | 'all';
  setListFilter: (filter: 'recent' | 'pending' | 'archived' | 'all') => void;
  recentCount: number;
  pendingCount: number;
  archivedCount: number;
  filteredTasksCount: number;
  listDisplayedTasks: any[];
  expandedTaskIds: Record<number, boolean>;
  toggleTaskExpand: (taskId: number) => void;
  resolvePropertyForTask: (task: any) => any;
  handleInspectProperty: (task: any, e?: React.MouseEvent) => void;
  handleOpenCompleteModal: (task: any, e?: React.MouseEvent) => void;
  onOpenOfferLetter: (target: OfferLetterTargetPayload) => void;
}

export const RealEstateCalendarListView: React.FC<RealEstateCalendarListViewProps> = ({
  listFilter,
  setListFilter,
  recentCount,
  pendingCount,
  archivedCount,
  filteredTasksCount,
  listDisplayedTasks,
  expandedTaskIds,
  toggleTaskExpand,
  resolvePropertyForTask,
  handleInspectProperty,
  handleOpenCompleteModal,
  onOpenOfferLetter
}) => {
  return (
    /* SINGLE-LINE COMPACT LIST VIEW WITH AUTOMATIC 2-DAY AGING / ARCHIVE */
    <div className="flex-1 p-2.5 sm:p-3 space-y-2 bg-slate-50/40">
      {/* Smart Aging Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200/80">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setListFilter("recent")}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer border transition-all ${
              listFilter === "recent"
                ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Güncel & Son 2 Gün</span>
            <span className={`px-1 rounded text-[9px] font-mono ${listFilter === "recent" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
              {recentCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setListFilter("pending")}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer border transition-all ${
              listFilter === "pending"
                ? "bg-amber-500 text-white border-amber-500 shadow-2xs font-black"
                : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Bekleyenler ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setListFilter("archived")}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer border transition-all ${
              listFilter === "archived"
                ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs font-black"
                : "bg-slate-100/80 hover:bg-slate-200/70 text-slate-600 border-slate-200"
            }`}
          >
            <Archive className="w-3 h-3" />
            <span>Geçmiş Arşiv ({archivedCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setListFilter("all")}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer border transition-all ${
              listFilter === "all"
                ? "bg-slate-800 text-white border-slate-800 font-black"
                : "bg-white hover:bg-slate-50 text-slate-500 border-slate-200"
            }`}
          >
            Tümü ({filteredTasksCount})
          </button>
        </div>

        <span className="text-[10px] text-slate-400 font-semibold hidden md:inline">
          Portföy detayını ekrandan çıkmadan görmek için "Portföy Künyesi" butonuna tıklayın
        </span>
      </div>

      {listDisplayedTasks.length === 0 ? (
        <div className="py-10 text-center bg-white rounded-xl border border-dashed border-slate-200">
          <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
          <p className="text-xs font-bold text-slate-500">Bu filtrede randevu kaydı bulunmuyor.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-2xs max-h-[540px] overflow-y-auto custom-scrollbar">
          {listDisplayedTasks.map((task) => {
            const property = resolvePropertyForTask(task);
            const taskDate = task.due_date ? parseISO(task.due_date) : new Date();
            const isExpanded = !!expandedTaskIds[task.id];
            const regionText = property?.kktc_region && property?.location && property.kktc_region !== property.location
              ? `${property.kktc_region} / ${property.location}`
              : (property?.kktc_region || property?.location || 'KKTC');

            return (
              <div key={task.id} className={`transition-colors ${isExpanded ? 'bg-indigo-50/25' : 'hover:bg-slate-50/90'}`}>
                {/* Single-Line Horizontal Row */}
                <div
                  onClick={() => toggleTaskExpand(task.id)}
                  className="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      className="p-0.5 text-slate-400 hover:text-indigo-600 shrink-0"
                      title="Detayları Aç / Kapat"
                    >
                      {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-indigo-600" /> : <Menu className="w-3.5 h-3.5" />}
                    </button>

                    <span className="text-[10px] font-mono font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100 shrink-0">
                      {format(taskDate, 'd MMM yyyy HH:mm', { locale: tr })}
                    </span>

                    {property?.reference_no && (
                      <button
                        type="button"
                        onClick={(e) => handleInspectProperty(task, e)}
                        className="text-[9px] font-mono font-black bg-amber-100 hover:bg-amber-200 text-slate-950 px-1.5 py-0.5 rounded border border-amber-300 shrink-0 cursor-pointer transition-colors"
                        title="Ekrandan çıkmadan portföy künyesini aç"
                      >
                        {property.reference_no}
                      </button>
                    )}

                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                      <MapPin className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                      <span className="truncate max-w-[110px]">{regionText}</span>
                    </span>

                    <span className="text-xs font-bold text-slate-900 truncate">
                      {property?.title || task.description}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {property && (
                      <button
                        type="button"
                        onClick={(e) => handleInspectProperty(task, e)}
                        className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-[10px] font-black flex items-center gap-1 transition cursor-pointer"
                        title="Aynı ekrandan çıkmadan portföy bilgilerini ve fotoğraflarını gör"
                      >
                        <Eye className="w-3 h-3" />
                        <span className="hidden sm:inline">Portföy Künyesi</span>
                      </button>
                    )}

                    {task.is_completed ? (
                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Sonuçlandı</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleOpenCompleteModal(task, e)}
                        className="px-2.5 py-0.5 bg-slate-900 hover:bg-indigo-600 text-white rounded text-[10px] font-black transition cursor-pointer flex items-center gap-1 shadow-2xs"
                        title="Geziyi sonuçlandır ve Pipeline'da hangi statüde devam edeceğini seç"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Sonuçlandır & Pipeline</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Collapsible Detail Panel */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border-t border-slate-200/60 bg-slate-50/80"
                    >
                      <div className="px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                        <div className="space-y-1">
                          <span className="text-[9px] font-black uppercase text-slate-400 block">Portföy Künyesi</span>
                          <p className="font-bold text-slate-900">{property?.title || 'Genel Randevu'}</p>
                          <p className="text-[10px] text-slate-600 font-semibold">
                            REF: <strong className="font-mono text-slate-900">{property?.reference_no || '-'}</strong> • Bölge: <strong>{regionText}</strong>
                          </p>
                          {property && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <button
                                type="button"
                                onClick={(e) => handleInspectProperty(task, e)}
                                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Portföy Bilgileri</span>
                              </button>
                              {property.listing_intent !== 'rent' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenOfferLetter({
                                      property,
                                      initialOfferPrice: String(property.price || ''),
                                      initialViewingDate: task.due_date ? String(task.due_date).split('T')[0] : undefined
                                    });
                                  }}
                                  className="px-2.5 py-1 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-lg text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                                  title="Mülk gezisi esnasında potansiyel alıcının mülk sahibine sunacağı resmi Fiyat Teklif Mektubu'nu hazırla"
                                >
                                  <FileText className="w-3 h-3 text-slate-950" />
                                  <span>Teklif Mektubu</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[9px] font-black uppercase text-slate-400 block">Müşteri & Gezi Detayı</span>
                          <p className="font-semibold text-slate-800">{task.description}</p>
                          {task.completion_note && (
                            <p className="mt-1 text-[10px] text-slate-700 font-medium bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                              <strong>Gezi Sonucu:</strong> {task.completion_note}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
