import React from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CheckSquare,
  Eye,
  MapPin,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  Unlink,
  X,
} from "lucide-react";
import {
  HubVisibility,
  OperatorTaskItem,
  STATE_COLOR_CLASSES,
  WorkflowStateItem,
  extractTaskPropertyMeta,
} from "./outlookHubTypes";

interface OutlookTasksSectionProps {
  isTr: boolean;
  states: WorkflowStateItem[];
  stateMap: Map<string, WorkflowStateItem>;
  filteredTasks: OperatorTaskItem[];
  selectedTaskId: number | null;
  setSelectedTaskId: React.Dispatch<React.SetStateAction<number | null>>;
  selectedTask: OperatorTaskItem | null;
  setTasks: React.Dispatch<React.SetStateAction<OperatorTaskItem[]>>;
  quickTaskTitle: string;
  setQuickTaskTitle: React.Dispatch<React.SetStateAction<string>>;
  quickTaskPriority: "low" | "normal" | "high";
  setQuickTaskPriority: React.Dispatch<React.SetStateAction<"low" | "normal" | "high">>;
  quickTaskState: string;
  setQuickTaskState: React.Dispatch<React.SetStateAction<string>>;
  quickTaskDueDate: string;
  setQuickTaskDueDate: React.Dispatch<React.SetStateAction<string>>;
  quickTaskVisibility: HubVisibility;
  setQuickTaskVisibility: React.Dispatch<React.SetStateAction<HubVisibility>>;
  taskFilter: string;
  setTaskFilter: React.Dispatch<React.SetStateAction<string>>;
  taskSearch: string;
  setTaskSearch: React.Dispatch<React.SetStateAction<string>>;
  onCreateQuickTask: (e: React.FormEvent) => void;
  onUpdateTask: (taskId: number, patch: Partial<OperatorTaskItem>) => void;
  onToggleComplete: (task: OperatorTaskItem) => void;
  onDeleteTask: (taskId: number) => void;
  onInspectTaskProperty: (task: OperatorTaskItem, e?: React.MouseEvent) => void;
  onAttachNoteToTask: (task: OperatorTaskItem) => void;
  onUnlinkNoteFromTask: (noteId: number) => void;
}

export const OutlookTasksSection: React.FC<OutlookTasksSectionProps> = ({
  isTr,
  states,
  stateMap,
  filteredTasks,
  selectedTaskId,
  setSelectedTaskId,
  selectedTask,
  setTasks,
  quickTaskTitle,
  setQuickTaskTitle,
  quickTaskPriority,
  setQuickTaskPriority,
  quickTaskState,
  setQuickTaskState,
  quickTaskDueDate,
  setQuickTaskDueDate,
  quickTaskVisibility,
  setQuickTaskVisibility,
  taskFilter,
  setTaskFilter,
  taskSearch,
  setTaskSearch,
  onCreateQuickTask,
  onUpdateTask,
  onToggleComplete,
  onDeleteTask,
  onInspectTaskProperty,
  onAttachNoteToTask,
  onUnlinkNoteFromTask,
}) => (
  <div className="flex-1 min-h-0 flex flex-col bg-slate-50 overflow-hidden">
    <form
      onSubmit={onCreateQuickTask}
      className="bg-white border-b border-slate-200 px-2 sm:px-3 py-1.5 flex flex-wrap items-center gap-1.5 shrink-0"
    >
      <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
        <input
          type="text"
          value={quickTaskTitle}
          onChange={(e) => setQuickTaskTitle(e.target.value)}
          placeholder={
            isTr ? "Yeni görev eklemek için buraya yazın..." : "Type a new task here..."
          }
          className="flex-1 min-w-0 px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-950 placeholder:text-slate-500 outline-none focus:border-slate-900 focus:bg-white"
        />
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        <select
          value={quickTaskPriority}
          onChange={(e) => setQuickTaskPriority(e.target.value as any)}
          className="w-20 sm:w-24 px-1.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-[10px] sm:text-xs font-black text-slate-900 outline-none"
          title={isTr ? "Öncelik Sırası" : "Priority"}
        >
          <option value="low">{isTr ? "Düşük" : "Low"}</option>
          <option value="normal">{isTr ? "Normal" : "Normal"}</option>
          <option value="high">{isTr ? "Yüksek (!)" : "High (!)"}</option>
        </select>

        <select
          value={quickTaskState}
          onChange={(e) => setQuickTaskState(e.target.value)}
          className="w-24 sm:w-28 px-1.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-[10px] sm:text-xs font-bold text-slate-900 outline-none"
          title={isTr ? "Başlangıç Durumu" : "Initial State"}
        >
          {states.map((st) => (
            <option key={st.state_key} value={st.state_key}>
              {isTr ? st.label_tr : st.label_en}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-lg px-1.5 py-0.5">
          <Calendar className="w-3 h-3 text-slate-600 shrink-0" />
          <input
            type="date"
            value={quickTaskDueDate ? quickTaskDueDate.slice(0, 10) : ""}
            onChange={(e) =>
              setQuickTaskDueDate(
                e.target.value ? new Date(e.target.value + "T18:00:00").toISOString() : ""
              )
            }
            className="text-[10px] sm:text-[11px] font-bold text-slate-900 bg-transparent outline-none w-24 sm:w-28 py-0.5 cursor-pointer"
            title={isTr ? "Son Teslim Tarihi" : "Due Date"}
          />
        </div>

        <select
          value={quickTaskVisibility}
          onChange={(e) => setQuickTaskVisibility(e.target.value as any)}
          className="w-18 sm:w-22 px-1.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-[10px] sm:text-xs font-bold text-slate-900 outline-none"
          title={isTr ? "Görünürlük (Kişisel / Şube / Merkez)" : "Visibility"}
        >
          <option value="personal">{isTr ? "Kişisel" : "Personal"}</option>
          <option value="branch">{isTr ? "Şube" : "Branch"}</option>
          <option value="store">{isTr ? "Merkez" : "HQ"}</option>
        </select>

        <button
          type="submit"
          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5 text-amber-400" />
          <span>{isTr ? "Ekle" : "Add"}</span>
        </button>
      </div>
    </form>

    <div className="bg-slate-100 border-b border-slate-200 px-2 sm:px-3 py-1 sm:py-1.5 flex items-center gap-1.5 sm:gap-2 shrink-0">
      <select
        value={taskFilter}
        onChange={(e) => setTaskFilter(e.target.value)}
        className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-[11px] font-black text-slate-900 outline-none w-36 sm:w-48 shrink-0 shadow-2xs"
      >
        <option value="active">{isTr ? "Aktif Görevler" : "Active"}</option>
        <option value="overdue_today">{isTr ? "Bugün & Gecikenler" : "Due Today / Overdue"}</option>
        <option value="high">{isTr ? "Yüksek Öncelik (!)" : "High Priority"}</option>
        <option value="completed">{isTr ? "Tamamlananlar" : "Completed"}</option>
        <option value="all">{isTr ? "Tümü" : "All"}</option>
        <optgroup label={isTr ? "Durumlar (States)" : "States"}>
          {states.map((st) => (
            <option key={st.state_key} value={st.state_key}>
              {isTr ? st.label_tr : st.label_en}
            </option>
          ))}
        </optgroup>
      </select>

      <div className="relative flex-1 min-w-0">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={taskSearch}
          onChange={(e) => setTaskSearch(e.target.value)}
          placeholder={isTr ? "Görevlerde ara..." : "Search tasks..."}
          className="w-full pl-6.5 pr-2 py-1 bg-white border border-slate-300 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
        />
      </div>
    </div>

    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-200 bg-white">
        <div className="sticky top-0 z-10 bg-slate-100 border-b border-slate-300 px-1.5 sm:px-3 py-1 grid grid-cols-[minmax(0,1fr)_68px_52px] sm:grid-cols-[minmax(0,1fr)_115px_105px] gap-1 sm:gap-2 text-[10px] font-black uppercase tracking-wider text-slate-700 items-center">
          <div>{isTr ? "GÖREV" : "TASK"}</div>
          <div>{isTr ? "DURUM" : "STATE"}</div>
          <div className="text-right">{isTr ? "TARİH" : "DATE"}</div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-slate-500 space-y-2">
            <CheckSquare className="w-8 h-8 mx-auto text-slate-400" />
            <div className="text-xs font-bold">
              {isTr ? "Bu görünümde kayıtlı görev bulunmuyor." : "No tasks found in this view."}
            </div>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const stObj = stateMap.get(task.state_key);
            const colorTheme =
              STATE_COLOR_CLASSES[stObj?.color || "slate"] || STATE_COLOR_CLASSES.slate;
            const isDone = task.state_key === "completed" || task.completion_percent >= 100;
            const isOverdue =
              !isDone && task.due_date ? new Date(task.due_date).getTime() < Date.now() : false;
            const attachedCount = (task.attached_notes || []).length;
            const isSelected = selectedTaskId === task.id;
            const meta = extractTaskPropertyMeta(task);

            return (
              <div
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className={`px-1.5 sm:px-3 py-1.5 sm:py-2 grid grid-cols-[minmax(0,1fr)_68px_52px] sm:grid-cols-[minmax(0,1fr)_115px_105px] gap-1 sm:gap-2 items-center transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-amber-50/90 border-l-4 border-l-amber-500"
                    : isOverdue
                    ? "bg-rose-50/40 hover:bg-rose-50/80"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start sm:items-center gap-1 sm:gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleComplete(task);
                    }}
                    className={`mt-0.5 sm:mt-0 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                      isDone
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "bg-white border-slate-400 hover:border-slate-900"
                    }`}
                    title={isDone ? "Tamamlandı" : "Tamamlandı İşaretle"}
                  >
                    {isDone && <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3" />}
                  </button>

                  {task.priority === "high" ? (
                    <span
                      className="mt-0.5 sm:mt-0 px-0.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded text-[9px] font-black flex items-center shrink-0"
                      title="Yüksek Öncelik"
                    >
                      <ArrowUp className="w-2.5 h-2.5" />
                    </span>
                  ) : task.priority === "low" ? (
                    <span
                      className="mt-0.5 sm:mt-0 px-0.5 py-0.5 bg-sky-100 text-sky-800 border border-sky-300 rounded text-[9px] font-bold flex items-center shrink-0"
                      title="Düşük Öncelik"
                    >
                      <ArrowDown className="w-2.5 h-2.5" />
                    </span>
                  ) : (
                    <Minus className="mt-0.5 sm:mt-0 w-2.5 h-2.5 text-slate-400 shrink-0" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[11px] sm:text-xs font-bold leading-snug line-clamp-2 break-words ${
                        isDone ? "line-through text-slate-400" : "text-slate-950"
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                      {meta.region && (
                        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded text-[9px] font-bold">
                          <MapPin className="w-2.5 h-2.5 text-rose-500" />
                          <span>{meta.region}</span>
                        </span>
                      )}
                      {meta.hasProperty && (
                        <button
                          type="button"
                          onClick={(e) => onInspectTaskProperty(task, e)}
                          className="inline-flex items-center justify-center p-0.5 sm:p-1 bg-slate-900 hover:bg-indigo-600 text-white rounded cursor-pointer transition-colors"
                          title="Ekrandan çıkmadan Portföy Bilgilerini gör"
                        >
                          <Eye className="w-3 h-3 text-amber-300" />
                        </button>
                      )}
                      {attachedCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 bg-[#fef08a] text-slate-950 border border-amber-400 rounded text-[9px] font-black">
                          <StickyNote className="w-2.5 h-2.5" />
                          <span>{attachedCount} Not</span>
                        </span>
                      )}
                      {task.visibility !== "personal" && (
                        <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1 rounded">
                          {task.visibility === "branch" ? "Şube" : "Merkez"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="w-full" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={task.state_key}
                    onChange={(e) => onUpdateTask(task.id, { state_key: e.target.value })}
                    className={`w-full px-1 py-0.5 rounded border text-[9px] font-black outline-none cursor-pointer truncate ${colorTheme.bg} ${colorTheme.text} ${colorTheme.border}`}
                  >
                    {states.map((s) => {
                      const allowed =
                        !stObj ||
                        !Array.isArray(stObj.allowed_transitions) ||
                        stObj.allowed_transitions.length === 0 ||
                        stObj.allowed_transitions.includes(s.state_key) ||
                        s.state_key === task.state_key;
                      return (
                        <option key={s.state_key} value={s.state_key} disabled={!allowed}>
                          {isTr ? s.label_tr : s.label_en}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-0.5 text-right">
                  {task.due_date ? (
                    (() => {
                      const d = new Date(task.due_date);
                      const ddmm = `${String(d.getDate()).padStart(2, "0")}.${String(
                        d.getMonth() + 1
                      ).padStart(2, "0")}`;
                      return (
                        <span
                          className={`px-1 sm:px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-mono font-bold whitespace-nowrap ${
                            isOverdue
                              ? "bg-rose-600 text-white font-black"
                              : isDone
                              ? "bg-slate-100 text-slate-500"
                              : "bg-slate-100 text-slate-900 border border-slate-300"
                          }`}
                        >
                          {ddmm}
                          <span className="hidden sm:inline">
                            {" "}
                            {d.toLocaleTimeString("tr-TR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </span>
                      );
                    })()
                  ) : (
                    <span className="text-[9px] text-slate-400">-</span>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTask(task.id);
                    }}
                    className="p-0.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer shrink-0"
                    title={isTr ? "Görevi Sil" : "Delete Task"}
                  >
                    <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div
        className={`w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-300 bg-slate-50 flex flex-col ${
          selectedTask
            ? "max-h-[48vh] lg:max-h-none p-2.5 sm:p-3 space-y-2.5"
            : "hidden lg:flex p-4 space-y-2"
        } overflow-y-auto shrink-0`}
      >
        {selectedTask ? (
          <>
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  {isTr ? "GÖREV DETAYI & İLİŞKİLİ NOTLAR" : "TASK INSPECTOR & LINKED NOTES"}
                </span>
                <h3 className="text-sm font-black text-slate-950 leading-snug mt-0.5">
                  {selectedTask.title}
                </h3>
                {(() => {
                  const meta = extractTaskPropertyMeta(selectedTask);
                  if (!meta.hasProperty) return null;
                  return (
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      {meta.region && (
                        <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded text-[10px] font-bold flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-500" />
                          {meta.region}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => onInspectTaskProperty(selectedTask, e)}
                        className="p-1.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-lg flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
                        title="Portföy Bilgilerini gör"
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-300" />
                      </button>
                    </div>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-black text-slate-700 uppercase mb-0.5">
                  {isTr ? "Öncelik" : "Priority"}
                </label>
                <select
                  value={selectedTask.priority}
                  onChange={(e) =>
                    onUpdateTask(selectedTask.id, { priority: e.target.value as any })
                  }
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                >
                  <option value="low">{isTr ? "Düşük" : "Low"}</option>
                  <option value="normal">{isTr ? "Normal" : "Normal"}</option>
                  <option value="high">{isTr ? "Yüksek (!)" : "High (!)"}</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-700 uppercase mb-0.5">
                  {isTr ? "Tamamlanma (%)" : "Completion (%)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={selectedTask.completion_percent}
                  onChange={(e) =>
                    onUpdateTask(selectedTask.id, {
                      completion_percent: Math.min(100, Math.max(0, Number(e.target.value))),
                    })
                  }
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-mono font-black text-slate-950"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-black text-slate-700 uppercase mb-0.5">
                  {isTr ? "Son Teslim Tarihi" : "Due Date"}
                </label>
                <input
                  type="datetime-local"
                  value={
                    selectedTask.due_date
                      ? new Date(selectedTask.due_date).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    onUpdateTask(selectedTask.id, {
                      due_date: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-[11px] font-mono font-bold text-slate-950"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-700 uppercase mb-0.5">
                  {isTr ? "Sesli Alarm Zamanı" : "Audio Reminder"}
                </label>
                <input
                  type="datetime-local"
                  value={
                    selectedTask.reminder_at
                      ? new Date(selectedTask.reminder_at).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    onUpdateTask(selectedTask.id, {
                      reminder_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                      reminder_notified: false,
                    })
                  }
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-[11px] font-mono font-bold text-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-700 uppercase mb-0.5">
                {isTr ? "Görev Açıklaması / Detay" : "Task Description"}
              </label>
              <textarea
                rows={2}
                value={selectedTask.description || ""}
                onChange={(e) =>
                  setTasks((prev) =>
                    prev.map((t) =>
                      t.id === selectedTask.id ? { ...t, description: e.target.value } : t
                    )
                  )
                }
                onBlur={(e) => onUpdateTask(selectedTask.id, { description: e.target.value })}
                placeholder={isTr ? "Görevle ilgili not veya alt adımlar..." : "Task details..."}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 outline-none focus:border-slate-900"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-slate-900 flex items-center gap-1">
                  <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {isTr
                      ? `İlişkili Sarı Notlar (${(selectedTask.attached_notes || []).length})`
                      : `Attached Sticky Notes (${(selectedTask.attached_notes || []).length})`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onAttachNoteToTask(selectedTask)}
                  className="px-2 py-1 bg-[#fde047] hover:bg-[#fef08a] text-slate-950 border border-amber-400 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isTr ? "Bu Göreve Not İliştir" : "Attach Note"}</span>
                </button>
              </div>

              {(selectedTask.attached_notes || []).length === 0 ? (
                <div className="p-3 bg-white border border-dashed border-slate-300 rounded-xl text-[11px] text-slate-500 text-center">
                  {isTr
                    ? "Bu göreve henüz yapışkan not iliştirilmemiş."
                    : "No sticky notes attached to this task yet."}
                </div>
              ) : (
                <div className="space-y-2">
                  {(selectedTask.attached_notes || []).map((an) => (
                    <div
                      key={an.id}
                      className="bg-[#fef9c3] border border-amber-300 rounded-xl overflow-hidden shadow-xs text-slate-950"
                    >
                      <div className="bg-[#fde047] px-2.5 py-1 flex items-center justify-between text-[11px] font-black">
                        <span className="truncate">{an.title}</span>
                        <button
                          type="button"
                          onClick={() => onUnlinkNoteFromTask(an.id)}
                          className="p-0.5 text-slate-700 hover:text-rose-700 cursor-pointer"
                          title={isTr ? "Görev Bağlantısını Kaldır" : "Unlink Note"}
                        >
                          <Unlink className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="p-2.5 text-xs whitespace-pre-wrap leading-relaxed">
                        {an.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="h-full hidden lg:flex flex-col items-center justify-center text-center text-slate-500 p-4 space-y-1.5">
            <SlidersHorizontal className="w-5 h-5 text-slate-400" />
            <div className="text-[11px] font-bold text-slate-600">
              {isTr
                ? "Detayları görmek için listeden bir göreve tıklayın."
                : "Select a task to inspect details."}
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);
