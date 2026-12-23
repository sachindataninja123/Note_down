import { useState } from "react";
import { Trash2 } from "lucide-react";
import Modal from "../Modal";
import Button from "../ui/Button";

export default function DeleteConfirmModal({
  isOpen,
  taskTitle,
  itemLabel = "task",
  onConfirm,
  onCancel,
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onCancel} size="sm">
      <div className="space-y-4 p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-danger-50 bg-danger-50 text-danger-600">
          <Trash2 size={20} />
        </div>

        <div>
          <h3 className="text-[15px] font-semibold text-ink-900">
            Delete {itemLabel}?
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-ink-900">"{taskTitle}"</span>?
            This action cannot be undone.
          </p>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={isDeleting}
            onClick={handleConfirm}
          >
            Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
