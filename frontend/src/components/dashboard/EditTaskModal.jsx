import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { editTask, assignTask } from "../../features/tasks/taskSlice";
import { TASK_STATUSES, getTaskStatus } from "../../features/tasks/taskStatus";
import Modal, { ModalHeader } from "../Modal";
import Button from "../ui/Button";

const inputClass =
  "w-full bg-subtle border border-line rounded-xl px-3.5 py-2.5 text-[13px] text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition";
const labelClass = "block text-[11px] font-semibold text-ink-400 uppercase tracking-wide mb-1.5";

export default function EditTaskModal({ isOpen, task, onClose }) {
  const dispatch = useDispatch();
  const { categories } = useSelector((state) => state.categories);
  const { workspaces } = useSelector((state) => state.workspaces);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    priority: "Medium",
    status: "todo",
    dueDate: "",
  });

  const [selectedAssignees, setSelectedAssignees] = useState([]);

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || "",
        description: task.description || "",
        category: task.category?._id || task.category || "",
        priority: task.priority || "Medium",
        status: getTaskStatus(task),
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "",
      });
      setSelectedAssignees(
        (task.assignedTo || []).map((a) => (typeof a === "string" ? a : a._id))
      );
    }
  }, [task]);

  if (!task) return null;

  // Task's own workspace, not currentWorkspace — editing a task should show
  // that task's own workspace members, even if the user has since switched
  // to viewing a different workspace elsewhere in the app.
  const taskWorkspace = task.workspace
    ? workspaces.find((w) => w._id === (task.workspace._id || task.workspace))
    : null;

  const toggleAssignee = (userId) => {
    setSelectedAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error("Task title cannot be empty");
      return;
    }

    setIsSubmitting(true);

    const editPromise = dispatch(
      editTask({
        taskId: task._id,
        taskData: {
          ...formData,
          category: formData.category || null,
          dueDate: formData.dueDate || null,
        },
      })
    ).unwrap();

    toast.promise(editPromise, {
      loading: "Saving changes...",
      success: "Task updated successfully!",
      error: (err) => err || "Failed to update task",
    });

    try {
      await editPromise;

      // Only hit the assign endpoint if this is a workspace task and the
      // assignee selection actually changed something — avoids an extra
      // API call + notification spam on every save when nothing changed.
      if (taskWorkspace) {
        const original = (task.assignedTo || [])
          .map((a) => (typeof a === "string" ? a : a._id))
          .sort()
          .join(",");
        const current = [...selectedAssignees].sort().join(",");

        if (original !== current) {
          await dispatch(
            assignTask({ taskId: task._id, userIds: selectedAssignees })
          ).unwrap();
        }
      }

      onClose();
    } catch (err) {
      // editTask errors handled by toast.promise; assignTask errors land here
      if (typeof err === "string") toast.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalHeader title="Edit Task" onClose={onClose} />
      <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
        <div>
          <label className={labelClass}>Title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
            autoFocus
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            rows="3"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className={inputClass}
            >
              <option value="">No Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Priority</label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              className={inputClass}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className={inputClass}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Due Date</label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        {/* Assignees — only for workspace tasks */}
        {taskWorkspace && (
          <div>
            <label className={labelClass}>Assign To</label>
            <div className="flex flex-wrap gap-2">
              {taskWorkspace.members?.map((m) => {
                const memberId = m.user?._id || m.user;
                const memberName = m.user?.name || "Member";
                const isSelected = selectedAssignees.includes(memberId);
                return (
                  <button
                    key={memberId}
                    type="button"
                    onClick={() => toggleAssignee(memberId)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer select-none active:scale-95 ${
                      isSelected
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-subtle text-ink-600 border-line hover:border-ink-400/50"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0 ${
                        isSelected ? "bg-white/20 text-white" : "bg-line text-ink-600"
                      }`}
                    >
                      {memberName[0]?.toUpperCase()}
                    </span>
                    {memberName}
                  </button>
                );
              })}
            </div>
            {(!taskWorkspace.members || taskWorkspace.members.length === 0) && (
              <p className="text-[11px] text-ink-400">No members in this workspace yet.</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={isSubmitting}>
            Update Task
          </Button>
        </div>
      </form>
    </Modal>
  );
}