import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { addTask } from "../../features/tasks/taskSlice";
import { TASK_STATUSES } from "../../features/tasks/taskStatus";
import Modal, { ModalHeader } from "../Modal";
import Button from "../ui/Button";

const inputClass =
  "w-full bg-subtle border border-line rounded-xl px-3.5 py-2.5 text-[13px] text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition";
const labelClass =
  "block text-[11px] font-semibold text-ink-400 uppercase tracking-wide mb-1.5";

export default function CreateTaskModal({
  isOpen,
  onClose,
  initialDueDate = "",
}) {
  const dispatch = useDispatch();
  const { categories } = useSelector((state) => state.categories);
  const { currentWorkspace } = useSelector((state) => state.workspaces);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    category: "",
    priority: "Medium",
    status: "todo",
    dueDate: initialDueDate,
  });

  const [selectedAssignees, setSelectedAssignees] = useState([]); // NEW

  const toggleAssignee = (userId) => {
    // NEW
    setSelectedAssignees((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) {
      toast.error("Task title is required");
      return;
    }

    setIsSubmitting(true);
    const taskPromise = dispatch(
      addTask({
        ...newTask,
        category: newTask.category || null,
        dueDate: newTask.dueDate || null,
        workspace: currentWorkspace?._id || null,
        assignedTo: currentWorkspace ? selectedAssignees : [], // NEW
      }),
    ).unwrap();

    toast.promise(taskPromise, {
      loading: "Creating task...",
      success: "Task created successfully!",
      error: (err) => err || "Failed to create task",
    });

    try {
      await taskPromise;
      setNewTask({
        title: "",
        description: "",
        category: "",
        priority: "Medium",
        status: "todo",
        dueDate: "",
      });
      setSelectedAssignees([]); // NEW
      onClose();
    } catch {
      // Handled by toast.promise
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalHeader title="Create New Task" onClose={onClose} />
      <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
        <div>
          <label className={labelClass}>Title</label>
          <input
            type="text"
            placeholder="e.g., Deliver product roadmap"
            value={newTask.title}
            onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
            required
            autoFocus
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            rows="3"
            placeholder="Key objectives, guidelines, resources..."
            value={newTask.description}
            onChange={(e) =>
              setNewTask({ ...newTask, description: e.target.value })
            }
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={newTask.category}
              onChange={(e) =>
                setNewTask({ ...newTask, category: e.target.value })
              }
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
              value={newTask.priority}
              onChange={(e) =>
                setNewTask({ ...newTask, priority: e.target.value })
              }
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
              value={newTask.status}
              onChange={(e) =>
                setNewTask({ ...newTask, status: e.target.value })
              }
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
              value={newTask.dueDate}
              onChange={(e) =>
                setNewTask({ ...newTask, dueDate: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        {/* Assignees — only when creating inside a workspace */}
        {currentWorkspace && (
          <div>
            <label className={labelClass}>Assign To</label>
            <div className="flex flex-wrap gap-2">
              {currentWorkspace.members?.map((m) => {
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
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-line text-ink-600"
                      }`}
                    >
                      {memberName[0]?.toUpperCase()}
                    </span>
                    {memberName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={isSubmitting}>
            Create Task
          </Button>
        </div>
      </form>
    </Modal>
  );
}
