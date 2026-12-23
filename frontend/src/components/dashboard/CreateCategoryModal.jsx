import { useState } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { addCategory } from "../../features/categories/categorySlice";
import Modal, { ModalHeader } from "../Modal";
import Button from "../ui/Button";

export default function CreateCategoryModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: "",
    color: "#432DD7",
    icon: "tag",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) return;

    setIsSubmitting(true);
    try {
      await dispatch(addCategory(newCategory)).unwrap();
      toast.success(`Category "${newCategory.name}" created`);
      setNewCategory({ name: "", color: "#432DD7", icon: "tag" });
      onClose();
    } catch (err) {
      toast.error(err || "Failed to create category");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <ModalHeader title="New Category Tag" onClose={onClose} />
      <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-ink-400">
            Tag Name
          </label>
          <input
            type="text"
            placeholder="e.g., Marketing, Personal, Client"
            value={newCategory.name}
            onChange={(e) =>
              setNewCategory({ ...newCategory, name: e.target.value })
            }
            required
            autoFocus
            className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-[13px] text-ink-900 outline-none focus:border-brand-600 focus:bg-surface transition"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-ink-400">
            Color
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={newCategory.color}
              onChange={(e) =>
                setNewCategory({ ...newCategory, color: e.target.value })
              }
              className="h-10 w-10 cursor-pointer rounded-xl border border-line bg-transparent"
            />
            <span className="font-mono text-xs uppercase text-ink-600">
              {newCategory.color}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={isSubmitting}>
            Create Tag
          </Button>
        </div>
      </form>
    </Modal>
  );
}
