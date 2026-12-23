import { useRef, useState } from "react";
import {
  Bold,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  Heading2,
  PenLine,
  Trash2,
} from "lucide-react";
import Button from "../ui/Button";
import MarkdownView from "./MarkdownView";

export default function SubtopicCard({
  index,
  subtopic,
  isExpanded,
  isSaving,
  onToggleExpand,
  onToggleRevised,
  onUpdate,
  onDelete,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTab, setEditTab] = useState("write"); // "write" | "preview"
  const [draftTitle, setDraftTitle] = useState(subtopic.title);
  const [draftContent, setDraftContent] = useState(subtopic.content || "");
  const textareaRef = useRef(null);

  const hasContent = Boolean(subtopic.content?.trim());

  const startEditing = () => {
    setDraftTitle(subtopic.title);
    setDraftContent(subtopic.content || "");
    setEditTab("write");
    setIsEditing(true);
    if (!isExpanded) onToggleExpand();
  };

  const cancelEditing = () => {
    setDraftTitle(subtopic.title);
    setDraftContent(subtopic.content || "");
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!draftTitle.trim()) return;
    const ok = await onUpdate(subtopic._id, {
      title: draftTitle.trim(),
      content: draftContent,
    });
    if (ok) setIsEditing(false);
  };

  const insertSnippet = (before, after = "") => {
    const el = textareaRef.current;
    if (!el) {
      setDraftContent((prev) => `${prev}${prev ? "\n" : ""}${before}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftContent.slice(start, end);
    const next =
      draftContent.slice(0, start) +
      before +
      selected +
      after +
      draftContent.slice(end);
    setDraftContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleToggleChecklist = async (lineIndex) => {
    const lines = (subtopic.content || "").replace(/\r\n/g, "\n").split("\n");
    const target = lines[lineIndex];
    if (!target) return;
    lines[lineIndex] = target.replace(
      /^(\s*[-*]\s+\[)([ xX])(\]\s+)/,
      (_, prefix, state, suffix) =>
        `${prefix}${state.toLowerCase() === "x" ? " " : "x"}${suffix}`,
    );
    await onUpdate(subtopic._id, { content: lines.join("\n") });
  };

  const numberLabel = String(index + 1).padStart(2, "0");

  return (
    <div className={isExpanded ? "bg-subtle" : "bg-surface"}>
      {/* Subtopic Row */}
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60 transition">
        <button
          type="button"
          onClick={() => onToggleRevised(subtopic._id)}
          aria-label={
            subtopic.revised ? "Mark as unrevised" : "Mark as revised"
          }
          className={`shrink-0 rounded-full transition cursor-pointer ${
            subtopic.revised
              ? "text-success-600 hover:opacity-80"
              : "text-ink-400 hover:text-brand-600"
          }`}
        >
          {subtopic.revised ? <CheckCircle2 size={19} /> : <Circle size={19} />}
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          className="flex flex-1 min-w-0 items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="shrink-0 font-mono text-[11px] font-semibold text-ink-400">
            {numberLabel}
          </span>
          <span
            className={`text-sm font-medium leading-snug break-words ${
              subtopic.revised ? "text-ink-600" : "text-ink-900"
            }`}
          >
            {subtopic.title}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {hasContent && (
            <span className="hidden sm:inline mr-1 text-[11px] font-medium text-brand-600">
              Notes
            </span>
          )}
          <button
            type="button"
            onClick={startEditing}
            aria-label="Edit subtopic details"
            title="Edit details"
            className="rounded-lg p-1 text-ink-400 hover:bg-canvas hover:text-brand-600 cursor-pointer"
          >
            <PenLine size={14} />
          </button>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? "Collapse subtopic" : "Expand subtopic"}
            className="rounded-lg p-1 text-ink-400 hover:bg-canvas hover:text-ink-900 cursor-pointer"
          >
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </div>

      {/* Expanded Subtopic Details */}
      {isExpanded && (
        <div
          className={`border-t border-line/70 px-4 py-4 ${
            isEditing ? "" : "pl-11"
          }`}
        >
          {isEditing ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  maxLength={200}
                  placeholder="Subtopic title"
                  className="h-9 flex-1 min-w-48 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink-900 focus:border-brand-500 focus:outline-none"
                />
                <div className="inline-flex rounded-xl border border-line bg-canvas p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setEditTab("write")}
                    className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                      editTab === "write"
                        ? "bg-surface text-ink-900 shadow-xs"
                        : "text-ink-600 hover:text-ink-900"
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTab("preview")}
                    className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                      editTab === "preview"
                        ? "bg-surface text-ink-900 shadow-xs"
                        : "text-ink-600 hover:text-ink-900"
                    }`}
                  >
                    Preview
                  </button>
                </div>
              </div>

              {editTab === "write" ? (
                <div className="overflow-hidden rounded-xl border border-line bg-surface">
                  <div className="flex flex-wrap items-center gap-1 border-b border-line bg-canvas/70 px-3 py-1.5">
                    <button
                      type="button"
                      onClick={() => insertSnippet("\n## ", "")}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-600 hover:bg-surface hover:text-ink-900 cursor-pointer"
                    >
                      <Heading2 size={12} />
                      Heading
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("**", "**")}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-600 hover:bg-surface hover:text-ink-900 cursor-pointer"
                    >
                      <Bold size={12} />
                      Bold
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("\n- [ ] ", "")}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-600 hover:bg-surface hover:text-ink-900 cursor-pointer"
                    >
                      <CheckSquare size={12} />
                      Checklist
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("\n```js\n", "\n```\n")}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-600 hover:bg-surface hover:text-ink-900 cursor-pointer"
                    >
                      <Code2 size={12} />
                      Code
                    </button>
                  </div>

                  <textarea
                    ref={textareaRef}
                    rows={7}
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    placeholder="Write detailed notes for this subtopic (Markdown supported)..."
                    className="w-full resize-y bg-surface p-3.5 font-mono text-[12.5px] leading-relaxed text-ink-900 placeholder:text-ink-400 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="min-h-40 rounded-xl border border-line bg-surface p-4">
                  <MarkdownView content={draftContent} />
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onDelete(subtopic._id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-danger-600 hover:bg-danger-50 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Delete
                </button>

                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={cancelEditing}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    icon={Check}
                    loading={isSaving}
                    disabled={!draftTitle.trim()}
                    onClick={handleSave}
                  >
                    Save
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {hasContent ? (
                <MarkdownView
                  content={subtopic.content}
                  onToggleCheck={handleToggleChecklist}
                />
              ) : (
                <p className="text-xs italic text-ink-400">
                  No details added yet.
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onDelete(subtopic._id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-ink-400 hover:bg-danger-50 hover:text-danger-600 cursor-pointer"
                >
                  <Trash2 size={12} />
                  Remove
                </button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={PenLine}
                  onClick={startEditing}
                >
                  {hasContent ? "Edit details" : "Add details"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
