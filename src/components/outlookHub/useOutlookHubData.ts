import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "../../services/api";
import { playOutlookTaskReminderSound } from "../../utils/taskReminderSound";
import {
  DEFAULT_NOTE_FOLDERS,
  HubSection,
  HubVisibility,
  NoteColor,
  OperatorNoteItem,
  OperatorTaskItem,
  WorkflowStateItem,
  extractTaskPropertyMeta,
  filterOperatorNotes,
  filterOperatorTasks,
} from "./outlookHubTypes";

interface UseOutlookHubDataParams {
  storeId?: number;
  isTr: boolean;
  onRefreshNotifications?: () => void;
}

export function useOutlookHubData({
  storeId,
  isTr,
  onRefreshNotifications,
}: UseOutlookHubDataParams) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeSection, setActiveSection] = useState<HubSection>("tasks");
  const [topPullExpanded, setTopPullExpanded] = useState(false);

  const [loading, setLoading] = useState(false);
  const [states, setStates] = useState<WorkflowStateItem[]>([]);
  const [tasks, setTasks] = useState<OperatorTaskItem[]>([]);
  const [notes, setNotes] = useState<OperatorNoteItem[]>([]);
  const [folders, setFolders] = useState<string[]>(DEFAULT_NOTE_FOLDERS);
  const [branches, setBranches] = useState<Array<{ id: number; name: string }>>([]);
  const [, setUsers] = useState<Array<{ id: number; email: string; role: string }>>([]);

  const [scope, setScope] = useState<"all" | "personal" | "shared">("personal");
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [taskFilter, setTaskFilter] = useState<string>("active");
  const [taskSearch, setTaskSearch] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const [selectedFolder, setSelectedFolder] = useState<string>("ALL");
  const [showArchivedNotes, setShowArchivedNotes] = useState<boolean>(false);
  const [noteSearch, setNoteSearch] = useState("");
  const [newFolderInput, setNewFolderInput] = useState("");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);

  const [quickTaskTitle, setQuickTaskTitle] = useState("");
  const [quickTaskPriority, setQuickTaskPriority] = useState<"low" | "normal" | "high">("normal");
  const [quickTaskState, setQuickTaskState] = useState<string>("not_started");
  const [quickTaskDueDate, setQuickTaskDueDate] = useState<string>("");
  const [quickTaskReminder, setQuickTaskReminder] = useState<string>("");
  const [quickTaskVisibility, setQuickTaskVisibility] = useState<HubVisibility>("personal");

  const [showNewNoteComposer, setShowNewNoteComposer] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [newNoteColor, setNewNoteColor] = useState<NoteColor>("yellow");
  const [newNoteFolder, setNewNoteFolder] = useState("Genel");
  const [newNoteLinkedTaskId, setNewNoteLinkedTaskId] = useState<number | null>(null);
  const [newNoteVisibility] = useState<HubVisibility>("personal");

  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editNoteTitle, setEditNoteTitle] = useState("");
  const [editNoteContent, setEditNoteContent] = useState("");
  const [editNoteFolder, setEditNoteFolder] = useState("Genel");
  const [editNoteColor, setEditNoteColor] = useState<NoteColor>("yellow");
  const [editNoteLinkedTaskId, setEditNoteLinkedTaskId] = useState<number | null>(null);

  const [newStateLabelTr, setNewStateLabelTr] = useState("");
  const [newStateColor, setNewStateColor] = useState("indigo");
  const [newStateDefaultPct, setNewStateDefaultPct] = useState(50);
  const [newStateTerminal, setNewStateTerminal] = useState(false);
  const [newStateAllowedTransitions, setNewStateAllowedTransitions] = useState<string[]>([]);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem("outlook_tasks_sound_muted") !== "true";
  });
  const [activeReminderTasks, setActiveReminderTasks] = useState<OperatorTaskItem[]>([]);
  const notifiedTaskIdsRef = useRef<Set<string>>(new Set());

  const [inspectedProperty, setInspectedProperty] = useState<any | null>(null);
  const [cachedProperties, setCachedProperties] = useState<any[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleCustomOpen = (e: any) => {
      if (e?.detail?.section) setActiveSection(e.detail.section);
      setIsOpen(true);
    };
    window.addEventListener("open-tasks-notes-hub", handleCustomOpen);
    return () => window.removeEventListener("open-tasks-notes-hub", handleCustomOpen);
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("outlook_tasks_sound_muted", next ? "false" : "true");
    if (next) {
      playOutlookTaskReminderSound(false);
      toast.success(isTr ? "Görev sesli uyarıları aktif edildi" : "Task audio alerts enabled");
    } else {
      toast.info(isTr ? "Görev sesli uyarıları sessize alındı" : "Task audio alerts muted");
    }
  };

  const fetchBootstrap = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await api.getTasksNotesBootstrap(storeId, scope, selectedBranchId);
        if (res) {
          if (Array.isArray(res.states)) setStates(res.states);
          if (Array.isArray(res.tasks)) setTasks(res.tasks);
          if (Array.isArray(res.notes)) setNotes(res.notes);
          if (Array.isArray(res.folders) && res.folders.length > 0) setFolders(res.folders);
          if (Array.isArray(res.branches)) setBranches(res.branches);
          if (Array.isArray(res.users)) setUsers(res.users);
        }
      } catch (err: any) {
        if (!silent) {
          console.warn("Tasks & Notes bootstrap warning:", err?.message || err);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [storeId, scope, selectedBranchId]
  );

  const handleInspectTaskProperty = useCallback(
    async (task: OperatorTaskItem, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      const meta = extractTaskPropertyMeta(task);
      try {
        let propsList = cachedProperties;
        if (propsList.length === 0) {
          const fetched = await api.getProperties(storeId);
          if (Array.isArray(fetched)) {
            propsList = fetched;
            setCachedProperties(fetched);
          }
        }
        const matched = propsList.find(
          (p: any) =>
            (meta.propId && Number(p.id) === Number(meta.propId)) ||
            (meta.refNo &&
              String(p.reference_no || "").toLowerCase() === String(meta.refNo).toLowerCase())
        );
        if (matched) {
          setInspectedProperty(matched);
          return;
        }
        if (meta.hasProperty) {
          setInspectedProperty({
            id: meta.propId || task.id,
            reference_no: meta.refNo || `#${meta.propId || task.id}`,
            title: task.property_title || task.title,
            kktc_region: task.property_region || meta.region || "KKTC",
            location: task.property_location || meta.region || "KKTC",
            price: task.property_price || "",
            currency: task.property_currency || "GBP",
            description: task.description,
            images: [],
          });
        } else {
          toast.info("Bu göreve bağlı portföy kaydı bulunamadı.");
        }
      } catch (err) {
        console.warn("Error inspecting property from Ajanda:", err);
      }
    },
    [cachedProperties, storeId]
  );

  useEffect(() => {
    fetchBootstrap(false);
    const interval = setInterval(() => {
      fetchBootstrap(true);
    }, 25000);
    const handleTourSync = () => fetchBootstrap(true);
    window.addEventListener("real-estate-tour-scheduled", handleTourSync);
    window.addEventListener("real-estate-tour-completed", handleTourSync);
    return () => {
      clearInterval(interval);
      window.removeEventListener("real-estate-tour-scheduled", handleTourSync);
      window.removeEventListener("real-estate-tour-completed", handleTourSync);
    };
  }, [fetchBootstrap]);

  useEffect(() => {
    const handleOpenEvent = (e: any) => {
      const targetTab = e?.detail?.section || "tasks";
      setActiveSection(targetTab);
      setIsOpen(true);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        setActiveSection("tasks");
        setIsOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setActiveSection("notes");
        setIsOpen(true);
        setShowNewNoteComposer(true);
      }
    };
    window.addEventListener("open-outlook-tasks-notes", handleOpenEvent as EventListener);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("open-outlook-tasks-notes", handleOpenEvent as EventListener);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const now = Date.now();
    const dueAlarms: OperatorTaskItem[] = [];
    let shouldRing = false;

    for (const t of tasks) {
      if (t.state_key === "completed" || t.completion_percent >= 100) continue;

      const reminderTime = t.reminder_at ? new Date(t.reminder_at).getTime() : null;
      const dueTime = t.due_date ? new Date(t.due_date).getTime() : null;

      const isReminderTriggered =
        reminderTime !== null && reminderTime <= now && !t.reminder_notified;
      const isOverdueTriggered = dueTime !== null && dueTime <= now && !t.reminder_notified;

      if (isReminderTriggered || isOverdueTriggered) {
        dueAlarms.push(t);
        const signature = `${t.id}_${t.reminder_at || t.due_date}`;
        if (!notifiedTaskIdsRef.current.has(signature)) {
          notifiedTaskIdsRef.current.add(signature);
          shouldRing = true;
        }
      }
    }

    setActiveReminderTasks(dueAlarms);

    if (shouldRing && soundEnabled) {
      playOutlookTaskReminderSound(true);
    }
  }, [tasks, soundEnabled]);

  const activeTasksCount = useMemo(
    () => tasks.filter((t) => t.state_key !== "completed" && t.completion_percent < 100).length,
    [tasks]
  );

  const overdueOrHighCount = useMemo(() => {
    const now = Date.now();
    return tasks.filter((t) => {
      if (t.state_key === "completed" || t.completion_percent >= 100) return false;
      const isOverdue = t.due_date ? new Date(t.due_date).getTime() < now : false;
      const isAlarm = t.reminder_at
        ? new Date(t.reminder_at).getTime() <= now && !t.reminder_notified
        : false;
      return isOverdue || isAlarm || t.priority === "high";
    }).length;
  }, [tasks]);

  const activeNotesCount = useMemo(() => notes.filter((n) => !n.is_archived).length, [notes]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const stateMap = useMemo(() => {
    const map = new Map<string, WorkflowStateItem>();
    for (const s of states) {
      map.set(s.state_key, s);
    }
    return map;
  }, [states]);

  const filteredTasks = useMemo(
    () => filterOperatorTasks(tasks, taskFilter, taskSearch),
    [tasks, taskFilter, taskSearch]
  );

  const filteredNotes = useMemo(
    () => filterOperatorNotes(notes, showArchivedNotes, selectedFolder, noteSearch),
    [notes, showArchivedNotes, selectedFolder, noteSearch]
  );

  const handleCreateQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) {
      toast.error(isTr ? "Lütfen görev başlığı yazın" : "Please enter task title");
      return;
    }
    try {
      const created = await api.createOperatorTask(
        {
          title: quickTaskTitle.trim(),
          priority: quickTaskPriority,
          state_key: quickTaskState,
          due_date: quickTaskDueDate || null,
          reminder_at: quickTaskReminder || quickTaskDueDate || null,
          visibility: quickTaskVisibility,
          branch_id: selectedBranchId,
        },
        storeId
      );
      setTasks((prev) => [created, ...prev]);
      setSelectedTaskId(created.id);
      setQuickTaskTitle("");
      setQuickTaskDueDate("");
      setQuickTaskReminder("");
      toast.success(isTr ? "Görev eklendi" : "Task created");
      if (onRefreshNotifications) onRefreshNotifications();
    } catch (err: any) {
      toast.error(err?.message || "Görev oluşturulamadı");
    }
  };

  const handleUpdateTask = async (taskId: number, patch: Partial<OperatorTaskItem>) => {
    try {
      const updated = await api.updateOperatorTask(taskId, patch, storeId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t)));
      if (onRefreshNotifications) onRefreshNotifications();
    } catch (err: any) {
      toast.error(err?.message || "Görev güncellenemedi");
    }
  };

  const handleToggleComplete = async (task: OperatorTaskItem) => {
    const isCurrentlyDone = task.state_key === "completed" || task.completion_percent >= 100;
    const nextState = isCurrentlyDone ? "in_progress" : "completed";
    const nextPct = isCurrentlyDone ? 50 : 100;
    await handleUpdateTask(task.id, {
      state_key: nextState,
      completion_percent: nextPct,
    });
    if (!isCurrentlyDone && soundEnabled) {
      playOutlookTaskReminderSound(false);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await api.deleteOperatorTask(taskId, storeId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setNotes((prev) =>
        prev.map((n) =>
          n.linked_task_id === taskId
            ? { ...n, linked_task_id: null, linked_task_title: null }
            : n
        )
      );
      if (selectedTaskId === taskId) setSelectedTaskId(null);
      toast.success(isTr ? "Görev silindi" : "Task deleted");
      if (onRefreshNotifications) onRefreshNotifications();
    } catch (err: any) {
      toast.error(err?.message || "Görev silinemedi");
    }
  };

  const handleSnoozeReminder = async (taskId: number, minutes?: number, dismiss?: boolean) => {
    try {
      const updated = await api.snoozeOperatorTaskReminder(taskId, { minutes, dismiss }, storeId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t)));
      setActiveReminderTasks((prev) => prev.filter((t) => t.id !== taskId));
      toast.success(
        dismiss
          ? isTr
            ? "Görev alarmı kapatıldı"
            : "Reminder dismissed"
          : isTr
          ? `Alarm ${minutes} dakika ertelendi`
          : `Snoozed for ${minutes}m`
      );
    } catch (err: any) {
      toast.error(err?.message || "Alarm güncellenemedi");
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim() && !newNoteContent.trim()) {
      toast.error(isTr ? "Not başlığı veya metni girin" : "Enter note title or text");
      return;
    }
    try {
      const created = await api.createOperatorNote(
        {
          title: newNoteTitle.trim() || newNoteContent.trim().slice(0, 50),
          content: newNoteContent.trim(),
          color: newNoteColor,
          folder_name: newNoteFolder || "Genel",
          linked_task_id: newNoteLinkedTaskId,
          visibility: newNoteVisibility,
          branch_id: selectedBranchId,
        },
        storeId
      );
      setNotes((prev) => [created, ...prev]);
      if (created.linked_task_id) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === created.linked_task_id
              ? { ...t, attached_notes: [created, ...(t.attached_notes || [])] }
              : t
          )
        );
      }
      setNewNoteTitle("");
      setNewNoteContent("");
      setNewNoteLinkedTaskId(null);
      setShowNewNoteComposer(false);
      toast.success(isTr ? "Sarı yapışkan not kaydedildi" : "Sticky note saved");
    } catch (err: any) {
      toast.error(err?.message || "Not kaydedilemedi");
    }
  };

  const handleSaveEditNote = async (noteId: number) => {
    try {
      const updated = await api.updateOperatorNote(
        noteId,
        {
          title: editNoteTitle.trim() || "Not",
          content: editNoteContent,
          folder_name: editNoteFolder,
          color: editNoteColor,
          linked_task_id: editNoteLinkedTaskId,
        },
        storeId
      );
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
      setEditingNoteId(null);
      fetchBootstrap(true);
      toast.success(isTr ? "Not güncellendi" : "Note updated");
    } catch (err: any) {
      toast.error(err?.message || "Not güncellenemedi");
    }
  };

  const handleUnlinkNoteFromTask = async (noteId: number) => {
    await api.updateOperatorNote(noteId, { linked_task_id: null }, storeId);
    fetchBootstrap(true);
    toast.info("Not görev bağlantısı kaldırıldı");
  };

  const handleTogglePinNote = async (note: OperatorNoteItem) => {
    try {
      const updated = await api.updateOperatorNote(
        note.id,
        { is_pinned: !note.is_pinned },
        storeId
      );
      setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
    } catch {
      toast.error("Sabitleme güncellenemedi");
    }
  };

  const handleToggleArchiveNote = async (note: OperatorNoteItem) => {
    try {
      const updated = await api.updateOperatorNote(
        note.id,
        { is_archived: !note.is_archived },
        storeId
      );
      setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
      toast.success(
        updated.is_archived
          ? isTr
            ? "Not arşive kaldırıldı"
            : "Note archived"
          : isTr
          ? "Not arşivden çıkarıldı"
          : "Note restored"
      );
    } catch {
      toast.error("Arşiv durumu güncellenemedi");
    }
  };

  const handleConvertNoteToTask = async (note: OperatorNoteItem) => {
    try {
      const res = await api.convertNoteToTask(
        note.id,
        {
          priority: "high",
          state_key: "not_started",
        },
        storeId
      );
      if (res?.task && res?.note) {
        setTasks((prev) => [res.task, ...prev]);
        setNotes((prev) => prev.map((n) => (n.id === note.id ? res.note : n)));
        setSelectedTaskId(res.task.id);
        setActiveSection("tasks");
        toast.success(
          isTr
            ? "Nottan görev türetildi ve birbirine bağlandı!"
            : "Task derived from note and linked!"
        );
        if (onRefreshNotifications) onRefreshNotifications();
      }
    } catch (err: any) {
      toast.error(err?.message || "Görev türetilemedi");
    }
  };

  const handleDeleteNote = async (noteId: number) => {
    try {
      await api.deleteOperatorNote(noteId, storeId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setTasks((prev) =>
        prev.map((t) => ({
          ...t,
          attached_notes: (t.attached_notes || []).filter((an) => an.id !== noteId),
        }))
      );
      toast.success(isTr ? "Not silindi" : "Note deleted");
    } catch {
      toast.error("Not silinemedi");
    }
  };

  const handleCreateCustomState = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStateLabelTr.trim()) {
      toast.error("Durum adı giriniz");
      return;
    }
    try {
      const created = await api.createTaskWorkflowState(
        {
          label_tr: newStateLabelTr.trim(),
          label_en: newStateLabelTr.trim(),
          color: newStateColor,
          default_completion: newStateDefaultPct,
          is_terminal: newStateTerminal,
          allowed_transitions: newStateAllowedTransitions,
        },
        storeId
      );
      setStates((prev) => [...prev.filter((s) => s.state_key !== created.state_key), created]);
      setNewStateLabelTr("");
      setNewStateAllowedTransitions([]);
      toast.success(isTr ? "Yeni iş akışı durumu eklendi" : "Workflow state added");
    } catch (err: any) {
      toast.error(err?.message || "Durum eklenemedi");
    }
  };

  const handleDeleteCustomState = async (stateKey: string) => {
    try {
      await api.deleteTaskWorkflowState(stateKey, storeId);
      setStates((prev) => prev.filter((s) => s.state_key !== stateKey));
      toast.success("Özel durum kaldırıldı");
    } catch (err: any) {
      toast.error(err?.message || "Durum silinemedi");
    }
  };

  return {
    isOpen,
    setIsOpen,
    mounted,
    activeSection,
    setActiveSection,
    topPullExpanded,
    setTopPullExpanded,
    loading,
    states,
    tasks,
    setTasks,
    notes,
    folders,
    setFolders,
    branches,
    scope,
    setScope,
    selectedBranchId,
    setSelectedBranchId,
    taskFilter,
    setTaskFilter,
    taskSearch,
    setTaskSearch,
    selectedTaskId,
    setSelectedTaskId,
    selectedFolder,
    setSelectedFolder,
    showArchivedNotes,
    setShowArchivedNotes,
    noteSearch,
    setNoteSearch,
    newFolderInput,
    setNewFolderInput,
    showNewFolderInput,
    setShowNewFolderInput,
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
    showNewNoteComposer,
    setShowNewNoteComposer,
    newNoteTitle,
    setNewNoteTitle,
    newNoteContent,
    setNewNoteContent,
    newNoteColor,
    setNewNoteColor,
    newNoteFolder,
    setNewNoteFolder,
    newNoteLinkedTaskId,
    setNewNoteLinkedTaskId,
    editingNoteId,
    setEditingNoteId,
    editNoteTitle,
    setEditNoteTitle,
    editNoteContent,
    setEditNoteContent,
    editNoteFolder,
    setEditNoteFolder,
    editNoteColor,
    setEditNoteColor,
    editNoteLinkedTaskId,
    setEditNoteLinkedTaskId,
    newStateLabelTr,
    setNewStateLabelTr,
    newStateColor,
    setNewStateColor,
    newStateDefaultPct,
    setNewStateDefaultPct,
    newStateTerminal,
    setNewStateTerminal,
    soundEnabled,
    toggleSound,
    activeReminderTasks,
    setActiveReminderTasks,
    inspectedProperty,
    setInspectedProperty,
    activeTasksCount,
    overdueOrHighCount,
    activeNotesCount,
    selectedTask,
    stateMap,
    filteredTasks,
    filteredNotes,
    fetchBootstrap,
    handleInspectTaskProperty,
    handleCreateQuickTask,
    handleUpdateTask,
    handleToggleComplete,
    handleDeleteTask,
    handleSnoozeReminder,
    handleCreateNote,
    handleSaveEditNote,
    handleUnlinkNoteFromTask,
    handleTogglePinNote,
    handleToggleArchiveNote,
    handleConvertNoteToTask,
    handleDeleteNote,
    handleCreateCustomState,
    handleDeleteCustomState,
  };
}
