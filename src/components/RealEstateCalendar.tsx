import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Search,
  X
} from 'lucide-react';
import { api } from '../services/api';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  parseISO,
  subDays,
  startOfDay
} from 'date-fns';
import { tr } from 'date-fns/locale';
import { toast } from 'sonner';
import { PropertyQuickInspectorModal } from './realestate/PropertyQuickInspectorModal';
import { LegalContractModal } from './LegalContractModal';
import { RealEstateCalendarListView, type OfferLetterTargetPayload } from './realestate/calendar/RealEstateCalendarListView';
import { RealEstateCalendarGridView } from './realestate/calendar/RealEstateCalendarGridView';
import { TourOutcomeModal, type TourPipelineOutcome } from './realestate/calendar/TourOutcomeModal';

interface RealEstateCalendarProps {
  storeId: number;
  properties: any[];
  storeSlug?: string;
  onClose?: () => void;
  hideHeader?: boolean;
  onEditProperty?: (property: any) => void;
  onScheduleTour?: (property: any) => void;
  onRefreshProperties?: () => void;
}

export const RealEstateCalendar = ({
  storeId,
  properties,
  storeSlug,
  onClose,
  hideHeader = false,
  onEditProperty,
  onScheduleTour,
  onRefreshProperties
}: RealEstateCalendarProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState<any[]>([]);
  const [, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"month" | "week" | "list">("week");
  const [listFilter, setListFilter] = useState<"recent" | "pending" | "archived" | "all">("recent");
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<number, boolean>>({});

  // Quick Portfolio Inspector Modal State (without leaving Calendar screen)
  const [inspectedProperty, setInspectedProperty] = useState<any | null>(null);
  const [offerLetterTarget, setOfferLetterTarget] = useState<OfferLetterTargetPayload | null>(null);

  // Post-Tour Outcome & Pipeline Stage Transition Modal State
  const [completingTask, setCompletingTask] = useState<any | null>(null);
  const [completingProperty, setCompletingProperty] = useState<any | null>(null);
  const [selectedOutcome, setSelectedOutcome] = useState<TourPipelineOutcome>('analysis');
  const [outcomeNote, setOutcomeNote] = useState('');
  const [offerAmount, setOfferAmount] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [finalPrice, setFinalPrice] = useState('');
  const [closedClient, setClosedClient] = useState('');
  const [isSubmittingOutcome, setIsSubmittingOutcome] = useState(false);

  const toggleTaskExpand = (taskId: number) => {
    setExpandedTaskIds(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.getTasks(storeId);
      if (Array.isArray(res)) {
        setTasks(res.filter((t: any) => t.task_type === 'tour' || t.task_type === 'general' || t.due_date));
      }
    } catch (err) {
      console.error("Error fetching tasks:", err);
      toast.error("Randevular yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    const handleTourEvent = () => {
      fetchTasks();
    };
    window.addEventListener('real-estate-tour-scheduled', handleTourEvent);
    window.addEventListener('real-estate-tour-completed', handleTourEvent);
    return () => {
      window.removeEventListener('real-estate-tour-scheduled', handleTourEvent);
      window.removeEventListener('real-estate-tour-completed', handleTourEvent);
    };
  }, [storeId]);

  // Helper to resolve property either from properties array or fallback task joined fields
  const resolvePropertyForTask = (task: any) => {
    const found = properties.find(p => Number(p.id) === Number(task.property_id));
    if (found) return found;
    if (task.property_id || task.property_reference_no || task.property_title) {
      return {
        id: task.property_id,
        reference_no: task.property_reference_no || `#${task.property_id}`,
        title: task.property_title || task.description || 'Portföy Kaydı',
        kktc_region: task.property_region || '',
        location: task.property_location || task.property_region || 'KKTC',
        price: task.property_price || '',
        currency: task.property_currency || 'GBP',
        images: []
      };
    }
    return null;
  };

  const handleInspectProperty = (task: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const prop = resolvePropertyForTask(task);
    if (!prop) {
      toast.info("Bu randevuya bağlı portföy detayı bulunamadı.");
      return;
    }
    setInspectedProperty(prop);
  };

  const handleOpenCompleteModal = (task: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const prop = resolvePropertyForTask(task);
    setCompletingTask(task);
    setCompletingProperty(prop);
    setSelectedOutcome('analysis');
    setOutcomeNote('');
    setOfferAmount(prop?.sector_data?.offer_amount || (prop?.price ? String(prop.price) : ''));
    setDepositAmount(prop?.sector_data?.deposit_amount || '');
    setFinalPrice(prop?.sector_data?.offer_amount || (prop?.price ? String(prop.price) : ''));
    setClosedClient('');
  };

  const handleSubmitTourOutcome = async () => {
    if (!completingTask) return;
    if (!outcomeNote.trim()) {
      toast.error("Lütfen gezi sonucu / müşteri görüşme notunu giriniz veya hazır şablonlardan seçiniz.");
      return;
    }
    if (selectedOutcome === 'negotiation' && !offerAmount.trim()) {
      toast.error("Pazarlık aşaması için lütfen teklif edilen tutarı giriniz.");
      return;
    }
    if (selectedOutcome === 'closed' && (!finalPrice.trim() || !closedClient.trim())) {
      toast.error("Başarılı kapanış için nihai fiyatı ve müşteri adını giriniz.");
      return;
    }

    setIsSubmittingOutcome(true);
    try {
      const stagePrefixMap: Record<TourPipelineOutcome, string> = {
        analysis: '[2. ANALİZ]',
        negotiation: '[3. PAZARLIK]',
        negative: '[4. OLUMSUZ]',
        closed: '[5. BAŞARILI]',
        planned: '[1. GEZİ TAMAMLANDI - EK GÖSTERİM]'
      };

      const formattedCompletionNote = `${stagePrefixMap[selectedOutcome]}: ${outcomeNote.trim()}${
        selectedOutcome === 'negotiation' && offerAmount ? ` (Teklif: ${offerAmount})` : ''
      }`;

      // 1. Mark task as completed in property_tasks (and syncs with operator_tasks in backend)
      await api.completeTask(completingTask.id, storeId, {
        completion_note: formattedCompletionNote,
        completed_at: new Date().toISOString()
      });

      // 2. Update property pipeline_stage and status so Pipeline reflects the new stage immediately
      const realProp = properties.find(p => Number(p.id) === Number(completingTask.property_id));
      if (realProp) {
        const currentSector = typeof realProp.sector_data === 'object' && realProp.sector_data ? realProp.sector_data : {};
        const prevStage = currentSector.pipeline_stage || 'planned';
        const isRent = realProp.listing_intent === 'rent' || currentSector.listing_intent === 'rent';

        let nextStatus = realProp.status || 'active';
        if (selectedOutcome === 'negotiation') {
          nextStatus = 'optioned';
        } else if (selectedOutcome === 'negative') {
          nextStatus = 'negative';
        } else if (selectedOutcome === 'closed') {
          nextStatus = isRent ? 'rented' : 'sold';
        } else {
          if (nextStatus === 'optioned' || nextStatus === 'negative') nextStatus = 'active';
        }

        const currentHist = Array.isArray(currentSector.pipeline_history) ? currentSector.pipeline_history : [];
        const newHistEntry = {
          id: `log_${Date.now()}`,
          timestamp: new Date().toISOString(),
          from_stage: prevStage,
          to_stage: selectedOutcome,
          status: nextStatus,
          note: formattedCompletionNote
        };

        const updatedSectorData: Record<string, any> = {
          ...currentSector,
          pipeline_stage: selectedOutcome,
          last_analysis_note: outcomeNote.trim(),
          analyzed_at: new Date().toISOString(),
          pipeline_history: [newHistEntry, ...currentHist].slice(0, 40)
        };

        if (selectedOutcome === 'negotiation') {
          updatedSectorData.offer_amount = offerAmount.trim();
          updatedSectorData.deposit_amount = depositAmount.trim();
          updatedSectorData.negotiation_notes = outcomeNote.trim();
          updatedSectorData.negotiation_at = new Date().toISOString();
        } else if (selectedOutcome === 'negative') {
          updatedSectorData.negative_reason = outcomeNote.trim();
          updatedSectorData.negative_at = new Date().toISOString();
        } else if (selectedOutcome === 'closed') {
          updatedSectorData.final_price = finalPrice.trim();
          updatedSectorData.closed_client = closedClient.trim();
          updatedSectorData.closing_notes = outcomeNote.trim();
          updatedSectorData.closed_at = new Date().toISOString();
        }

        try {
          await api.updateProperty(realProp.id, {
            ...realProp,
            status: nextStatus,
            sector_data: updatedSectorData,
            store_id: storeId,
            _skip_instagram_post: true
          });
        } catch (updateErr) {
          console.warn("Property stage update fallback:", updateErr);
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('real-estate-tour-completed', {
          detail: {
            taskId: completingTask.id,
            propertyId: completingTask.property_id,
            stage: selectedOutcome
          }
        }));
      }

      const stageLabels: Record<TourPipelineOutcome, string> = {
        analysis: '2. Analiz (Değerlendirme)',
        negotiation: '3. Pazarlık (Opsiyonlu)',
        negative: '4. Olumsuz (Arşiv)',
        closed: '5. Başarılı (Kapandı)',
        planned: '1. Geziler (Devam)'
      };

      toast.success(`Gezi tamamlandı ve portföy Pipeline'da "${stageLabels[selectedOutcome]}" statüsüne aktarıldı!`);
      setCompletingTask(null);
      setCompletingProperty(null);
      fetchTasks();
      if (onRefreshProperties) onRefreshProperties();
    } catch (err) {
      console.error("Error completing tour with outcome:", err);
      toast.error("Gezi sonucu kaydedilirken hata oluştu.");
    } finally {
      setIsSubmittingOutcome(false);
    }
  };

  // Date intervals based on view mode
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });

  const startDate = viewMode === "week" ? weekStart : startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = viewMode === "week" ? weekEnd : endOfWeek(monthEnd, { weekStartsOn: 1 });

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const nextPeriod = () => {
    if (viewMode === "week") setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addMonths(currentDate, 1));
  };

  const prevPeriod = () => {
    if (viewMode === "week") setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subMonths(currentDate, 1));
  };

  const filteredTasks = useMemo(() => {
    const searchLower = searchQuery.toLowerCase().trim();
    return tasks
      .filter(task => {
        if (!searchLower) return true;
        const property = resolvePropertyForTask(task);
        return (
          task.description?.toLowerCase().includes(searchLower) ||
          property?.title?.toLowerCase().includes(searchLower) ||
          property?.reference_no?.toLowerCase().includes(searchLower) ||
          property?.location?.toLowerCase().includes(searchLower) ||
          property?.kktc_region?.toLowerCase().includes(searchLower)
        );
      })
      .sort((a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime());
  }, [tasks, properties, searchQuery]);

  // Smart 2-day aging cutoff
  const twoDaysAgoCutoff = useMemo(() => subDays(startOfDay(new Date()), 2), []);

  const isTaskAgedArchive = (task: any) => {
    if (!task.due_date) return false;
    const taskDate = parseISO(task.due_date);
    return taskDate < twoDaysAgoCutoff;
  };

  const listDisplayedTasks = useMemo(() => {
    return filteredTasks.filter(task => {
      const aged = isTaskAgedArchive(task);
      if (listFilter === "recent") {
        return !aged || !task.is_completed;
      }
      if (listFilter === "pending") {
        return !task.is_completed;
      }
      if (listFilter === "archived") {
        return aged && task.is_completed;
      }
      return true;
    });
  }, [filteredTasks, listFilter, twoDaysAgoCutoff]);

  const recentCount = useMemo(() => filteredTasks.filter(t => !isTaskAgedArchive(t) || !t.is_completed).length, [filteredTasks, twoDaysAgoCutoff]);
  const pendingCount = useMemo(() => filteredTasks.filter(t => !t.is_completed).length, [filteredTasks]);
  const archivedCount = useMemo(() => filteredTasks.filter(t => isTaskAgedArchive(t) && t.is_completed).length, [filteredTasks, twoDaysAgoCutoff]);

  const getDayTasks = (day: Date) => {
    return filteredTasks
      .filter(task => task.due_date && isSameDay(parseISO(task.due_date), day))
      .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
  };

  const selectedDayTasks = selectedDay ? getDayTasks(selectedDay) : [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* Header & Controls Toolbar */}
      {!hideHeader ? (
        <div className="px-3.5 py-2.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 tracking-tight">Gezi & Randevu Takvimi</h2>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider capitalize">
                {viewMode === 'week'
                  ? `${format(weekStart, 'd MMM', { locale: tr })} - ${format(weekEnd, 'd MMM yyyy', { locale: tr })}`
                  : format(currentDate, 'MMMM yyyy', { locale: tr })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-[11px] font-bold">
              <button
                onClick={() => setViewMode("week")}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${viewMode === "week" ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Haftalık
              </button>
              <button
                onClick={() => setViewMode("month")}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${viewMode === "month" ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Aylık
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${viewMode === "list" ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Liste
              </button>
            </div>

            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Randevu, REF veya bölge ara..."
                className="w-full sm:w-44 pl-7 pr-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold focus:border-indigo-500 outline-none transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {viewMode !== "list" && (
              <div className="flex bg-white border border-slate-200 rounded-lg overflow-hidden">
                <button onClick={prevPeriod} className="p-1.5 hover:bg-slate-50 border-r border-slate-200 transition-colors cursor-pointer" title="Önceki"><ChevronLeft className="w-3.5 h-3.5 text-slate-600" /></button>
                <button onClick={() => { setCurrentDate(new Date()); setSelectedDay(new Date()); }} className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider hover:bg-slate-50 transition-colors text-slate-700 cursor-pointer">BUGÜN</button>
                <button onClick={nextPeriod} className="p-1.5 hover:bg-slate-50 border-l border-slate-200 transition-colors cursor-pointer" title="Sonraki"><ChevronRight className="w-3.5 h-3.5 text-slate-600" /></button>
              </div>
            )}

            {onClose && (
              <button onClick={onClose} className="p-1.5 bg-slate-100 text-slate-500 hover:bg-slate-200 rounded-lg transition-all cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Compact toolbar when parent has navigation header */
        <div className="px-3 py-1.5 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-slate-900 capitalize font-mono">
              {viewMode === 'week'
                ? `${format(weekStart, 'd MMM', { locale: tr })} - ${format(weekEnd, 'd MMM yyyy', { locale: tr })}`
                : format(currentDate, 'MMMM yyyy', { locale: tr })}
            </span>
            <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-[10px] font-bold">
              <button onClick={() => setViewMode("week")} className={`px-2 py-0.5 rounded-md cursor-pointer ${viewMode === "week" ? 'bg-white shadow-2xs font-black text-slate-900' : 'text-slate-600'}`}>Haftalık</button>
              <button onClick={() => setViewMode("month")} className={`px-2 py-0.5 rounded-md cursor-pointer ${viewMode === "month" ? 'bg-white shadow-2xs font-black text-slate-900' : 'text-slate-600'}`}>Aylık</button>
              <button onClick={() => setViewMode("list")} className={`px-2 py-0.5 rounded-md cursor-pointer ${viewMode === "list" ? 'bg-white shadow-2xs font-black text-slate-900' : 'text-slate-600'}`}>Liste</button>
            </div>
            {viewMode !== "list" && (
              <div className="flex bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                <button onClick={prevPeriod} className="p-1 hover:bg-slate-100 border-r border-slate-200 cursor-pointer"><ChevronLeft className="w-3.5 h-3.5 text-slate-600" /></button>
                <button onClick={() => { setCurrentDate(new Date()); setSelectedDay(new Date()); }} className="px-2 py-0.5 text-[10px] font-black uppercase hover:bg-slate-100 text-slate-700 cursor-pointer">Bugün</button>
                <button onClick={nextPeriod} className="p-1 hover:bg-slate-100 border-l border-slate-200 cursor-pointer"><ChevronRight className="w-3.5 h-3.5 text-slate-600" /></button>
              </div>
            )}
          </div>

          <div className="relative w-full sm:w-52">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
            <input
              type="text"
              placeholder="Randevu, REF veya bölge ara..."
              className="w-full pl-7 pr-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 outline-none focus:border-indigo-500 shadow-2xs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {viewMode === "list" ? (
        <RealEstateCalendarListView
          listFilter={listFilter}
          setListFilter={setListFilter}
          recentCount={recentCount}
          pendingCount={pendingCount}
          archivedCount={archivedCount}
          filteredTasksCount={filteredTasks.length}
          listDisplayedTasks={listDisplayedTasks}
          expandedTaskIds={expandedTaskIds}
          toggleTaskExpand={toggleTaskExpand}
          resolvePropertyForTask={resolvePropertyForTask}
          handleInspectProperty={handleInspectProperty}
          handleOpenCompleteModal={handleOpenCompleteModal}
          onOpenOfferLetter={setOfferLetterTarget}
        />
      ) : (
        <RealEstateCalendarGridView
          viewMode={viewMode}
          calendarDays={calendarDays}
          monthStart={monthStart}
          selectedDay={selectedDay}
          setSelectedDay={setSelectedDay}
          selectedDayTasks={selectedDayTasks}
          getDayTasks={getDayTasks}
          resolvePropertyForTask={resolvePropertyForTask}
          expandedTaskIds={expandedTaskIds}
          setExpandedTaskIds={setExpandedTaskIds}
          toggleTaskExpand={toggleTaskExpand}
          handleInspectProperty={handleInspectProperty}
          handleOpenCompleteModal={handleOpenCompleteModal}
          onOpenOfferLetter={setOfferLetterTarget}
        />
      )}

      {/* 1. IN-SCREEN PORTFOLIO QUICK INSPECTOR MODAL */}
      {inspectedProperty && (
        <PropertyQuickInspectorModal
          property={inspectedProperty}
          storeSlug={storeSlug}
          onClose={() => setInspectedProperty(null)}
          onEditProperty={onEditProperty}
          onScheduleTour={onScheduleTour}
        />
      )}

      {/* 2. POST-TOUR OUTCOME & PIPELINE STAGE TRANSITION MODAL */}
      {completingTask && (
        <TourOutcomeModal
          completingTask={completingTask}
          completingProperty={completingProperty}
          selectedOutcome={selectedOutcome}
          setSelectedOutcome={setSelectedOutcome}
          outcomeNote={outcomeNote}
          setOutcomeNote={setOutcomeNote}
          offerAmount={offerAmount}
          setOfferAmount={setOfferAmount}
          depositAmount={depositAmount}
          setDepositAmount={setDepositAmount}
          finalPrice={finalPrice}
          setFinalPrice={setFinalPrice}
          closedClient={closedClient}
          setClosedClient={setClosedClient}
          isSubmittingOutcome={isSubmittingOutcome}
          onClose={() => setCompletingTask(null)}
          onInspectProperty={(prop) => setInspectedProperty(prop)}
          onOpenOfferLetter={setOfferLetterTarget}
          onSubmit={handleSubmitTourOutcome}
        />
      )}

      {/* 3. OFFICIAL PROPERTY PURCHASE OFFER LETTER MODAL */}
      {offerLetterTarget && (
        <LegalContractModal
          isOpen={!!offerLetterTarget}
          onClose={() => setOfferLetterTarget(null)}
          property={offerLetterTarget.property}
          initialTemplateId="offer_letter"
          initialOfferPrice={offerLetterTarget.initialOfferPrice}
          initialClientName={offerLetterTarget.initialClientName}
          initialViewingDate={offerLetterTarget.initialViewingDate}
          onSaveContract={async (newDoc) => {
            const prop = offerLetterTarget.property;
            const currentDocs = Array.isArray(prop.documents) ? prop.documents : [];
            const updatedDocs = [...currentDocs, newDoc];
            await api.updateRealEstateProperty(prop.id, {
              ...prop,
              documents: updatedDocs,
              sector_data: {
                ...(prop.sector_data || {}),
                documents: updatedDocs
              }
            });
            if (onRefreshProperties) onRefreshProperties();
          }}
        />
      )}
    </div>
  );
};
