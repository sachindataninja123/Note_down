import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Check,
  CheckSquare,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { toggleTaskStatus } from "../../features/tasks/taskSlice";
import Badge from "../ui/Badge";
import { formatDue, isOverdue } from "../../utils/dates";
import { getStatusMeta, getTaskStatus } from "../../features/tasks/taskStatus";

const PRIORITY_TONE = { High: "danger", Medium: "warning", Low: "success" };

export default function TaskItem({ task, onOpen, onEdit, onRequestDelete }) {
  const dispatch = useDispatch();

  const completedSubtasks =
    task.subtasks?.filter((s) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  const handleToggleStatus = async () => {
    try {
      await dispatch(toggleTaskStatus(task._id)).unwrap();
      toast.success(task.completed ? "Task marked active" : "Task completed!", {
        icon: task.completed ? "🔄" : "✅",
      });
    } catch {
      toast.error("Failed to update status");
    }
  };

  return (
    <div
      className={`group rounded-2xl border bg-surface transition-all duration-200 overflow-hidden ${
        task.completed
          ? "border-line opacity-65"
          : "border-line hover:border-ink-400/40 shadow-card"
      }`}
    >
      <div className="p-3.5 sm:p-4 md:p-5">
        <div className="flex items-start gap-3 sm:gap-4">
          {/* Checkbox */}
          <button
            type="button"
            onClick={handleToggleStatus}
            aria-label={
              task.completed ? "Mark task active" : "Mark task completed"
            }
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer ${
              task.completed
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-ink-400/50 bg-surface hover:border-brand-600"
            }`}
          >
            {task.completed && <Check size={12} strokeWidth={3} />}
          </button>

          {/* Task Content */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2 sm:gap-4">
              <div className="min-w-0 flex-1">
                <h3
                  onClick={() => onOpen(task)}
                  className={`cursor-pointer text-[13.5px] font-semibold tracking-tight hover:text-brand-600 sm:text-[15px] wrap-break-word ${
                    task.completed
                      ? "line-through text-ink-400"
                      : "text-ink-900"
                  }`}
                >
                  {task.title}
                </h3>

                {task.description && (
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-ink-400 sm:text-xs wrap-break-word">
                    {task.description}
                  </p>
                )}
              </div>

              {/* Action Controls */}
              <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-brand-50 hover:text-brand-600 cursor-pointer"
                  title="Edit Task"
                  aria-label="Edit Task"
                >
                  <Pencil size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => onOpen(task)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-canvas hover:text-ink-900 cursor-pointer"
                  title="Open details"
                  aria-label="Open task details"
                >
                  <ChevronRight size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => onRequestDelete(task)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-danger-50 hover:text-danger-600 cursor-pointer"
                  title="Delete Task"
                  aria-label="Delete Task"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2.5">
              {task.category && (
                <span
                  style={{
                    backgroundColor: `${task.category.color}18`,
                    color: task.category.color,
                    borderColor: `${task.category.color}40`,
                  }}
                  className="max-w-36 truncate rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                >
                  {task.category.name}
                </span>
              )}

              <Badge tone={PRIORITY_TONE[task.priority] || "warning"}>
                {task.priority}
              </Badge>

              {getTaskStatus(task) !== "todo" && (
                <Badge tone={getStatusMeta(getTaskStatus(task)).tone}>
                  {getStatusMeta(getTaskStatus(task)).label}
                </Badge>
              )}

              {task.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${
                    isOverdue(task, task.completed)
                      ? "border-danger-50 bg-danger-50 text-danger-600"
                      : "border-line bg-canvas text-ink-600"
                  }`}
                  title={
                    isOverdue(task, task.completed) ? "Overdue" : "Due date"
                  }
                >
                  <CalendarDays size={12} className="shrink-0" />
                  <span className="whitespace-nowrap">{formatDue(task)}</span>
                </span>
              )}

              {totalSubtasks > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-ink-600">
                  <CheckSquare size={12} className="shrink-0 text-brand-600" />
                  {completedSubtasks}/{totalSubtasks}
                </span>
              )}

              {task.assignedTo && task.assignedTo.length > 0 && (
                <span className="flex items-center -space-x-1.5">
                  {task.assignedTo.slice(0, 3).map((a) => (
                    <span
                      key={a._id}
                      title={a.name}
                      className="flex h-5 w-5 items-center justify-center rounded-full border border-surface bg-brand-100 text-[8px] font-bold text-brand-600"
                    >
                      {a.name?.[0]?.toUpperCase() || "U"}
                    </span>
                  ))}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
