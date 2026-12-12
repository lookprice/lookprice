export interface WorkflowStateItem {
  id?: number;
  store_id?: number;
  state_key: string;
  label_tr: string;
  label_en: string;
  color: string;
  default_completion: number;
  is_terminal: boolean;
  is_system: boolean;
  sort_order: number;
  allowed_transitions: string[];
}

export interface OperatorNoteItem {
  id: number;
  store_id: number;
  branch_id?: number | null;
  user_id: number;
  visibility: "personal" | "branch" | "store";
  title: string;
  content: string;
  color: "yellow" | "blue" | "green" | "pink" | "white";
  folder_name: string;
  is_pinned: boolean;
  is_archived: boolean;
  linked_task_id?: number | null;
  linked_task_title?: string | null;
  linked_task_state?: string | null;
  linked_task_due_date?: string | null;
  linked_task_completion?: number | null;
  owner_email?: string;
  created_at: string;
  updated_at: string;
}

export interface OperatorTaskItem {
  id: number;
  store_id: number;
  branch_id?: number | null;
  user_id: number;
  assigned_to_user_id?: number | null;
  visibility: "personal" | "branch" | "store";
  title: string;
  description: string;
  state_key: string;
  priority: "low" | "normal" | "high";
  completion_percent: number;
  due_date?: string | null;
  reminder_at?: string | null;
  reminder_notified?: boolean;
  category: string;
  source_note_id?: number | null;
  entity_type?: string | null;
  entity_id?: string | null;
  property_id?: number | null;
  property_reference_no?: string | null;
  property_title?: string | null;
  property_region?: string | null;
  property_location?: string | null;
  property_price?: any;
  property_currency?: string | null;
  owner_email?: string;
  assignee_email?: string;
  attached_notes?: OperatorNoteItem[];
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OutlookTasksNotesHubProps {
  storeId?: number;
  lang?: string;
  onRefreshNotifications?: () => void;
  hideHeaderButton?: boolean;
}

export type HubSection = "tasks" | "notes" | "workflow";
export type NoteColor = "yellow" | "blue" | "green" | "pink" | "white";
export type HubVisibility = "personal" | "branch" | "store";

export const DEFAULT_NOTE_FOLDERS = [
  "Genel",
  "Günlük",
  "Müşteri Notları",
  "Finans & Kasa",
  "Acil",
];

export const STATE_COLOR_CLASSES: Record<
  string,
  { bg: string; text: string; border: string; dot: string }
> = {
  slate: {
    bg: "bg-slate-100",
    text: "text-slate-900",
    border: "border-slate-300",
    dot: "bg-slate-600",
  },
  blue: {
    bg: "bg-blue-50",
    text: "text-blue-950",
    border: "border-blue-300",
    dot: "bg-blue-600",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-950",
    border: "border-amber-300",
    dot: "bg-amber-500",
  },
  purple: {
    bg: "bg-purple-50",
    text: "text-purple-950",
    border: "border-purple-300",
    dot: "bg-purple-600",
  },
  emerald: {
    bg: "bg-emerald-50",
    text: "text-emerald-950",
    border: "border-emerald-300",
    dot: "bg-emerald-600",
  },
  rose: {
    bg: "bg-rose-50",
    text: "text-rose-950",
    border: "border-rose-300",
    dot: "bg-rose-600",
  },
  indigo: {
    bg: "bg-indigo-50",
    text: "text-indigo-950",
    border: "border-indigo-300",
    dot: "bg-indigo-600",
  },
};

export const STICKY_NOTE_STYLES: Record<
  string,
  { card: string; header: string; border: string }
> = {
  yellow: {
    card: "bg-[#fef9c3] text-slate-950",
    header: "bg-[#fde047] text-slate-950 border-b border-amber-300",
    border: "border-amber-300",
  },
  blue: {
    card: "bg-sky-100 text-slate-950",
    header: "bg-sky-200 text-slate-950 border-b border-sky-300",
    border: "border-sky-300",
  },
  green: {
    card: "bg-emerald-100 text-slate-950",
    header: "bg-emerald-200 text-slate-950 border-b border-emerald-300",
    border: "border-emerald-300",
  },
  pink: {
    card: "bg-rose-100 text-slate-950",
    header: "bg-rose-200 text-slate-950 border-b border-rose-300",
    border: "border-rose-300",
  },
  white: {
    card: "bg-white text-slate-950",
    header: "bg-slate-100 text-slate-950 border-b border-slate-300",
    border: "border-slate-300",
  },
};

export function extractTaskPropertyMeta(task: OperatorTaskItem) {
  const combinedText = `${task.title || ""} ${task.description || ""}`;
  const refMatch =
    combinedText.match(/\[REF:\s*([^\]]+)\]/i) || combinedText.match(/^\[([^•\]]+)/);
  const regionMatch =
    combinedText.match(/\[Bölge:\s*([^\]]+)\]/i) || combinedText.match(/•\s*([^\]]+)\]/);

  const refNo = task.property_reference_no || (refMatch ? refMatch[1].trim() : null);
  const region =
    (task.property_region &&
    task.property_location &&
    task.property_region !== task.property_location
      ? `${task.property_region} / ${task.property_location}`
      : task.property_region || task.property_location) ||
    (regionMatch ? regionMatch[1].trim() : null);
  const propId =
    task.property_id ||
    (task.entity_type === "real_estate_showing" && task.entity_id
      ? Number(task.entity_id)
      : null);

  return {
    refNo,
    region,
    propId,
    hasProperty: Boolean(propId || refNo || task.entity_type === "real_estate_showing"),
  };
}

export function filterOperatorTasks(
  tasks: OperatorTaskItem[],
  taskFilter: string,
  taskSearch: string
): OperatorTaskItem[] {
  const now = Date.now();
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  return tasks.filter((t) => {
    if (taskSearch.trim()) {
      const q = taskSearch.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = (t.description || "").toLowerCase().includes(q);
      const matchCat = (t.category || "").toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchCat) return false;
    }

    if (taskFilter === "all") return true;
    if (taskFilter === "active") return t.state_key !== "completed" && t.completion_percent < 100;
    if (taskFilter === "completed")
      return t.state_key === "completed" || t.completion_percent >= 100;
    if (taskFilter === "high") return t.priority === "high" && t.state_key !== "completed";
    if (taskFilter === "overdue_today") {
      if (t.state_key === "completed" || t.completion_percent >= 100) return false;
      if (!t.due_date) return false;
      return (
        new Date(t.due_date).getTime() <= endOfToday.getTime() ||
        new Date(t.due_date).getTime() < now
      );
    }
    return t.state_key === taskFilter;
  });
}

export function filterOperatorNotes(
  notes: OperatorNoteItem[],
  showArchivedNotes: boolean,
  selectedFolder: string,
  noteSearch: string
): OperatorNoteItem[] {
  return notes.filter((n) => {
    if (Boolean(n.is_archived) !== showArchivedNotes) return false;
    if (selectedFolder !== "ALL" && n.folder_name !== selectedFolder) return false;
    if (noteSearch.trim()) {
      const q = noteSearch.toLowerCase();
      if (!n.title.toLowerCase().includes(q) && !(n.content || "").toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });
}
