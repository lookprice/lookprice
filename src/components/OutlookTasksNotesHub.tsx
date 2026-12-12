import React from "react";
import { createPortal } from "react-dom";
import { PropertyQuickInspectorModal } from "./realestate/PropertyQuickInspectorModal";
import {
  OperatorNoteItem,
  OperatorTaskItem,
  OutlookTasksNotesHubProps,
  WorkflowStateItem,
} from "./outlookHub/outlookHubTypes";
import { useOutlookHubData } from "./outlookHub/useOutlookHubData";
import {
  OutlookHubHeaderButton,
  OutlookHubPullTab,
  OutlookHubReminderPopup,
  OutlookHubTopBar,
} from "./outlookHub/OutlookHubChrome";
import { OutlookTasksSection } from "./outlookHub/OutlookTasksSection";
import { OutlookNotesSection } from "./outlookHub/OutlookNotesSection";
import { OutlookWorkflowSection } from "./outlookHub/OutlookWorkflowSection";

export type { WorkflowStateItem, OperatorNoteItem, OperatorTaskItem };

export const OutlookTasksNotesHub: React.FC<OutlookTasksNotesHubProps> = ({
  storeId,
  lang = "tr",
  onRefreshNotifications,
  hideHeaderButton = false,
}) => {
  const isTr = lang === "tr";
  const hub = useOutlookHubData({ storeId, isTr, onRefreshNotifications });
  const canPortal = hub.mounted && typeof document !== "undefined";

  return (
    <>
      {!hideHeaderButton && (
        <OutlookHubHeaderButton
          isTr={isTr}
          isOpen={hub.isOpen}
          activeTasksCount={hub.activeTasksCount}
          activeNotesCount={hub.activeNotesCount}
          overdueOrHighCount={hub.overdueOrHighCount}
          onOpenTasks={() => {
            hub.setActiveSection("tasks");
            hub.setIsOpen(true);
          }}
        />
      )}

      {canPortal && (
        <OutlookHubPullTab
          isTr={isTr}
          topPullExpanded={hub.topPullExpanded}
          setTopPullExpanded={hub.setTopPullExpanded}
          activeTasksCount={hub.activeTasksCount}
          activeNotesCount={hub.activeNotesCount}
          overdueOrHighCount={hub.overdueOrHighCount}
          onOpenSection={(section, openNewNote) => {
            hub.setActiveSection(section);
            hub.setIsOpen(true);
            if (openNewNote) hub.setShowNewNoteComposer(true);
          }}
          onQuickOpen={() => hub.setIsOpen(true)}
        />
      )}

      {canPortal && hub.activeReminderTasks.length > 0 && (
        <OutlookHubReminderPopup
          isTr={isTr}
          activeReminderTasks={hub.activeReminderTasks}
          onCloseAll={() => hub.setActiveReminderTasks([])}
          onOpenTask={(taskId) => {
            hub.setSelectedTaskId(taskId);
            hub.setActiveSection("tasks");
            hub.setIsOpen(true);
          }}
          onToggleComplete={hub.handleToggleComplete}
          onSnooze={hub.handleSnoozeReminder}
        />
      )}

      {canPortal &&
        hub.isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-1 sm:p-3 overflow-hidden pointer-events-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) hub.setIsOpen(false);
            }}
          >
            <div className="bg-white border-2 border-slate-300 rounded-2xl w-full max-w-6xl h-[98vh] sm:h-[92vh] max-h-[98dvh] sm:max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl text-slate-950 select-none relative z-[100000]">
              <OutlookHubTopBar
                isTr={isTr}
                activeSection={hub.activeSection}
                setActiveSection={hub.setActiveSection}
                activeTasksCount={hub.activeTasksCount}
                activeNotesCount={hub.activeNotesCount}
                scope={hub.scope}
                setScope={hub.setScope}
                branches={hub.branches}
                selectedBranchId={hub.selectedBranchId}
                setSelectedBranchId={hub.setSelectedBranchId}
                soundEnabled={hub.soundEnabled}
                onToggleSound={hub.toggleSound}
                loading={hub.loading}
                onRefresh={() => hub.fetchBootstrap(false)}
                onClose={() => hub.setIsOpen(false)}
              />

              {hub.activeSection === "tasks" && (
                <OutlookTasksSection
                  isTr={isTr}
                  states={hub.states}
                  stateMap={hub.stateMap}
                  filteredTasks={hub.filteredTasks}
                  selectedTaskId={hub.selectedTaskId}
                  setSelectedTaskId={hub.setSelectedTaskId}
                  selectedTask={hub.selectedTask}
                  setTasks={hub.setTasks}
                  quickTaskTitle={hub.quickTaskTitle}
                  setQuickTaskTitle={hub.setQuickTaskTitle}
                  quickTaskPriority={hub.quickTaskPriority}
                  setQuickTaskPriority={hub.setQuickTaskPriority}
                  quickTaskState={hub.quickTaskState}
                  setQuickTaskState={hub.setQuickTaskState}
                  quickTaskDueDate={hub.quickTaskDueDate}
                  setQuickTaskDueDate={hub.setQuickTaskDueDate}
                  quickTaskVisibility={hub.quickTaskVisibility}
                  setQuickTaskVisibility={hub.setQuickTaskVisibility}
                  taskFilter={hub.taskFilter}
                  setTaskFilter={hub.setTaskFilter}
                  taskSearch={hub.taskSearch}
                  setTaskSearch={hub.setTaskSearch}
                  onCreateQuickTask={hub.handleCreateQuickTask}
                  onUpdateTask={hub.handleUpdateTask}
                  onToggleComplete={hub.handleToggleComplete}
                  onDeleteTask={hub.handleDeleteTask}
                  onInspectTaskProperty={hub.handleInspectTaskProperty}
                  onAttachNoteToTask={(task) => {
                    hub.setNewNoteLinkedTaskId(task.id);
                    hub.setNewNoteTitle(`${task.title} - Not`);
                    hub.setActiveSection("notes");
                    hub.setShowNewNoteComposer(true);
                  }}
                  onUnlinkNoteFromTask={hub.handleUnlinkNoteFromTask}
                />
              )}

              {hub.activeSection === "notes" && (
                <OutlookNotesSection
                  isTr={isTr}
                  notes={hub.notes}
                  filteredNotes={hub.filteredNotes}
                  tasks={hub.tasks}
                  folders={hub.folders}
                  setFolders={hub.setFolders}
                  activeNotesCount={hub.activeNotesCount}
                  selectedFolder={hub.selectedFolder}
                  setSelectedFolder={hub.setSelectedFolder}
                  showArchivedNotes={hub.showArchivedNotes}
                  setShowArchivedNotes={hub.setShowArchivedNotes}
                  noteSearch={hub.noteSearch}
                  setNoteSearch={hub.setNoteSearch}
                  newFolderInput={hub.newFolderInput}
                  setNewFolderInput={hub.setNewFolderInput}
                  showNewFolderInput={hub.showNewFolderInput}
                  setShowNewFolderInput={hub.setShowNewFolderInput}
                  showNewNoteComposer={hub.showNewNoteComposer}
                  setShowNewNoteComposer={hub.setShowNewNoteComposer}
                  newNoteTitle={hub.newNoteTitle}
                  setNewNoteTitle={hub.setNewNoteTitle}
                  newNoteContent={hub.newNoteContent}
                  setNewNoteContent={hub.setNewNoteContent}
                  newNoteColor={hub.newNoteColor}
                  setNewNoteColor={hub.setNewNoteColor}
                  newNoteFolder={hub.newNoteFolder}
                  setNewNoteFolder={hub.setNewNoteFolder}
                  newNoteLinkedTaskId={hub.newNoteLinkedTaskId}
                  setNewNoteLinkedTaskId={hub.setNewNoteLinkedTaskId}
                  editingNoteId={hub.editingNoteId}
                  setEditingNoteId={hub.setEditingNoteId}
                  editNoteTitle={hub.editNoteTitle}
                  setEditNoteTitle={hub.setEditNoteTitle}
                  editNoteContent={hub.editNoteContent}
                  setEditNoteContent={hub.setEditNoteContent}
                  editNoteFolder={hub.editNoteFolder}
                  setEditNoteFolder={hub.setEditNoteFolder}
                  editNoteColor={hub.editNoteColor}
                  setEditNoteColor={hub.setEditNoteColor}
                  editNoteLinkedTaskId={hub.editNoteLinkedTaskId}
                  setEditNoteLinkedTaskId={hub.setEditNoteLinkedTaskId}
                  onCreateNote={hub.handleCreateNote}
                  onSaveEditNote={hub.handleSaveEditNote}
                  onTogglePinNote={hub.handleTogglePinNote}
                  onToggleArchiveNote={hub.handleToggleArchiveNote}
                  onConvertNoteToTask={hub.handleConvertNoteToTask}
                  onDeleteNote={hub.handleDeleteNote}
                  onJumpToTask={(taskId) => {
                    hub.setSelectedTaskId(taskId);
                    hub.setActiveSection("tasks");
                  }}
                />
              )}

              {hub.activeSection === "workflow" && (
                <OutlookWorkflowSection
                  isTr={isTr}
                  states={hub.states}
                  stateMap={hub.stateMap}
                  newStateLabelTr={hub.newStateLabelTr}
                  setNewStateLabelTr={hub.setNewStateLabelTr}
                  newStateColor={hub.newStateColor}
                  setNewStateColor={hub.setNewStateColor}
                  newStateDefaultPct={hub.newStateDefaultPct}
                  setNewStateDefaultPct={hub.setNewStateDefaultPct}
                  newStateTerminal={hub.newStateTerminal}
                  setNewStateTerminal={hub.setNewStateTerminal}
                  onCreateCustomState={hub.handleCreateCustomState}
                  onDeleteCustomState={hub.handleDeleteCustomState}
                />
              )}

              {hub.inspectedProperty && (
                <PropertyQuickInspectorModal
                  property={hub.inspectedProperty}
                  onClose={() => hub.setInspectedProperty(null)}
                />
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
