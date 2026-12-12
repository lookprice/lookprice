import React from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRightCircle,
  Check,
  Folder,
  FolderPlus,
  Link2,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from "lucide-react";
import {
  NoteColor,
  OperatorNoteItem,
  OperatorTaskItem,
  STICKY_NOTE_STYLES,
} from "./outlookHubTypes";

interface OutlookNotesSectionProps {
  isTr: boolean;
  notes: OperatorNoteItem[];
  filteredNotes: OperatorNoteItem[];
  tasks: OperatorTaskItem[];
  folders: string[];
  setFolders: React.Dispatch<React.SetStateAction<string[]>>;
  activeNotesCount: number;
  selectedFolder: string;
  setSelectedFolder: React.Dispatch<React.SetStateAction<string>>;
  showArchivedNotes: boolean;
  setShowArchivedNotes: React.Dispatch<React.SetStateAction<boolean>>;
  noteSearch: string;
  setNoteSearch: React.Dispatch<React.SetStateAction<string>>;
  newFolderInput: string;
  setNewFolderInput: React.Dispatch<React.SetStateAction<string>>;
  showNewFolderInput: boolean;
  setShowNewFolderInput: React.Dispatch<React.SetStateAction<boolean>>;
  showNewNoteComposer: boolean;
  setShowNewNoteComposer: React.Dispatch<React.SetStateAction<boolean>>;
  newNoteTitle: string;
  setNewNoteTitle: React.Dispatch<React.SetStateAction<string>>;
  newNoteContent: string;
  setNewNoteContent: React.Dispatch<React.SetStateAction<string>>;
  newNoteColor: NoteColor;
  setNewNoteColor: React.Dispatch<React.SetStateAction<NoteColor>>;
  newNoteFolder: string;
  setNewNoteFolder: React.Dispatch<React.SetStateAction<string>>;
  newNoteLinkedTaskId: number | null;
  setNewNoteLinkedTaskId: React.Dispatch<React.SetStateAction<number | null>>;
  editingNoteId: number | null;
  setEditingNoteId: React.Dispatch<React.SetStateAction<number | null>>;
  editNoteTitle: string;
  setEditNoteTitle: React.Dispatch<React.SetStateAction<string>>;
  editNoteContent: string;
  setEditNoteContent: React.Dispatch<React.SetStateAction<string>>;
  editNoteFolder: string;
  setEditNoteFolder: React.Dispatch<React.SetStateAction<string>>;
  editNoteColor: NoteColor;
  setEditNoteColor: React.Dispatch<React.SetStateAction<NoteColor>>;
  editNoteLinkedTaskId: number | null;
  setEditNoteLinkedTaskId: React.Dispatch<React.SetStateAction<number | null>>;
  onCreateNote: (e: React.FormEvent) => void;
  onSaveEditNote: (noteId: number) => void;
  onTogglePinNote: (note: OperatorNoteItem) => void;
  onToggleArchiveNote: (note: OperatorNoteItem) => void;
  onConvertNoteToTask: (note: OperatorNoteItem) => void;
  onDeleteNote: (noteId: number) => void;
  onJumpToTask: (taskId: number) => void;
}

export const OutlookNotesSection: React.FC<OutlookNotesSectionProps> = ({
  isTr,
  notes,
  filteredNotes,
  tasks,
  folders,
  setFolders,
  activeNotesCount,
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
  setEditNoteColor,
  editNoteLinkedTaskId,
  setEditNoteLinkedTaskId,
  onCreateNote,
  onSaveEditNote,
  onTogglePinNote,
  onToggleArchiveNote,
  onConvertNoteToTask,
  onDeleteNote,
  onJumpToTask,
}) => (
  <div className="flex-1 min-h-0 flex flex-col sm:flex-row bg-slate-100 overflow-hidden">
    <div className="w-full sm:w-56 bg-white border-b sm:border-b-0 sm:border-r border-slate-300 p-2 sm:p-2.5 flex sm:flex-col gap-1.5 shrink-0 items-center sm:items-stretch">
      <button
        type="button"
        onClick={() => {
          setShowNewNoteComposer(true);
          setNewNoteFolder(selectedFolder === "ALL" ? "Genel" : selectedFolder);
        }}
        className="py-1.5 px-3 sm:py-2 sm:px-3 bg-[#fde047] hover:bg-[#facc15] text-slate-950 border border-amber-400 rounded-xl font-black text-xs flex items-center justify-center gap-1 shadow-xs cursor-pointer shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{isTr ? "Yeni Not" : "New Note"}</span>
      </button>

      <div className="flex-1 sm:hidden min-w-0">
        <select
          value={showArchivedNotes ? "ARCHIVED" : selectedFolder}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "ARCHIVED") {
              setShowArchivedNotes(true);
            } else {
              setShowArchivedNotes(false);
              setSelectedFolder(val);
            }
          }}
          className="w-full bg-slate-50 border border-slate-300 text-slate-950 font-bold text-xs rounded-xl px-2 py-1.5 outline-none"
        >
          <option value="ALL">
            {isTr ? `Tüm Notlar (${activeNotesCount})` : `All Notes (${activeNotesCount})`}
          </option>
          {folders.map((f) => (
            <option key={f} value={f}>
              {f} ({notes.filter((n) => !n.is_archived && n.folder_name === f).length})
            </option>
          ))}
          <option value="ARCHIVED">
            {isTr
              ? `Arşivlenenler (${notes.filter((n) => n.is_archived).length})`
              : "Archived"}
          </option>
        </select>
      </div>

      <div className="hidden sm:flex flex-col gap-1 overflow-y-auto pt-1">
        <button
          type="button"
          onClick={() => {
            setSelectedFolder("ALL");
            setShowArchivedNotes(false);
          }}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-black flex items-center justify-between gap-2 cursor-pointer whitespace-nowrap ${
            selectedFolder === "ALL" && !showArchivedNotes
              ? "bg-slate-900 text-white"
              : "text-slate-800 hover:bg-slate-100"
          }`}
        >
          <span className="flex items-center gap-1.5">
            <StickyNote className="w-3.5 h-3.5 text-amber-500" />
            <span>{isTr ? "Tüm Notlar" : "All Notes"}</span>
          </span>
          <span className="text-[10px] font-mono">{activeNotesCount}</span>
        </button>

        {folders.map((folder) => {
          const count = notes.filter((n) => !n.is_archived && n.folder_name === folder).length;
          const active = selectedFolder === folder && !showArchivedNotes;
          return (
            <button
              key={folder}
              type="button"
              onClick={() => {
                setSelectedFolder(folder);
                setShowArchivedNotes(false);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer whitespace-nowrap ${
                active ? "bg-slate-900 text-white font-black" : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">{folder}</span>
              </span>
              <span className="text-[10px] font-mono">{count}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowArchivedNotes(true)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer whitespace-nowrap sm:mt-2 border-t border-slate-200 ${
            showArchivedNotes
              ? "bg-slate-900 text-white font-black"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Archive className="w-3.5 h-3.5" />
            <span>{isTr ? "Arşivlenen Notlar" : "Archived Notes"}</span>
          </span>
          <span className="text-[10px] font-mono">
            {notes.filter((n) => n.is_archived).length}
          </span>
        </button>
      </div>

      <div className="mt-auto pt-2 border-t border-slate-200 hidden sm:block">
        {showNewFolderInput ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={newFolderInput}
              onChange={(e) => setNewFolderInput(e.target.value)}
              placeholder={isTr ? "Klasör adı..." : "Folder name..."}
              className="flex-1 px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs font-bold text-slate-900 outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (newFolderInput.trim()) {
                  const clean = newFolderInput.trim();
                  if (!folders.includes(clean)) {
                    setFolders((prev) => [...prev, clean]);
                  }
                  setSelectedFolder(clean);
                  setNewFolderInput("");
                  setShowNewFolderInput(false);
                }
              }}
              className="p-1 bg-slate-900 text-white rounded"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowNewFolderInput(true)}
            className="w-full py-1.5 px-2 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-slate-500" />
            <span>{isTr ? "+ Yeni Klasör Oluştur" : "+ New Folder"}</span>
          </button>
        )}
      </div>
    </div>

    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-2 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="hidden sm:flex text-xs font-black text-slate-900 items-center gap-1.5">
          <StickyNote className="w-4 h-4 text-amber-500" />
          <span>
            {showArchivedNotes
              ? isTr
                ? "Arşivlenmiş Yapışkan Notlar"
                : "Archived Sticky Notes"
              : selectedFolder === "ALL"
              ? isTr
                ? "Tüm Sarı Yapışkan Notlar"
                : "All Sticky Notes"
              : `${selectedFolder}`}
          </span>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={noteSearch}
            onChange={(e) => setNoteSearch(e.target.value)}
            placeholder={isTr ? "Not başlığı veya metin ara..." : "Search notes..."}
            className="w-full pl-7 pr-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3">
        {showNewNoteComposer && (
          <form
            onSubmit={onCreateNote}
            className={`mb-4 rounded-xl border-2 p-3 shadow-lg ${STICKY_NOTE_STYLES[newNoteColor].card} ${STICKY_NOTE_STYLES[newNoteColor].border}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-amber-300/80">
              <input
                type="text"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder={isTr ? "Not Başlığı..." : "Note Title..."}
                className="flex-1 min-w-[180px] bg-transparent text-sm font-black text-slate-950 placeholder:text-slate-600 outline-none"
                autoFocus
              />

              <div className="flex items-center gap-1.5 flex-wrap">
                {(["yellow", "blue", "green", "pink", "white"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewNoteColor(c)}
                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                      c === "yellow"
                        ? "bg-[#fde047] border-amber-500"
                        : c === "blue"
                        ? "bg-sky-300 border-sky-500"
                        : c === "green"
                        ? "bg-emerald-300 border-emerald-500"
                        : c === "pink"
                        ? "bg-rose-300 border-rose-500"
                        : "bg-white border-slate-400"
                    } ${newNoteColor === c ? "ring-2 ring-slate-900" : ""}`}
                  />
                ))}

                <select
                  value={newNoteFolder}
                  onChange={(e) => setNewNoteFolder(e.target.value)}
                  className="px-2 py-0.5 bg-white/80 border border-slate-300 rounded text-[11px] font-bold text-slate-900"
                >
                  {folders.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>

                <select
                  value={newNoteLinkedTaskId || ""}
                  onChange={(e) =>
                    setNewNoteLinkedTaskId(e.target.value ? Number(e.target.value) : null)
                  }
                  className="px-2 py-0.5 bg-white/80 border border-slate-300 rounded text-[11px] font-bold text-slate-900 max-w-[180px]"
                  title={isTr ? "İsteğe Bağlı: Bir Göreve Bağla" : "Optional: Link to Task"}
                >
                  <option value="">
                    {isTr ? "— Göreve Bağla (Opsiyonel) —" : "— Link Task —"}
                  </option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              rows={3}
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              placeholder={
                isTr ? "Düz metin notunuzu buraya yazın..." : "Write plain text note..."
              }
              className="w-full bg-transparent text-xs font-medium text-slate-950 placeholder:text-slate-600 outline-none resize-none"
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-300/60">
              <button
                type="button"
                onClick={() => setShowNewNoteComposer(false)}
                className="px-3 py-1 bg-white/80 hover:bg-white text-slate-800 rounded-lg text-xs font-bold cursor-pointer"
              >
                {isTr ? "Vazgeç" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-black cursor-pointer"
              >
                {isTr ? "Notu Yapıştır" : "Save Sticky Note"}
              </button>
            </div>
          </form>
        )}

        {filteredNotes.length === 0 ? (
          <div className="p-10 text-center text-slate-500 space-y-2">
            <StickyNote className="w-8 h-8 mx-auto text-amber-500" />
            <div className="text-xs font-bold">
              {isTr
                ? "Bu klasörde henüz sarı yapışkan not bulunmuyor."
                : "No sticky notes in this folder yet."}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredNotes.map((note) => {
              const style =
                STICKY_NOTE_STYLES[note.color || "yellow"] || STICKY_NOTE_STYLES.yellow;
              const isEditing = editingNoteId === note.id;

              return (
                <div
                  key={note.id}
                  className={`rounded-xl border-2 shadow-md flex flex-col justify-between transition-all ${style.card} ${style.border}`}
                >
                  <div
                    className={`px-3 py-1.5 flex items-center justify-between gap-1.5 ${style.header}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onTogglePinNote(note)}
                        className={`p-0.5 rounded cursor-pointer ${
                          note.is_pinned
                            ? "text-rose-700 font-black"
                            : "text-slate-600 hover:text-slate-950"
                        }`}
                        title={isTr ? "Sabitle" : "Pin Note"}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-black uppercase px-1.5 py-0.2 bg-white/70 rounded text-slate-900 truncate">
                        {note.folder_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onConvertNoteToTask(note)}
                        className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded text-[10px] font-black flex items-center gap-0.5 cursor-pointer"
                        title={isTr ? "Bu Nottan Görev Türet" : "Convert Note to Task"}
                      >
                        <ArrowRightCircle className="w-3 h-3" />
                        <span>{isTr ? "Görev Türet" : "To Task"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchiveNote(note)}
                        className="p-1 text-slate-700 hover:text-slate-950 rounded cursor-pointer"
                        title={note.is_archived ? "Arşivden Çıkar" : "Arşivle"}
                      >
                        {note.is_archived ? (
                          <ArchiveRestore className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        className="p-1 text-slate-700 hover:text-rose-700 rounded cursor-pointer"
                        title={isTr ? "Notu Sil" : "Delete Note"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div
                    className="p-3 flex-1 space-y-1.5 cursor-text"
                    onClick={() => {
                      if (!isEditing) {
                        setEditingNoteId(note.id);
                        setEditNoteTitle(note.title);
                        setEditNoteContent(note.content);
                        setEditNoteFolder(note.folder_name);
                        setEditNoteColor(note.color || "yellow");
                        setEditNoteLinkedTaskId(note.linked_task_id || null);
                      }
                    }}
                  >
                    {isEditing ? (
                      <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={editNoteTitle}
                          onChange={(e) => setEditNoteTitle(e.target.value)}
                          className="w-full px-2 py-1 bg-white/90 border border-slate-400 rounded text-xs font-black text-slate-950 outline-none"
                        />
                        <textarea
                          rows={4}
                          value={editNoteContent}
                          onChange={(e) => setEditNoteContent(e.target.value)}
                          className="w-full p-2 bg-white/90 border border-slate-400 rounded text-xs font-medium text-slate-950 outline-none"
                        />
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <select
                            value={editNoteFolder}
                            onChange={(e) => setEditNoteFolder(e.target.value)}
                            className="px-1.5 py-1 bg-white border border-slate-300 rounded text-[10px] font-bold text-slate-900"
                          >
                            {folders.map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                          <select
                            value={editNoteLinkedTaskId || ""}
                            onChange={(e) =>
                              setEditNoteLinkedTaskId(
                                e.target.value ? Number(e.target.value) : null
                              )
                            }
                            className="flex-1 min-w-[120px] px-1.5 py-1 bg-white border border-slate-300 rounded text-[10px] font-bold text-slate-900"
                          >
                            <option value="">
                              {isTr ? "— Görev Bağlantısı Yok —" : "— Unlinked —"}
                            </option>
                            {tasks.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex justify-end gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-2 py-1 bg-white text-slate-800 rounded text-[10px] font-bold"
                          >
                            {isTr ? "İptal" : "Cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveEditNote(note.id)}
                            className="px-2.5 py-1 bg-slate-900 text-white rounded text-[10px] font-black"
                          >
                            {isTr ? "Kaydet" : "Save"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h4 className="text-xs font-black text-slate-950 leading-snug">
                          {note.title}
                        </h4>
                        <p className="text-xs text-slate-900 whitespace-pre-wrap leading-relaxed">
                          {note.content || (
                            <span className="italic text-slate-500">
                              {isTr ? "Metin eklemek için dokunun..." : "Tap to edit text..."}
                            </span>
                          )}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="px-3 py-1.5 border-t border-black/10 flex items-center justify-between gap-2 text-[10px] font-bold text-slate-700">
                    {note.linked_task_id ? (
                      <button
                        type="button"
                        onClick={() => onJumpToTask(Number(note.linked_task_id))}
                        className="flex items-center gap-1 px-1.5 py-0.5 bg-slate-900 text-amber-300 rounded font-black truncate max-w-[70%] cursor-pointer"
                        title={isTr ? "Bağlı Göreve Git" : "Go to Linked Task"}
                      >
                        <Link2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {note.linked_task_title || `Görev #${note.linked_task_id}`}
                        </span>
                      </button>
                    ) : (
                      <span className="text-slate-600">{isTr ? "Bağımsız Not" : "Standalone"}</span>
                    )}

                    <span className="font-mono text-[9px] shrink-0">
                      {new Date(note.updated_at || note.created_at).toLocaleDateString("tr-TR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  </div>
);
