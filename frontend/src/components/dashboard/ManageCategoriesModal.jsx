import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Pencil, Trash2, X } from "lucide-react";
import {
  addCategory,
  editCategory,
  removeCategory,
} from "../../features/categories/categorySlice";
import Modal, { ModalHeader } from "../Modal";
import Button from "../ui/Button";

export default function ManageCategoriesModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const { categories } = useSelector((state) => state.categories);

  const [newCategory, setNewCategory] = useState({ name: "", color: "#432DD7" });
  const [editingId, setEditingId] = useState(null);
  const [editFormData, setEditFormData] = useState({ name: "", color: "" });
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) {
      toast.error("Category name cannot be empty");
      return;
    }

    setIsCreating(true);
    try {
      await dispatch(addCategory(newCategory)).unwrap();
      toast.success(`Category "${newCategory.name}" created`);
      setNewCategory({ name: "", color: "#432DD7" });
    } catch (err) {
      toast.error(err || "Failed to create category");
    } finally {
      setIsCreating(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat._id);
    setEditFormData({ name: cat.name, color: cat.color });
  };

  const handleSaveEdit = async (categoryId) => {
    if (!editFormData.name.trim()) {
      toast.error("Category name cannot be empty");
      return;
    }
    try {
      await dispatch(
        editCategory({ categoryId, categoryData: editFormData }),
      ).unwrap();
      toast.success("Category updated");
      setEditingId(null);
    } catch (err) {
      toast.error(err || "Failed to update category");
    }
  };

  const handleDelete = async (categoryId, catName) => {
    try {
      await dispatch(removeCategory(categoryId)).unwrap();
      toast.success(`Category "${catName}" deleted`);
    } catch (err) {
      toast.error(err || "Failed to delete category");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <ModalHeader title="Manage Category Tags" onClose={onClose} />
      <div className="space-y-5 px-6 pb-6">
        <form
          onSubmit={handleCreate}
          className="flex items-center gap-2 rounded-xl border border-line bg-subtle p-2"
        >
          <input
            type="color"
            value={newCategory.color}
            onChange={(e) =>
              setNewCategory({ ...newCategory, color: e.target.value })
            }
            className="ml-1 h-7 w-7 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent"
          />
          <input
            type="text"
            placeholder="New tag name..."
            value={newCategory.name}
            onChange={(e) =>
              setNewCategory({ ...newCategory, name: e.target.value })
            }
            className="w-full bg-transparent px-2 text-xs text-ink-900 placeholder:text-ink-400 outline-none"
          />
          <Button type="submit" size="sm" loading={isCreating}>
            Add
          </Button>
        </form>

        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {categories.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-400">
              No custom categories created yet.
            </p>
          ) : (
            categories.map((cat) => (
              <div
                key={cat._id}
                className="flex items-center justify-between rounded-xl border border-line bg-subtle p-2.5"
              >
                {editingId === cat._id ? (
                  <div className="mr-2 flex flex-1 items-center gap-2">
                    <input
                      type="color"
                      value={editFormData.color}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          color: e.target.value,
                        })
                      }
                      className="h-6 w-6 shrink-0 cursor-pointer rounded-md border-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={editFormData.name}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          name: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-line bg-surface px-2 py-1 text-xs text-ink-900 outline-none focus:border-brand-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(cat._id)}
                      className="px-2 text-xs font-semibold text-success-600 cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-1 text-ink-400 hover:text-ink-900 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 truncate">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate text-xs font-medium text-ink-900">
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="rounded-lg p-1.5 text-ink-400 transition hover:bg-canvas hover:text-ink-900 cursor-pointer"
                        title="Edit tag"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat._id, cat.name)}
                        className="rounded-lg p-1.5 text-ink-400 transition hover:bg-danger-50 hover:text-danger-600 cursor-pointer"
                        title="Delete tag"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
