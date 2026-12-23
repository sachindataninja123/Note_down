import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  Archive,
  BookOpen,
  NotebookPen,
  Pin,
  Plus,
  Search,
  X,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/Modal";
import NoteEditor from "../components/notes/NoteEditor";
import { parseBulletLines } from "../features/notes/noteUtils";
import DeleteConfirmModal from "../components/dashboard/DeleteConfirmModal";
import {
  addNote,
  addNoteSubtopics,
  editNote,
  editNoteSubtopic,
  fetchNotes,
  removeNote,
  removeNoteSubtopic,
  resetNoteFilters,
  setActiveNote,
  setNoteSearchQuery,
  setShowArchivedNotes,
  toggleArchiveNote,
  toggleNoteSubtopic,
  togglePinNote,
} from "../features/notes/noteSlice";

export default function Notes() {
  const dispatch = useDispatch();
  const {
    notes,
    pagination,
    activeNote,
    searchQuery,
    showArchived,
    isLoading,
    isSaving,
  } = useSelector((s) => s.notes);
  const { currentWorkspace } = useSelector((s) => s.workspaces);

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubtopicsText, setNewSubtopicsText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        dispatch(setNoteSearchQuery(localSearch));
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, dispatch]);

  useEffect(() => {
    dispatch(setActiveNote(null));
    setMobileShowEditor(false);
  }, [currentWorkspace, dispatch]);

  useEffect(() => {
    dispatch(fetchNotes({ page: 1, append: false }));
  }, [dispatch, currentWorkspace, searchQuery, showArchived]);

  const handleSelectNote = (note) => {
    dispatch(setActiveNote(note));
    setMobileShowEditor(true);
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const parsedSubtopics = parseBulletLines(newSubtopicsText).map((t) => ({
      title: t,
      content: "",
    }));

    try {
      await dispatch(
        addNote({
          title: newTitle.trim(),
          content: "",
          subtopics: parsedSubtopics,
          workspace: currentWorkspace?._id || null,
        }),
      ).unwrap();
      setNewTitle("");
      setNewSubtopicsText("");
      setCreateOpen(false);
      setMobileShowEditor(true);
      toast.success("Topic created");
    } catch (err) {
      toast.error(err || "Failed to create topic");
    }
  };

  const handleSaveNote = async (noteId, noteData) => {
    try {
      await dispatch(editNote({ noteId, noteData })).unwrap();
      toast.success("Topic saved");
    } catch (err) {
      toast.error(err || "Failed to save topic");
    }
  };

  const handleTogglePin = async (noteId) => {
    try {
      const res = await dispatch(togglePinNote(noteId)).unwrap();
      toast.success(res.data?.isPinned ? "Topic pinned" : "Topic unpinned");
    } catch (err) {
      toast.error(err || "Failed to update pin");
    }
  };

  const handleToggleArchive = async (noteId) => {
    try {
      const res = await dispatch(toggleArchiveNote(noteId)).unwrap();
      toast.success(res.data?.isArchived ? "Topic archived" : "Topic restored");
    } catch (err) {
      toast.error(err || "Failed to update archive status");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(removeNote(deleteTarget._id)).unwrap();
      toast.success("Topic deleted");
      setDeleteTarget(null);
      setMobileShowEditor(false);
    } catch (err) {
      toast.error(err || "Failed to delete topic");
    }
  };

  const handleAddSubtopics = async (noteId, payload) => {
    try {
      await dispatch(addNoteSubtopics({ noteId, payload })).unwrap();
      toast.success(payload.items ? "Subtopics added" : "Subtopic added");
      return true;
    } catch (err) {
      toast.error(err || "Failed to add subtopic");
      return false;
    }
  };

  const handleUpdateSubtopic = async (noteId, subtopicId, payload) => {
    try {
      await dispatch(
        editNoteSubtopic({ noteId, subtopicId, payload }),
      ).unwrap();
      toast.success("Subtopic saved");
      return true;
    } catch (err) {
      toast.error(err || "Failed to save subtopic");
      return false;
    }
  };

  const handleToggleSubtopic = async (noteId, subtopicId) => {
    try {
      await dispatch(toggleNoteSubtopic({ noteId, subtopicId })).unwrap();
    } catch (err) {
      toast.error(err || "Failed to update revision status");
    }
  };

  const handleDeleteSubtopic = async (noteId, subtopicId) => {
    try {
      await dispatch(removeNoteSubtopic({ noteId, subtopicId })).unwrap();
      toast.success("Subtopic removed");
    } catch (err) {
      toast.error(err || "Failed to delete subtopic");
    }
  };

  const scopeName = currentWorkspace ? currentWorkspace.name : "Study Topics & Notes";
  const hasFilters = Boolean(searchQuery);

  return (
    <AppShell title="Notes">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink-900">{scopeName}</h2>
          <p className="text-sm text-ink-400">
            {currentWorkspace
              ? "Organize shared workspace topics, subtopics, and reference notes."
              : "Organize subjects into topics and subtopics — click any subtopic to read or update its details."}
          </p>
        </div>

        <Button icon={Plus} onClick={() => setCreateOpen(true)}>
          New Topic
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left pane: Filters & Topics List */}
        <section
          aria-label="Topics list"
          className={`lg:col-span-4 lg:sticky lg:top-20 flex flex-col rounded-2xl border border-line bg-surface shadow-card overflow-hidden ${
            mobileShowEditor && activeNote ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-line p-3.5 space-y-3">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
              />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search topics, subtopics, tags..."
                className="h-9 w-full rounded-xl border border-line bg-canvas pl-9 pr-8 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-surface focus:outline-none"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="inline-flex w-full rounded-xl border border-line bg-canvas p-0.5 text-xs">
              <button
                type="button"
                onClick={() => dispatch(setShowArchivedNotes(false))}
                className={`flex-1 rounded-lg px-2.5 py-1.5 font-medium transition cursor-pointer ${
                  !showArchived
                    ? "bg-surface text-ink-900 shadow-xs"
                    : "text-ink-600 hover:text-ink-900"
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => dispatch(setShowArchivedNotes(true))}
                className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 font-medium transition cursor-pointer ${
                  showArchived
                    ? "bg-surface text-ink-900 shadow-xs"
                    : "text-ink-600 hover:text-ink-900"
                }`}
              >
                <Archive size={11} />
                Archived
              </button>
            </div>
          </div>

          <div className="flex-1 divide-y divide-line overflow-y-auto max-h-[640px]">
            {isLoading ? (
              <div className="space-y-3 p-3.5" aria-label="Loading topics">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-14 animate-pulse rounded-xl bg-canvas"
                  />
                ))}
              </div>
            ) : notes.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs font-semibold text-ink-900">
                  {hasFilters
                    ? "No topics match these filters"
                    : showArchived
                      ? "No archived topics"
                      : "No topics yet"}
                </p>
                <p className="mt-1 text-[11px] text-ink-400">
                  {hasFilters
                    ? "Try clearing your search or tag filter."
                    : "Create a topic like Internet Fundamentals and list its subtopics."}
                </p>
                {hasFilters ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-3"
                    onClick={() => {
                      setLocalSearch("");
                      dispatch(resetNoteFilters());
                    }}
                  >
                    Clear filters
                  </Button>
                ) : (
                  !showArchived && (
                    <Button
                      size="sm"
                      className="mt-3"
                      icon={Plus}
                      onClick={() => setCreateOpen(true)}
                    >
                      Create Topic
                    </Button>
                  )
                )}
              </div>
            ) : (
              notes.map((n) => {
                const isSelected = activeNote?._id === n._id;
                const subs = n.subtopics || [];
                const revised = subs.filter((s) => s.revised).length;
                const pct =
                  subs.length === 0
                    ? 0
                    : Math.round((revised / subs.length) * 100);

                return (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => handleSelectNote(n)}
                    className={`w-full p-3.5 text-left transition cursor-pointer ${
                      isSelected
                        ? "bg-brand-50/70 border-l-3 border-l-brand-600"
                        : "hover:bg-canvas"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-900 break-words">
                        {n.title}
                      </p>
                      {n.isPinned && (
                        <Pin
                          size={13}
                          className="shrink-0 text-brand-600 mt-0.5"
                          aria-label="Pinned"
                        />
                      )}
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-400">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen size={11} />
                        {subs.length} subtopic{subs.length === 1 ? "" : "s"}
                      </span>
                      {subs.length > 0 && (
                        <span className="font-medium tabular-nums text-ink-600">
                          {revised}/{subs.length} revised
                        </span>
                      )}
                    </div>

                    {subs.length > 0 && (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-canvas border border-line/60">
                        <div
                          className="h-full rounded-full bg-brand-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {pagination.hasMore && (
            <div className="border-t border-line p-2.5 text-center">
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() =>
                  dispatch(
                    fetchNotes({ page: pagination.page + 1, append: true }),
                  )
                }
              >
                Load more topics
              </Button>
            </div>
          )}
        </section>

        {/* Right pane: Topic & Subtopics Workspace */}
        <section
          aria-label="Topic workspace"
          className={`lg:col-span-8 ${
            !mobileShowEditor && !activeNote ? "hidden lg:block" : "block"
          }`}
        >
          {activeNote ? (
            <NoteEditor
              key={activeNote._id}
              note={activeNote}
              isSaving={isSaving}
              onSave={handleSaveNote}
              onTogglePin={handleTogglePin}
              onToggleArchive={handleToggleArchive}
              onDelete={setDeleteTarget}
              onAddSubtopics={handleAddSubtopics}
              onUpdateSubtopic={handleUpdateSubtopic}
              onToggleSubtopic={handleToggleSubtopic}
              onDeleteSubtopic={handleDeleteSubtopic}
              onBack={() => setMobileShowEditor(false)}
            />
          ) : (
            <EmptyState
              icon={NotebookPen}
              title="Select a topic or create a new one"
              description="Store a Topic (like Internet Fundamentals) with all its Subtopics underneath, and expand any subtopic to write or read its detailed notes."
              action={
                <Button icon={Plus} onClick={() => setCreateOpen(true)}>
                  New Topic
                </Button>
              }
            />
          )}
        </section>
      </div>

      {/* Create Topic Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        size="md"
      >
        <form onSubmit={handleCreateNote} className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink-900">Create Topic</h3>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg p-1 text-ink-400 hover:bg-canvas cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-600">
              Topic Name
            </label>
            <input
              type="text"
              autoFocus
              required
              maxLength={200}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Internet Fundamentals"
              className="h-10 w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink-900 focus:border-brand-500 focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-600">
              Subtopics (optional — paste one per line)
            </label>
            <textarea
              rows={6}
              value={newSubtopicsText}
              onChange={(e) => setNewSubtopicsText(e.target.value)}
              placeholder={`- Internet vs World Wide Web\n- Internet Service Provider (ISP)\n- LAN, WAN\n- Modem and router\n- Client and server\n- Packets and packet switching\n- How data travels across the internet`}
              className="w-full rounded-xl border border-line bg-canvas p-3 text-xs leading-relaxed text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-surface focus:outline-none"
            />
            {newSubtopicsText.trim() && (
              <p className="mt-1 text-[11px] text-ink-400">
                {parseBulletLines(newSubtopicsText).length} subtopic(s) will be added.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSaving} disabled={!newTitle.trim()}>
              Create Topic
            </Button>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        taskTitle={deleteTarget?.title || ""}
        itemLabel="topic"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
