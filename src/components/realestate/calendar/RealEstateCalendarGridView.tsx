import React from 'react';
import {
  ChevronRight,
  ChevronDown,
  Calendar as CalendarIcon,
  User,
  CheckCircle2,
  Menu,
  Eye,
  Building2,
  FileText
} from 'lucide-react';
import { format, isSameMonth, isSameDay, parseISO, isToday } from 'date-fns';
import { tr } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import type { OfferLetterTargetPayload } from './RealEstateCalendarListView';

interface RealEstateCalendarGridViewProps {
  viewMode: 'week' | 'month';
  calendarDays: Date[];
  monthStart: Date;
  selectedDay: Date | null;
  setSelectedDay: (day: Date) => void;
  selectedDayTasks: any[];
  getDayTasks: (day: Date) => any[];
  resolvePropertyForTask: (task: any) => any;
  expandedTaskIds: Record<number, boolean>;
  setExpandedTaskIds: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  toggleTaskExpand: (taskId: number) => void;
  handleInspectProperty: (task: any, e?: React.MouseEvent) => void;
  handleOpenCompleteModal: (task: any, e?: React.MouseEvent) => void;
  onOpenOfferLetter: (target: OfferLetterTargetPayload) => void;
}

export const RealEstateCalendarGridView: React.FC<RealEstateCalendarGridViewProps> = ({
  viewMode,
  calendarDays,
  monthStart,
  selectedDay,
  setSelectedDay,
  selectedDayTasks,
  getDayTasks,
  resolvePropertyForTask,
  expandedTaskIds,
  setExpandedTaskIds,
  toggleTaskExpand,
  handleInspectProperty,
  handleOpenCompleteModal,
  onOpenOfferLetter
}) => {
  return (
    /* COMPACT CALENDAR GRID (DEFAULT WEEKLY) & COMPACT COLLAPSIBLE SIDEBAR */
    <div className="flex flex-col lg:flex-row flex-1">
      {/* Calendar Grid */}
      <div className="flex-1 p-2.5 sm:p-3 border-b lg:border-b-0 lg:border-r border-slate-200/80">
        <div className="grid grid-cols-7 gap-1 bg-slate-200/70 border border-slate-200 rounded-xl overflow-hidden">
          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(day => (
            <div key={day} className="bg-slate-50 py-1.5 text-center text-[10px] font-black text-slate-500 uppercase tracking-wider">
              {day}
            </div>
          ))}
          {calendarDays.map((day, idx) => {
            const dayTasks = getDayTasks(day);
            const isSelected = selectedDay && isSameDay(day, selectedDay);
            const isCurrentMonth = isSameMonth(day, monthStart);

            return (
              <div
                key={idx}
                onClick={() => setSelectedDay(day)}
                className={`${
                  viewMode === 'week' ? 'min-h-[120px] sm:min-h-[145px]' : 'min-h-[64px] sm:min-h-[78px]'
                } bg-white p-1.5 transition-all cursor-pointer group relative flex flex-col justify-between ${
                  !isCurrentMonth && viewMode === 'month' ? 'bg-slate-50/60 opacity-55' : 'hover:bg-indigo-50/30'
                } ${isSelected ? 'ring-2 ring-inset ring-indigo-500 bg-indigo-50/40' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-black w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full transition-colors ${
                    isToday(day) ? 'bg-indigo-600 text-white shadow-2xs' :
                    isCurrentMonth ? 'text-slate-800' : 'text-slate-400'
                  }`}>
                    {format(day, 'd')}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="text-[9px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded border border-emerald-200">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1 mt-1 overflow-hidden">
                  {dayTasks.slice(0, viewMode === 'week' ? 4 : 2).map((task, tidx) => {
                    const property = resolvePropertyForTask(task);
                    return (
                      <div
                        key={tidx}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDay(day);
                          setExpandedTaskIds(prev => ({ ...prev, [task.id]: true }));
                        }}
                        className={`text-[9px] font-semibold px-1.5 py-0.5 rounded truncate border ${
                          task.is_completed
                            ? 'bg-slate-50 text-slate-600 border-slate-200'
                            : 'bg-indigo-50/90 text-indigo-900 border-indigo-100 hover:bg-indigo-100'
                        }`}
                        title={`${property?.reference_no ? `[${property.reference_no}] ` : ''}${property?.title || task.description}`}
                      >
                        <span className="font-mono font-bold text-indigo-600 mr-1">{format(parseISO(task.due_date), 'HH:mm')}</span>
                        <span>{property?.reference_no ? `${property.reference_no} ` : ''}{property?.title || task.description}</span>
                      </div>
                    );
                  })}
                  {dayTasks.length > (viewMode === 'week' ? 4 : 2) && (
                    <div className="text-[8px] font-bold text-slate-400 text-center">
                      + {dayTasks.length - (viewMode === 'week' ? 4 : 2)} daha
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Day Detail Sidebar: Compact Collapsible Hamburger-Style List */}
      <div className="w-full lg:w-88 bg-slate-50/60 p-2.5 sm:p-3 shrink-0 flex flex-col gap-2">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
          <div>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              {selectedDay ? format(selectedDay, 'd MMMM yyyy', { locale: tr }) : 'Gün Seçiniz'}
            </h3>
            <p className="text-[10px] text-slate-500 font-semibold">
              {selectedDayTasks.length} Planlanmış Gezi — Künye & Sonuç için tıklayın
            </p>
          </div>
          {selectedDay && (
            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-lg font-black text-[10px]">
              {format(selectedDay, 'EEEE', { locale: tr })}
            </span>
          )}
        </div>

        <div className="space-y-1.5 max-h-[420px] overflow-y-auto custom-scrollbar pr-0.5">
          {selectedDayTasks.length === 0 ? (
            <div className="py-8 text-center bg-white rounded-xl border border-dashed border-slate-200">
              <CalendarIcon className="w-6 h-6 text-slate-300 mx-auto mb-1" />
              <p className="text-[11px] font-semibold text-slate-400">Bu tarihte randevu yok.</p>
            </div>
          ) : (
            selectedDayTasks.map((task) => {
              const property = resolvePropertyForTask(task);
              const isExpanded = !!expandedTaskIds[task.id];
              const regionLabel = property?.kktc_region && property?.location && property.kktc_region !== property.location
                ? `${property.kktc_region} / ${property.location}`
                : (property?.kktc_region || property?.location || 'KKTC');

              return (
                <div
                  key={task.id}
                  className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all"
                >
                  {/* Compact Single-Line Hamburger Row */}
                  <div
                    onClick={() => toggleTaskExpand(task.id)}
                    className="px-2.5 py-2 flex items-center justify-between gap-1.5 cursor-pointer hover:bg-slate-50 transition-colors select-none"
                  >
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <Menu className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[10px] font-mono font-black bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100 shrink-0">
                        {format(parseISO(task.due_date), 'HH:mm')}
                      </span>
                      {property?.reference_no && (
                        <button
                          type="button"
                          onClick={(e) => handleInspectProperty(task, e)}
                          className="text-[9px] font-mono font-black bg-amber-100 hover:bg-amber-200 text-slate-950 px-1.5 py-0.5 rounded border border-amber-300 shrink-0 cursor-pointer"
                          title="Portföy Künyesini Gör"
                        >
                          {property.reference_no}
                        </button>
                      )}
                      <span className="text-[11px] font-semibold text-slate-800 truncate">
                        {property?.title || task.description}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {property && (
                        <button
                          type="button"
                          onClick={(e) => handleInspectProperty(task, e)}
                          className="p-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md border border-indigo-200 cursor-pointer"
                          title="Ekrandan çıkmadan Portföy Künyesini aç"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                      )}
                      {task.is_completed ? (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                          <span>Bitti</span>
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          Aktif
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Hamburger Details */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-slate-100 bg-slate-50/70"
                      >
                        <div className="p-2.5 space-y-2 text-[11px]">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-slate-900 leading-snug">
                              {property?.title || 'Randevu & Gezi'}
                            </p>
                          </div>

                          <div className="space-y-1 text-[10px] text-slate-600 font-medium">
                            {property?.reference_no && (
                              <div className="flex items-center gap-1.5">
                                <Building2 className="w-3 h-3 text-indigo-600 shrink-0" />
                                <span>REF: <strong className="font-mono text-slate-900">{property.reference_no}</strong> • Bölge: <strong>{regionLabel}</strong></span>
                              </div>
                            )}
                            <div className="flex items-start gap-1.5">
                              <User className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                              <span className="break-words">{task.description}</span>
                            </div>
                            {task.completion_note && (
                              <div className="p-1.5 bg-white rounded border border-slate-200 text-slate-700 italic">
                                {task.completion_note}
                              </div>
                            )}
                          </div>

                          {/* Action Buttons: 1. Inspect Property in-place, 2. Offer Letter, 3. Complete & Choose Pipeline Stage */}
                          <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                            {property && (
                              <button
                                type="button"
                                onClick={(e) => handleInspectProperty(task, e)}
                                className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-black py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
                                title="Ekrandan çıkmadan Portföy Bilgilerini gör"
                              >
                                <Eye className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span className="truncate">Portföy Bilgileri</span>
                              </button>
                            )}

                            {property && property.listing_intent !== 'rent' && (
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
                                className="flex-1 bg-amber-400 hover:bg-amber-500 text-slate-950 text-[10px] font-black py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
                                title="Mülk gezisi esnasında potansiyel alıcının mülk sahibine sunacağı resmi Fiyat Teklif Mektubu'nu hazırla"
                              >
                                <FileText className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                                <span className="truncate">Teklif Mektubu</span>
                              </button>
                            )}

                            {!task.is_completed && (
                              <button
                                type="button"
                                onClick={(e) => handleOpenCompleteModal(task, e)}
                                className="flex-1 bg-slate-900 hover:bg-indigo-600 text-white text-[10px] font-black py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
                                title="Geziyi sonuçlandır ve Pipeline statüsünü seç"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span className="truncate">Sonuçlandır</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
