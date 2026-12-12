import React from "react";
import { createPortal } from "react-dom";
import {
  BellRing,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  GitBranch,
  Plus,
  RefreshCw,
  StickyNote,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { playOutlookTaskReminderSound } from "../../utils/taskReminderSound";
import { HubSection, OperatorTaskItem } from "./outlookHubTypes";

interface OutlookHubHeaderButtonProps {
  isTr: boolean;
  isOpen: boolean;
  activeTasksCount: number;
  activeNotesCount: number;
  overdueOrHighCount: number;
  onOpenTasks: () => void;
}

export const OutlookHubHeaderButton: React.FC<OutlookHubHeaderButtonProps> = ({
  isTr,
  isOpen,
  activeTasksCount,
  activeNotesCount,
  overdueOrHighCount,
  onOpenTasks,
}) => (
  <div className="flex items-center gap-1.5">
    <button
      type="button"
      onClick={onOpenTasks}
      className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer shrink-0 ${
        isOpen
          ? "bg-slate-900 text-white border-slate-900 shadow-xs"
          : overdueOrHighCount > 0
          ? "bg-amber-50 hover:bg-amber-100 text-slate-950 border-amber-300"
          : "bg-white hover:bg-slate-100 text-slate-800 border-slate-200"
      }`}
      title={
        isTr
          ? "Outlook Görevler & Sarı Yapışkan Notlar (Alt+T / Alt+N)"
          : "Outlook Tasks & Sticky Notes"
      }
    >
      <CheckSquare className="w-4 h-4 text-amber-600 shrink-0" />
      <span className="hidden md:inline text-xs font-black tracking-tight">
        {isTr ? "Görev & Not" : "Tasks & Notes"}
      </span>
      {(activeTasksCount > 0 || activeNotesCount > 0) && (
        <span
          className={`min-w-[18px] h-4 px-1 rounded-full text-[10px] font-mono font-black flex items-center justify-center ${
            overdueOrHighCount > 0
              ? "bg-rose-600 text-white animate-pulse"
              : "bg-amber-400 text-slate-950"
          }`}
        >
          {activeTasksCount}
        </span>
      )}
    </button>
  </div>
);

interface OutlookHubPullTabProps {
  isTr: boolean;
  topPullExpanded: boolean;
  setTopPullExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  activeTasksCount: number;
  activeNotesCount: number;
  overdueOrHighCount: number;
  onOpenSection: (section: HubSection, openNewNote?: boolean) => void;
  onQuickOpen: () => void;
}

export const OutlookHubPullTab: React.FC<OutlookHubPullTabProps> = ({
  isTr,
  topPullExpanded,
  setTopPullExpanded,
  activeTasksCount,
  activeNotesCount,
  overdueOrHighCount,
  onOpenSection,
  onQuickOpen,
}) =>
  createPortal(
    <div className="fixed top-0 right-14 sm:right-36 z-[99990] flex flex-col items-end pointer-events-none">
      {topPullExpanded && (
        <div className="pointer-events-auto mt-1 bg-slate-900 text-white border border-slate-700 rounded-xl shadow-2xl px-2.5 py-1.5 flex items-center gap-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
          <button
            type="button"
            onClick={() => {
              onOpenSection("tasks");
              setTopPullExpanded(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-black cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
            <span>{isTr ? `Görevler (${activeTasksCount})` : `Tasks (${activeTasksCount})`}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenSection("notes");
              setTopPullExpanded(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#fde047] hover:bg-[#fef08a] text-slate-950 text-[11px] font-black cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5 text-slate-950" />
            <span>{isTr ? `Sarı Notlar (${activeNotesCount})` : `Notes (${activeNotesCount})`}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenSection("notes", true);
              setTopPullExpanded(false);
            }}
            className="p-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            title={isTr ? "Hızlı Sarı Not Oluştur" : "Quick Sticky Note"}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTopPullExpanded(false)}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setTopPullExpanded((prev) => !prev)}
        onDoubleClick={() => {
          setTopPullExpanded(false);
          onQuickOpen();
        }}
        className="pointer-events-auto group flex items-center gap-1 px-3 py-0.5 bg-slate-900/90 hover:bg-slate-900 text-white rounded-b-xl border-x border-b border-slate-700/80 shadow-md transition-all cursor-pointer"
        title={isTr ? "Görev & Sarı Not Hızlı Çekmecesi" : "Tasks & Sticky Notes Pull Tab"}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        <span className="text-[9px] font-black tracking-widest uppercase text-slate-200 group-hover:text-amber-300">
          {isTr ? "AJANDA" : "TASKS"}
        </span>
        {overdueOrHighCount > 0 && (
          <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-mono font-black">
            {overdueOrHighCount}
          </span>
        )}
        <ChevronDown
          className={`w-3 h-3 text-slate-400 transition-transform ${
            topPullExpanded ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>,
    document.body
  );

interface OutlookHubReminderPopupProps {
  isTr: boolean;
  activeReminderTasks: OperatorTaskItem[];
  onCloseAll: () => void;
  onOpenTask: (taskId: number) => void;
  onToggleComplete: (task: OperatorTaskItem) => void;
  onSnooze: (taskId: number, minutes?: number, dismiss?: boolean) => void;
}

export const OutlookHubReminderPopup: React.FC<OutlookHubReminderPopupProps> = ({
  isTr,
  activeReminderTasks,
  onCloseAll,
  onOpenTask,
  onToggleComplete,
  onSnooze,
}) =>
  createPortal(
    <div className="fixed bottom-4 right-4 z-[99995] w-[92vw] max-w-sm bg-white border-2 border-slate-900 rounded-2xl shadow-2xl overflow-hidden text-slate-950 animate-in fade-in slide-in-from-bottom-4">
      <div className="bg-slate-900 text-white px-3.5 py-2 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <BellRing className="w-4 h-4 text-amber-400 animate-bounce" />
          <span className="text-xs font-black uppercase tracking-wider">
            {isTr
              ? `${activeReminderTasks.length} Görev Hatırlatıcı Alarmı`
              : `${activeReminderTasks.length} Task Reminder Alert`}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => playOutlookTaskReminderSound(true)}
            className="p-1 text-amber-400 hover:text-amber-300 cursor-pointer"
            title={isTr ? "Alarm Sesini Tekrar Çal" : "Replay Alert Sound"}
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCloseAll}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-60 overflow-y-auto divide-y divide-slate-200 p-2.5 space-y-2">
        {activeReminderTasks.slice(0, 3).map((rt) => (
          <div key={rt.id} className="pt-2 first:pt-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-950 truncate">{rt.title}</div>
                <div className="text-[10px] font-bold text-rose-700 flex items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>
                    {rt.due_date
                      ? new Date(rt.due_date).toLocaleString("tr-TR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : isTr
                      ? "Şimdi"
                      : "Now"}
                  </span>
                  <span>• %{rt.completion_percent}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenTask(rt.id)}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded text-[10px] font-black shrink-0 cursor-pointer"
              >
                {isTr ? "Aç" : "Open"}
              </button>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => onToggleComplete(rt)}
                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-black cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                <span>{isTr ? "Tamamla" : "Complete"}</span>
              </button>
              <button
                type="button"
                onClick={() => onSnooze(rt.id, 5, false)}
                className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-slate-950 rounded text-[10px] font-bold cursor-pointer"
              >
                +5 Dk
              </button>
              <button
                type="button"
                onClick={() => onSnooze(rt.id, 15, false)}
                className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-slate-950 rounded text-[10px] font-bold cursor-pointer"
              >
                +15 Dk
              </button>
              <button
                type="button"
                onClick={() => onSnooze(rt.id, 60, false)}
                className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-slate-950 rounded text-[10px] font-bold cursor-pointer"
              >
                +1 Saat
              </button>
              <button
                type="button"
                onClick={() => onSnooze(rt.id, undefined, true)}
                className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded text-[10px] font-bold cursor-pointer ml-auto"
              >
                {isTr ? "Sustur" : "Dismiss"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>,
    document.body
  );

interface OutlookHubTopBarProps {
  isTr: boolean;
  activeSection: HubSection;
  setActiveSection: React.Dispatch<React.SetStateAction<HubSection>>;
  activeTasksCount: number;
  activeNotesCount: number;
  scope: "all" | "personal" | "shared";
  setScope: React.Dispatch<React.SetStateAction<"all" | "personal" | "shared">>;
  branches: Array<{ id: number; name: string }>;
  selectedBranchId: number | null;
  setSelectedBranchId: React.Dispatch<React.SetStateAction<number | null>>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  loading: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

export const OutlookHubTopBar: React.FC<OutlookHubTopBarProps> = ({
  isTr,
  activeSection,
  setActiveSection,
  activeTasksCount,
  activeNotesCount,
  scope,
  setScope,
  branches,
  selectedBranchId,
  setSelectedBranchId,
  soundEnabled,
  onToggleSound,
  loading,
  onRefresh,
  onClose,
}) => (
  <div className="bg-slate-900 text-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center justify-between gap-1 sm:gap-2 border-b border-slate-800 shrink-0 flex-nowrap">
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={() => setActiveSection("tasks")}
        className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
          activeSection === "tasks"
            ? "bg-amber-400 text-slate-950 shadow-xs"
            : "bg-slate-800 text-slate-200 hover:bg-slate-700"
        }`}
        title={isTr ? "Görevler (Tasks)" : "Tasks"}
      >
        <CheckSquare className="w-4 h-4" />
        <span
          className={`px-1 py-0.2 rounded text-[10px] font-mono font-black ${
            activeSection === "tasks"
              ? "bg-slate-950 text-amber-400"
              : "bg-slate-700 text-white"
          }`}
        >
          {activeTasksCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setActiveSection("notes")}
        className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
          activeSection === "notes"
            ? "bg-[#fde047] text-slate-950 shadow-xs"
            : "bg-slate-800 text-slate-200 hover:bg-slate-700"
        }`}
        title={isTr ? "Yapışkan Notlar (Notes)" : "Sticky Notes"}
      >
        <StickyNote className="w-4 h-4 text-slate-950" />
        <span
          className={`px-1 py-0.2 rounded text-[10px] font-mono font-black ${
            activeSection === "notes"
              ? "bg-slate-950 text-[#fde047]"
              : "bg-slate-700 text-white"
          }`}
        >
          {activeNotesCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setActiveSection("workflow")}
        className={`flex items-center justify-center p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
          activeSection === "workflow"
            ? "bg-indigo-500 text-white shadow-xs"
            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
        }`}
        title={isTr ? "Esnek Durum Makinesi (State-Machine) İş Akışı" : "State-Machine Workflow"}
      >
        <GitBranch className="w-4 h-4" />
      </button>
    </div>

    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
      <select
        value={scope}
        onChange={(e) => setScope(e.target.value as any)}
        className="bg-slate-800 text-amber-300 border border-slate-700 rounded-lg px-2 py-1 text-[11px] sm:text-xs font-bold outline-none cursor-pointer"
        title={isTr ? "Kapsam Seçimi" : "Scope"}
      >
        <option value="personal">{isTr ? "Bireysel" : "Personal"}</option>
        <option value="shared">{isTr ? "Grup / Ekip" : "Shared"}</option>
        <option value="all">{isTr ? "Tümü" : "All"}</option>
      </select>

      {branches.length > 0 && (
        <select
          value={selectedBranchId || ""}
          onChange={(e) => setSelectedBranchId(e.target.value ? Number(e.target.value) : null)}
          className="bg-slate-800 text-white border border-slate-700 rounded-lg px-1.5 py-1 text-[11px] font-bold w-20 sm:w-28 outline-none"
        >
          <option value="">{isTr ? "Şubeler" : "Branches"}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        onClick={onToggleSound}
        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
          soundEnabled
            ? "bg-slate-800 text-amber-400 border-slate-700 hover:bg-slate-700"
            : "bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300"
        }`}
        title={
          soundEnabled
            ? isTr
              ? "Sesli Uyarılar Açık"
              : "Sound Alerts On"
            : isTr
            ? "Sesli Uyarılar Kapalı"
            : "Sound Alerts Muted"
        }
      >
        {soundEnabled ? (
          <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        ) : (
          <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        )}
      </button>

      <button
        type="button"
        onClick={onRefresh}
        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 cursor-pointer"
        title={isTr ? "Yenile" : "Refresh"}
      >
        <RefreshCw
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? "animate-spin text-amber-400" : ""}`}
        />
      </button>

      <button
        type="button"
        onClick={onClose}
        className="p-1.5 bg-slate-800 hover:bg-rose-600 text-white rounded-lg border border-slate-700 transition-colors cursor-pointer"
        title={isTr ? "Kapat" : "Close"}
      >
        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </div>
  </div>
);
