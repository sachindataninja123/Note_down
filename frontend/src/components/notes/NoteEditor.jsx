import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ChevronsDownUp,
  ChevronsUpDown,
  ListPlus,
  Pin,
  PinOff,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Button from "../ui/Button";
import SubtopicCard from "./SubtopicCard";
import { parseBulletLines } from "../../features/notes/noteUtils";

export default function NoteEditor({
  note,
  isSaving,
  onSave,
  onTogglePin,
  onToggleArchive,
  onDelete,
  onAddSubtopics,
  onUpdateSubtopic,
  onToggleSubtopic,
  onDeleteSubtopic,
  onBack,
}) {
  const [title, setTitle] = useState(note.title || "");
  const [singleSubtopic, setSingleSubtopic] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const subtopics = useMemo(() => note.subtopics || [], [note.subtopics]);
  const revisedCount = useMemo(
    () => subtopics.filter((s) => s.revised).length,
    [subtopics],
  );

  const isDirty = title.trim() !== (note.title || "").trim();

  const handleSaveTopic = async () => {
    if (!title.trim()) return;
    await onSave(note._id, { title: title.trim() });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (isDirty && title.trim() && !isSaving) {
          handleSaveTopic();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!singleSubtopic.trim()) return;
    const ok = await onAddSubtopics(note._id, { title: singleSubtopic.trim() });
    if (ok) setSingleSubtopic("");
  };

  const handleBulkAdd = async (e) => {
    e.preventDefault();
    const titles = parseBulletLines(bulkText);
    if (titles.length === 0) return;
    const ok = await onAddSubtopics(note._id, {
      items: titles.map((t) => ({ title: t, content: "" })),
    });
    if (ok) {
      setBulkText("");
      setBulkOpen(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allOpened =
    subtopics.length > 0 && subtopics.every((s) => expandedIds.has(s._id));

  const toggleOpenAll = () => {
    if (allOpened) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(subtopics.map((s) => s._id)));
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-600 hover:bg-canvas lg:hidden cursor-pointer"
            >
              <ArrowLeft size={14} />
              Topics
            </button>
          )}
          <span className="text-xs font-medium text-ink-400 tabular-nums">
            {subtopics.length === 0
              ? "No subtopics"
              : `${revisedCount}/${subtopics.length} revised`}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {!note.isArchived && (
            <Button
              size="sm"
              variant="ghost"
              icon={note.isPinned ? PinOff : Pin}
              onClick={() => onTogglePin(note._id)}
              title={note.isPinned ? "Unpin topic" : "Pin topic"}
            >
              <span className="hidden sm:inline">
                {note.isPinned ? "Unpin" : "Pin"}
              </span>
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            icon={note.isArchived ? ArchiveRestore : Archive}
            onClick={() => onToggleArchive(note._id)}
            title={note.isArchived ? "Restore topic" : "Archive topic"}
          >
            <span className="hidden sm:inline">
              {note.isArchived ? "Restore" : "Archive"}
            </span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={Trash2}
            className="text-danger-600 hover:bg-danger-50 hover:text-danger-600"
            onClick={() => onDelete(note)}
            title="Delete topic"
          />
          {isDirty && (
            <Button
              size="sm"
              variant="primary"
              icon={Save}
              loading={isSaving}
              disabled={!title.trim()}
              onClick={handleSaveTopic}
            >
              Save
            </Button>
          )}
        </div>
      </div>

      {/* Topic Title */}
      <div className="border-b border-line px-5 py-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            if (isDirty && title.trim() && !isSaving) handleSaveTopic();
          }}
          maxLength={200}
          placeholder="Topic name (e.g., Internet Fundamentals)"
          className="w-full bg-transparent text-2xl font-bold tracking-tight text-ink-900 placeholder:text-ink-400 focus:outline-none"
        />
      </div>

      {/* Subtopics Section (inside the same container) */}
      <div className="p-5 space-y-4">
        {/* Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink-900">
            Subtopics ({subtopics.length})
          </h3>

          <div className="flex items-center gap-2">
            {subtopics.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                icon={allOpened ? ChevronsDownUp : ChevronsUpDown}
                onClick={toggleOpenAll}
              >
                {allOpened ? "Close all" : "Open all"}
              </Button>
            )}
            <Button
              size="sm"
              variant={bulkOpen ? "primary" : "secondary"}
              icon={ListPlus}
              onClick={() => setBulkOpen((b) => !b)}
            >
              Bulk Add
            </Button>
          </div>
        </div>

        {/* Add single subtopic */}
        <form onSubmit={handleAddSingle} className="flex gap-2">
          <input
            type="text"
            value={singleSubtopic}
            onChange={(e) => setSingleSubtopic(e.target.value)}
            maxLength={200}
            placeholder="Add a subtopic (e.g., Packets and packet switching)..."
            className="h-10 flex-1 rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-surface focus:outline-none"
          />
          <Button
            type="submit"
            icon={Plus}
            loading={isSaving}
            disabled={!singleSubtopic.trim()}
          >
            Add
          </Button>
        </form>

        {/* Bulk paste box */}
        {bulkOpen && (
          <form
            onSubmit={handleBulkAdd}
            className="rounded-xl border border-brand-100 bg-brand-50/40 p-3.5 space-y-2.5"
          >
            <p className="text-xs font-semibold text-ink-900">
              Paste subtopics (one per line)
            </p>
            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`- Internet vs World Wide Web\n- Internet Service Provider (ISP)\n- LAN, WAN\n- Modem and router`}
              className="w-full rounded-xl border border-line bg-surface p-3 text-xs leading-relaxed text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-ink-400">
                {parseBulletLines(bulkText).length} subtopic(s)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setBulkOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={isSaving}
                  disabled={parseBulletLines(bulkText).length === 0}
                >
                  Add All
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Subtopic List */}
        {subtopics.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-canvas/50 px-6 py-10 text-center">
            <p className="text-sm font-semibold text-ink-900">
              No subtopics yet
            </p>
            <p className="mt-1 text-xs text-ink-400">
              Add subtopics above or click <strong>Bulk Add</strong> to paste a
              list.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line rounded-xl border border-line overflow-hidden">
            {subtopics.map((sub, index) => (
              <SubtopicCard
                key={sub._id}
                index={index}
                subtopic={sub}
                isExpanded={expandedIds.has(sub._id)}
                isSaving={isSaving}
                onToggleExpand={() => toggleExpand(sub._id)}
                onToggleRevised={(subId) => onToggleSubtopic(note._id, subId)}
                onUpdate={(subId, payload) =>
                  onUpdateSubtopic(note._id, subId, payload)
                }
                onDelete={(subId) => onDeleteSubtopic(note._id, subId)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
